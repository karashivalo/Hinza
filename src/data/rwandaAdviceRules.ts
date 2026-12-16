/**
 * EDITABLE FARMING ADVICE RULES FOR RWANDA
 * ----------------------------------------
 * This file holds all crop recommendations, seasonal windows, rainfall
 * thresholds, and climate adaptation guidance used by the "My Advice" page.
 *
 * Agronomists, teachers, or developers can edit this file directly to update
 * crop suggestions, planting windows, or typical monthly rainfall references.
 * Set any `typicalMonthlyMm` entry to `null` if no verified reference exists;
 * the app will show "No comparison data yet" instead of inventing numbers.
 */

import type { RwandaProvince } from './rwandaLocations';

export type RwandaSeasonId = 'A' | 'B' | 'C';

export interface SeasonDefinition {
  id: RwandaSeasonId;
  label: string;
  monthsLabel: string;
  summary: string;
}

export interface CropSuggestionRule {
  crop: string;
  reason: string;
  plantingWindow: string;
  droughtTolerant: boolean;
  waterloggingSensitive: boolean;
}

export interface RainStatusRule {
  status: 'no_data' | 'low' | 'balanced' | 'heavy';
  headline: string;
  plantingNote: string;
  nextTwoWeeks: string[];
  nextSeason: string[];
}

export interface PersonalAdvicePlan {
  province: RwandaProvince;
  district: string;
  userCrop: string;
  season: SeasonDefinition;
  rainStatus: RainStatusRule;
  suggestedCrops: CropSuggestionRule[];
  userCropNote: string | null;
  monthRainMm: number;
  monthReadingCount: number;
  typicalMonthlyMm: number | null;
  comparisonSummary: string;
  climateExplanation: string;
  adaptationActions: Array<{ title: string; detail: string }>;
  nextTwoWeeksChecklist: string[];
  nextSeasonChecklist: string[];
  agronomistReminder: string;
  disclaimer: string;
}

/**
 * Rwandan agricultural seasons:
 * - Season A: September to January (first main rainy season)
 * - Season B: February to June (second main rainy season)
 * - Season C: July to August (dry season; marshlands & valley bottoms)
 */
export const RWANDA_SEASONS: Record<RwandaSeasonId, SeasonDefinition> = {
  A: {
    id: 'A',
    label: 'Season A',
    monthsLabel: 'September – January',
    summary: 'Main rainy season across Rwanda.',
  },
  B: {
    id: 'B',
    label: 'Season B',
    monthsLabel: 'February – June',
    summary: 'Second rainy season before the June–August dry spell.',
  },
  C: {
    id: 'C',
    label: 'Season C',
    monthsLabel: 'July – August',
    summary: 'Dry season suited for marshlands, valley bottoms, and watered plots.',
  },
};

export function getCurrentRwandaSeason(date = new Date()): SeasonDefinition {
  const month = date.getMonth() + 1; // 1 = Jan ... 12 = Dec
  if (month >= 9 || month === 1) {
    return RWANDA_SEASONS.A;
  }
  if (month >= 2 && month <= 6) {
    return RWANDA_SEASONS.B;
  }
  return RWANDA_SEASONS.C;
}

/**
 * Editable typical monthly rainfall (mm) by province and season.
 * Set a value to `null` when you do not want to show a comparison number.
 */
export const PROVINCE_TYPICAL_MONTHLY_MM: Record<
  RwandaProvince,
  Record<RwandaSeasonId, number | null>
> = {
  'Kigali City': { A: 105, B: 100, C: 20 },
  Northern: { A: 135, B: 130, C: 30 },
  Southern: { A: 120, B: 115, C: 25 },
  Eastern: { A: 90, B: 85, C: 15 },
  Western: { A: 145, B: 140, C: 35 },
};

/**
 * Editable crop suggestions by province and season (3 to 5 crops each).
 */
export const PROVINCE_CROP_RULES: Record<
  RwandaProvince,
  Record<RwandaSeasonId, CropSuggestionRule[]>
