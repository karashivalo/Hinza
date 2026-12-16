import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseApp } from '../services/firebase';

/**
 * Authorized Google Drive scopes configured for this application.
 * Kept in sync with the OAuth client setup.
 */
export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
] as const;

const auth = getAuth(firebaseApp);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

// Keep OAuth access tokens strictly in JS memory (never in localStorage/sessionStorage).
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedAccessTokenUserUid: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken && cachedAccessTokenUserUid === user.uid) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        cachedAccessTokenUserUid = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      cachedAccessTokenUserUid = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive access token.');
    }
    cachedAccessToken = credential.accessToken;
    cachedAccessTokenUserUid = result.user.uid;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const signInForSharing = async (): Promise<User | null> => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'auth/popup-blocked'
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
};

export const signOutOfApp = async (): Promise<void> => {
  await signOut(auth);
};

export const subscribeFirebaseUser = (
  listener: (user: User | null) => void
) => onAuthStateChanged(auth, listener);

export const getAccessToken = (): string | null => cachedAccessToken;

export const clearCachedAccessToken = (): void => {
  cachedAccessToken = null;
  cachedAccessTokenUserUid = null;
};

export const logout = async (): Promise<void> => {
  cachedAccessToken = null;
  cachedAccessTokenUserUid = null;
};
