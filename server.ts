import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildRuleBasedAdvice,
  CLIMATE_CHANGE_GUIDANCE,
  PROVINCE_CROP_RULES,
} from './src/data/rwandaAdviceRules.ts';
import {
  findDistrictLocation,
  type RwandaProvince,
} from './src/data/rwandaLocations.ts';

dotenv.config({ path: ['.env.local', '.env'] });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: '2mb' }));

const OPEN_FREE_MAP_ORIGIN = 'https://tiles.openfreemap.org';
const MAP_PROXY_USER_AGENT = `RainVest/1.0 (+${process.env.APP_URL || `http://localhost:${PORT}`})`;

function rewriteOpenFreeMapUrls(value: unknown, appOrigin: string): unknown {
  if (typeof value === 'string') {
    try {
      const url = new URL(value);
      if (url.origin === OPEN_FREE_MAP_ORIGIN) {
        const pathAndQuery = `${url.pathname}${url.search}${url.hash}`.replace(
          /%7B/gi,
          '{'
        ).replace(/%7D/gi, '}');
        return new URL(`/map-assets${pathAndQuery}`, appOrigin).toString();
      }
    } catch {
      return value;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((child) => rewriteOpenFreeMapUrls(child, appOrigin));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        rewriteOpenFreeMapUrls(child, appOrigin),
      ])
    );
  }
  return value;
}

app.get('/map-assets/*', async (req: Request, res: Response) => {
  const assetPath = req.params[0];
  if (
    !assetPath ||
    assetPath.split('/').some((segment) => segment === '.' || segment === '..')
  ) {
    res.status(400).send('Invalid map asset path.');
    return;
  }

  const upstreamUrl = new URL(assetPath, `${OPEN_FREE_MAP_ORIGIN}/`);
  if (upstreamUrl.origin !== OPEN_FREE_MAP_ORIGIN) {
    res.status(400).send('Invalid map asset path.');
    return;
  }
  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: req.get('accept') ?? '*/*',
        'User-Agent': MAP_PROXY_USER_AGENT,
      },
    });

    for (const header of ['cache-control', 'content-type', 'etag', 'expires', 'last-modified']) {
      const value = upstream.headers.get(header);
      if (value) res.setHeader(header, value);
    }

    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }

    if (upstream.headers.get('content-type')?.includes('json')) {
      const appOrigin =
        process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const body = rewriteOpenFreeMapUrls(await upstream.json(), appOrigin);
      res.status(upstream.status).json(body);
      return;
    }

    res.status(upstream.status).send(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error(`OpenFreeMap proxy request failed for ${assetPath}:`, error);
    res.status(502).send('Map provider is temporarily unavailable.');
  }
});

/**
 * POST /api/advice
 * Uses Gemini ONLY to rephrase the already-computed rule-based advice and the
 * user's own numbers into short, friendly, plain sentences.
 * Never stores user readings on the server and never invents statistics,
 * forecasts, or crop prices.
 */
