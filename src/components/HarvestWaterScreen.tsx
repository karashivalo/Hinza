import { useMemo, useState } from 'react';
import { CheckCircle2, CloudRain, Droplets, Home } from 'lucide-react';
import type { Language, Translations } from '../i18n';
import type { PersonalReading } from '../types';

interface HarvestWaterScreenProps {
  t: Translations;
  language: Language;
  readings: PersonalReading[];
  onAddReading: () => void;
}

export function HarvestWaterScreen({
  t,
  language,
  readings,
  onAddReading,
}: HarvestWaterScreenProps) {
  const [roofAreaSqm, setRoofAreaSqm] = useState<number>(30);

  const monthRainMm = useMemo(() => {
    const now = new Date();
    const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return readings
      .filter((r) => r.recorded_at.slice(0, 7) === prefix)
      .reduce((sum, r) => sum + r.rainfall_mm, 0);
  }, [readings]);

  // 1 mm of rain on 1 m² = 1 liter; assume ~80% roof collection efficiency
  const estimatedLiters = Math.round(monthRainMm * roofAreaSqm * 0.8);
  const jerrycans20L = Math.round(estimatedLiters / 20);

  return (
    <section aria-label={t.water.title} className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
          {t.water.title}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-2xl">
          {t.water.subtitle}
        </p>
      </div>

      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B5C8E]/10 text-[#0B5C8E] dark:text-sky-300 flex items-center justify-center shrink-0">
              <Home className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[var(--text-main)]">
                {t.water.calculatorTitle}
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                {t.water.calculatorSubtitle}
              </p>
            </div>
          </div>

          {readings.length === 0 && (
            <button
              type="button"
              onClick={onAddReading}
              className="min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl cursor-pointer"
            >
              {t.common.addReading}
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="roof-area-slider"
            className="flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
          >
            <span>{t.water.roofAreaLabel}</span>
            <span className="text-base font-extrabold text-[#0B5C8E] dark:text-sky-300 tabular-nums">
              {roofAreaSqm} m²
            </span>
          </label>
          <input
            id="roof-area-slider"
            type="range"
            min={10}
            max={120}
            step={5}
            value={roofAreaSqm}
            onChange={(e) => setRoofAreaSqm(Number(e.target.value))}
            className="rain-slider w-full"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
            <div className="text-sm font-bold text-[var(--text-muted)]">
              {t.water.monthRainLabel}
            </div>
            <div className="mt-1 text-3xl font-extrabold text-[var(--text-main)] tabular-nums">
              {monthRainMm.toFixed(1)} {t.common.mmUnit}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
            <div className="text-sm font-bold text-[var(--text-muted)]">
              {t.water.estimatedHarvestLabel}
            </div>
            <div className="mt-1 text-3xl font-extrabold text-[#0B5C8E] dark:text-sky-300 tabular-nums">
              {estimatedLiters.toLocaleString(language === 'rw' ? 'rw-RW' : 'en-US')} L
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
            <div className="text-sm font-bold text-[var(--text-muted)]">
              {t.water.jerrycansLabel}
            </div>
            <div className="mt-1 text-3xl font-extrabold text-[#2E8B57] dark:text-emerald-300 tabular-nums">
              ~{jerrycans20L.toLocaleString(language === 'rw' ? 'rw-RW' : 'en-US')}
            </div>
          </div>
        </div>
      </div>

      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <CloudRain className="w-5 h-5 text-[#2E8B57]" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[var(--text-main)]">
            {t.water.tipsHeading}
          </h2>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {t.water.tips.map((tip) => (
            <li
              key={tip}
              className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] flex items-start gap-2.5 text-sm sm:text-base text-[var(--text-main)]"
            >
              <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)]">
          <Droplets className="w-4 h-4 text-[#0B5C8E]" aria-hidden="true" />
          <span>{t.water.formulaNote}</span>
        </div>
      </div>
    </section>
  );
}
