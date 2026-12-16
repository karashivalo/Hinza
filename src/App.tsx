import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { FirebaseError } from 'firebase/app';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Code2,
  Download,
  MapPin,
  Moon,
  Plus,
  PlusCircle,
  Settings,
  Sparkles,
  Sun,
  SunMedium,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  clearCachedAccessToken,
  googleSignIn,
  initAuth,
  logout as googleDriveLogout,
  signInForSharing,
  signOutOfApp,
  subscribeFirebaseUser,
} from './auth/googleDriveAuth';
import { AddReadingScreen } from './components/AddReadingScreen';
import { DownloadAppScreen } from './components/DownloadAppScreen';
import { FarmDiaryScreen } from './components/FarmDiaryScreen';
import { HarvestWaterScreen } from './components/HarvestWaterScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { ImvuraAi } from './components/ImvuraAi';
import { IntroductionScreen } from './components/IntroductionScreen';
import { MyAdviceScreen } from './components/MyAdviceScreen';
import { MyImpactScreen } from './components/MyImpactScreen';
import { PythonCodeScreen } from './components/PythonCodeScreen';
import { RainGaugeGuideScreen } from './components/RainGaugeGuideScreen';
import { SettingsModal, type DisplayTheme } from './components/SettingsModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { TRANSLATIONS, type Language } from './i18n';
import {
  addDiaryEntry,
  addPersonalReadingWithResult,
  clearChatHistory,
  computePersonalAlerts,
  deleteAllPersonalData,
  deleteDiaryEntry,
  deletePersonalReading,
  loadChatHistory,
  loadDiaryEntries,
  loadPersonalProfile,
  loadPersonalReadings,
  cachePersonalDataForUser,
  prepareLocalPersonalDataForUser,
  restorePersonalData,
  saveChatHistory,
  savePersonalProfile,
} from './storage/personalReadings';
import {
  deleteAllPersonalCloudData,
  loadAndMigratePersonalCloudData,
  syncPersonalCloudData,
  type PersonalCloudData,
} from './services/personalCloudData';
import {
  isValidPhoneNumber,
  subscribeSharedReadings,
  type SharedRainReading,
} from './services/sharedReadings';
import type {
  AppPageId,
  CreatePersonalReadingPayload,
  CreatePersonalReadingResult,
  DiaryEntry,
  DiaryEntryType,
  ImvuraChatMessage,
  PersonalProfile,
  PersonalReading,
} from './types';

type ActiveScreen = AppPageId;
const RainMapScreen = lazy(() =>
  import('./components/RainMapScreen').then((module) => ({
    default: module.RainMapScreen,
  }))
);

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';

