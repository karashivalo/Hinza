import { findDistrictLocation } from '../data/rwandaLocations';
import type { DiaryEntry, PersonalProfile, PersonalReading } from '../types';

export const DRIVE_BACKUP_FILENAME = 'hyperlocal-rain-map-backup.json';
const DRIVE_APP_KEY = 'app';
const DRIVE_APP_VALUE = 'hyperlocal-rain-map';

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: string;
  webViewLink?: string;
}

export interface RainMapBackupPayload {
  version: 1;
  exportedAt: string;
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries?: DiaryEntry[];
}

export class DriveAuthError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export function sanitizeDriveWebLink(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

async function handleDriveResponse(res: Response): Promise<Response> {
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    let message = `Google Drive request failed (${res.status}).`;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // Ignore parse errors
    }
    throw new Error(message);
  }
  return res;
}

export async function listRainMapDriveFiles(
  accessToken: string
): Promise<DriveFileSummary[]> {
  const query = encodeURIComponent(
    `trashed = false and (appProperties has { key='${DRIVE_APP_KEY}' and value='${DRIVE_APP_VALUE}' } or name = '${DRIVE_BACKUP_FILENAME}')`
  );
  const fields = encodeURIComponent(
    'files(id,name,mimeType,modifiedTime,size,webViewLink)'
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=20`;

  const res = await handleDriveResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function findExistingBackupFile(
  accessToken: string
): Promise<DriveFileSummary | null> {
  const query = encodeURIComponent(
    `trashed = false and name = '${DRIVE_BACKUP_FILENAME}'`
  );
  const fields = encodeURIComponent(
    'files(id,name,mimeType,modifiedTime,size,webViewLink)'
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=5`;

  const res = await handleDriveResponse(
    await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return data.files?.[0] ?? null;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  contentType: string,
  content: string
): { body: Blob; boundary: string } {
  const boundary = `rainmap_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const delimiter = `--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const body = new Blob(
    [
      delimiter,
      'Content-Type: application/json; charset=UTF-8\r\n\r\n',
      JSON.stringify(metadata),
      `\r\n${delimiter}`,
      `Content-Type: ${contentType}\r\n\r\n`,
      content,
      closeDelimiter,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  return { body, boundary };
}

export async function createBackupFile(
  accessToken: string,
  profile: PersonalProfile,
  readings: PersonalReading[],
  diaryEntries: DiaryEntry[] = []
): Promise<DriveFileSummary> {
  const payload: RainMapBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    readings,
    diaryEntries,
  };

  const metadata = {
    name: DRIVE_BACKUP_FILENAME,
    mimeType: 'application/json',
    description: 'Private rainfall gauge readings backup from Hyperlocal Rain Map',
    appProperties: {
      [DRIVE_APP_KEY]: DRIVE_APP_VALUE,
      kind: 'backup-json',
    },
  };

  const { body, boundary } = buildMultipartBody(
    metadata,
    'application/json',
    JSON.stringify(payload, null, 2)
  );

  const fields = encodeURIComponent('id,name,mimeType,modifiedTime,size,webViewLink');
  const res = await handleDriveResponse(
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    )
  );

  return (await res.json()) as DriveFileSummary;
}

export async function overwriteBackupFile(
  accessToken: string,
  fileId: string,
  profile: PersonalProfile,
  readings: PersonalReading[],
  diaryEntries: DiaryEntry[] = []
): Promise<DriveFileSummary> {
  const payload: RainMapBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    readings,
    diaryEntries,
  };

  const fields = encodeURIComponent('id,name,mimeType,modifiedTime,size,webViewLink');
  const res = await handleDriveResponse(
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${fields}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(payload, null, 2),
      }
    )
  );

  return (await res.json()) as DriveFileSummary;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection when opened in Google Sheets/Excel
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportCsvToDrive(
  accessToken: string,
  readings: PersonalReading[]
): Promise<DriveFileSummary> {
  const today = new Date().toISOString().slice(0, 10);
  const fileName = `rain-logbook-${today}.csv`;

  const header = [
    'Recorded At',
    'Province',
    'District',
    'Rainfall (mm)',
    'Crop',
    'Notes',
  ].map(escapeCsvCell);

  const rows = readings.map((r) =>
    [
      r.recorded_at.replace('T', ' '),
      r.province,
      r.district,
      r.rainfall_mm.toFixed(1),
      r.crop || '',
      r.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = [header.join(','), ...rows].join('\r\n');

  const metadata = {
    name: fileName,
    mimeType: 'text/csv',
    description: 'Personal rainfall logbook exported from Hyperlocal Rain Map',
    appProperties: {
      [DRIVE_APP_KEY]: DRIVE_APP_VALUE,
      kind: 'export-csv',
    },
  };

  const { body, boundary } = buildMultipartBody(metadata, 'text/csv', csvContent);
  const fields = encodeURIComponent('id,name,mimeType,modifiedTime,size,webViewLink');

  const res = await handleDriveResponse(
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    )
  );

  return (await res.json()) as DriveFileSummary;
}

export async function downloadAndValidateBackup(
  accessToken: string,
  fileId: string
): Promise<{
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries?: DiaryEntry[];
}> {
  const res = await handleDriveResponse(
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    )
  );

  const raw = (await res.json()) as Partial<RainMapBackupPayload>;
  if (!raw || !Array.isArray(raw.readings) || !raw.profile) {
    throw new Error('This file is not a valid Hyperlocal Rain Map backup.');
  }

  const validProfileLoc = findDistrictLocation(
    String(raw.profile.province ?? ''),
    String(raw.profile.district ?? '')
  );

  const profile: PersonalProfile = validProfileLoc
    ? {
        province: validProfileLoc.province,
        district: validProfileLoc.name,
        crop: typeof raw.profile.crop === 'string' ? raw.profile.crop.slice(0, 120) : '',
      }
    : {
        province: 'Kigali City',
        district: 'Nyarugenge',
        crop: '',
      };

  const readings: PersonalReading[] = [];
  for (const item of raw.readings) {
    if (!item || typeof item !== 'object') continue;
    const loc = findDistrictLocation(
      String(item.province ?? ''),
      String(item.district ?? '')
    );
    const mm = Number(item.rainfall_mm);
    if (
      !loc ||
      typeof item.id !== 'string' ||
      typeof item.recorded_at !== 'string' ||
      !Number.isFinite(mm) ||
      mm < 0 ||
      mm > 500
    ) {
      continue;
    }
    const photoData =
      typeof item.photo_data === 'string' &&
      item.photo_data.startsWith('data:image/')
        ? item.photo_data
        : null;

    readings.push({
      id: item.id.slice(0, 64),
      province: loc.province,
      district: loc.name,
      rainfall_mm: Math.round(mm * 10) / 10,
      recorded_at: item.recorded_at.slice(0, 32),
      photo_data: photoData,
      crop: typeof item.crop === 'string' ? item.crop.slice(0, 120) : '',
      notes: typeof item.notes === 'string' ? item.notes.slice(0, 300) : '',
      created_at:
        typeof item.created_at === 'string'
          ? item.created_at.slice(0, 40)
          : new Date().toISOString(),
    });
  }

  readings.sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));

  let diaryEntries: DiaryEntry[] | undefined;
  if (Array.isArray(raw.diaryEntries)) {
    diaryEntries = [];
    for (const entry of raw.diaryEntries) {
      if (!entry || typeof entry !== 'object') continue;
      if (
        typeof entry.id !== 'string' ||
        typeof entry.crop !== 'string' ||
        typeof entry.date !== 'string' ||
        (entry.entry_type !== 'planting' &&
          entry.entry_type !== 'harvest' &&
          entry.entry_type !== 'observation')
      ) {
        continue;
      }
      diaryEntries.push({
        id: entry.id.slice(0, 64),
        entry_type: entry.entry_type,
        crop: entry.crop.slice(0, 120),
        date: entry.date.slice(0, 20),
        notes: typeof entry.notes === 'string' ? entry.notes.slice(0, 300) : '',
        created_at:
          typeof entry.created_at === 'string'
            ? entry.created_at.slice(0, 40)
            : new Date().toISOString(),
      });
    }
    diaryEntries.sort((a, b) => b.date.localeCompare(a.date));
  }

  return { profile, readings, diaryEntries };
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  await handleDriveResponse(
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    )
  );
}