> = {
  'Kigali City': {
    A: [
      {
        crop: 'Bush & Climbing Beans',
        reason: 'Grows fast in warm mid-altitude soils and improves soil nitrogen.',
        plantingWindow: 'Mid-September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Maize',
        reason: 'Matches steady Season A rain in Kigali valleys and slopes.',
        plantingWindow: 'September to early October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Leafy Greens (Amaranth & Cabbage)',
        reason: 'Quick harvest for home food and local markets.',
        plantingWindow: 'September to November',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sweet Potatoes',
        reason: 'Handles short dry spells better than shallow vegetables.',
        plantingWindow: 'October to November',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
    ],
    B: [
      {
        crop: 'Early-Maturing Beans',
        reason: 'Finishes before the June dry season begins.',
        plantingWindow: 'Late February to March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sorghum',
        reason: 'Handles lighter late-season rains well.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Tomatoes & Onions',
        reason: 'Easy to harvest cleanly as rains ease in May.',
        plantingWindow: 'March to April',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Cassava',
        reason: 'Stores well in the ground through dry months.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
    ],
    C: [
      {
        crop: 'Valley Vegetables (Kale, Spinach, Amaranth)',
        reason: 'Thrives in moist marshland edges with light watering.',
        plantingWindow: 'July to August',
        droughtTolerant: false,
        waterloggingSensitive: false,
      },
      {
        crop: 'Sweet Potatoes (Marshland Ridges)',
        reason: 'Uses leftover valley soil moisture well.',
        plantingWindow: 'July',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Onions & Garlic',
        reason: 'Dry air reduces leaf diseases when watered at the root.',
        plantingWindow: 'July to early August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
    ],
  },
  Northern: {
    A: [
      {
        crop: 'Irish Potatoes',
        reason: 'Cool highland weather and volcanic or hillside soils suit tubers.',
        plantingWindow: 'September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Climbing Beans',
        reason: 'Produces high yields on stakes in cool highland zones.',
        plantingWindow: 'September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Maize',
        reason: 'Needs the full length of Season A rains in cool hills.',
        plantingWindow: 'September',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Cabbage & Carrots',
        reason: 'Cool temperatures keep leaves crisp and roots sweet.',
        plantingWindow: 'September to November',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
    ],
    B: [
      {
        crop: 'Irish Potatoes',
        reason: 'Well suited to Season B hillside moisture when ridges drain well.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Wheat & Barley',
        reason: 'Cool highland temperatures support grain filling.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Climbing Beans',
        reason: 'Mixes well in rotation after potatoes.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Peas',
        reason: 'Cool-season legume that adds nitrogen back to soil.',
        plantingWindow: 'March to April',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
    ],
    C: [
      {
        crop: 'Marshland Irish Potatoes',
        reason: 'Grows in drained valley bottoms during the dry season.',
        plantingWindow: 'July',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Carrots & Beetroot',
        reason: 'Cool dry weather keeps roots firm with moderate watering.',
        plantingWindow: 'July to early August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Leafy Greens & Cabbage',
        reason: 'Fast cycle in watered kitchen gardens.',
        plantingWindow: 'July to August',
        droughtTolerant: false,
        waterloggingSensitive: false,
      },
    ],
  },
  Southern: {
    A: [
      {
        crop: 'Climbing & Bush Beans',
        reason: 'Reliable staple suited to Southern Province hillsides.',
        plantingWindow: 'Mid-September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Maize',
        reason: 'Uses early Season A rain well when planted on time.',
        plantingWindow: 'September to early October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Soybeans',
        reason: 'Handles moderate rainfall and enriches tired soils.',
        plantingWindow: 'September to October',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sweet Potatoes',
        reason: 'Resilient root crop that covers soil against heavy rain.',
        plantingWindow: 'October to November',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
    ],
    B: [
      {
        crop: 'Sorghum',
        reason: 'Traditional Season B grain that tolerates dry spells.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Early-Maturing Beans',
        reason: 'Matures quickly before June rains stop.',
        plantingWindow: 'February to mid-March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Cassava',
        reason: 'Drought-hardy crop for warm lower slopes.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Marshland Rice (Lowlands)',
        reason: 'Suited to irrigated valley schemes in Huye, Gisagara, and Nyanza.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: false,
      },
    ],
    C: [
      {
        crop: 'Sweet Potatoes (Valley Bottoms)',
        reason: 'Makes good use of residual valley moisture.',
        plantingWindow: 'July',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Vegetables (Tomatoes, Eggplant, Greens)',
        reason: 'Dry air lowers blight risk when watered at the base.',
        plantingWindow: 'July to August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Early Beans (Irrigated Plots)',
        reason: 'Quick 70–85 day harvest where water is available.',
        plantingWindow: 'July',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
    ],
  },
  Eastern: {
    A: [
      {
        crop: 'Drought-Tolerant Maize',
        reason: 'Early-maturing varieties fit Eastern Province rain patterns.',
        plantingWindow: 'Mid-September to October',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Bush Beans',
        reason: 'Fast maturity reduces risk if rains end early.',
        plantingWindow: 'Mid-September to October',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Groundnuts',
        reason: 'Loves warm soils and light-to-moderate rain.',
        plantingWindow: 'September to October',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Cassava',
        reason: 'Strong backup crop if dry spells arrive mid-season.',
        plantingWindow: 'September to November',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
    ],
    B: [
      {
        crop: 'Sorghum',
        reason: 'Very reliable in warm, drier Eastern plains.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Cowpeas & Bush Beans',
        reason: 'Cowpeas survive heat and low rainfall well.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sunflower & Soybeans',
        reason: 'Good oilseed options for warm Eastern soils.',
        plantingWindow: 'February to March',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sweet Potatoes',
        reason: 'Protects soil from sun and gives steady food supply.',
        plantingWindow: 'March to April',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
    ],
    C: [
      {
        crop: 'Drip or Bucket-Watered Vegetables',
        reason: 'Onions, tomatoes, and greens thrive with targeted watering.',
        plantingWindow: 'July to August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sweet Potatoes (Lowland / Irrigated)',
        reason: 'Maintains ground cover during dry winds.',
        plantingWindow: 'July',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Watermelon (Irrigated Warm Plots)',
        reason: 'Warm sunny days produce sweet fruit if watered.',
        plantingWindow: 'July to early August',
        droughtTolerant: true,
        waterloggingSensitive: true,
      },
    ],
  },
  Western: {
    A: [
      {
        crop: 'Climbing Beans',
        reason: 'High rainfall and slopes suit staked climbing beans.',
        plantingWindow: 'September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Irish Potatoes (Highlands)',
        reason: 'Cool upper hills like Nyabihu and Rutsiro favour potatoes.',
        plantingWindow: 'September to October',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Maize',
        reason: 'Steady rain supports full cob development.',
        plantingWindow: 'September',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Taro (Colocasia) & Bananas',
        reason: 'Tolerates heavier moisture along terraces and valleys.',
        plantingWindow: 'September to November',
        droughtTolerant: false,
        waterloggingSensitive: false,
      },
    ],
    B: [
      {
        crop: 'Climbing Beans',
        reason: 'Strong yield across Western hills in Season B.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Cassava & Sweet Potatoes (Lake Belt)',
        reason: 'Ideal for warmer shores near Lake Kivu.',
        plantingWindow: 'February to April',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Marshland Rice (Rusizi)',
        reason: 'Warm valley moisture supports rice paddies.',
        plantingWindow: 'February to March',
        droughtTolerant: false,
        waterloggingSensitive: false,
      },
      {
        crop: 'Maize',
        reason: 'Plant early on ridges so excess water drains away.',
        plantingWindow: 'February',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
    ],
    C: [
      {
        crop: 'Vegetables (Cabbage, Onions, Greens)',
        reason: 'Gentle lake-belt humidity helps dry-season gardens.',
        plantingWindow: 'July to August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
      {
        crop: 'Sweet Potatoes (Valley Edges)',
        reason: 'Uses residual soil moisture along streams.',
        plantingWindow: 'July',
        droughtTolerant: true,
        waterloggingSensitive: false,
      },
      {
        crop: 'Peas & Irish Potatoes (Highland Valleys)',
        reason: 'Cool air keeps highland valley plots productive.',
        plantingWindow: 'July to early August',
        droughtTolerant: false,
        waterloggingSensitive: true,
      },
    ],
  },
};

export const CLIMATE_CHANGE_GUIDANCE = {
  explanation:
    'Rains across Rwanda are becoming less predictable. Seasons can start late, pause with dry spells, or drop heavy rain in short storms that wash away topsoil.',
  actions: [
    {
      title: 'Mulching',
      detail: 'Cover bare soil with dry grass or crop stalks to keep moisture in and cool the roots.',
    },
    {
      title: 'Terraces and grass strips',
      detail: 'Build terraces and plant Napier or vetiver grass strips to hold soil during heavy storms.',
    },
    {
      title: 'Planting on contours',
      detail: 'Make rows across the slope, never up and down, so rainwater soaks in slowly.',
    },
    {
      title: 'Collecting rainwater',
      detail: 'Capture roof runoff in tanks or dig small farm water pits for dry-spell watering.',
    },
    {
      title: 'Mixing crops',
      detail: 'Grow beans alongside maize, cassava, or bananas so one crop still succeeds if weather shifts.',
    },
    {
      title: 'Drought-tolerant or early-maturing seeds',
      detail: 'Choose fast-finishing or dry-spell-hardy varieties recommended for your district.',
    },
    {
      title: 'Keeping a planting diary',
      detail: 'Write down your rain readings, planting dates, and harvest results to spot what works best.',
    },
  ],
};

export const ADVICE_DISCLAIMER =
  'This is general guidance based on your readings. Confirm with your local agronomist or the Rwanda Agriculture Board.';

export const AGRONOMIST_REMINDER =
  'Talk to your local sector agronomist or extension officer before buying seeds or changing your planting plan.';

export interface AdviceInputSummary {
  province: RwandaProvince;
  district: string;
  userCrop: string;
  recent7dMm: number;
  recent14dMm: number;
  monthRainMm: number;
  monthReadingCount: number;
  maxSingle14dMm: number;
  totalReadingsCount: number;
}

/**
 * Pure deterministic rule engine that builds the 4-section PersonalAdvicePlan
 * from the editable data above and the user's own rainfall readings.
 */
export function buildRuleBasedAdvice(
  input: AdviceInputSummary,
  now = new Date()
): PersonalAdvicePlan {
  const season = getCurrentRwandaSeason(now);
  const baseCrops = PROVINCE_CROP_RULES[input.province][season.id];
  const typicalMonthlyMm = PROVINCE_TYPICAL_MONTHLY_MM[input.province][season.id];

  // Determine rainfall condition from user's personal readings
  let rainStatus: RainStatusRule;

  if (input.totalReadingsCount === 0) {
    rainStatus = {
      status: 'no_data',
      headline: 'No rain readings recorded yet.',
      plantingNote:
        'Start recording daily rain in mm to tailor your planting timing and drainage advice.',
      nextTwoWeeks: [
        'Measure your rain gauge each morning at the same time and save it here.',
        'Check your soil moisture by hand before sowing seeds.',
      ],
      nextSeason: [
        'Keep recording daily so you have a full month of local data before next season.',
        'Prepare mulch and clear field trenches before heavy storms arrive.',
      ],
    };
  } else if (input.maxSingle14dMm >= 35 || input.recent7dMm >= 80) {
    rainStatus = {
      status: 'heavy',
      headline: 'Recent rain has been heavy.',
      plantingNote:
        'Watch out for waterlogging and soil wash. Build raised beds or clear drainage trenches before planting.',
      nextTwoWeeks: [
        'Clear water channels and contour trenches so standing water drains off your plot.',
        'Wait for puddles to clear before sowing seeds that rot in wet soil.',
        'Check terraces and grass strips for any storm damage.',
      ],
      nextSeason: [
        'Strengthen contour bunds and grass strips to protect topsoil from heavy storms.',
        'Collect roof or runoff water safely into a lined pit or tank.',
      ],
    };
  } else if (input.recent14dMm < 20 || input.recent7dMm < 8) {
    rainStatus = {
      status: 'low',
      headline: 'Recent rain has been low.',
      plantingNote:
        'Soil may be too dry for tender seeds. Delay planting water-hungry crops or choose drought-tolerant crops and use mulch.',
      nextTwoWeeks: [
        'Recent rain is low, so prepare and spread dry grass mulch to save soil moisture.',
        'Wait for two or three steady rainy days before sowing sensitive seeds.',
        'Keep recording daily to see if steady rain arrives.',
      ],
      nextSeason: [
        'Include drought-tolerant or early-maturing varieties in your seed plan.',
        'Plan small water-harvesting pits or roof tanks for dry spells.',
      ],
    };
  } else {
    rainStatus = {
      status: 'balanced',
      headline: 'Recent rain is steady and helpful for crops.',
      plantingNote:
        'Soil moisture is favourable for seasonal planting. Keep watching for sudden dry gaps or heavy storms.',
      nextTwoWeeks: [
        'Sow suited seasonal crops while soil moisture is steady, and add light mulch around young plants.',
        'Keep recording daily to improve your advice and track any dry gaps.',
      ],
      nextSeason: [
        'Review your planting diary and rain totals before choosing next season seeds.',
        'Maintain contour lines and compost to keep soil healthy.',
      ],
    };
  }

  // Reorder or filter crops gently so drought-tolerant crops appear first when rain is low
  let suggestedCrops = [...baseCrops];
  if (rainStatus.status === 'low') {
    suggestedCrops.sort((a, b) => Number(b.droughtTolerant) - Number(a.droughtTolerant));
  } else if (rainStatus.status === 'heavy') {
    suggestedCrops.sort(
      (a, b) => Number(a.waterloggingSensitive) - Number(b.waterloggingSensitive)
    );
  }
  suggestedCrops = suggestedCrops.slice(0, 5);

  // Personalized note for the user's own crop if provided
  let userCropNote: string | null = null;
  const trimmedCrop = input.userCrop.trim();
  if (trimmedCrop) {
    if (rainStatus.status === 'heavy') {
      userCropNote = `For your ${trimmedCrop}: check drainage around roots and avoid standing water after storms.`;
    } else if (rainStatus.status === 'low') {
      userCropNote = `For your ${trimmedCrop}: spread mulch around the base to hold moisture and delay new sowing until steady rain returns.`;
    } else if (rainStatus.status === 'balanced') {
      userCropNote = `For your ${trimmedCrop}: current moisture supports healthy growth; keep weeding early and watching daily rain.`;
    } else {
      userCropNote = `You listed ${trimmedCrop} as your crop. Log a few rain readings to get timing advice for it.`;
    }
  }

  // Section 2 comparison summary — never invent numbers when missing
  let comparisonSummary: string;
  if (typicalMonthlyMm === null || input.monthReadingCount === 0) {
    comparisonSummary = 'No comparison data yet';
  } else {
    const diff = input.monthRainMm - typicalMonthlyMm;
    if (Math.abs(diff) <= typicalMonthlyMm * 0.15) {
      comparisonSummary = `Your rain this month (${input.monthRainMm.toFixed(1)} mm) is close to a typical ${season.label} month in ${input.province} Province (~${typicalMonthlyMm} mm).`;
    } else if (diff < 0) {
      comparisonSummary = `Your rain this month (${input.monthRainMm.toFixed(1)} mm) is lower than a typical ${season.label} month in ${input.province} Province (~${typicalMonthlyMm} mm).`;
    } else {
      comparisonSummary = `Your rain this month (${input.monthRainMm.toFixed(1)} mm) is higher than a typical ${season.label} month in ${input.province} Province (~${typicalMonthlyMm} mm).`;
    }
  }

  return {
    province: input.province,
    district: input.district,
    userCrop: trimmedCrop,
    season,
    rainStatus,
    suggestedCrops,
    userCropNote,
    monthRainMm: input.monthRainMm,
    monthReadingCount: input.monthReadingCount,
    typicalMonthlyMm,
    comparisonSummary,
    climateExplanation: CLIMATE_CHANGE_GUIDANCE.explanation,
    adaptationActions: CLIMATE_CHANGE_GUIDANCE.actions,
    nextTwoWeeksChecklist: rainStatus.nextTwoWeeks,
    nextSeasonChecklist: rainStatus.nextSeason,
    agronomistReminder: AGRONOMIST_REMINDER,
    disclaimer: ADVICE_DISCLAIMER,
  };
}
