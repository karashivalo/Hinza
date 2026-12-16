import type {
  DiaryEntry,
  DiaryEntryType,
  ImvuraChatMessage,
  PersonalAlert,
  PersonalProfile,
  PersonalReading,
} from '../types';
import { findDistrictLocation } from '../data/rwandaLocations';

/**
 * Private browser-local storage for the farmer's own rain readings, profile,
 * farm diary, and Imvura Helper conversation history.
 * Nothing is sent to a shared database or visible to other users.
 */
const READINGS_KEY = 'rainmap_personal_readings_v1';
const PROFILE_KEY = 'rainmap_personal_profile_v1';
const ADVICE_CACHE_KEY = 'rainmap_personal_advice_cache_v1';
const DIARY_KEY = 'rainmap_personal_diary_v1';
const CHAT_KEY = 'rainmap_imvura_ai_chat_v1';
const LEGACY_CHAT_KEY = 'rainmap_imvura_chat_v1';
const DATA_OWNER_KEY = 'rainmap_personal_data_owner_uid_v1';

const DEFAULT_PROFILE: PersonalProfile = {
  province: 'Kigali City',
  district: 'Nyarugenge',
  crop: '',
  phoneNumber: '',
  shareEmailPublicly: false,
  contactConsent: false,
};

export function prepareLocalPersonalDataForUser(userId: string): {
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries: DiaryEntry[];
  chatMessages: ImvuraChatMessage[];
} {
  const previousOwner = localStorage.getItem(DATA_OWNER_KEY);
  if (previousOwner && previousOwner !== userId) {
    [
      READINGS_KEY,
      PROFILE_KEY,
      ADVICE_CACHE_KEY,
      DIARY_KEY,
      CHAT_KEY,
      LEGACY_CHAT_KEY,
    ].forEach((key) => localStorage.removeItem(key));
  }
  localStorage.setItem(DATA_OWNER_KEY, userId);
  return {
    profile: loadPersonalProfile(),
    readings: loadPersonalReadings(),
    diaryEntries: loadDiaryEntries(),
    chatMessages: loadChatHistory(),
  };
}

export function cachePersonalDataForUser(
  userId: string,
  data: {
    profile: PersonalProfile;
    readings: PersonalReading[];
    diaryEntries: DiaryEntry[];
    chatMessages: ImvuraChatMessage[];
  }
): void {
  if (localStorage.getItem(DATA_OWNER_KEY) !== userId) {
    throw new Error('Local data owner changed before the cloud data was cached.');
  }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(data.profile));
  localStorage.setItem(READINGS_KEY, JSON.stringify(data.readings));
  localStorage.setItem(DIARY_KEY, JSON.stringify(data.diaryEntries));
  localStorage.setItem(CHAT_KEY, JSON.stringify(data.chatMessages.slice(-40)));
}

export function loadPersonalProfile(): PersonalProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PersonalProfile>;
    if (parsed.province && parsed.district) {
      const valid = findDistrictLocation(parsed.province, parsed.district);
      if (valid) {
        return {
          province: valid.province,
          district: valid.name,
          crop: typeof parsed.crop === 'string' ? parsed.crop : '',
          phoneNumber:
            typeof parsed.phoneNumber === 'string'
              ? parsed.phoneNumber.slice(0, 40)
              : '',
          shareEmailPublicly: parsed.shareEmailPublicly === true,
          contactConsent: parsed.contactConsent === true,
        };
      }
    }
    return DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function savePersonalProfile(profile: PersonalProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPersonalReadings(): PersonalReading[] {
  try {
    const raw = localStorage.getItem(READINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PersonalReading =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.province === 'string' &&
          typeof item.district === 'string' &&
          typeof item.rainfall_mm === 'number' &&
          typeof item.recorded_at === 'string'
      )
      .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  } catch {
    return [];
  }
}

export function addPersonalReadingWithResult(
  input: Omit<PersonalReading, 'id' | 'created_at'>
): { updated: PersonalReading[]; created: PersonalReading } {
  const existing = loadPersonalReadings();
  const created: PersonalReading = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    created_at: new Date().toISOString(),
  };
  const updated = [...existing, created].sort((a, b) =>
    a.recorded_at.localeCompare(b.recorded_at)
  );
  localStorage.setItem(READINGS_KEY, JSON.stringify(updated));
  const profile = loadPersonalProfile();
  savePersonalProfile({
    ...profile,
    province: input.province,
    district: input.district,
    crop: input.crop || profile.crop,
  });
  return { updated, created };
}

export function addPersonalReading(
  input: Omit<PersonalReading, 'id' | 'created_at'>
): PersonalReading[] {
  return addPersonalReadingWithResult(input).updated;
}

export function deletePersonalReading(id: string): PersonalReading[] {
  const existing = loadPersonalReadings();
  const updated = existing.filter((r) => r.id !== id);
  localStorage.setItem(READINGS_KEY, JSON.stringify(updated));
  return updated;
}

