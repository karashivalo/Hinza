import type { RwandaProvince } from './data/rwandaLocations';

export interface PersonalReading {
  id: string;
  province: RwandaProvince;
  district: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  rainfall_mm: number;
  recorded_at: string; // Local ISO string YYYY-MM-DDTHH:mm
  photo_data: string | null;
  crop: string;
  notes: string;
  created_at: string;
}

export interface CreatePersonalReadingPayload {
  province: RwandaProvince;
  district: string;
  address: string;
  latitude: number;
  longitude: number;
  rainfall_mm: number;
  recorded_at: string;
  photo_data?: string | null;
  crop?: string;
  notes?: string;
}

export interface CreatePersonalReadingResult {
  shared: boolean;
  shareError?: string;
}

export interface PersonalProfile {
  province: RwandaProvince;
  district: string;
  crop: string;
  phoneNumber?: string;
  shareEmailPublicly?: boolean;
  contactConsent?: boolean;
}

export type DiaryEntryType = 'planting' | 'harvest' | 'observation';

export interface DiaryEntry {
  id: string;
  entry_type: DiaryEntryType;
  crop: string;
  date: string; // YYYY-MM-DD
  notes: string;
  created_at: string;
}

export interface PersonalAlert {
  id: string;
  level: 'warning' | 'info' | 'good';
  title: string;
  detail: string;
}

export type AppPageId =
  | 'intro'
  | 'map'
  | 'add'
  | 'guide'
  | 'history'
  | 'advice'
  | 'water'
  | 'diary'
  | 'impact'
  | 'python'
  | 'download';

export type RedirectablePageId = AppPageId | 'settings';

export interface ImvuraChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  created_at: string;
  redirectPage?: RedirectablePageId;
  isError?: boolean;
}

export type RainLevelKey = 'dry' | 'light' | 'moderate' | 'heavy' | 'very_heavy';

export type RainCategory = {
  key: RainLevelKey;
  label: string;
  color: string;
  textClass: string;
  badgeBgClass: string;
  description: string;
};

/**
 * Classify rainfall in mm using the farm-friendly blue-to-purple scale:
 * - Dry (0 mm): neutral slate
 * - Light (0.1 to 5 mm): light blue
 * - Moderate (5 to 25 mm): medium blue
 * - Heavy (25 to 50 mm): dark blue
 * - Very heavy (over 50 mm): purple
 */
export function classifyRainfall(mm: number): RainCategory {
  if (mm <= 0.09) {
    return {
      key: 'dry',
      label: 'Dry',
      color: '#64748B',
      textClass: 'text-slate-700 dark:text-slate-300 sunlight:text-black',
      badgeBgClass: 'bg-slate-100 dark:bg-slate-800 sunlight:bg-slate-200',
      description: 'No measurable rain (0 mm)',
    };
  }
  if (mm <= 5) {
    return {
      key: 'light',
      label: 'Light',
      color: '#38BDF8',
      textClass: 'text-sky-800 dark:text-sky-300 sunlight:text-black',
      badgeBgClass: 'bg-sky-100 dark:bg-sky-950 sunlight:bg-sky-200',
      description: 'Light shower (0.1–5 mm)',
    };
  }
  if (mm <= 25) {
    return {
      key: 'moderate',
      label: 'Moderate',
      color: '#1976D2',
      textClass: 'text-[#0B5C8E] dark:text-blue-300 sunlight:text-black',
      badgeBgClass: 'bg-blue-100 dark:bg-blue-950 sunlight:bg-blue-200',
      description: 'Good rain for crops (5–25 mm)',
    };
  }
  if (mm <= 50) {
    return {
      key: 'heavy',
      label: 'Heavy',
      color: '#083A63',
      textClass: 'text-[#083A63] dark:text-blue-200 sunlight:text-black',
      badgeBgClass: 'bg-indigo-100 dark:bg-indigo-950 sunlight:bg-indigo-200',
      description: 'Heavy rain (25–50 mm)',
    };
  }
  return {
    key: 'very_heavy',
    label: 'Very heavy',
    color: '#6D28D9',
    textClass: 'text-purple-800 dark:text-purple-300 sunlight:text-black',
    badgeBgClass: 'bg-purple-100 dark:bg-purple-950 sunlight:bg-purple-200',
    description: 'Watch runoff & erosion (50+ mm)',
  };
}
