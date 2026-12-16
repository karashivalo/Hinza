import { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Droplets,
  Info,
} from 'lucide-react';
import type { Translations } from '../i18n';
import type { DiaryEntry, PersonalAlert, PersonalReading } from '../types';

interface MyImpactScreenProps {
  t: Translations;
  readings: PersonalReading[];
  diaryEntries: DiaryEntry[];
  alerts: PersonalAlert[];
  onAddReading: () => void;
}

export function MyImpactScreen({
  t,
  readings,
  diaryEntries,
  alerts,
  onAddReading,
}: MyImpactScreenProps) {
  const stats = useMemo(() => {
    const uniqueDays = new Set(readings.map((r) => r.recorded_at.slice(0, 10))).size;
    const totalMm = readings.reduce((sum, r) => sum + r.rainfall_mm, 0);
    const photosCount = readings.filter((r) => Boolean(r.photo_data)).length;
    return {
      uniqueDays,
      totalMm,
      photosCount,
      diaryCount: diaryEntries.length,
    };
  }, [readings, diaryEntries]);

  return (
    <section aria-label={t.impact.title} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
            {t.impact.title}
          </h1>
          <p className="text-base text-[var(--text-muted)] max-w-2xl">
            {t.impact.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddReading}
          className="min-h-[48px] px-5 py-2.5 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl cursor-pointer self-start"
        >
          {t.common.addReading}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">
            {t.impact.daysLoggedLabel}
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-[#0B5C8E] dark:text-sky-300 tabular-nums">
            {stats.uniqueDays}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">
            {t.impact.totalRecordedLabel}
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-[var(--text-main)] tabular-nums">
            {stats.totalMm.toFixed(1)} {t.common.mmUnit}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">
            {t.impact.diaryEntriesLabel}
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-[#2E8B57] dark:text-emerald-300 tabular-nums">
            {stats.diaryCount}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">
            {t.impact.photosLoggedLabel}
          </div>
          <div className="mt-1.5 text-3xl font-extrabold text-[var(--text-main)] tabular-nums">
            {stats.photosCount}
          </div>
        </div>
      </div>

      {/* Personal Weather & Farm Alerts */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <Droplets className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[var(--text-main)]">
            {t.impact.alertsHeading}
          </h2>
        </div>

        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                alert.level === 'warning'
                  ? 'bg-amber-500/10 border-amber-500/50'
                  : alert.level === 'good'
                    ? 'bg-[#2E8B57]/10 border-[#2E8B57]/40'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-card)]'
              }`}
            >
              {alert.level === 'warning' ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              ) : alert.level === 'good' ? (
                <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Info className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <div className="text-base font-extrabold text-[var(--text-main)]">
                  {alert.title}
                </div>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">
                  {alert.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6 flex items-start gap-3">
        <Award className="w-6 h-6 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <div className="text-base font-extrabold text-[var(--text-main)] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0B5C8E]" aria-hidden="true" />
            <span>{t.impact.milestoneTitle}</span>
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            {stats.uniqueDays >= 7
              ? t.impact.milestoneReady
              : t.impact.milestoneStart}
          </p>
        </div>
      </div>
    </section>
  );
}
