import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Trash2,
  X,
} from 'lucide-react';
import {
  getDistrictsForProvince,
  RWANDA_PROVINCES,
  type RwandaProvince,
} from '../data/rwandaLocations';
import type { Language, Translations } from '../i18n';
import type { DiaryEntry, PersonalProfile, PersonalReading } from '../types';
import {
  clearSavedMapTiles,
  formatBytesCompact,
  getSavedMapCacheStats,
  type OfflineTileCacheStats,
} from '../storage/mapTileCache';
import { GoogleDriveSection } from './GoogleDriveSection';

export type DisplayTheme = 'standard' | 'sunlight' | 'dark';

interface SettingsModalProps {
  open: boolean;
  t: Translations;
  accountUser: User | null;
  accountSigningIn: boolean;
  accountError: string | null;
  onAccountSignIn: () => Promise<void>;
  onAccountSignOut: () => Promise<void>;
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries?: DiaryEntry[];
  language: Language;
  displayTheme: DisplayTheme;
  installPromptAvailable: boolean;
  isAppInstalled: boolean;
  installError: boolean;
  onInstall: () => Promise<void>;
  driveUser: User | null;
  driveToken: string | null;
  driveNeedsAuth: boolean;
  driveSigningIn: boolean;
  driveAuthError: string | null;
  onDriveSignIn: () => Promise<void>;
  onDriveSignOut: () => Promise<void>;
  onDriveAuthExpired: () => void;
  onRestoreData: (
    profile: PersonalProfile,
    readings: PersonalReading[],
    diaryEntries?: DiaryEntry[]
  ) => void;
  onClose: () => void;
  onSaveProfile: (profile: PersonalProfile) => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeTheme: (theme: DisplayTheme) => void;
  onDeleteAllData: () => Promise<void>;
}

