import { useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  Hammer,
  MapPin,
  Ruler,
  XCircle,
} from 'lucide-react';
import type { Translations } from '../i18n';
import { classifyRainfall } from '../types';

interface RainGaugeGuideScreenProps {
  t: Translations;
  onUseValueInAddReading: (mm: number) => void;
}

/**
 * RainGaugeGuideScreen — Interactive training & reference page for farmers.
 * Teaches how to build, place, photograph, and read a standard millimetre rain gauge.
 */
export function RainGaugeGuideScreen({
  t,
  onUseValueInAddReading,
}: RainGaugeGuideScreenProps) {
  // Interactive practice water level (0 to 100 mm)
  const [practiceMm, setPracticeMm] = useState<number>(22);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const category = classifyRainfall(practiceMm);
  const levelInfo = t.rainLevels[category.key];

  // SVG coordinate constants for the 0 mm -> 100 mm measuring chamber
  const bottleLeft = 105;
  const bottleWidth = 104;
  const zeroY = 365; // Bottom flat 0 mm line
  const top100Y = 115; // Top 100 mm line
  const scaleHeight = zeroY - top100Y; // 250px total -> 2.5px per 1 mm

  const waterHeight = (practiceMm / 100) * scaleHeight;
  const waterTopY = zeroY - waterHeight;

  // Compute mm value from a tap or click anywhere inside the bottle chamber
  const updateLevelFromClientY = (clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const viewBoxHeight = 420;
    const svgY = ((clientY - rect.top) / rect.height) * viewBoxHeight;
    const rawMm = ((zeroY - svgY) / scaleHeight) * 100;
    const clamped = Math.max(0, Math.min(100, Math.round(rawMm * 2) / 2));
    setPracticeMm(clamped);
  };

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    updateLevelFromClientY(e.clientY);
  };

  const handleSvgTouch = (e: TouchEvent<SVGSVGElement>) => {
    if (e.touches.length > 0) {
      updateLevelFromClientY(e.touches[0].clientY);
    }
  };

  // Water fill color tracks the official rainfall color scale
  const waterFill =
    practiceMm <= 0.09
      ? '#CBD5E1'
      : practiceMm <= 5
        ? '#38BDF8'
        : practiceMm <= 25
          ? '#1976D2'
          : practiceMm <= 50
            ? '#083A63'
            : '#6D28D9';

  const readIcons = [MapPin, Clock, Eye, Droplets, Camera];

  return (
    <section aria-label={t.guide.title} className="space-y-8">
      {/* Page Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
          {t.guide.title}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-2xl">
          {t.guide.subtitle}
        </p>
      </div>

      {/* SECTION 1 & 2: Gauge SVG Illustration + Interactive Practice Reading Tool */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Interactive SVG Rain Gauge Illustration */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <svg
              ref={svgRef}
              viewBox="0 0 430 420"
              onClick={handleSvgClick}
              onTouchMove={handleSvgTouch}
              role="img"
              aria-label={`${t.guide.practiceHeading}: ${practiceMm} ${t.common.mmUnit}`}
              className="w-full max-w-[430px] h-auto cursor-pointer select-none touch-none"
            >
              <defs>
                {/* Clip water cleanly inside the straight-sided clear bottle */}
                <clipPath id="gauge-chamber-clip">
                  <rect
                    x={bottleLeft + 2}
                    y={top100Y - 12}
                    width={bottleWidth - 4}
                    height={scaleHeight + 12}
                    rx="2"
                  />
                </clipPath>
              </defs>

              {/* Ground / Wooden Post Support */}
              <rect
                x={bottleLeft + bottleWidth / 2 - 14}
                y={zeroY + 20}
                width="28"
                height="32"
                rx="4"
                fill="#8D6E63"
              />
              <rect
                x={bottleLeft - 10}
                y={zeroY + 14}
                width={bottleWidth + 20}
                height="10"
                rx="4"
                fill="#5D4037"
              />

              {/* Curved/thick bottle base below 0 mm mark (filled to flat 0 mm line) */}
              <path
                d={`M ${bottleLeft} ${zeroY} L ${bottleLeft} ${zeroY + 14} Q ${bottleLeft + bottleWidth / 2} ${zeroY + 20} ${bottleLeft + bottleWidth} ${zeroY + 14} L ${bottleLeft + bottleWidth} ${zeroY} Z`}
                fill="#DCEEF8"
                stroke="#0B5C8E"
                strokeWidth="2.5"
              />

              {/* Bottle interior background */}
              <rect
                x={bottleLeft}
                y={top100Y - 16}
                width={bottleWidth}
                height={scaleHeight + 16}
                fill="#F0F8FC"
              />

              {/* Dynamic Blue Water Column + curved meniscus */}
              {practiceMm > 0 && (
                <g clipPath="url(#gauge-chamber-clip)">
                  <rect
                    x={bottleLeft}
                    y={waterTopY}
                    width={bottleWidth}
                    height={waterHeight + 2}
                    fill={waterFill}
                    opacity="0.82"
                  />
                  {/* Curved top meniscus (farmers read the bottom of this curve) */}
                  <path
                    d={`M ${bottleLeft} ${waterTopY - 3} Q ${bottleLeft + bottleWidth / 2} ${waterTopY + 5} ${bottleLeft + bottleWidth} ${waterTopY - 3} L ${bottleLeft + bottleWidth} ${waterTopY + 5} L ${bottleLeft} ${waterTopY + 5} Z`}
                    fill={waterFill}
                  />
                  <path
                    d={`M ${bottleLeft + 2} ${waterTopY - 2} Q ${bottleLeft + bottleWidth / 2} ${waterTopY + 4} ${bottleLeft + bottleWidth - 2} ${waterTopY - 2}`}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    opacity="0.85"
                  />
                </g>
              )}

              {/* Bottle outer glass walls */}
              <rect
                x={bottleLeft}
                y={top100Y - 16}
                width={bottleWidth}
                height={scaleHeight + 16}
                fill="none"
                stroke="#0B5C8E"
                strokeWidth="3"
              />

              {/* Subtle glass highlight streak */}
              <rect
                x={bottleLeft + 10}
                y={top100Y - 8}
                width="8"
                height={scaleHeight}
                rx="4"
                fill="#FFFFFF"
                opacity="0.45"
              />

              {/* Funnel sitting cleanly on top of the bottle */}
              <path
                d={`M ${bottleLeft - 24} ${top100Y - 62} L ${bottleLeft + bottleWidth + 24} ${top100Y - 62} L ${bottleLeft + bottleWidth - 18} ${top100Y - 16} L ${bottleLeft + 18} ${top100Y - 16} Z`}
                fill="#E2F1FA"
                stroke="#0B5C8E"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Funnel spout */}
              <rect
                x={bottleLeft + bottleWidth / 2 - 8}
                y={top100Y - 16}
                width="16"
                height="14"
                fill="#CFE8F7"
                stroke="#0B5C8E"
                strokeWidth="2"
              />

              {/* Millimetre Ruler Scale (0 to 100 mm: short tick every 1 mm, long tick + number every 10 mm) */}
              {Array.from({ length: 101 }, (_, mm) => {
                const y = zeroY - mm * 2.5;
                const isMajor = mm % 10 === 0;
                const isMid = mm % 5 === 0 && !isMajor;
                const tickLen = isMajor ? 22 : isMid ? 14 : 7;
                const tickXStart = bottleLeft + bottleWidth - tickLen;

                return (
                  <g key={mm}>
                    <line
                      x1={tickXStart}
                      x2={bottleLeft + bottleWidth}
                      y1={y}
                      y2={y}
                      stroke={isMajor ? '#0B5C8E' : '#3B7599'}
                      strokeWidth={isMajor ? 2 : 1}
                    />
                    {isMajor && (
                      <text
                        x={bottleLeft + bottleWidth + 8}
                        y={y + 4}
                        fontSize="12"
                        fontWeight="700"
                        fill="currentColor"
                        className="text-[var(--text-main)]"
                      >
                        {mm}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* 0 mm flat-bottom reference dashed line across bottle */}
              <line
                x1={bottleLeft}
                x2={bottleLeft + bottleWidth}
                y1={zeroY}
                y2={zeroY}
                stroke="#0B5C8E"
                strokeWidth="2"
                strokeDasharray="4 3"
              />

              {/* Callout Label 1: Funnel */}
              <line x1={bottleLeft + bottleWidth + 16} y1={top100Y - 46} x2="274" y2={top100Y - 46} stroke="#0B5C8E" strokeWidth="1.5" />
              <circle cx={bottleLeft + bottleWidth + 16} cy={top100Y - 46} r="3.5" fill="#0B5C8E" />
              <text x="280" y={top100Y - 42} fontSize="12.5" fontWeight="700" fill="currentColor" className="text-[var(--text-main)]">
                {t.guide.svgLabels.funnel}
              </text>

              {/* Callout Label 2: Scale */}
              <line x1={bottleLeft + bottleWidth + 32} y1={top100Y + 52} x2="274" y2={top100Y + 52} stroke="#0B5C8E" strokeWidth="1.5" />
              <circle cx={bottleLeft + bottleWidth + 32} cy={top100Y + 52} r="3.5" fill="#0B5C8E" />
              <text x="280" y={top100Y + 48} fontSize="12.5" fontWeight="700" fill="currentColor" className="text-[var(--text-main)]">
                {t.guide.svgLabels.scale}
              </text>

              {/* Callout Label 3: Dynamic Water Level */}
              <line
                x1={bottleLeft - 4}
                x2="14"
                y1={Math.max(top100Y, Math.min(zeroY - 6, waterTopY))}
                y2={Math.max(top100Y, Math.min(zeroY - 6, waterTopY))}
                stroke="#2E8B57"
                strokeWidth="2"
              />
              <circle
                cx={bottleLeft - 4}
                cy={Math.max(top100Y, Math.min(zeroY - 6, waterTopY))}
                r="4"
                fill="#2E8B57"
              />
              <rect
                x="6"
                y={Math.max(top100Y - 18, Math.min(zeroY - 42, waterTopY - 36))}
                width="86"
                height="28"
                rx="8"
                fill="#2E8B57"
              />
              <text
                x="49"
                y={Math.max(top100Y - 18, Math.min(zeroY - 42, waterTopY - 36)) + 18}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="800"
                fill="#FFFFFF"
              >
                {practiceMm.toFixed(practiceMm % 1 === 0 ? 0 : 1)} mm
              </text>
              <text
                x="14"
                y={Math.max(top100Y, Math.min(zeroY - 6, waterTopY)) + 16}
                fontSize="11.5"
                fontWeight="700"
                fill="#2E8B57"
              >
                {t.guide.svgLabels.waterLevel.split(' (')[0]}
              </text>

              {/* Callout Label 4: 0 mm flat bottom */}
              <line x1={bottleLeft + bottleWidth + 32} y1={zeroY} x2="274" y2={zeroY} stroke="#F2B134" strokeWidth="2" />
              <circle cx={bottleLeft + bottleWidth + 32} cy={zeroY} r="4" fill="#F2B134" />
              <text x="280" y={zeroY + 4} fontSize="12.5" fontWeight="700" fill="currentColor" className="text-[var(--text-main)]">
                {t.guide.svgLabels.zeroMark}
              </text>
            </svg>
          </div>

          {/* Interactive Practice Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
                {t.guide.practiceHeading}
              </h2>
              <p className="text-base text-[var(--text-muted)]">
                {t.guide.practiceHint}
              </p>
            </div>

            {/* Big Reading Readout + Intensity Badge */}
            <div className="p-5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-3">
              <div className="text-sm font-bold text-[var(--text-muted)]">
                {t.guide.readingPrefix}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="text-4xl sm:text-5xl font-extrabold text-[#0B5C8E] dark:text-sky-300 sunlight:text-black tabular-nums">
                  {practiceMm.toFixed(practiceMm % 1 === 0 ? 0 : 1)} {t.common.mmUnit}
                </div>
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-base ${category.badgeBgClass} ${category.textClass}`}
                >
                  <Droplets className="w-5 h-5 shrink-0" style={{ color: category.color }} aria-hidden="true" />
                  <span>{levelInfo.label}</span>
                </div>
              </div>
              <div className="text-sm font-semibold text-[var(--text-muted)]">
                {levelInfo.description}
              </div>
            </div>

            {/* Slider Control */}
            <div className="space-y-3">
              <label
                htmlFor="practice-rain-slider"
                className="block text-base font-bold text-[var(--text-main)]"
              >
                {t.guide.sliderLabel}
              </label>
              <input
                id="practice-rain-slider"
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={practiceMm}
                onChange={(e) => setPracticeMm(Number(e.target.value))}
                className="rain-slider w-full min-h-[48px]"
              />
              {/* Quick tap presets for easy practice */}
              <div className="grid grid-cols-5 gap-2">
                {[0, 3, 15, 35, 65].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPracticeMm(preset)}
                    className={`min-h-[48px] rounded-xl text-sm font-bold border transition-colors cursor-pointer tabular-nums ${
                      practiceMm === preset
                        ? 'bg-[#0B5C8E] text-white border-[#0B5C8E]'
                        : 'bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-card)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {preset} mm
                  </button>
                ))}
              </div>
            </div>

            {/* Use Value CTA */}
            <button
              type="button"
              onClick={() => onUseValueInAddReading(practiceMm)}
              className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#2E8B57] hover:bg-[#247045] text-white text-base font-extrabold shadow-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <span>{t.guide.useValueButton}</span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 3: How to read your gauge (5 steps with icons) */}
      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
          {t.guide.howToReadHeading}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {t.guide.readSteps.map((step, index) => {
            const Icon = readIcons[index] ?? Droplets;
            return (
              <div
                key={step.title}
                className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-[#0B5C8E]/10 dark:bg-sky-900/40 text-[#0B5C8E] dark:text-sky-300 sunlight:bg-[#0B5C8E] sunlight:text-white flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-[var(--text-main)]">
                    {step.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: How to make your gauge */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#F2B134]/20 text-[#9A6700] dark:text-[#F2B134] sunlight:bg-[#F2B134] sunlight:text-black flex items-center justify-center shrink-0">
            <Hammer className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
            {t.guide.howToMakeHeading}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)] space-y-3">
            <div className="flex items-center gap-2 text-base font-extrabold text-[var(--text-main)]">
              <Ruler className="w-5 h-5 text-[#0B5C8E] dark:text-sky-300" aria-hidden="true" />
              <span>{t.guide.materialsHeading}</span>
            </div>
            <ul className="space-y-2.5 text-base text-[var(--text-main)]">
              {t.guide.materials.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-base font-extrabold text-[var(--text-main)]">
              {t.guide.makeStepsHeading}
            </h3>
            <ol className="space-y-3 text-base text-[var(--text-muted)]">
              {t.guide.makeSteps.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#0B5C8E] text-white text-sm font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {/* Cooperative Bottle Consistency Highlight */}
            <div className="p-4 rounded-xl bg-[#F2B134]/15 border border-[#F2B134] flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#9A6700] dark:text-[#F2B134] sunlight:text-black shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                {t.guide.sameBottleNote}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: Good photo / Bad photo tips card */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
          {t.guide.photoTipsHeading}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Good photo */}
          <div className="p-5 rounded-xl bg-[#2E8B57]/10 border border-[#2E8B57]/40 space-y-4">
            <div className="flex items-center gap-2.5 text-lg font-extrabold text-[#2E8B57] dark:text-emerald-300 sunlight:text-black">
              <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{t.guide.goodPhotoTitle}</span>
            </div>

            {/* Simple visual diagram of a good photo */}
            <svg viewBox="0 0 260 120" className="w-full max-w-[260px] h-auto rounded-lg bg-white border border-emerald-300" aria-hidden="true">
              <rect x="0" y="0" width="260" height="120" fill="#F6FAF8" />
              <rect x="98" y="14" width="44" height="92" fill="#E2F1FA" stroke="#0B5C8E" strokeWidth="2" />
              <rect x="100" y="64" width="40" height="40" fill="#1976D2" opacity="0.85" />
              {[25, 40, 55, 70, 85, 100].map((y) => (
                <line key={y} x1="130" x2="142" y1={y} y2={y} stroke="#0B5C8E" strokeWidth="1.5" />
              ))}
              <rect x="152" y="22" width="38" height="20" rx="4" fill="#F2B134" />
              <text x="171" y="36" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0F2433">#04</text>
              <line x1="40" y1="64" x2="94" y2="64" stroke="#2E8B57" strokeWidth="2" strokeDasharray="4 2" />
              <circle cx="30" cy="64" r="8" fill="#2E8B57" />
            </svg>

            <ul className="space-y-2 text-base text-[var(--text-main)]">
              {t.guide.goodPhotoTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#2E8B57] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Bad photo */}
          <div className="p-5 rounded-xl bg-red-500/10 border border-red-400/40 space-y-4">
            <div className="flex items-center gap-2.5 text-lg font-extrabold text-red-700 dark:text-red-300 sunlight:text-black">
              <XCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{t.guide.badPhotoTitle}</span>
            </div>

            {/* Simple visual diagram of a tilted/glared bad photo */}
            <svg viewBox="0 0 260 120" className="w-full max-w-[260px] h-auto rounded-lg bg-white border border-red-300" aria-hidden="true">
              <rect x="0" y="0" width="260" height="120" fill="#FEF2F2" />
              <g transform="rotate(-14 130 60)">
                <rect x="108" y="36" width="44" height="92" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
                <rect x="110" y="76" width="40" height="48" fill="#38BDF8" opacity="0.55" />
              </g>
              <circle cx="136" cy="52" r="18" fill="#F2B134" opacity="0.55" />
              <line x1="20" y1="20" x2="240" y2="100" stroke="#DC2626" strokeWidth="3" opacity="0.6" />
            </svg>

            <ul className="space-y-2 text-base text-[var(--text-main)]">
              {t.guide.badPhotoTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
