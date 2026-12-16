import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getBytes,
  getStorage,
  ref as storageRef,
  uploadString,
} from 'firebase/storage';
import { findDistrictLocation } from '../data/rwandaLocations';
import type {
  DiaryEntry,
  ImvuraChatMessage,
  PersonalProfile,
  PersonalReading,
} from '../types';
import { firestore } from './firebase';
import { firebaseApp } from './firebase';
import {
  isValidPhoneNumber,
  removeAllOwnerPublicReadings,
  publishSharedReading,
  removeSharedReading,
  syncOwnerPublicContacts,
} from './sharedReadings';

export interface PersonalCloudData {
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries: DiaryEntry[];
  chatMessages: ImvuraChatMessage[];
}

interface StoredReading extends Omit<PersonalReading, 'photo_data'> {
  photo_path: string | null;
}

const storage = getStorage(firebaseApp);
const MAX_CHAT_MESSAGES = 40;

function privateDoc(uid: string, collectionName: string, id: string) {
  return doc(
    firestore,
    'users',
    uid,
    'privateData',
    collectionName,
    'items',
    id
  );
}

function privateCollection(uid: string, collectionName: string) {
  return getDocs(
    collection(firestore, 'users', uid, 'privateData', collectionName, 'items')
  );
}

function bytesToDataUrl(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:image/jpeg;base64,${btoa(binary)}`;
}

function parseReading(
  id: string,
  raw: Record<string, unknown>
): StoredReading {
  const location = findDistrictLocation(
    String(raw.province ?? ''),
    String(raw.district ?? '')
  );
  if (
    !location ||
    typeof raw.rainfall_mm !== 'number' ||
    !Number.isFinite(raw.rainfall_mm) ||
    typeof raw.recorded_at !== 'string' ||
    typeof raw.created_at !== 'string' ||
    (raw.address !== undefined && typeof raw.address !== 'string') ||
    (raw.latitude !== undefined && typeof raw.latitude !== 'number') ||
    (raw.longitude !== undefined && typeof raw.longitude !== 'number') ||
    (raw.photo_path !== undefined &&
      raw.photo_path !== null &&
      typeof raw.photo_path !== 'string')
  ) {
    throw new Error(`Cloud reading ${id} is invalid.`);
  }

  return {
    id,
    province: location.province,
    district: location.name,
    address: typeof raw.address === 'string' ? raw.address : undefined,
    latitude: typeof raw.latitude === 'number' ? raw.latitude : undefined,
    longitude: typeof raw.longitude === 'number' ? raw.longitude : undefined,
    rainfall_mm: raw.rainfall_mm,
    recorded_at: raw.recorded_at,
    crop: typeof raw.crop === 'string' ? raw.crop : '',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    created_at: raw.created_at,
    photo_path: typeof raw.photo_path === 'string' ? raw.photo_path : null,
  };
}

function parseProfile(raw: Record<string, unknown>): PersonalProfile {
  const location = findDistrictLocation(
    String(raw.province ?? ''),
    String(raw.district ?? '')
  );
  if (!location) {
    throw new Error('The saved cloud farm profile has an invalid location.');
  }
  return {
    province: location.province,
    district: location.name,
    crop: typeof raw.crop === 'string' ? raw.crop : '',
    phoneNumber:
      typeof raw.phoneNumber === 'string' ? raw.phoneNumber.slice(0, 40) : '',
    shareEmailPublicly: raw.shareEmailPublicly === true,
    contactConsent: raw.contactConsent === true,
  };
}

async function hydrateReading(reading: StoredReading): Promise<PersonalReading> {
  const photoData = reading.photo_path
    ? bytesToDataUrl(await getBytes(storageRef(storage, reading.photo_path)))
    : null;
  const { photo_path: _photoPath, ...fields } = reading;
  return { ...fields, photo_data: photoData };
}

function mapById<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

function hasPublicContact(profile: PersonalProfile): boolean {
  return Boolean(
    profile.contactConsent &&
      profile.phoneNumber &&
      isValidPhoneNumber(profile.phoneNumber)
  );
}

function parseDiaryEntry(id: string, raw: Record<string, unknown>): DiaryEntry {
  if (
    typeof raw.crop !== 'string' ||
    typeof raw.date !== 'string' ||
    typeof raw.notes !== 'string' ||
    typeof raw.created_at !== 'string' ||
    (raw.entry_type !== 'planting' &&
      raw.entry_type !== 'harvest' &&
      raw.entry_type !== 'observation')
  ) {
    throw new Error(`Cloud diary entry ${id} is invalid.`);
  }
  return {
    id,
    entry_type: raw.entry_type,
    crop: raw.crop,
    date: raw.date,
    notes: raw.notes,
    created_at: raw.created_at,
  };
}

function parseChatMessage(
  id: string,
  raw: Record<string, unknown>
): ImvuraChatMessage {
  if (
    (raw.role !== 'user' && raw.role !== 'assistant') ||
    typeof raw.text !== 'string' ||
    typeof raw.created_at !== 'string'
  ) {
    throw new Error(`Cloud chat message ${id} is invalid.`);
  }
  return {
    id,
    role: raw.role,
    text: raw.text,
    created_at: raw.created_at,
    ...(typeof raw.redirectPage === 'string'
      ? { redirectPage: raw.redirectPage as ImvuraChatMessage['redirectPage'] }
      : {}),
    ...(typeof raw.isError === 'boolean' ? { isError: raw.isError } : {}),
  };
}

async function saveReading(uid: string, reading: PersonalReading): Promise<void> {
  const photoPath = reading.photo_data
    ? `users/${uid}/readingPhotos/${reading.id}.jpg`
    : null;
  if (reading.photo_data && photoPath) {
    await uploadString(
      storageRef(storage, photoPath),
      reading.photo_data,
      'data_url',
      { contentType: 'image/jpeg' }
    );
  }
  const stored: StoredReading = {
    id: reading.id,
    province: reading.province,
    district: reading.district,
    ...(reading.address !== undefined ? { address: reading.address } : {}),
    ...(reading.latitude !== undefined ? { latitude: reading.latitude } : {}),
    ...(reading.longitude !== undefined ? { longitude: reading.longitude } : {}),
    rainfall_mm: reading.rainfall_mm,
    recorded_at: reading.recorded_at,
    crop: reading.crop,
    notes: reading.notes,
    created_at: reading.created_at,
    photo_path: photoPath,
  };
  await setDoc(privateDoc(uid, 'readings', reading.id), stored);
}

async function deleteReading(uid: string, id: string): Promise<void> {
  const reference = privateDoc(uid, 'readings', id);
  const snapshot = await getDoc(reference);
  if (snapshot.exists()) {
    const raw = snapshot.data();
    if (typeof raw.photo_path === 'string') {
      await deleteObject(storageRef(storage, raw.photo_path));
    }
    await deleteDoc(snapshot.ref);
  }
  await removeSharedReading(uid, id);
}

async function syncCollection<T extends { id: string }>(
  before: T[],
  after: T[],
  save: (item: T) => Promise<void>,
  remove: (id: string) => Promise<void>
): Promise<void> {
  const previous = mapById(before);
  const next = mapById(after);
  const changed: T[] = [];
  for (const [id, item] of next) {
    if (JSON.stringify(previous.get(id)) !== JSON.stringify(item)) {
      changed.push(item);
    }
  }

  await Promise.all([
    ...changed.map(save),
    ...[...previous.keys()]
      .filter((id) => !next.has(id))
      .map(remove),
  ]);
}

export async function syncPersonalCloudData(
  uid: string,
  before: PersonalCloudData,
  after: PersonalCloudData,
  accountEmail?: string | null,
  forcePublicSync = false
): Promise<void> {
  const tasks: Promise<void>[] = [];
  const profileChanged =
    JSON.stringify(before.profile) !== JSON.stringify(after.profile);
  if (profileChanged) {
    tasks.push(
      setDoc(privateDoc(uid, 'profile', 'current'), after.profile).then(() => {})
    );
  }
  tasks.push(
    syncCollection(
      before.readings,
      after.readings,
      (reading) => saveReading(uid, reading),
      (id) => deleteReading(uid, id)
    ),
    syncCollection(
      before.diaryEntries,
      after.diaryEntries,
      async (entry) => {
        await setDoc(privateDoc(uid, 'diary', entry.id), entry);
      },
      async (id) => {
        await deleteDoc(privateDoc(uid, 'diary', id));
      }
    ),
    syncCollection(
      before.chatMessages,
      after.chatMessages.slice(-MAX_CHAT_MESSAGES),
      async (message) => {
        await setDoc(privateDoc(uid, 'chat', message.id), message);
      },
      async (id) => {
        await deleteDoc(privateDoc(uid, 'chat', id));
      }
    )
  );
  await Promise.all(tasks);

  const previousReadings = mapById(before.readings);
  const changedReadings = after.readings.filter(
    (reading) =>
      JSON.stringify(previousReadings.get(reading.id)) !==
      JSON.stringify(reading)
  );
  if (hasPublicContact(after.profile)) {
    const contact = {
      phoneNumber: after.profile.phoneNumber!,
      email:
        after.profile.shareEmailPublicly === true ? accountEmail : undefined,
      consent: after.profile.contactConsent === true,
    };
    if (profileChanged || forcePublicSync) {
      await syncOwnerPublicContacts(uid, contact);
    }
    const readingsToPublish = forcePublicSync
      ? after.readings
      : changedReadings;
    await Promise.all(
      readingsToPublish.map((reading) =>
        publishSharedReading(uid, reading, contact)
      )
    );
  } else if (
    forcePublicSync ||
    (profileChanged && hasPublicContact(before.profile))
  ) {
    await removeAllOwnerPublicReadings(uid);
  }
}

export async function loadAndMigratePersonalCloudData(
  uid: string,
  localData: PersonalCloudData,
  accountEmail?: string | null
): Promise<PersonalCloudData> {
  const profileRef = privateDoc(uid, 'profile', 'current');
  const [profileSnapshot, readingSnapshots, diarySnapshots, chatSnapshots] =
    await Promise.all([
      getDoc(profileRef),
      privateCollection(uid, 'readings'),
      privateCollection(uid, 'diary'),
      privateCollection(uid, 'chat'),
    ]);

  const cloudReadings = await Promise.all(
    readingSnapshots.docs.map((snapshot) =>
      hydrateReading(parseReading(snapshot.id, snapshot.data() as Record<string, unknown>))
    )
  );
  const cloudDiaries = diarySnapshots.docs.map((snapshot) =>
    parseDiaryEntry(snapshot.id, snapshot.data() as Record<string, unknown>)
  );
  const cloudMessages = chatSnapshots.docs.map((snapshot) =>
    parseChatMessage(snapshot.id, snapshot.data() as Record<string, unknown>)
  );

  const cloudProfile = profileSnapshot.exists()
    ? parseProfile(profileSnapshot.data())
    : null;
  const readings = new Map(localData.readings.map((item) => [item.id, item]));
  for (const reading of cloudReadings) readings.set(reading.id, reading);
  const diary = new Map(localData.diaryEntries.map((item) => [item.id, item]));
  for (const entry of cloudDiaries) diary.set(entry.id, entry);
  const messages = new Map(localData.chatMessages.map((item) => [item.id, item]));
  for (const message of cloudMessages) messages.set(message.id, message);

  const result: PersonalCloudData = {
    profile: cloudProfile ?? localData.profile,
    readings: [...readings.values()].sort((a, b) =>
      a.recorded_at.localeCompare(b.recorded_at)
    ),
    diaryEntries: [...diary.values()].sort((a, b) =>
      b.date.localeCompare(a.date)
    ),
    chatMessages: [...messages.values()]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(-MAX_CHAT_MESSAGES),
  };
  const remote: PersonalCloudData = {
    profile: cloudProfile ?? localData.profile,
    readings: cloudReadings,
    diaryEntries: cloudDiaries,
    chatMessages: cloudMessages,
  };

  await syncPersonalCloudData(uid, remote, result, accountEmail, true);
  if (!cloudProfile) {
    await setDoc(profileRef, result.profile);
  }
  return result;
}

export async function deleteAllPersonalCloudData(
  uid: string,
  data: PersonalCloudData
): Promise<void> {
  await syncPersonalCloudData(uid, data, {
    profile: data.profile,
    readings: [],
    diaryEntries: [],
    chatMessages: [],
  });
  await deleteDoc(privateDoc(uid, 'profile', 'current'));
}
