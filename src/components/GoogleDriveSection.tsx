import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Language, Translations } from '../i18n';
import {
  createBackupFile,
  deleteDriveFile,
  downloadAndValidateBackup,
  DRIVE_BACKUP_FILENAME,
  DriveAuthError,
  exportCsvToDrive,
  findExistingBackupFile,
  listRainMapDriveFiles,
  overwriteBackupFile,
  sanitizeDriveWebLink,
  type DriveFileSummary,
} from '../services/googleDriveBackup';
import type { DiaryEntry, PersonalProfile, PersonalReading } from '../types';

type PendingDriveAction =
  | { type: 'overwrite'; file: DriveFileSummary }
  | { type: 'restore'; file: DriveFileSummary }
  | { type: 'delete'; file: DriveFileSummary };

interface GoogleDriveSectionProps {
  t: Translations;
  language: Language;
  user: User | null;
  accessToken: string | null;
  needsAuth: boolean;
  isSigningIn: boolean;
  authError: string | null;
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries?: DiaryEntry[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthExpired: () => void;
  onRestoreData: (
    profile: PersonalProfile,
    readings: PersonalReading[],
    diaryEntries?: DiaryEntry[]
  ) => void;
}

export function GoogleDriveSection({
  t,
  language,
  user,
  accessToken,
  needsAuth,
  isSigningIn,
  authError,
  profile,
  readings,
  diaryEntries = [],
  onSignIn,
  onSignOut,
  onAuthExpired,
  onRestoreData,
}: GoogleDriveSectionProps) {
  const [files, setFiles] = useState<DriveFileSummary[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [busyAction, setBusyAction] = useState<
    'backup' | 'csv' | 'restore' | 'delete' | null
  >(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingDriveAction | null>(
    null
  );

  const loadFiles = useCallback(async () => {
    if (!accessToken) {
      setFiles([]);
      return;
    }
    setLoadingFiles(true);
    setErrorMessage(null);
    try {
      const list = await listRainMapDriveFiles(accessToken);
      setFiles(list);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired();
        setErrorMessage(t.drive.authError);
      } else {
        console.error('Could not load Google Drive files:', err);
        setErrorMessage(t.drive.loadError);
      }
    } finally {
      setLoadingFiles(false);
    }
  }, [accessToken, onAuthExpired]);

  useEffect(() => {
    if (accessToken && !needsAuth) {
      void loadFiles();
    } else {
      setFiles([]);
    }
  }, [accessToken, needsAuth, loadFiles]);

  const handleBackupClick = async () => {
    if (!accessToken) return;
    setBusyAction('backup');
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const existing = await findExistingBackupFile(accessToken);
      if (existing) {
        // Explicit user confirmation required before overwriting existing Drive file
        setPendingAction({ type: 'overwrite', file: existing });
        setBusyAction(null);
        return;
      }
      await createBackupFile(accessToken, profile, readings, diaryEntries);
      setStatusMessage(t.drive.backupCreatedMsg);
      await loadFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired();
        setErrorMessage(t.drive.authError);
      } else {
        console.error('Could not save backup to Google Drive:', err);
        setErrorMessage(t.drive.backupError);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCsv = async () => {
    if (!accessToken) return;
    setBusyAction('csv');
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await exportCsvToDrive(accessToken, readings);
      setStatusMessage(t.drive.csvExportedMsg);
      await loadFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired();
        setErrorMessage(t.drive.authError);
      } else {
        console.error('Could not export CSV to Google Drive:', err);
        setErrorMessage(t.drive.csvError);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmPendingAction = async () => {
    if (!accessToken || !pendingAction) return;

    const action = pendingAction;
    setPendingAction(null);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (action.type === 'overwrite') {
        setBusyAction('backup');
        await overwriteBackupFile(
          accessToken,
          action.file.id,
          profile,
          readings,
          diaryEntries
        );
        setStatusMessage(t.drive.backupUpdatedMsg);
        await loadFiles();
      } else if (action.type === 'restore') {
        setBusyAction('restore');
        const restored = await downloadAndValidateBackup(accessToken, action.file.id);
        onRestoreData(restored.profile, restored.readings, restored.diaryEntries);
        setStatusMessage(t.drive.restoredMsg);
      } else if (action.type === 'delete') {
        setBusyAction('delete');
        await deleteDriveFile(accessToken, action.file.id);
        setStatusMessage(t.drive.deletedMsg);
        await loadFiles();
      }
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired();
        setErrorMessage(t.drive.authError);
      } else {
        console.error('Google Drive action failed:', err);
        setErrorMessage(t.drive.actionError);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const formatFileSize = (sizeStr?: string) => {
    const bytes = Number(sizeStr);
    if (!Number.isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  const formatModified = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleString(language === 'rw' ? 'rw-RW' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const showSignIn = needsAuth || !accessToken;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5">
        <Cloud
          className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-base font-extrabold text-[var(--text-main)]">
            {t.drive.title}
          </h3>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {t.drive.subtitle}
          </p>
        </div>
      </div>

      {(authError || errorMessage) && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-500/10 border border-red-400/60 text-sm font-bold text-red-700 dark:text-red-300"
        >
          {errorMessage || authError}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[#2E8B57]/15 border border-[#2E8B57] text-sm font-bold text-[var(--text-main)] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#2E8B57] shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {showSignIn ? (
        <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-3">
          <p className="text-sm text-[var(--text-muted)]">{t.drive.signInHint}</p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={isSigningIn}
            className="gsi-material-button"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isSigningIn ? t.drive.signingIn : t.drive.signInButton}
              </span>
              <span style={{ display: 'none' }}>{t.drive.signInButton}</span>
            </div>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Signed-in user bar */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 text-sm">
              <span className="text-[var(--text-muted)]">{t.drive.signedInAs} </span>
              <span className="font-extrabold text-[var(--text-main)] break-all">
                {user?.email || user?.displayName || 'Google Account'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-extrabold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-canvas)] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.drive.signOutButton}</span>
            </button>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleBackupClick()}
              disabled={busyAction !== null}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold text-white bg-[#0B5C8E] hover:bg-[#094a73] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>
                {busyAction === 'backup' ? t.drive.backingUp : t.drive.backupButton}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportCsv()}
              disabled={busyAction !== null || readings.length === 0}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2E8B57]" aria-hidden="true" />
              <span>
                {busyAction === 'csv' ? t.drive.exportingCsv : t.drive.exportCsvButton}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void loadFiles()}
              disabled={loadingFiles || busyAction !== null}
              aria-label={t.drive.refreshButton}
              title={t.drive.refreshButton}
              className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center px-3 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingFiles ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Explicit Confirmation Dialog for Mutating / Destructive Drive Operations */}
          {pendingAction && (
            <div
              role="alertdialog"
              aria-modal="false"
              className="p-4 rounded-xl bg-amber-500/10 border border-amber-500 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[var(--text-main)]">
                    {pendingAction.type === 'overwrite'
                      ? t.drive.confirmOverwriteTitle
                      : pendingAction.type === 'restore'
                        ? t.drive.confirmRestoreTitle
                        : t.drive.confirmDeleteTitle}
                  </div>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">
                    {pendingAction.type === 'overwrite'
                      ? t.drive.confirmOverwriteBody
                      : pendingAction.type === 'restore'
                        ? t.drive.confirmRestoreBody
                        : t.drive.confirmDeleteBody}{' '}
                    <span className="font-bold text-[var(--text-main)]">
                      ({pendingAction.file.name})
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleConfirmPendingAction()}
                  className={`min-h-[44px] px-4 py-2 text-sm font-extrabold text-white rounded-xl cursor-pointer ${
                    pendingAction.type === 'delete'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-[#0B5C8E] hover:bg-[#094a73]'
                  }`}
                >
                  {pendingAction.type === 'overwrite'
                    ? t.drive.confirmOverwriteAction
                    : pendingAction.type === 'restore'
                      ? t.drive.confirmRestoreAction
                      : t.drive.confirmDeleteAction}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="min-h-[44px] px-4 py-2 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl cursor-pointer"
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}

          {/* Rain Map Drive Files List */}
          <div className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] overflow-hidden">
            <div className="px-4 py-2.5 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] text-xs font-extrabold text-[var(--text-muted)]">
              {t.drive.filesHeading}
            </div>

            {loadingFiles ? (
              <div className="p-4 text-sm text-[var(--text-muted)]">
                {t.common.loading}
              </div>
            ) : files.length === 0 ? (
              <div className="p-4 text-sm text-[var(--text-muted)]">
                {t.drive.noFilesYet}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-card)]">
                {files.map((file) => {
                  const isJsonBackup =
                    file.mimeType === 'application/json' ||
                    file.name === DRIVE_BACKUP_FILENAME ||
                    file.name.endsWith('.json');
                  const safeLink = sanitizeDriveWebLink(file.webViewLink);

                  return (
                    <li
                      key={file.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[var(--text-main)] truncate">
                          {file.name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] tabular-nums">
                          {formatModified(file.modifiedTime)}
                          {file.size ? ` · ${formatFileSize(file.size)}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isJsonBackup && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({ type: 'restore', file })
                            }
                            disabled={busyAction !== null}
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-extrabold text-[#2E8B57] dark:text-emerald-300 bg-[#2E8B57]/10 border border-[#2E8B57]/40 hover:bg-[#2E8B57]/20 rounded-lg cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.drive.restoreButton}</span>
                          </button>
                        )}

                        {safeLink && (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.drive.openInDrive}
                            title={t.drive.openInDrive}
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[#0B5C8E] dark:hover:text-sky-300 rounded-lg border border-[var(--border-card)]"
                          >
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({ type: 'delete', file })
                          }
                          disabled={busyAction !== null}
                          aria-label={t.drive.deleteFileButton}
                          title={t.drive.deleteFileButton}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-red-600 rounded-lg border border-[var(--border-card)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
