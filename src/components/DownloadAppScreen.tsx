import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Download, Share2, Smartphone, WifiOff } from 'lucide-react';
import type { Translations } from '../i18n';

interface DownloadAppScreenProps {
  t: Translations;
  isInstalled: boolean;
  hasNativePrompt: boolean;
  installError: boolean;
  onInstall: () => Promise<void>;
}

export function DownloadAppScreen({
  t,
  isInstalled,
  hasNativePrompt,
  installError,
  onInstall,
}: DownloadAppScreenProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [shareFeedback, setShareFeedback] = useState<'copied' | 'fallback' | null>(
    null
  );
  const instructionsRef = useRef<HTMLElement | null>(null);
  const appUrl = window.location.origin;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(appUrl, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B5C8E', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((error: unknown) => {
        console.error('Could not generate app QR code:', error);
      });
    return () => {
      active = false;
    };
  }, [appUrl]);

  const handleInstall = async () => {
    if (hasNativePrompt) {
      await onInstall();
      return;
    }
    instructionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.appTitle,
          text: t.downloadPage.intro,
          url: appUrl,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(appUrl);
      setShareFeedback('copied');
    } catch {
      setShareFeedback('fallback');
    }
  };

  return (
    <section aria-labelledby="download-app-title" className="space-y-6">
      <header className="rounded-3xl bg-[#0B5C8E] px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <h1
              id="download-app-title"
              className="flex items-center gap-3 text-2xl font-extrabold sm:text-3xl"
            >
              <Download className="h-7 w-7 shrink-0" aria-hidden="true" />
              {t.downloadPage.title}
            </h1>
            <p className="text-base leading-relaxed text-blue-50 sm:text-lg">
              {t.downloadPage.intro}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-extrabold text-[#0B5C8E] hover:bg-blue-50"
          >
            {isInstalled ? (
              <Check className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            )}
            {isInstalled
              ? t.downloadPage.installed
              : t.downloadPage.installButton}
          </button>
        </div>
      </header>

      {installError && (
        <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
          {t.settings.installError}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <article
          ref={instructionsRef}
          className="farm-card space-y-4 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 shadow-sm lg:col-span-2 sm:p-6"
        >
          <h2 className="text-xl font-extrabold text-[var(--text-main)]">
            {t.downloadPage.installInstructionsTitle}
          </h2>
          <ul className="space-y-3 text-sm leading-relaxed text-[var(--text-main)] sm:text-base">
            <li className="rounded-xl bg-[var(--bg-subtle)] p-4">
              {t.downloadPage.androidInstructions}
            </li>
            <li className="rounded-xl bg-[var(--bg-subtle)] p-4">
              {t.downloadPage.iosInstructions}
            </li>
            <li className="rounded-xl bg-[var(--bg-subtle)] p-4">
              {t.downloadPage.desktopInstructions}
            </li>
          </ul>
        </article>

        <article className="farm-card flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 text-center shadow-sm">
          <h2 className="font-extrabold text-[var(--text-main)]">
            {t.downloadPage.qrTitle}
          </h2>
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={t.downloadPage.qrTitle}
              className="h-44 w-44 rounded-lg border border-[var(--border-card)] p-2"
            />
          )}
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-card)] px-4 py-2 font-bold text-[#0B5C8E] hover:bg-[var(--bg-subtle)]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            {t.downloadPage.shareButton}
          </button>
          {shareFeedback && (
            <p role="status" className="text-sm font-bold text-[var(--text-muted)]">
              {shareFeedback === 'copied'
                ? t.downloadPage.copied
                : `${t.downloadPage.shareFallback} ${appUrl}`}
            </p>
          )}
        </article>
      </div>

      <aside className="flex gap-3 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-subtle)] p-5">
        <WifiOff
          className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5C8E]"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h2 className="font-extrabold text-[var(--text-main)]">
            {t.downloadPage.offlineTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            {t.downloadPage.offlineDescription}
          </p>
        </div>
      </aside>
    </section>
  );
}
