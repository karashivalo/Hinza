import {
  ArrowRight,
  BookOpen,
  CloudRain,
  MapPinned,
  Sprout,
} from 'lucide-react';
import type { Translations } from '../i18n';

interface IntroductionScreenProps {
  t: Translations;
  accountEmail: string | null;
  accountSigningIn: boolean;
  accountError: string | null;
  onAccountSignIn: () => void;
  onOpenMap: () => void;
  onAddReading: () => void;
}

const featureIcons = [MapPinned, CloudRain, Sprout, BookOpen] as const;

export function IntroductionScreen({
  t,
  accountEmail,
  accountSigningIn,
  accountError,
  onAccountSignIn,
  onOpenMap,
  onAddReading,
}: IntroductionScreenProps) {
  const features = [
    {
      Icon: featureIcons[0],
      title: t.intro.mapTitle,
      description: t.intro.mapDescription,
      color: 'text-[#0B5C8E] bg-[#0B5C8E]/10',
    },
    {
      Icon: featureIcons[1],
      title: t.intro.readingTitle,
      description: t.intro.readingDescription,
      color: 'text-[#0B5C8E] bg-[#0B5C8E]/10',
    },
    {
      Icon: featureIcons[2],
      title: t.intro.adviceTitle,
      description: t.intro.adviceDescription,
      color: 'text-[#2E8B57] bg-[#2E8B57]/10',
    },
    {
      Icon: featureIcons[3],
      title: t.intro.historyTitle,
      description: t.intro.historyDescription,
      color: 'text-[#2E8B57] bg-[#2E8B57]/10',
    },
  ];

  return (
    <section aria-labelledby="intro-title" className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-[#0B5C8E] px-6 py-10 text-white shadow-lg sm:px-10 sm:py-14 lg:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full border-[32px] border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-24 h-56 w-56 rounded-full border-[28px] border-[#38BDF8]/20"
        />
        <div className="relative max-w-3xl space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-extrabold tracking-wide text-sky-100">
            <CloudRain className="h-4 w-4" aria-hidden="true" />
            {t.intro.eyebrow}
          </p>
          <h1
            id="intro-title"
            className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl"
          >
            {t.intro.title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-blue-50 sm:text-lg">
            {t.intro.subtitle}
          </p>
          <div className="max-w-3xl space-y-2 border-l-2 border-[#F2B134] pl-4">
            <p className="text-base font-bold leading-relaxed text-white sm:text-lg">
              {t.intro.platformStatement}
            </p>
            <p className="text-lg font-extrabold tracking-tight text-[#F2B134] sm:text-xl">
              {t.intro.tagline}
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            {!accountEmail && (
              <button
                type="button"
                onClick={onAccountSignIn}
                disabled={accountSigningIn}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2B134] px-5 py-3 font-extrabold text-[#14212b] transition-colors hover:bg-amber-300 disabled:cursor-wait disabled:opacity-70"
              >
                {accountSigningIn ? t.account.signingIn : t.intro.accountAction}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-extrabold text-[#0B5C8E] transition-colors hover:bg-blue-50"
            >
              {t.intro.mapAction}
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onAddReading}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/50 px-5 py-3 font-extrabold text-white transition-colors hover:bg-white/10"
            >
              {t.common.addReading}
            </button>
          </div>
          {accountEmail && (
            <p className="text-sm font-bold text-blue-50" role="status">
              {t.account.signedInAs} {accountEmail}
            </p>
          )}
          {accountError && (
            <p
              className="max-w-2xl rounded-xl border border-red-200/50 bg-red-950/30 px-4 py-3 text-sm font-semibold text-white"
              role="alert"
            >
              {accountError}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {features.map(({ Icon, title, description, color }) => (
          <article
            key={title}
            className="farm-card flex gap-4 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 shadow-sm sm:p-6"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                {title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {description}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 shadow-sm sm:p-7">
        <h2 className="mb-5 text-xl font-extrabold text-[var(--text-main)] sm:text-2xl">
          {t.intro.howTitle}
        </h2>
        <ol className="grid gap-5 md:grid-cols-3">
          {t.intro.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2E8B57]/10 text-sm font-extrabold text-[#2E8B57]">
                {index + 1}
              </span>
              <div className="space-y-1">
                <h3 className="font-extrabold text-[var(--text-main)]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