export function SettingsModal({
  open,
  t,
  accountUser,
  accountSigningIn,
  accountError,
  onAccountSignIn,
  onAccountSignOut,
  profile,
  readings,
  diaryEntries = [],
  language,
  displayTheme,
  installPromptAvailable,
  isAppInstalled,
  installError,
  onInstall,
  driveUser,
  driveToken,
  driveNeedsAuth,
  driveSigningIn,
  driveAuthError,
  onDriveSignIn,
  onDriveSignOut,
  onDriveAuthExpired,
  onRestoreData,
  onClose,
  onSaveProfile,
  onChangeLanguage,
  onChangeTheme,
  onDeleteAllData,
}: SettingsModalProps) {
  const [province, setProvince] = useState<RwandaProvince>(profile.province);
  const [district, setDistrict] = useState<string>(profile.district);
  const [crop, setCrop] = useState<string>(profile.crop);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber ?? '');
  const [shareEmailPublicly, setShareEmailPublicly] = useState(
    profile.shareEmailPublicly ?? false
  );
  const [contactConsent, setContactConsent] = useState(
    profile.contactConsent ?? false
  );
  const [savedToast, setSavedToast] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingData, setDeletingData] = useState(false);
  const [offlineMapStats, setOfflineMapStats] =
    useState<OfflineTileCacheStats | null>(null);
  const [confirmingClearMapCache, setConfirmingClearMapCache] = useState(false);
  const [mapCacheNotice, setMapCacheNotice] = useState<string | null>(null);
  const [clearingMapCache, setClearingMapCache] = useState(false);

  useEffect(() => {
    if (open) {
      setProvince(profile.province);
      setDistrict(profile.district);
      setCrop(profile.crop);
      setPhoneNumber(profile.phoneNumber ?? '');
      setShareEmailPublicly(profile.shareEmailPublicly ?? false);
      setContactConsent(profile.contactConsent ?? false);
      setSavedToast(false);
      setConfirmingDelete(false);
      setDeletedNotice(false);
      setDeleteError(null);
      setConfirmingClearMapCache(false);
      setMapCacheNotice(null);
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getSavedMapCacheStats()
      .then((stats) => {
        if (active) setOfflineMapStats(stats);
      })
      .catch((error: unknown) => {
        console.error('Could not read offline map storage usage:', error);
        if (active) setMapCacheNotice(t.settings.offlineMapClearError);
      });
    return () => {
      active = false;
    };
  }, [open, t.settings.offlineMapClearError]);

  const districts = useMemo(() => getDistrictsForProvince(province), [province]);

  if (!open) return null;

  const handleProvinceChange = (next: RwandaProvince) => {
    setProvince(next);
    const list = getDistrictsForProvince(next);
    if (!list.some((d) => d.name === district)) {
      setDistrict(list[0]?.name ?? '');
    }
  };

  const handleSave = () => {
    onSaveProfile({
      province,
      district,
      crop: crop.trim(),
      phoneNumber: phoneNumber.trim(),
      shareEmailPublicly,
      contactConsent,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleConfirmDelete = async () => {
    setDeletingData(true);
    setDeleteError(null);
    try {
      await onDeleteAllData();
      setConfirmingDelete(false);
      setDeletedNotice(true);
    } catch (error) {
      console.error('Could not delete all account data:', error);
      setDeleteError(error instanceof Error ? error.message : t.account.syncError);
    } finally {
      setDeletingData(false);
    }
  };

  const handleClearOfflineMaps = async () => {
    setClearingMapCache(true);
    setMapCacheNotice(null);
    try {
      await clearSavedMapTiles();
      setOfflineMapStats({ tileCount: 0, totalBytes: 0 });
      setConfirmingClearMapCache(false);
      setMapCacheNotice(t.settings.offlineMapsCleared);
    } catch (error) {
      console.error('Could not clear offline map storage:', error);
      setMapCacheNotice(t.settings.offlineMapClearError);
    } finally {
      setClearingMapCache(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settings.title}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-card)] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--text-main)]">
              {t.settings.title}
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              {t.settings.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Optional cloud account */}
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.account.title}
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              {t.account.description}
            </p>
            {accountError && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/60 bg-red-500/10 p-3 text-sm font-semibold text-red-700 dark:text-red-300"
              >
                {accountError}
              </p>
            )}
            {accountUser ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-[var(--text-main)]">
                  {t.account.signedInAs}{' '}
                  {accountUser.email ?? accountUser.displayName ?? ''}
                </p>
                <button
                  type="button"
                  onClick={() => void onAccountSignOut()}
                  className="min-h-[44px] rounded-xl border border-[var(--border-card)] px-4 text-sm font-extrabold text-[var(--text-main)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  {t.account.signOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void onAccountSignIn()}
                disabled={accountSigningIn}
                className="gsi-material-button disabled:opacity-60"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <span className="gsi-material-button-contents">
                    {accountSigningIn
                      ? t.account.signingIn
                      : t.account.signInButton}
                  </span>
                </div>
              </button>
            )}
          </div>

          {/* Location & Crop Defaults */}
          <div className="space-y-4">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.settings.profileSection}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="settings-province"
                  className="block text-sm font-bold text-[var(--text-main)]"
                >
                  {t.common.provinceLabel}
                </label>
                <select
                  id="settings-province"
                  value={province}
                  onChange={(e) => handleProvinceChange(e.target.value as RwandaProvince)}
                  className="mt-1.5 w-full min-h-[48px] px-3 text-sm font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
                >
                  {RWANDA_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-district"
                  className="block text-sm font-bold text-[var(--text-main)]"
                >
                  {t.common.districtLabel}
                </label>
                <select
                  id="settings-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1.5 w-full min-h-[48px] px-3 text-sm font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
                >
                  {districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-crop"
                className="block text-sm font-bold text-[var(--text-main)]"
              >
                {t.common.cropLabel}
              </label>
              <input
                id="settings-crop"
                type="text"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                placeholder={t.add.cropPlaceholder}
                className="mt-1.5 w-full min-h-[48px] px-3.5 text-sm bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-[var(--border-card)] p-4">
              <div>
                <label
                  htmlFor="settings-phone-number"
                  className="block text-sm font-bold text-[var(--text-main)]"
                >
                  {t.settings.phoneNumberLabel}
                </label>
                <input
                  id="settings-phone-number"
                  type="tel"
                  autoComplete="tel"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="+250 7xx xxx xxx"
                  className="mt-1.5 w-full min-h-[48px] px-3.5 text-sm bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
                />
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {t.settings.phoneNumberHint}
                </p>
              </div>

              <label className="flex items-start gap-2 text-sm font-semibold text-[var(--text-main)]">
                <input
                  type="checkbox"
                  checked={shareEmailPublicly}
                  onChange={(event) => setShareEmailPublicly(event.target.checked)}
                  className="mt-1"
                />
                <span>{t.settings.shareEmailLabel}</span>
              </label>

              <label className="flex items-start gap-2 text-sm font-semibold text-[var(--text-main)]">
                <input
                  type="checkbox"
                  checked={contactConsent}
                  onChange={(event) => setContactConsent(event.target.checked)}
                  className="mt-1"
                />
                <span>{t.settings.contactConsentLabel}</span>
              </label>
              <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                {t.settings.contactPublicWarning}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[46px] px-5 py-2 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors cursor-pointer"
              >
                {t.settings.saveProfile}
              </button>
              {savedToast && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2E8B57] dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.settings.profileSaved}</span>
                </span>
              )}
            </div>
          </div>

          {/* Language & Display Mode */}
          <div className="pt-4 border-t border-[var(--border-card)] space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.settings.appearanceSection}
            </h3>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-[var(--text-muted)]">
                {t.settings.languageLabel}
              </span>
              <div className="inline-flex p-1 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl">
                {(['en', 'rw'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onChangeLanguage(lang)}
                    className={`min-h-[40px] px-4 text-xs font-extrabold rounded-lg cursor-pointer ${
                      language === lang
                        ? 'bg-[#0B5C8E] text-white'
                        : 'text-[var(--text-main)]'
                    }`}
                  >
                    {lang === 'en' ? 'English' : 'Kinyarwanda'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-[var(--text-muted)]">
                {t.theme.modeLabel}
              </span>
              <div className="inline-flex p-1 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl">
                {(['standard', 'sunlight', 'dark'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeTheme(mode)}
                    className={`min-h-[40px] px-3 text-xs font-extrabold rounded-lg cursor-pointer ${
                      displayTheme === mode
                        ? 'bg-[#0B5C8E] text-white'
                        : 'text-[var(--text-main)]'
                    }`}
                  >
                    {t.theme[mode]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Installable web app */}
          <div className="pt-4 border-t border-[var(--border-card)] space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.settings.installSection}
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              {t.settings.installDescription}
            </p>
            {isAppInstalled ? (
              <p role="status" className="text-sm font-bold text-[#2E8B57]">
                {t.settings.installedLabel}
              </p>
            ) : (
              <>
                {installPromptAvailable && (
                  <button
                    type="button"
                    onClick={() => void onInstall()}
                    className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold text-white bg-[#0B5C8E] hover:bg-[#08466b] rounded-xl transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    {t.settings.installButton}
                  </button>
                )}
                {installError && (
                  <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
                    {t.settings.installError}
                  </p>
                )}
                <p className="text-sm text-[var(--text-muted)]">
                  {t.settings.installInstructions}
                </p>
              </>
            )}
          </div>

          {/* Offline map storage */}
          <div className="pt-4 border-t border-[var(--border-card)] space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.settings.offlineMapsSection}
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              {t.settings.offlineMapUsage}:{' '}
              {offlineMapStats
                ? `${offlineMapStats.tileCount} · ${formatBytesCompact(offlineMapStats.totalBytes)}`
                : '…'}
            </p>
            {confirmingClearMapCache ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-[var(--text-main)]">
                  {t.settings.confirmClearOfflineMaps}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleClearOfflineMaps()}
                    disabled={clearingMapCache}
                    className="min-h-[44px] px-4 text-sm font-extrabold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-xl cursor-pointer"
                  >
                    {t.settings.confirmClearOfflineMapsButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClearMapCache(false)}
                    disabled={clearingMapCache}
                    className="min-h-[44px] px-4 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-subtle)] rounded-xl cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClearMapCache(true)}
                disabled={
                  clearingMapCache ||
                  !offlineMapStats ||
                  (offlineMapStats.tileCount === 0 && offlineMapStats.totalBytes === 0)
                }
                className="min-h-[44px] inline-flex items-center gap-2 px-4 text-sm font-extrabold text-red-700 dark:text-red-300 bg-[var(--bg-subtle)] hover:bg-red-500/10 disabled:opacity-50 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                {t.settings.clearOfflineMaps}
              </button>
            )}
            {mapCacheNotice && (
              <p
                role={mapCacheNotice === t.settings.offlineMapClearError ? 'alert' : 'status'}
                className={`text-sm font-semibold ${
                  mapCacheNotice === t.settings.offlineMapClearError
                    ? 'text-red-700 dark:text-red-300'
                    : 'text-[#2E8B57]'
                }`}
              >
                {mapCacheNotice}
              </p>
            )}
          </div>

          {/* Google Drive Backup & Restore */}
          <div className="pt-4 border-t border-[var(--border-card)]">
            <GoogleDriveSection
              t={t}
              language={language}
              user={driveUser}
              accessToken={driveToken}
              needsAuth={driveNeedsAuth}
              isSigningIn={driveSigningIn}
              authError={driveAuthError}
              profile={profile}
              readings={readings}
              diaryEntries={diaryEntries}
              onSignIn={onDriveSignIn}
              onSignOut={onDriveSignOut}
              onAuthExpired={onDriveAuthExpired}
              onRestoreData={onRestoreData}
            />
          </div>

          {/* Private Data & Delete All My Data */}
          <div className="pt-4 border-t border-[var(--border-card)] space-y-3">
            <div className="flex items-center gap-2 text-base font-extrabold text-[var(--text-main)]">
              <Lock className="w-4 h-4 text-[#2E8B57]" aria-hidden="true" />
              <span>{t.settings.dangerSection}</span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              {t.settings.dangerDescription}
            </p>

            {deletedNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#2E8B57]/15 border border-[#2E8B57] text-sm font-bold text-[var(--text-main)]"
              >
                {t.settings.deletedConfirmation}
              </div>
            )}
            {deleteError && (
              <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
                {deleteError}
              </p>
            )}

            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-red-700 dark:text-red-300 bg-red-500/10 border border-red-400/50 hover:bg-red-500/20 rounded-xl transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.settings.deleteAllButton}</span>
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-extrabold text-[var(--text-main)]">
                      {t.settings.confirmDeleteTitle}
                    </div>
                    <p className="text-sm text-[var(--text-muted)] mt-0.5">
                      {t.settings.confirmDeleteBody}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleConfirmDelete()}
                    disabled={deletingData}
                    className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-xl cursor-pointer"
                  >
                    {deletingData ? t.common.loading : t.settings.confirmDeleteAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deletingData}
                    className="min-h-[44px] px-4 py-2 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