export default function App() {
  const isOnline = useOnlineStatus();
  const { canInstall, isInstalled, hasNativePrompt, promptInstall } = usePWAInstall();
  const [screen, setScreen] = useState<ActiveScreen>('map');
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [installError, setInstallError] = useState(false);
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem('rainmap_lang') === 'rw' ? 'rw' : 'en';
    } catch {
      return 'en';
    }
  });
  const [displayTheme, setDisplayTheme] = useState<DisplayTheme>(() => {
    try {
      const saved = localStorage.getItem('rainmap_theme');
      if (saved === 'sunlight' || saved === 'dark') return saved;
      return 'standard';
    } catch {
      return 'standard';
    }
  });

  const [readings, setReadings] = useState<PersonalReading[]>(() =>
    loadPersonalReadings()
  );
  const [profile, setProfile] = useState<PersonalProfile>(() =>
    loadPersonalProfile()
  );
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() =>
    loadDiaryEntries()
  );
  const [chatMessages, setChatMessages] = useState<ImvuraChatMessage[]>(() =>
    loadChatHistory()
  );
  const personalAlerts = useMemo(() => computePersonalAlerts(readings), [readings]);
  const [prefilledMm, setPrefilledMm] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveNeedsAuth, setDriveNeedsAuth] = useState(true);
  const [driveSigningIn, setDriveSigningIn] = useState(false);
  const [driveAuthError, setDriveAuthError] = useState<string | null>(null);
  const [sharingUser, setSharingUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authPending, setAuthPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudLoadingError, setCloudLoadingError] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudLoadAttempt, setCloudLoadAttempt] = useState(0);
  const [syncRetry, setSyncRetry] = useState(0);
  const cloudBaselineRef = useRef<{ uid: string; data: PersonalCloudData } | null>(
    null
  );
  const activeUserIdRef = useRef<string | null>(null);
  const cloudSyncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [sharedReadings, setSharedReadings] = useState<SharedRainReading[]>([]);
  const [sharedReadingsLoading, setSharedReadingsLoading] = useState(true);
  const [sharedReadingsError, setSharedReadingsError] = useState<string | null>(null);
  const [photoModal, setPhotoModal] = useState<{
    src: string;
    caption: string;
  } | null>(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
        setDriveNeedsAuth(false);
        setDriveAuthError(null);
      },
      () => {
        setDriveUser(null);
        setDriveToken(null);
        setDriveNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(
    () =>
      subscribeFirebaseUser((user) => {
        activeUserIdRef.current = user?.uid ?? null;
        setSharingUser(user);
        setAuthLoading(false);
        if (user) setAuthError(null);
      }),
    []
  );

  useEffect(() => {
    if (!sharingUser) {
      setCloudReady(false);
      setCloudLoadingError(null);
      setCloudSyncError(null);
      cloudBaselineRef.current = null;
      return;
    }

    let active = true;
    setCloudReady(false);
    setCloudLoadingError(null);
    setCloudSyncError(null);
    cloudBaselineRef.current = null;

    const load = async () => {
      try {
        const localData = prepareLocalPersonalDataForUser(sharingUser.uid);
        const cloudData = await loadAndMigratePersonalCloudData(
          sharingUser.uid,
          localData,
          sharingUser.email
        );
        if (!active || activeUserIdRef.current !== sharingUser.uid) return;

        try {
          cachePersonalDataForUser(sharingUser.uid, cloudData);
        } catch (error) {
          console.error('Cloud data loaded, but the local cache could not update:', error);
          setCloudSyncError(
            error instanceof Error ? error.message : t.account.syncError
          );
        }
        cloudBaselineRef.current = { uid: sharingUser.uid, data: cloudData };
        setProfile(cloudData.profile);
        setReadings(cloudData.readings);
        setDiaryEntries(cloudData.diaryEntries);
        setChatMessages(cloudData.chatMessages);
        setCloudReady(true);
      } catch (error) {
        console.error('Could not load or migrate the user cloud data:', error);
        if (active) {
          setCloudLoadingError(
            error instanceof Error ? error.message : t.account.syncError
          );
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [sharingUser, cloudLoadAttempt]);

  const enqueueCloudSync = useCallback(
    (uid: string, nextData: PersonalCloudData): Promise<void> => {
      const operation = cloudSyncQueueRef.current.then(async () => {
        if (activeUserIdRef.current !== uid) return;
        const baseline = cloudBaselineRef.current;
        if (!baseline || baseline.uid !== uid) return;
        const accountEmail =
          activeUserIdRef.current === sharingUser?.uid
            ? sharingUser.email
            : null;
        await syncPersonalCloudData(
          uid,
          baseline.data,
          nextData,
          accountEmail
        );
        if (activeUserIdRef.current === uid) {
          cloudBaselineRef.current = { uid, data: nextData };
          setCloudSyncError(null);
        }
      });
      cloudSyncQueueRef.current = operation.catch((error: unknown) => {
        console.error('Could not sync personal data to Firebase:', error);
        if (activeUserIdRef.current === uid) {
          setCloudSyncError(
            error instanceof Error ? error.message : t.account.syncError
          );
        }
      });
      return operation;
    },
    [sharingUser, t.account.syncError]
  );

  useEffect(() => {
    if (!sharingUser || !cloudReady) return;
    const nextData = { profile, readings, diaryEntries, chatMessages };
    const timer = window.setTimeout(() => {
      void enqueueCloudSync(sharingUser.uid, nextData).catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    sharingUser,
    cloudReady,
    profile,
    readings,
    diaryEntries,
    chatMessages,
    enqueueCloudSync,
    syncRetry,
  ]);

  useEffect(
    () =>
      subscribeSharedReadings(
        (nextReadings) => {
          setSharedReadings(nextReadings);
          setSharedReadingsError(null);
          setSharedReadingsLoading(false);
        },
        (error) => {
          console.error('Could not subscribe to community readings:', error);
          setSharedReadingsError(t.map.communityLoadError);
          setSharedReadingsLoading(false);
        }
      ),
    [t.map.communityLoadError]
  );

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  // Sync display theme classes onto <html> so Tailwind dark:/sunlight: and CSS vars update together
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'sunlight');
    if (displayTheme === 'dark') {
      root.classList.add('dark');
    } else if (displayTheme === 'sunlight') {
      root.classList.add('sunlight');
    }
    try {
      localStorage.setItem('rainmap_theme', displayTheme);
    } catch {
      // Ignore storage errors
    }
  }, [displayTheme]);

  useEffect(() => {
    try {
      localStorage.setItem('rainmap_lang', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.appTitle;
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute('content', t.metaDescription);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:title"]')
      ?.setAttribute('content', t.appTitle);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:description"]')
      ?.setAttribute('content', t.metaDescription);
  }, [language, t.appTitle, t.metaDescription]);

  const handleCreateReading = async (
    payload: CreatePersonalReadingPayload
  ): Promise<CreatePersonalReadingResult> => {
    const { updated } = addPersonalReadingWithResult({
      province: payload.province,
      district: payload.district,
      address: payload.address,
      latitude: payload.latitude,
      longitude: payload.longitude,
      rainfall_mm: payload.rainfall_mm,
      recorded_at: payload.recorded_at,
      photo_data: payload.photo_data ?? null,
      crop: payload.crop ?? '',
      notes: payload.notes ?? '',
    });
    const nextProfile = loadPersonalProfile();
    const nextData = {
      profile: nextProfile,
      readings: updated,
      diaryEntries,
      chatMessages,
    };
    setReadings(updated);
    setProfile(nextProfile);
    if (!sharingUser) return { shared: false };

    try {
      await enqueueCloudSync(sharingUser.uid, nextData);
      return {
        shared: Boolean(
          nextProfile.contactConsent &&
            nextProfile.phoneNumber &&
            isValidPhoneNumber(nextProfile.phoneNumber)
        ),
      };
    } catch (error) {
      return {
        shared: false,
        shareError:
          error instanceof Error ? error.message : t.account.syncError,
      };
    }
  };

  const handleGoogleSignIn = useCallback(async () => {
    setAuthPending(true);
    setAuthError(null);
    try {
      const user = await signInForSharing();
      if (user) {
        activeUserIdRef.current = user.uid;
        setSharingUser(user);
      }
    } catch (error) {
      console.error('Google sign-in failed:', error);
      setAuthError(
        error instanceof FirebaseError && error.code === 'auth/unauthorized-domain'
          ? t.account.unauthorizedDomain
          : error instanceof FirebaseError && error.code === 'auth/popup-blocked'
            ? t.account.popupBlocked
          : error instanceof Error
            ? error.message
            : t.account.signInError
      );
    } finally {
      setAuthPending(false);
    }
  }, [t.account.popupBlocked, t.account.signInError, t.account.unauthorizedDomain]);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutOfApp();
      setDriveUser(null);
      setDriveToken(null);
      setDriveNeedsAuth(true);
      setDriveAuthError(null);
    } catch (error) {
      console.error('Could not sign out of Google:', error);
      setAuthError(error instanceof Error ? error.message : t.account.signInError);
    }
  }, [t.account.signInError]);

  const handleDeleteReading = (readingId: string) => {
    const updated = deletePersonalReading(readingId);
    setReadings(updated);
  };

  const handleAddDiary = useCallback(
    (entry: {
      entry_type: DiaryEntryType;
      crop: string;
      date: string;
      notes: string;
    }) => {
      const { updated, created } = addDiaryEntry(entry);
      setDiaryEntries(updated);
      return created;
    },
    []
  );

  const handleDeleteDiary = useCallback((id: string) => {
    const updated = deleteDiaryEntry(id);
    setDiaryEntries(updated);
  }, []);

  const handleUpdateChatMessages = useCallback((next: ImvuraChatMessage[]) => {
    setChatMessages(next);
    saveChatHistory(next);
  }, []);

  const handleClearChat = useCallback(() => {
    clearChatHistory();
    setChatMessages([]);
  }, []);

  const handleSaveProfile = (nextProfile: PersonalProfile) => {
    savePersonalProfile(nextProfile);
    setProfile(nextProfile);
  };

  const handleDeleteAllData = async () => {
    const uid = sharingUser?.uid;
    const baseline = cloudBaselineRef.current;
    if (!uid || !baseline || baseline.uid !== uid) {
      throw new Error('Your cloud account is not ready to delete its data.');
    }
    deleteAllPersonalData();
    const nextProfile = loadPersonalProfile();
    const clearedData: PersonalCloudData = {
      profile: nextProfile,
      readings: [],
      diaryEntries: [],
      chatMessages: [],
    };
    setReadings([]);
    setDiaryEntries([]);
    setChatMessages([]);
    setProfile(nextProfile);

    cloudBaselineRef.current = { uid, data: clearedData };
    try {
      await deleteAllPersonalCloudData(uid, baseline.data);
      setCloudSyncError(null);
    } catch (error) {
      console.error('Could not delete all cloud data:', error);
      cloudBaselineRef.current = baseline;
      setCloudSyncError(
        error instanceof Error ? error.message : t.account.syncError
      );
      throw error;
    }
  };

  const handleDriveSignIn = useCallback(async () => {
    setDriveSigningIn(true);
    setDriveAuthError(null);
    try {
      const result = await googleSignIn();
      setDriveUser(result.user);
      setDriveToken(result.accessToken);
      setDriveNeedsAuth(false);
    } catch (err) {
      console.error('Google Drive sign-in failed:', err);
      setDriveAuthError(t.drive.signInError);
      setDriveNeedsAuth(true);
    } finally {
      setDriveSigningIn(false);
    }
  }, []);

  const handleDriveSignOut = useCallback(async () => {
    await googleDriveLogout();
    setDriveUser(null);
    setDriveToken(null);
    setDriveNeedsAuth(true);
    setDriveAuthError(null);
  }, []);

  const handleDriveAuthExpired = useCallback(() => {
    clearCachedAccessToken();
    setDriveToken(null);
    setDriveNeedsAuth(true);
  }, []);

  const handleRestoreData = useCallback(
    (
      nextProfile: PersonalProfile,
      nextReadings: PersonalReading[],
      nextDiary?: DiaryEntry[]
    ) => {
      const restored = restorePersonalData(nextProfile, nextReadings, nextDiary);
      setProfile(restored.profile);
      setReadings(restored.readings);
      setDiaryEntries(restored.diaryEntries);
    },
    []
  );

  // Desktop navigation order: Welcome -> Map -> Add Reading -> Rain Gauge Guide -> History -> My Advice -> Downloads -> Python Code
  const desktopNavItems: Array<{ id: ActiveScreen; label: string }> = [
    { id: 'intro', label: t.nav.intro },
    { id: 'map', label: t.nav.map },
    { id: 'add', label: t.nav.add },
    { id: 'guide', label: t.nav.guide },
    { id: 'history', label: t.nav.history },
    { id: 'advice', label: t.nav.advice },
    { id: 'download', label: t.nav.download },
    { id: 'python', label: t.nav.python },
  ];

  // Mobile bottom bar: Map, Add, Gauge, History, Advice
  const mobileBottomItems: Array<{
    id: ActiveScreen;
    label: string;
    Icon: typeof MapPin;
  }> = [
    { id: 'map', label: t.nav.mapShort, Icon: MapPin },
    { id: 'add', label: t.nav.addShort, Icon: PlusCircle },
    { id: 'guide', label: t.nav.guideShort, Icon: BookOpen },
    { id: 'history', label: t.nav.historyShort, Icon: TrendingUp },
    { id: 'advice', label: t.nav.adviceShort, Icon: Sparkles },
    { id: 'download', label: t.nav.downloadShort, Icon: Download },
  ];

  const topNavItems = desktopNavItems.filter(
    (item) => !mobileBottomItems.some((bottomItem) => bottomItem.id === item.id)
  );

  const cycleDisplayTheme = () => {
    setDisplayTheme((prev) =>
      prev === 'standard' ? 'sunlight' : prev === 'sunlight' ? 'dark' : 'standard'
    );
  };

  const handleInstallApp = async () => {
    setInstallError(false);
    if (!hasNativePrompt) {
      window.alert(
        language === 'rw'
          ? 'Mu mushakisha wawe, fungura menu wahitemo “Install app” cyangwa “Add to Home Screen”.'
          : 'Open your browser menu and choose “Install app” or “Add to Home Screen”.'
      );
      return;
    }

    try {
      await promptInstall();
    } catch (error) {
      console.error('Could not start app installation:', error);
      setInstallError(true);
    }
  };

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <p role="status" className="text-sm font-bold text-[var(--text-muted)]">
          {t.account.loading}
        </p>
      </main>
    );
  }

  if (sharingUser && !cloudReady) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <section className="w-full max-w-lg rounded-3xl border border-[var(--border-card)] bg-[var(--bg-card)] p-7 shadow-lg sm:p-10">
          <p role="status" className="text-sm font-bold text-[var(--text-main)]">
            {t.account.loadingData}
          </p>
          {cloudLoadingError && (
            <>
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-400/60 bg-red-500/10 p-3 text-sm font-semibold text-red-700 dark:text-red-300"
              >
                {cloudLoadingError}
              </p>
              <button
                type="button"
                onClick={() => setCloudLoadAttempt((attempt) => attempt + 1)}
                className="mt-4 min-h-[44px] rounded-lg bg-[#0B5C8E] px-4 py-2 font-bold text-white cursor-pointer"
              >
                {t.common.retry}
              </button>
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                className="ml-3 min-h-[44px] rounded-lg border border-[var(--border-card)] px-4 py-2 font-bold text-[var(--text-main)] cursor-pointer"
              >
                {t.account.signOut}
              </button>
            </>
          )}
        </section>
      </main>
    );
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={['marker']}
      language={language === 'rw' ? 'rw' : 'en'}
      region="RW"
    >
      <div
        className={`min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-main)] ${
          screen === 'intro' || screen === 'guide' || screen === 'advice' || screen === 'water'
            ? 'page-photo page-photo--rain'
            : screen === 'add' || screen === 'history' || screen === 'diary' || screen === 'impact'
              ? 'page-photo page-photo--farm'
              : ''
        }`}
      >
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              {t.map.quotaReached}{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                {t.map.quotaHelp}
              </a>
            </span>
          </div>
        )}

        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#0B5C8E] text-white shadow-sm overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 24"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-3 opacity-25"
        >
          <path
            d="M0,12 C240,24 480,0 720,12 C960,24 1200,0 1440,12 L1440,24 L0,24 Z"
            fill="#FFFFFF"
          />
        </svg>

        <div className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[56px] sm:min-h-[68px] flex items-center justify-between gap-3">
          {/* Zone 1: Brand Logo */}
          <button
            type="button"
            onClick={() => setScreen('intro')}
            className="inline-flex items-center gap-2 min-h-[48px] text-left whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B134] rounded-lg px-1"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M14 2.5C14 2.5 5.5 12.2 5.5 18C5.5 22.7 9.3 26.5 14 26.5C18.7 26.5 22.5 22.7 22.5 18C22.5 12.2 14 2.5 14 2.5Z"
                fill="#38BDF8"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <path
                d="M10.5 18.5C10.5 20.5 12 22 14 22"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {t.appTitle}
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label={t.common.primaryNavigation}
            className="hidden 2xl:flex flex-1 justify-center items-center gap-1.5"
          >
            {topNavItems.map((item) => {
              const isActive = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`min-h-[44px] px-3 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#0B5C8E]'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switch, Display Mode, Settings, Mobile Code Shortcut */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={t.common.language}
              className="inline-flex items-center p-0.5 bg-white/15 rounded-xl"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0B5C8E]' : 'text-white hover:bg-white/15'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('rw')}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                  language === 'rw' ? 'bg-white text-[#0B5C8E]' : 'text-white hover:bg-white/15'
                }`}
              >
                RW
              </button>
            </div>

            {/* Desktop Display Mode Buttons */}
            <div
              role="group"
              aria-label={t.theme.modeLabel}
              className="hidden sm:inline-flex items-center p-0.5 bg-white/15 rounded-xl"
            >
              <button
                type="button"
                onClick={() => setDisplayTheme('standard')}
                title={t.theme.standard}
                aria-label={t.theme.standard}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  displayTheme === 'standard'
                    ? 'bg-white text-[#0B5C8E]'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                <SunMedium className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDisplayTheme('sunlight')}
                title={t.theme.sunlight}
                aria-label={t.theme.sunlight}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  displayTheme === 'sunlight'
                    ? 'bg-[#F2B134] text-[#0F2433]'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDisplayTheme('dark')}
                title={t.theme.dark}
                aria-label={t.theme.dark}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  displayTheme === 'dark'
                    ? 'bg-slate-900 text-white'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Compact Theme Cycle Button on small phones */}
            <button
              type="button"
              onClick={cycleDisplayTheme}
              aria-label={`${t.theme.modeLabel}: ${t.theme[displayTheme]}`}
              title={`${t.theme.modeLabel}: ${t.theme[displayTheme]}`}
              className="sm:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/15 text-white cursor-pointer"
            >
              {displayTheme === 'sunlight' ? (
                <Sun className="w-5 h-5 text-[#F2B134]" aria-hidden="true" />
              ) : displayTheme === 'dark' ? (
                <Moon className="w-5 h-5" aria-hidden="true" />
              ) : (
                <SunMedium className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            {/* Settings button (contains Delete all my data) */}
            {canInstall && !isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                aria-label={language === 'rw' ? 'Shyira porogaramu' : 'Install app'}
                title={language === 'rw' ? 'Shyira porogaramu' : 'Install app'}
                className="hidden sm:inline-flex min-h-[44px] px-3 items-center justify-center gap-1.5 rounded-xl bg-[#2E8B57] text-white hover:bg-[#247045] transition-colors cursor-pointer text-xs font-extrabold"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{language === 'rw' ? 'Shyira' : 'Install'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.nav.settings}
              title={t.nav.settings}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Mobile/Tablet Python Code Shortcut */}
            <button
              type="button"
              onClick={() => setScreen('python')}
              aria-label={t.nav.python}
              title={t.nav.python}
              className={`lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                screen === 'python' ? 'bg-white text-[#0B5C8E]' : 'bg-white/15 text-white'
              }`}
            >
              <Code2 className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav
          aria-label={t.common.primaryNavigation}
          className="relative hidden lg:flex 2xl:hidden items-center justify-center flex-wrap gap-1.5 px-6 py-1.5 border-t border-white/15"
        >
          {topNavItems.map((item) => {
            const isActive = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`min-h-[44px] px-3.5 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0B5C8E]'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-32 lg:pb-24">
        {cloudSyncError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/60 bg-red-500/10 p-3 text-sm text-red-800 dark:text-red-200"
          >
            <span>
              <strong>{t.account.syncError}</strong> {cloudSyncError}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!sharingUser) return;
                void enqueueCloudSync(sharingUser.uid, {
                  profile,
                  readings,
                  diaryEntries,
                  chatMessages,
                }).catch(() => {});
              }}
              className="min-h-[40px] rounded-lg border border-red-400/60 px-3 font-bold hover:bg-red-500/10 cursor-pointer"
            >
              {t.account.retry}
            </button>
          </div>
        )}
        {screen === 'intro' && (
          <IntroductionScreen
            t={t}
            accountEmail={sharingUser?.email ?? null}
            accountSigningIn={authPending}
            accountError={authError}
            onAccountSignIn={() => void handleGoogleSignIn()}
            onOpenMap={() => setScreen('map')}
            onAddReading={() => setScreen('add')}
          />
        )}

        {screen === 'map' && (
          <Suspense
            fallback={
              <div role="status" className="p-6 text-center font-bold text-[var(--text-muted)]">
                {t.common.loading}
              </div>
            }
          >
            <RainMapScreen
              t={t}
              isOnline={isOnline}
              displayTheme={displayTheme}
              profile={profile}
              readings={readings}
              sharedReadings={sharedReadings}
              sharedReadingsLoading={sharedReadingsLoading}
              sharedReadingsError={sharedReadingsError}
              onAddReading={() => setScreen('add')}
              onGoToHistory={() => setScreen('history')}
              onGoToAdvice={() => setScreen('advice')}
              onPreviewPhoto={(src, caption) => setPhotoModal({ src, caption })}
            />
          </Suspense>
        )}

        {screen === 'add' && (
          <AddReadingScreen
            t={t}
            profile={profile}
            readings={readings}
            prefilledMm={prefilledMm}
            onClearPrefilledMm={() => setPrefilledMm(null)}
            onSubmitReading={handleCreateReading}
            onGoToAdvice={() => setScreen('advice')}
            onGoToMap={() => setScreen('map')}
            onGoToHistory={() => setScreen('history')}
            onPreviewPhoto={(src, caption) => setPhotoModal({ src, caption })}
          />
        )}

        {screen === 'guide' && (
          <RainGaugeGuideScreen
            t={t}
            onUseValueInAddReading={(mm) => {
              setPrefilledMm(mm);
              setScreen('add');
            }}
          />
        )}

        {screen === 'history' && (
          <HistoryScreen
            t={t}
            language={language}
            profile={profile}
            readings={readings}
            diaryEntries={diaryEntries}
            driveUser={driveUser}
            driveToken={driveToken}
            driveNeedsAuth={driveNeedsAuth}
            driveSigningIn={driveSigningIn}
            driveAuthError={driveAuthError}
            onDriveSignIn={handleDriveSignIn}
            onDriveSignOut={handleDriveSignOut}
            onDriveAuthExpired={handleDriveAuthExpired}
            onRestoreData={handleRestoreData}
            onAddReading={() => setScreen('add')}
            onDeleteReading={handleDeleteReading}
            onPreviewPhoto={(src, caption) => setPhotoModal({ src, caption })}
          />
        )}

        {screen === 'advice' && (
          <MyAdviceScreen
            t={t}
            profile={profile}
            readings={readings}
            onAddReading={() => setScreen('add')}
            onOpenPage={setScreen}
          />
        )}

        {screen === 'water' && (
          <HarvestWaterScreen
            t={t}
            language={language}
            readings={readings}
            onAddReading={() => setScreen('add')}
          />
        )}

        {screen === 'diary' && (
          <FarmDiaryScreen
            t={t}
            profile={profile}
            entries={diaryEntries}
            onAddEntry={(entry) => {
              handleAddDiary(entry);
            }}
            onDeleteEntry={handleDeleteDiary}
          />
        )}

        {screen === 'impact' && (
          <MyImpactScreen
            t={t}
            readings={readings}
            diaryEntries={diaryEntries}
            alerts={personalAlerts}
            onAddReading={() => setScreen('add')}
          />
        )}

        {screen === 'python' && <PythonCodeScreen t={t} />}
        {screen === 'download' && (
          <DownloadAppScreen
            t={t}
            isInstalled={isInstalled}
            hasNativePrompt={hasNativePrompt}
            installError={installError}
            onInstall={handleInstallApp}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border-card)] bg-[var(--bg-card)] mb-16 sm:mb-[68px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-[var(--text-muted)]">
          <span>{t.footer.tagline}</span>
          <span>{t.footer.storageNote}</span>
        </div>
      </footer>

      {/* Large Green Floating "+ Add Reading" Action Button */}
      {screen !== 'add' && screen !== 'intro' && (
        <button
          type="button"
          onClick={() => setScreen('add')}
          aria-label={t.common.addReading}
          className="fixed right-4 bottom-20 lg:right-8 lg:bottom-24 z-30 min-h-[54px] px-5 py-3.5 rounded-full bg-[#2E8B57] hover:bg-[#247045] text-white font-extrabold text-base shadow-lg shadow-emerald-950/25 inline-flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.common.floatingAdd.replace(/^\+\s*/, '')}</span>
        </button>
      )}

      {/* Mobile bottom navigation */}
      <nav
        aria-label={t.common.mobileNavigation}
        className="fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-card)]/95 backdrop-blur border-t border-[var(--border-card)] grid grid-cols-6 h-16 sm:h-[68px] px-1 sm:px-4"
      >
        {mobileBottomItems.map(({ id, label, Icon }) => {
          const isActive = screen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0B5C8E] dark:text-sky-300 sunlight:text-black'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Imvura AI Read-Only Q&A Assistant */}
      <ImvuraAi
        t={t}
        language={language}
        profile={profile}
        readings={readings}
        diaryEntries={diaryEntries}
        alerts={personalAlerts}
        messages={chatMessages}
        onUpdateMessages={handleUpdateChatMessages}
        onClearChat={handleClearChat}
        onOpenPage={setScreen}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Settings Modal with Google Drive Backup & Delete All My Data */}
      <SettingsModal
        open={settingsOpen}
        t={t}
        accountUser={sharingUser}
        accountSigningIn={authPending}
        accountError={authError}
        onAccountSignIn={handleGoogleSignIn}
        onAccountSignOut={handleGoogleSignOut}
        profile={profile}
        readings={readings}
        diaryEntries={diaryEntries}
        language={language}
        displayTheme={displayTheme}
        installPromptAvailable={hasNativePrompt}
        isAppInstalled={isInstalled}
        installError={installError}
        onInstall={handleInstallApp}
        driveUser={driveUser}
        driveToken={driveToken}
        driveNeedsAuth={driveNeedsAuth}
        driveSigningIn={driveSigningIn}
        driveAuthError={driveAuthError}
        onDriveSignIn={handleDriveSignIn}
        onDriveSignOut={handleDriveSignOut}
        onDriveAuthExpired={handleDriveAuthExpired}
        onRestoreData={handleRestoreData}
        onClose={() => setSettingsOpen(false)}
        onSaveProfile={handleSaveProfile}
        onChangeLanguage={setLanguage}
        onChangeTheme={setDisplayTheme}
        onDeleteAllData={handleDeleteAllData}
      />

      {/* Photo lightbox modal */}
      {photoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.map.latestPhoto}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPhotoModal(null)}
        >
          <div
            className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-card)] max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--border-card)] flex items-center justify-between gap-4">
              <div className="text-base font-extrabold text-[var(--text-main)] truncate">
                {photoModal.caption}
              </div>
              <button
                type="button"
                onClick={() => setPhotoModal(null)}
                aria-label={t.common.close}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] rounded-xl hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={photoModal.src}
                alt={photoModal.caption}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
      </div>
    </APIProvider>
  );
}