export function loadDiaryEntries(): DiaryEntry[] {
  try {
    const raw = localStorage.getItem(DIARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DiaryEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.crop === 'string' &&
          typeof item.date === 'string' &&
          (item.entry_type === 'planting' ||
            item.entry_type === 'harvest' ||
            item.entry_type === 'observation')
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

export function addDiaryEntry(input: {
  entry_type: DiaryEntryType;
  crop: string;
  date: string;
  notes?: string;
}): { updated: DiaryEntry[]; created: DiaryEntry } {
  const existing = loadDiaryEntries();
  const created: DiaryEntry = {
    id: `diary-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    entry_type: input.entry_type,
    crop: input.crop.trim(),
    date: input.date,
    notes: (input.notes ?? '').trim(),
    created_at: new Date().toISOString(),
  };
  const updated = [created, ...existing].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  try {
    localStorage.setItem(DIARY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return { updated, created };
}

export function deleteDiaryEntry(id: string): DiaryEntry[] {
  const existing = loadDiaryEntries();
  const updated = existing.filter((entry) => entry.id !== id);
  try {
    localStorage.setItem(DIARY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function loadChatHistory(): ImvuraChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ImvuraChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string'
      )
      .slice(-40);
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ImvuraChatMessage[]): void {
  try {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearChatHistory(): void {
  try {
    localStorage.removeItem(CHAT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function deleteAllPersonalData(): void {
  try {
    localStorage.removeItem(READINGS_KEY);
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(ADVICE_CACHE_KEY);
    localStorage.removeItem(DIARY_KEY);
    localStorage.removeItem(CHAT_KEY);
    localStorage.removeItem(LEGACY_CHAT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function restorePersonalData(
  profile: PersonalProfile,
  readings: PersonalReading[],
  diaryEntries?: DiaryEntry[]
): {
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries: DiaryEntry[];
} {
  const sorted = [...readings].sort((a, b) =>
    a.recorded_at.localeCompare(b.recorded_at)
  );
  savePersonalProfile(profile);
  try {
    localStorage.setItem(READINGS_KEY, JSON.stringify(sorted));
    if (Array.isArray(diaryEntries)) {
      const sortedDiary = [...diaryEntries].sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      localStorage.setItem(DIARY_KEY, JSON.stringify(sortedDiary));
      return { profile, readings: sorted, diaryEntries: sortedDiary };
    }
  } catch {
    // Ignore storage quota errors
  }
  return { profile, readings: sorted, diaryEntries: loadDiaryEntries() };
}

/**
 * Compute deterministic personal rainfall alerts strictly from the user's own readings.
 */
export function computePersonalAlerts(
  readings: PersonalReading[],
  now = new Date()
): PersonalAlert[] {
  const alerts: PersonalAlert[] = [];

  if (readings.length === 0) {
    alerts.push({
      id: 'no-readings',
      level: 'info',
      title: 'No rain readings recorded yet',
      detail: 'Log your gauge each morning so Imvura AI can watch dry spells and storms.',
    });
    return alerts;
  }

  const toDateStr = (daysAgo: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  };

  const cutoff7d = toDateStr(7);
  const cutoff14d = toDateStr(14);
  const recent7d = readings.filter((r) => r.recorded_at.slice(0, 10) >= cutoff7d);
  const recent14d = readings.filter((r) => r.recorded_at.slice(0, 10) >= cutoff14d);

  const weekTotal = recent7d.reduce((sum, r) => sum + r.rainfall_mm, 0);
  const twoWeekTotal = recent14d.reduce((sum, r) => sum + r.rainfall_mm, 0);
  const max7d = recent7d.reduce(
    (max, r) => (r.rainfall_mm > max ? r.rainfall_mm : max),
    0
  );

  if (max7d >= 35 || weekTotal >= 80) {
    alerts.push({
      id: 'heavy-rain',
      level: 'warning',
      title: 'Heavy rain & runoff alert',
      detail: `You recorded ${weekTotal.toFixed(1)} mm in the last 7 days (peak ${max7d.toFixed(1)} mm). Clear trenches and watch for waterlogging.`,
    });
  } else if (weekTotal < 8 || twoWeekTotal < 20) {
    alerts.push({
      id: 'dry-spell',
      level: 'warning',
      title: 'Low rain & watering alert',
      detail: `Only ${weekTotal.toFixed(1)} mm recorded in the last 7 days. Check soil moisture, spread mulch, and water sensitive seedlings.`,
    });
  } else {
    alerts.push({
      id: 'steady-rain',
      level: 'good',
      title: 'Steady crop moisture',
      detail: `You recorded ${weekTotal.toFixed(1)} mm over the last 7 days. Moisture is balanced for field crops.`,
    });
  }

  const latestDate = readings[readings.length - 1].recorded_at.slice(0, 10);
  if (latestDate < toDateStr(3)) {
    alerts.push({
      id: 'stale-log',
      level: 'info',
      title: 'Gauge check reminder',
      detail: `Your last saved reading was on ${latestDate}. Record today's gauge check to keep your alerts fresh.`,
    });
  }

  return alerts;
}
