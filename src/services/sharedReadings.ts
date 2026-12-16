import {
  collectionGroup,
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';
import type { PersonalReading } from '../types';
import { findDistrictLocation } from '../data/rwandaLocations';

const SHARED_READINGS_COLLECTION = 'sharedReadings';
const MAX_SHARED_READINGS = 100;

export interface SharedRainReading {
  id: string;
  ownerUid: string;
  address: string;
  latitude: number;
  longitude: number;
  rainfall_mm: number;
  recorded_at: string;
  phoneNumber?: string;
  email?: string;
}

export function isValidPhoneNumber(phoneNumber: string): boolean {
  const trimmed = phoneNumber.trim();
  const digits = trimmed.replace(/\D/g, '');
  return /^\+?[0-9][0-9 ()-]*$/.test(trimmed) && digits.length >= 7 && digits.length <= 15;
}

export interface PublicContactDetails {
  phoneNumber: string;
  email?: string | null;
  consent: boolean;
}

export function getSharedReadingKey(reading: SharedRainReading): string {
  return `${reading.ownerUid}/${reading.id}`;
}

export async function publishSharedReading(
  ownerUid: string,
  reading: PersonalReading,
  contact: PublicContactDetails
): Promise<void> {
  if (!contact.consent || !isValidPhoneNumber(contact.phoneNumber)) {
    throw new Error('A valid phone number and public-contact consent are required.');
  }
  const districtLocation = findDistrictLocation(reading.province, reading.district);
  const latitude =
    typeof reading.latitude === 'number' && Number.isFinite(reading.latitude)
      ? reading.latitude
      : districtLocation?.latitude;
  const longitude =
    typeof reading.longitude === 'number' && Number.isFinite(reading.longitude)
      ? reading.longitude
      : districtLocation?.longitude;
  if (latitude === undefined || longitude === undefined) {
    throw new Error('This reading does not have a valid location to share.');
  }
  const address =
    reading.address?.trim() ||
    (districtLocation
      ? `${districtLocation.name}, ${districtLocation.province}, Rwanda`
      : '');
  if (!address) {
    throw new Error('This reading does not have an address to share.');
  }

  const reference = doc(
    firestore,
    'users',
    ownerUid,
    SHARED_READINGS_COLLECTION,
    reading.id
  );
  await setDoc(reference, {
    address,
    latitude,
    longitude,
    rainfall_mm: reading.rainfall_mm,
    recorded_at: reading.recorded_at,
    phoneNumber: contact.phoneNumber.trim(),
    ...(contact.email ? { email: contact.email } : {}),
  });
}

export function subscribeSharedReadings(
  onReadings: (readings: SharedRainReading[]) => void,
  onError: (error: Error) => void
): () => void {
  const sharedQuery = query(
    collectionGroup(firestore, SHARED_READINGS_COLLECTION),
    orderBy('recorded_at', 'desc'),
    limit(MAX_SHARED_READINGS)
  );

  return onSnapshot(
    sharedQuery,
    (snapshot) => {
      try {
        const readings = snapshot.docs.map((sharedDoc): SharedRainReading => {
          const data = sharedDoc.data();
          const ownerUid = sharedDoc.ref.parent.parent?.id;
          if (
            !ownerUid ||
            typeof data.address !== 'string' ||
            typeof data.latitude !== 'number' ||
            !Number.isFinite(data.latitude) ||
            typeof data.longitude !== 'number' ||
            !Number.isFinite(data.longitude) ||
            typeof data.rainfall_mm !== 'number' ||
            !Number.isFinite(data.rainfall_mm) ||
            typeof data.recorded_at !== 'string' ||
            (data.phoneNumber !== undefined &&
              typeof data.phoneNumber !== 'string') ||
            (data.email !== undefined && typeof data.email !== 'string')
          ) {
            throw new Error('A shared reading contains invalid public data.');
          }

          return {
            id: sharedDoc.id,
            ownerUid,
            address: data.address,
            latitude: data.latitude,
            longitude: data.longitude,
            rainfall_mm: data.rainfall_mm,
            recorded_at: data.recorded_at,
            ...(typeof data.phoneNumber === 'string'
              ? { phoneNumber: data.phoneNumber }
              : {}),
            ...(typeof data.email === 'string' ? { email: data.email } : {}),
          };
        });
        onReadings(readings);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error('Could not read the public rainfall readings.')
        );
      }
    },
    onError
  );
}

export async function removeSharedReading(
  ownerUid: string,
  readingId: string
): Promise<void> {
  await deleteDoc(
    doc(firestore, 'users', ownerUid, SHARED_READINGS_COLLECTION, readingId)
  );
}

export async function syncOwnerPublicContacts(
  ownerUid: string,
  contact: PublicContactDetails
): Promise<void> {
  const readings = await getDocs(
    collection(firestore, 'users', ownerUid, SHARED_READINGS_COLLECTION)
  );
  await Promise.all(
    readings.docs.map((reading) =>
      updateDoc(reading.ref, {
        phoneNumber: contact.phoneNumber.trim(),
        email: contact.email || deleteField(),
      })
    )
  );
}

export async function removeAllOwnerPublicReadings(
  ownerUid: string
): Promise<void> {
  const readings = await getDocs(
    collection(firestore, 'users', ownerUid, SHARED_READINGS_COLLECTION)
  );
  await Promise.all(readings.docs.map((reading) => deleteDoc(reading.ref)));
}