app.post('/api/advice', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Friendly AI phrasing is unavailable because GEMINI_API_KEY is not configured.',
    });
    return;
  }

  const { plan } = req.body ?? {};
  if (!plan || typeof plan !== 'object') {
    res.status(400).json({ error: 'Missing advice plan data.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Rephrase this verified Rwandan farming guidance into warm, short, simple sentences based ONLY on the JSON below:\n\n${JSON.stringify(
        plan
      )}`,
      config: {
        systemInstruction: [
          'You help smallholder farmers in Rwanda understand their personal rainfall advice.',
          'Use ONLY the numbers, crops, province, district, and rules present in the input JSON.',
          'NEVER invent statistics, weather forecasts, yields, or crop prices.',
          'If comparisonSummary says "No comparison data yet", keep that exact phrase "No comparison data yet".',
          'Write short, plain, encouraging sentences (max 15-20 words per sentence).',
        ].join(' '),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plantingNote: {
              type: Type.STRING,
              description: 'Short plain-language summary of what the recent rain means for planting now.',
            },
            seasonComparison: {
              type: Type.STRING,
              description:
                'Short summary comparing this month rain with the province value, or "No comparison data yet" if no comparison data exists.',
            },
            climateExplanation: {
              type: Type.STRING,
              description: 'Short plain-language explanation of changing rainfall patterns.',
            },
            nextTwoWeeksChecklist: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 short action steps for the next 2 weeks from the rules.',
            },
            nextSeasonChecklist: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 short action steps for the next season from the rules.',
            },
          },
          required: [
            'plantingNote',
            'seasonComparison',
            'climateExplanation',
            'nextTwoWeeksChecklist',
            'nextSeasonChecklist',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from Gemini.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    console.error('Error generating friendly advice phrasing:', err);
    res.status(500).json({
      error: 'Could not phrase advice with Gemini right now. Showing rule-based advice.',
    });
  }
});

// ---------------------------------------------------------------------------
// Imvura AI: Read-Only Server-Side Gemini Q&A Assistant
// ---------------------------------------------------------------------------

interface IncomingReading {
  id: string;
  province: string;
  district: string;
  rainfall_mm: number;
  recorded_at: string;
  crop?: string;
  notes?: string;
}

interface IncomingDiary {
  id: string;
  entry_type: string;
  crop: string;
  date: string;
  notes?: string;
}

interface IncomingAlert {
  id: string;
  level: string;
  title: string;
  detail: string;
}

function computeSummaryForPeriod(
  readings: IncomingReading[],
  period: 'week' | 'month',
  todayDate: string
) {
  const [y, m, d] = todayDate.split('-').map(Number);
  const baseDate = y && m && d ? new Date(y, m - 1, d) : new Date();

  let filtered: IncomingReading[];
  if (period === 'week') {
    const cutoff = new Date(baseDate);
    cutoff.setDate(cutoff.getDate() - 7);
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(cutoff.getDate()).padStart(2, '0')}`;
    filtered = readings.filter((r) => r.recorded_at.slice(0, 10) >= cutoffStr);
  } else {
    const monthPrefix = todayDate.slice(0, 7);
    filtered = readings.filter((r) => r.recorded_at.slice(0, 7) === monthPrefix);
  }

  const totalMm = filtered.reduce((sum, r) => sum + Number(r.rainfall_mm || 0), 0);
  const rainyDays = new Set(
    filtered.filter((r) => Number(r.rainfall_mm) > 0.1).map((r) => r.recorded_at.slice(0, 10))
  ).size;
  const peakMm = filtered.reduce(
    (max, r) => Math.max(max, Number(r.rainfall_mm || 0)),
    0
  );

  return {
    period,
    totalMm: Math.round(totalMm * 10) / 10,
    readingCount: filtered.length,
    rainyDays,
    peakMm: Math.round(peakMm * 10) / 10,
  };
}

const ALLOWED_REDIRECT_PAGES = new Set([
  'add',
  'diary',
  'history',
  'advice',
  'map',
  'guide',
  'water',
  'impact',
  'settings',
]);

