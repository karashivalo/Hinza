import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CloudRain,
  Droplets,
  Info,
  MapPin,
  RotateCcw,
  Sparkles,
  Sprout,
  UserCheck,
} from 'lucide-react';
import {
  buildRuleBasedAdvice,
  type PersonalAdvicePlan,
} from '../data/rwandaAdviceRules';
import type { Translations } from '../i18n';
import type { AppPageId, PersonalProfile, PersonalReading } from '../types';

interface MyAdviceScreenProps {
  t: Translations;
  profile: PersonalProfile;
  readings: PersonalReading[];
  onAddReading: () => void;
  onOpenPage?: (page: AppPageId) => void;
}

interface SimplifiedWording {
  plantingNote: string;
  seasonComparison: string;
  climateExplanation: string;
  nextTwoWeeksChecklist: string[];
  nextSeasonChecklist: string[];
}

export function MyAdviceScreen({
  t,
  profile,
  readings,
  onAddReading,
  onOpenPage,
}: MyAdviceScreenProps) {
  const [simplified, setSimplified] = useState<SimplifiedWording | null>(null);
  const [simplifying, setSimplifying] = useState(false);
  const [simplifyError, setSimplifyError] = useState<string | null>(null);

  // Derive the user's active province, district, crop, and personal rain totals
  const advicePlan: PersonalAdvicePlan = useMemo(() => {
    const latest = readings[readings.length - 1];
    const activeProvince = latest?.province ?? profile.province;
    const activeDistrict = latest?.district ?? profile.district;
    const activeCrop = latest?.crop || profile.crop || '';

    const now = new Date();
    const toDatePrefix = (daysAgo: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - daysAgo);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
    };

    const cutoff7d = toDatePrefix(7);
    const cutoff14d = toDatePrefix(14);
    const currentMonthPrefix = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}`;

    const recent7dReadings = readings.filter(
      (r) => r.recorded_at.slice(0, 10) >= cutoff7d
    );
    const recent14dReadings = readings.filter(
      (r) => r.recorded_at.slice(0, 10) >= cutoff14d
    );
    const monthReadings = readings.filter(
      (r) => r.recorded_at.slice(0, 7) === currentMonthPrefix
    );

    const recent7dMm = recent7dReadings.reduce((sum, r) => sum + r.rainfall_mm, 0);
    const recent14dMm = recent14dReadings.reduce((sum, r) => sum + r.rainfall_mm, 0);
    const monthRainMm = monthReadings.reduce((sum, r) => sum + r.rainfall_mm, 0);
    const maxSingle14dMm = recent14dReadings.reduce(
      (max, r) => (r.rainfall_mm > max ? r.rainfall_mm : max),
      0
    );

    return buildRuleBasedAdvice(
      {
        province: activeProvince,
        district: activeDistrict,
        userCrop: activeCrop,
        recent7dMm,
        recent14dMm,
        monthRainMm,
        monthReadingCount: monthReadings.length,
        maxSingle14dMm,
        totalReadingsCount: readings.length,
      },
      now
    );
  }, [readings, profile]);

  const handleSimplifyWording = async () => {
    setSimplifying(true);
    setSimplifyError(null);
    try {
      const res = await fetch('/api/advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: advicePlan }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof body.error === 'string' ? body.error : `Request failed (${res.status})`
        );
      }
      setSimplified(body as SimplifiedWording);
    } catch (err) {
      console.error('Could not phrase farming advice:', err);
      setSimplifyError(t.advice.phraseError);
    } finally {
      setSimplifying(false);
    }
  };

  const activePlantingNote =
    simplified?.plantingNote ?? advicePlan.rainStatus.plantingNote;
  const activeComparison =
    simplified?.seasonComparison ?? advicePlan.comparisonSummary;
  const activeClimateText =
    simplified?.climateExplanation ?? advicePlan.climateExplanation;
  const activeNextTwoWeeks =
    simplified?.nextTwoWeeksChecklist ?? advicePlan.nextTwoWeeksChecklist;
  const activeNextSeason =
    simplified?.nextSeasonChecklist ?? advicePlan.nextSeasonChecklist;

  const hasComparisonData =
    advicePlan.typicalMonthlyMm !== null && advicePlan.monthReadingCount > 0;

  return (
    <section aria-label={t.advice.title} className="space-y-6">
      {/* Page Header & Optional Gemini Friendly-Wording Helper */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
            {t.advice.title}
          </h1>
          <p className="text-base text-[var(--text-muted)] max-w-2xl">
            {t.advice.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!simplified ? (
            <button
              type="button"
              disabled={simplifying}
              onClick={handleSimplifyWording}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold text-[#0B5C8E] dark:text-sky-200 bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {simplifying ? t.advice.simplifyingButton : t.advice.simplifyButton}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSimplified(null)}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-subtle)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.advice.resetWordingButton}</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Location, Season & Crop Context Summary */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:text-base">
          <div className="inline-flex items-center gap-2 font-extrabold text-[var(--text-main)]">
            <MapPin className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300 shrink-0" aria-hidden="true" />
            <span>
              {t.advice.locationBannerLabel}: {advicePlan.district}, {advicePlan.province}
            </span>
          </div>
          <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
          <div className="inline-flex items-center gap-2 font-bold text-[var(--text-main)]">
            <Calendar className="w-4 h-4 text-[#2E8B57] shrink-0" aria-hidden="true" />
            <span>
              {advicePlan.season.label} ({advicePlan.season.monthsLabel})
            </span>
          </div>
          {advicePlan.userCrop && (
            <>
              <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
              <div className="inline-flex items-center gap-2 font-bold text-[#2E8B57] dark:text-emerald-300">
                <Sprout className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{advicePlan.userCrop}</span>
              </div>
            </>
          )}
        </div>

        {readings.length === 0 && (
          <button
            type="button"
            onClick={onAddReading}
            className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.common.addReading}
          </button>
        )}
      </div>

      {simplifyError && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-card)] text-sm font-semibold text-[var(--text-muted)]"
        >
          {simplifyError}
        </div>
      )}

      {/* SECTION 1: What to plant now */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
            {t.advice.section1Title}
          </h2>
          <p className="text-base text-[var(--text-muted)]">
            {t.advice.section1Subtitle}
          </p>
        </div>

        {/* Recent rain impact banner */}
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            advicePlan.rainStatus.status === 'heavy'
              ? 'bg-amber-500/10 border-amber-500/50'
              : advicePlan.rainStatus.status === 'low'
                ? 'bg-[#F2B134]/15 border-[#F2B134]'
                : 'bg-[#0B5C8E]/10 border-[#0B5C8E]/30'
          }`}
        >
          {advicePlan.rainStatus.status === 'heavy' ? (
            <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Droplets className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <div className="text-base font-extrabold text-[var(--text-main)]">
              {advicePlan.rainStatus.headline}
            </div>
            <p className="text-sm sm:text-base text-[var(--text-main)]">
              {activePlantingNote}
            </p>
          </div>
        </div>

        {advicePlan.userCropNote && (
          <div className="p-4 rounded-xl bg-[#2E8B57]/10 border border-[#2E8B57]/35 flex items-start gap-3">
            <Sprout className="w-5 h-5 text-[#2E8B57] dark:text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-sm font-extrabold text-[var(--text-main)]">
                {t.advice.yourCropNoteTitle}
              </div>
              <p className="text-sm sm:text-base text-[var(--text-main)] mt-0.5">
                {advicePlan.userCropNote}
              </p>
            </div>
          </div>
        )}

        {/* 3 to 5 Crop Suggestions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {advicePlan.suggestedCrops.map((item) => (
            <div
              key={item.crop}
              className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[var(--text-main)]">
                  {item.crop}
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[var(--text-main)]">
                {item.reason}
              </p>
              <div className="text-xs sm:text-sm font-bold text-[#0B5C8E] dark:text-sky-300">
                {t.advice.bestWindowLabel}: {item.plantingWindow}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: My rain this season */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
          {t.advice.section2Title}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
            <div className="text-sm font-bold text-[var(--text-muted)]">
              {t.advice.myMonthTotalLabel}
            </div>
            <div className="mt-1.5 text-3xl font-extrabold text-[#0B5C8E] dark:text-sky-300 sunlight:text-black tabular-nums">
              {advicePlan.monthRainMm.toFixed(1)} {t.common.mmUnit}
            </div>
            <div className="mt-1 text-sm text-[var(--text-muted)] tabular-nums">
              {advicePlan.monthReadingCount} {t.common.readingsSaved}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
            <div className="text-sm font-bold text-[var(--text-muted)]">
              {t.advice.provinceTypicalLabel} ({advicePlan.province})
            </div>
            <div className="mt-1.5 text-3xl font-extrabold text-[var(--text-main)] tabular-nums">
              {hasComparisonData && advicePlan.typicalMonthlyMm !== null
                ? `${advicePlan.typicalMonthlyMm} ${t.common.mmUnit}`
                : t.advice.noComparisonData}
            </div>
            <div className="mt-1 text-sm text-[var(--text-muted)]">
              {advicePlan.season.label}
            </div>
          </div>
        </div>

        <p className="text-base font-semibold text-[var(--text-main)]">
          {hasComparisonData ? activeComparison : t.advice.noComparisonData}
        </p>
      </div>

      {/* SECTION 3: Climate change: what is happening and how to adapt */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B5C8E]/10 dark:bg-sky-900/40 text-[#0B5C8E] dark:text-sky-300 flex items-center justify-center shrink-0">
            <CloudRain className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
              {t.advice.section3Title}
            </h2>
            <p className="text-base text-[var(--text-main)] leading-relaxed">
              {activeClimateText}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-extrabold text-[var(--text-main)]">
            {t.advice.section3ActionsHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {advicePlan.adaptationActions.map((action) => (
              <div
                key={action.title}
                className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-base font-extrabold text-[var(--text-main)]">
                    {action.title}
                  </div>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">
                    {action.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 4: What next? */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
          {t.advice.section4Title}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.advice.nextTwoWeeksHeading}
            </h3>
            <ul className="space-y-2.5 text-sm sm:text-base text-[var(--text-main)]">
              {activeNextTwoWeeks.map((step) => (
                <li key={step} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-3">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.advice.nextSeasonHeading}
            </h3>
            <ul className="space-y-2.5 text-sm sm:text-base text-[var(--text-main)]">
              {activeNextSeason.map((step) => (
                <li key={step} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#2E8B57]/10 border border-[#2E8B57]/35 flex items-start gap-3">
          <UserCheck className="w-5 h-5 text-[#2E8B57] dark:text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base font-bold text-[var(--text-main)]">
            {advicePlan.agronomistReminder}
          </p>
        </div>
      </div>

      {/* Quick links to personal farm tools */}
      {onOpenPage && (
        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 space-y-3">
          <div className="text-sm font-extrabold text-[var(--text-main)]">
            {t.advice.quickToolsHeading}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {(['water', 'diary', 'impact'] as const).map((pageId) => (
              <button
                key={pageId}
                type="button"
                onClick={() => onOpenPage(pageId)}
                className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-[#0B5C8E] dark:text-sky-300 bg-[var(--bg-subtle)] border border-[var(--border-card)] hover:bg-[var(--bg-canvas)] rounded-xl transition-colors cursor-pointer"
              >
                {t.pages[pageId]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Required RAB / Agronomist Disclaimer */}
      <div className="p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-card)] flex items-start gap-3 text-sm text-[var(--text-muted)]">
        <Info className="w-5 h-5 shrink-0 mt-0.5 text-[#0B5C8E] dark:text-sky-300" aria-hidden="true" />
        <p className="font-semibold">{t.advice.disclaimer}</p>
      </div>
    </section>
  );
}