app.post('/api/chat', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'AI is not configured. Add GEMINI_API_KEY to .env.local, then restart the server.',
    });
    return;
  }

  const body = req.body ?? {};
  const rawMessages: unknown[] = Array.isArray(body.messages) ? body.messages : [];
  const ctx = body.userContext && typeof body.userContext === 'object' ? body.userContext : {};

  if (rawMessages.length === 0) {
    res.status(400).json({ error: 'Missing chat message.' });
    return;
  }

  const uiLanguage: 'en' | 'rw' = ctx.uiLanguage === 'rw' ? 'rw' : 'en';
  const todayDate =
    typeof ctx.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ctx.todayDate)
      ? ctx.todayDate
      : new Date().toISOString().slice(0, 10);

  // Sanitize only this user's own personal context
  const rawProfile = ctx.profile && typeof ctx.profile === 'object' ? ctx.profile : {};
  const validLoc =
    findDistrictLocation(String(rawProfile.province ?? ''), String(rawProfile.district ?? '')) ??
    { province: 'Kigali City' as RwandaProvince, name: 'Nyarugenge' };
  const userCrop = typeof rawProfile.crop === 'string' ? rawProfile.crop.slice(0, 120) : '';

  const readings: IncomingReading[] = Array.isArray(ctx.readings)
    ? ctx.readings
        .filter(
          (r: unknown): r is IncomingReading =>
            Boolean(r) &&
            typeof (r as IncomingReading).rainfall_mm === 'number' &&
            typeof (r as IncomingReading).recorded_at === 'string'
        )
        .slice(-60)
    : [];

  const diaryEntries: IncomingDiary[] = Array.isArray(ctx.diaryEntries)
    ? ctx.diaryEntries.slice(0, 20)
    : [];

  const alerts: IncomingAlert[] = Array.isArray(ctx.alerts) ? ctx.alerts.slice(0, 6) : [];

  const weekSummary = computeSummaryForPeriod(readings, 'week', todayDate);
  const monthSummary = computeSummaryForPeriod(readings, 'month', todayDate);

  const [ty, tm, td] = todayDate.split('-').map(Number);
  const refNow = ty && tm && td ? new Date(ty, tm - 1, td) : new Date();
  const toPrefix = (daysAgo: number) => {
    const d = new Date(refNow);
    d.setDate(d.getDate() - daysAgo);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  };
  const cutoff14d = toPrefix(14);
  const recent14d = readings.filter((r) => r.recorded_at.slice(0, 10) >= cutoff14d);
  const recent14dMm = recent14d.reduce((s, r) => s + r.rainfall_mm, 0);
  const maxSingle14dMm = recent14d.reduce((m, r) => Math.max(m, r.rainfall_mm), 0);

  const advicePlan = buildRuleBasedAdvice(
    {
      province: validLoc.province,
      district: validLoc.name,
      userCrop,
      recent7dMm: weekSummary.totalMm,
      recent14dMm,
      monthRainMm: monthSummary.totalMm,
      monthReadingCount: monthSummary.readingCount,
      maxSingle14dMm,
      totalReadingsCount: readings.length,
    },
    refNow
  );

  const personalDataContext = {
    todayDate,
    uiLanguage,
    locationAndCrop: {
      province: validLoc.province,
      district: validLoc.name,
      crop: userCrop || null,
    },
    rainTotals: {
      totalReadingsCount: readings.length,
      thisWeek: weekSummary,
      thisMonth: monthSummary,
    },
    readings: readings.slice(-20).map((r) => ({
      date: r.recorded_at.slice(0, 16),
      district: r.district,
      rainfall_mm: r.rainfall_mm,
      crop: r.crop || null,
      notes: r.notes || null,
    })),
    alerts,
    farmDiaryEntries: diaryEntries.map((d) => ({
      entry_type: d.entry_type,
      crop: d.crop,
      date: d.date,
      notes: d.notes || null,
    })),
    myAdviceRules: {
      season: advicePlan.season,
      rainStatus: advicePlan.rainStatus,
      suggestedCrops: advicePlan.suggestedCrops,
      userCropNote: advicePlan.userCropNote,
      comparisonSummary: advicePlan.comparisonSummary,
      typicalMonthlyMm: advicePlan.typicalMonthlyMm,
      climateGuidance: CLIMATE_CHANGE_GUIDANCE,
      nextTwoWeeksChecklist: advicePlan.nextTwoWeeksChecklist,
      agronomistReminder: advicePlan.agronomistReminder,
      provinceSeasonalRules: PROVINCE_CROP_RULES[validLoc.province],
    },
  };

  const conversationContents = rawMessages
    .slice(-8)
    .filter(
      (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
        Boolean(m) &&
        ((m as { role: string }).role === 'user' ||
          (m as { role: string }).role === 'assistant') &&
        typeof (m as { text: string }).text === 'string' &&
        (m as { text: string }).text.trim().length > 0
    )
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text.slice(0, 1200) }],
    }));

  if (conversationContents.length === 0) {
    res.status(400).json({ error: 'Empty conversation.' });
    return;
  }

  const systemInstruction = [
    'You are "Imvura AI", a read-only personal question-and-answer assistant for one smallholder farmer in Rwanda.',
    'READ-ONLY RULE: You ONLY answer questions. You MUST NEVER save, edit, or delete any data and MUST NEVER change any setting.',
    'ACTION / EDIT / DELETE / SETTINGS REQUESTS: If the user asks to save a reading, edit or delete readings, add/delete farm diary notes, change their province/district, switch language, or change any setting, you MUST set redirectPage to the matching page ("add" for saving readings, "diary" for farm diary notes, "history" for deleting a reading, "settings" for location/language/deleting all data/settings) and reply ONLY with this exact pattern: In English: "I can only answer questions. To do that, please use the [Page Name] page." (Page Names: "Add Reading", "My Farm Diary", "History", "Settings"). In Kinyarwanda: "Nshobora gusubiza ibibazo gusa. Kugira ngo ubikore, nyabuneka koresha urupapuro rwa [Page Name].". Otherwise set redirectPage to "".',
    'PRIVACY: Use ONLY USER_DATA_JSON below. Never mention or invent other farmers, stations, or external people.',
    'LANGUAGE: Always reply in the language the user wrote in (English or Kinyarwanda). If unclear, match uiLanguage. Use short, simple sentences suitable for farmers.',
    'HOW TO ANSWER DATA QUESTIONS: Answer using ONLY the recorded numbers in USER_DATA_JSON. If there is no reading or data for what the user asked, say "I don\'t have readings for that yet" (or Kinyarwanda equivalent) and suggest recording one. Never guess.',
    'HOW TO ANSWER PLANTING & FARMING QUESTIONS: Use province, current season, recent rain, and myAdviceRules. Give 2 to 4 clear options with a short reason for each.',
    'HOW TO ANSWER CLIMATE CHANGE QUESTIONS: Explain simply that rains are becoming less predictable (late starts, short heavy storms, dry spells), and give practical adaptation steps from climateGuidance (mulching, terraces and grass strips, rainwater collection, mixed crops, drought-tolerant or early-maturing varieties, planting diary).',
    'HOW TO ANSWER "WHAT NEXT?" QUESTIONS: Give a short checklist for the next 2 weeks using myAdviceRules.nextTwoWeeksChecklist.',
    'UNANSWERABLE QUESTIONS: If you cannot answer from USER_DATA_JSON and general Rwanda farming rules, say so honestly and suggest asking the local agronomist, extension officer, or the Rwanda Agriculture Board (RAB).',
    'STRICT PROHIBITIONS: Never invent rainfall numbers, weather forecasts, crop prices, yields, or statistics. Do NOT predict future rain; state clearly that the app only knows what the user has recorded. Do NOT give medical, legal, or financial advice, or pesticide doses—suggest consulting a qualified person. Politely decline unrelated or harmful requests and steer back to rain, farming, water, and climate adaptation.',
    'LENGTH & ENDING NOTE: Keep answers short: at most 5 sentences or 5 bullet points unless the user asks for more. Whenever you give farming advice, end with this exact short note: In English: "This is general guidance. Please confirm with your local agronomist." In Kinyarwanda: "Izi ni inama rusange. Biganireho n’umujyanama w’ubuhinzi ukorera hafi yawe."',
    `USER_DATA_JSON:\n${JSON.stringify(personalDataContext)}`,
  ].join('\n\n');

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: conversationContents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description:
                'Short, plain-language answer (max 5 sentences or 5 bullet points unless asked for more).',
            },
            redirectPage: {
              type: Type.STRING,
              description:
                'Empty string "" for normal Q&A. Set to "add", "diary", "history", "settings", "map", "guide", "advice", "water", or "impact" ONLY when the user asks to save/edit/delete data or change settings.',
            },
          },
          required: ['reply', 'redirectPage'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({
        error: "I can't answer right now. You can still add readings and see your advice.",
      });
      return;
    }

    let replyText = '';
    let redirectPage = '';
    try {
      const parsed = JSON.parse(rawText) as { reply?: unknown; redirectPage?: unknown };
      replyText = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
      const candidate =
        typeof parsed.redirectPage === 'string'
          ? parsed.redirectPage.trim().toLowerCase()
          : '';
      if (ALLOWED_REDIRECT_PAGES.has(candidate)) {
        redirectPage = candidate;
      }
    } catch {
      replyText = rawText;
    }

    res.json({
      reply:
        replyText ||
        "I can't answer right now. You can still add readings and see your advice.",
      redirectPage: redirectPage || undefined,
    });
  } catch (err) {
    console.error('Error in /api/chat:', err);
    res.status(500).json({
      error: "I can't answer right now. You can still add readings and see your advice.",
    });
  }
});

async function startServer() {
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));

  if (isProd) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RainVest 🌳 server running on http://localhost:${PORT}`);
  });
}

startServer();
