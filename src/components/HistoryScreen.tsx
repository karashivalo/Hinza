import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Camera, Droplets, Plus, Trash2 } from 'lucide-react';
import type { Language, Translations } from '../i18n';
import {
  classifyRainfall,
  type DiaryEntry,
  type PersonalProfile,
  type PersonalReading,
} from '../types';
import { GoogleDriveSection } from './GoogleDriveSection';

interface HistoryScreenProps {
  t: Translations;
  language: Language;
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries?: DiaryEntry[];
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
  onAddReading: () => void;
  onDeleteReading: (readingId: string) => void;
  onPreviewPhoto: (src: string, caption: string) => void;
}

type RangeFilter = '7d' | '14d' | 'all';
type ChartType = 'bar' | 'line';

export function HistoryScreen({
  t,
  language,
  profile,
  readings,
  diaryEntries = [],
  driveUser,
  driveToken,
  driveNeedsAuth,
  driveSigningIn,
  driveAuthError,
  onDriveSignIn,
  onDriveSignOut,
  onDriveAuthExpired,
  onRestoreData,
  onAddReading,
  onDeleteReading,
  onPreviewPhoto,
}: HistoryScreenProps) {
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [range, setRange] = useState<RangeFilter>('14d');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [hoveredReadingId, setHoveredReadingId] = useState<string | null>(null);

  const userDistricts = useMemo(() => {
    return Array.from(new Set(readings.map((r) => r.district))).sort();
  }, [readings]);

  const filteredReadings = useMemo(() => {
    let list = readings;
    if (districtFilter !== 'ALL') {
      list = list.filter((r) => r.district === districtFilter);
    }
    if (range === 'all') return list;
    const days = range === '7d' ? 7 : 14;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    return list.filter((r) => r.recorded_at.slice(0, 10) >= cutoffStr);
  }, [readings, districtFilter, range]);

  const stats = useMemo(() => {
    if (filteredReadings.length === 0) {
      return {
        latestMm: null as number | null,
        latestDate: '—',
        totalMm: 0,
        rainyCount: 0,
        peakMm: 0,
        peakDate: '—',
      };
    }
    const latest = filteredReadings[filteredReadings.length - 1];
    const totalMm = filteredReadings.reduce((sum, r) => sum + r.rainfall_mm, 0);
    const rainyCount = filteredReadings.filter((r) => r.rainfall_mm > 0.1).length;
    const peak = filteredReadings.reduce((best, cur) =>
      cur.rainfall_mm > best.rainfall_mm ? cur : best
    );
    return {
      latestMm: latest.rainfall_mm,
      latestDate: latest.recorded_at.slice(0, 10),
      totalMm,
      rainyCount,
      peakMm: peak.rainfall_mm,
      peakDate: peak.recorded_at.slice(0, 10),
    };
  }, [filteredReadings]);

  const activeHoverReading = useMemo(() => {
    if (filteredReadings.length === 0) return null;
    return (
      filteredReadings.find((r) => r.id === hoveredReadingId) ??
      filteredReadings[filteredReadings.length - 1]
    );
  }, [filteredReadings, hoveredReadingId]);

  // SVG chart layout
  const chartWidth = 860;
  const chartHeight = 300;
  const padLeft = 50;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 48;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;

  const maxY = useMemo(() => {
    const peak = Math.max(20, ...filteredReadings.map((r) => r.rainfall_mm));
    return Math.ceil(peak / 10) * 10;
  }, [filteredReadings]);

  const yTicks = [0, Math.round(maxY / 2), maxY];

  const formatShortDate = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return iso.slice(0, 10);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString(language === 'rw' ? 'rw-RW' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <section aria-label={t.history.title} className="space-y-6">
      {/* Header & personal filter controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
            {t.history.title}
          </h1>
          <p className="text-base text-[var(--text-muted)] max-w-2xl">
            {t.history.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {userDistricts.length > 1 && (
            <>
              <label htmlFor="history-district-select" className="sr-only">
                {t.history.filterAllDistricts}
              </label>
              <select
                id="history-district-select"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="min-h-[48px] px-4 text-sm font-bold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
              >
                <option value="ALL">{t.history.filterAllDistricts}</option>
                {userDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </>
          )}

          <div
            role="group"
            aria-label={t.common.dateRange}
            className="inline-flex items-center p-1 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl"
          >
            {(
              [
                ['7d', t.history.range7d],
                ['14d', t.history.range14d],
                ['all', t.history.rangeAll],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRange(val)}
                className={`min-h-[42px] px-3.5 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === val
                    ? 'bg-[#0B5C8E] text-white shadow-sm'
                    : 'text-[var(--text-main)] hover:bg-[var(--bg-card)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label={t.common.chartStyle}
            className="inline-flex items-center p-1 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl"
          >
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`min-h-[42px] px-3.5 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartType === 'bar'
                  ? 'bg-[#0B5C8E] text-white shadow-sm'
                  : 'text-[var(--text-main)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {t.history.bars}
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`min-h-[42px] px-3.5 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartType === 'line'
                  ? 'bg-[#0B5C8E] text-white shadow-sm'
                  : 'text-[var(--text-main)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {t.history.line}
            </button>
          </div>
        </div>
      </div>

      {/* 3 Big Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.history.latestReading}</div>
          <div className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tabular-nums">
            {stats.latestMm !== null ? `${stats.latestMm.toFixed(1)} ${t.common.mmUnit}` : '—'}
          </div>
          {stats.latestMm !== null && (() => {
            const c = classifyRainfall(stats.latestMm);
            return (
              <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-muted)]">
                <Droplets className="w-4 h-4 shrink-0" style={{ color: c.color }} aria-hidden="true" />
                <span>
                  {t.rainLevels[c.key].label} · {stats.latestDate}
                </span>
              </div>
            );
          })()}
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.history.totalRain}</div>
          <div className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#0B5C8E] dark:text-sky-300 sunlight:text-black tabular-nums">
            {stats.totalMm.toFixed(1)} {t.common.mmUnit}
          </div>
          <div className="mt-1.5 text-sm font-semibold text-[var(--text-muted)] tabular-nums">
            {stats.rainyCount} {t.history.rainyDays.toLowerCase()}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.history.peakRain}</div>
          <div className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tabular-nums">
            {stats.peakMm.toFixed(1)} {t.common.mmUnit}
          </div>
          <div className="mt-1.5 text-sm font-semibold text-[var(--text-muted)] tabular-nums">
            {stats.peakDate}
          </div>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[var(--border-card)]">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text-main)]">
              {t.history.title}
            </h2>
            <div className="text-sm text-[var(--text-muted)]">
              {filteredReadings.length} {t.common.readingsSaved}
            </div>
          </div>

          {activeHoverReading && (() => {
            const cat = classifyRainfall(activeHoverReading.rainfall_mm);
            return (
              <div className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl px-3.5 py-2 tabular-nums">
                <Droplets className="w-4 h-4 shrink-0" style={{ color: cat.color }} aria-hidden="true" />
                <span>
                  {activeHoverReading.recorded_at.replace('T', ' ')} ·{' '}
                  {activeHoverReading.rainfall_mm.toFixed(1)} {t.common.mmUnit} ({t.rainLevels[cat.key].label})
                </span>
              </div>
            );
          })()}
        </div>

        {filteredReadings.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center gap-4 text-center px-4">
            <div className="text-base font-bold text-[var(--text-main)]">
              {t.history.emptyTitle}
            </div>
            <button
              type="button"
              onClick={onAddReading}
              className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>{t.history.logFirstReading}</span>
            </button>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full min-w-[540px] h-auto select-none"
              role="img"
              aria-label={t.history.title}
            >
              {yTicks.map((tick) => {
                const y = padTop + innerHeight - (tick / maxY) * innerHeight;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      x2={chartWidth - padRight}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      className="text-[var(--border-card)]"
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fontWeight="700"
                      fill="currentColor"
                      className="text-[var(--text-muted)]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              <text
                x={14}
                y={padTop - 10}
                fontSize="12"
                fontWeight="700"
                fill="currentColor"
                className="text-[var(--text-muted)]"
              >
                {t.common.mmUnit}
              </text>

              {chartType === 'bar' ? (
                filteredReadings.map((reading, index) => {
                  const slotWidth = innerWidth / filteredReadings.length;
                  const barWidth = Math.max(14, Math.min(46, slotWidth * 0.62));
                  const x = padLeft + index * slotWidth + (slotWidth - barWidth) / 2;
                  const barHeight = Math.max(
                    reading.rainfall_mm > 0 ? 4 : 2,
                    (reading.rainfall_mm / maxY) * innerHeight
                  );
                  const y = padTop + innerHeight - barHeight;
                  const cat = classifyRainfall(reading.rainfall_mm);
                  const isActive = activeHoverReading?.id === reading.id;

                  return (
                    <g
                      key={reading.id}
                      onMouseEnter={() => setHoveredReadingId(reading.id)}
                      onClick={() => setHoveredReadingId(reading.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx={6}
                        fill={cat.color}
                        opacity={isActive ? 1 : 0.85}
                        stroke={isActive ? '#F2B134' : 'none'}
                        strokeWidth={isActive ? 2.5 : 0}
                      />
                      {filteredReadings.length <= 16 && (
                        <text
                          x={x + barWidth / 2}
                          y={y - 7}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="800"
                          fill="currentColor"
                          className="text-[var(--text-main)]"
                        >
                          {reading.rainfall_mm.toFixed(1)}
                        </text>
                      )}
                      {(filteredReadings.length <= 12 || index % 2 === 0) && (
                        <text
                          x={x + barWidth / 2}
                          y={chartHeight - 16}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="600"
                          fill="currentColor"
                          className="text-[var(--text-muted)]"
                        >
                          {formatShortDate(reading.recorded_at)}
                        </text>
                      )}
                    </g>
                  );
                })
              ) : (
                <>
                  <polyline
                    fill="none"
                    stroke="#0B5C8E"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={filteredReadings
                      .map((r, index) => {
                        const stepX =
                          filteredReadings.length > 1
                            ? innerWidth / (filteredReadings.length - 1)
                            : innerWidth / 2;
                        const x =
                          filteredReadings.length > 1
                            ? padLeft + index * stepX
                            : padLeft + innerWidth / 2;
                        const y = padTop + innerHeight - (r.rainfall_mm / maxY) * innerHeight;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {filteredReadings.map((reading, index) => {
                    const stepX =
                      filteredReadings.length > 1
                        ? innerWidth / (filteredReadings.length - 1)
                        : innerWidth / 2;
                    const x =
                      filteredReadings.length > 1
                        ? padLeft + index * stepX
                        : padLeft + innerWidth / 2;
                    const y = padTop + innerHeight - (reading.rainfall_mm / maxY) * innerHeight;
                    const cat = classifyRainfall(reading.rainfall_mm);
                    const isActive = activeHoverReading?.id === reading.id;

                    return (
                      <g
                        key={reading.id}
                        onMouseEnter={() => setHoveredReadingId(reading.id)}
                        onClick={() => setHoveredReadingId(reading.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isActive ? 8 : 6}
                          fill={cat.color}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        {(filteredReadings.length <= 12 || index % 2 === 0) && (
                          <text
                            x={x}
                            y={chartHeight - 16}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                            fill="currentColor"
                            className="text-[var(--text-muted)]"
                          >
                            {formatShortDate(reading.recorded_at)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
          </div>
        )}
      </div>

      {/* Personal Readings Logbook Table */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-[var(--text-main)]">
            {t.history.logbookHeading} ({filteredReadings.length})
          </h3>
          <button
            type="button"
            onClick={onAddReading}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-sm font-extrabold text-[#2E8B57] dark:text-emerald-300 hover:underline cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.history.addReadingButton}</span>
          </button>
        </div>

        {filteredReadings.length === 0 ? (
          <div className="p-6 text-base text-[var(--text-muted)] text-center">
            {t.common.noReadingsEmpty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-card)] text-xs font-extrabold text-[var(--text-muted)]">
                  <th className="py-3 px-5">{t.history.colDate}</th>
                  <th className="py-3 px-4">{t.history.colLocation}</th>
                  <th className="py-3 px-4 text-right">{t.history.colRain}</th>
                  <th className="py-3 px-4">{t.history.colLevel}</th>
                  <th className="py-3 px-4">{t.history.colCrop}</th>
                  <th className="py-3 px-4">{t.history.colNotes}</th>
                  <th className="py-3 px-4">{t.history.colPhoto}</th>
                  <th className="py-3 px-5 text-right">{t.history.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-card)] text-sm sm:text-base">
                {[...filteredReadings].reverse().map((r) => {
                  const cat = classifyRainfall(r.rainfall_mm);
                  const levelText = t.rainLevels[cat.key].label;
                  return (
                    <tr key={r.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="py-3 px-5 font-semibold text-[var(--text-main)] whitespace-nowrap tabular-nums">
                        {r.recorded_at.replace('T', ' ')}
                      </td>
                      <td className="py-3 px-4 text-sm font-semibold text-[var(--text-main)] whitespace-nowrap">
                        {r.district} · {r.province}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-[var(--text-main)] tabular-nums whitespace-nowrap">
                        {r.rainfall_mm.toFixed(1)} {t.common.mmUnit}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold ${cat.badgeBgClass} ${cat.textClass}`}
                        >
                          <Droplets className="w-3.5 h-3.5 shrink-0" style={{ color: cat.color }} aria-hidden="true" />
                          <span>{levelText}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-[var(--text-main)] whitespace-nowrap">
                        {r.crop || '—'}
                      </td>
                      <td className="py-3 px-4 text-sm text-[var(--text-muted)] max-w-xs truncate">
                        {r.notes || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {r.photo_data ? (
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewPhoto(
                                r.photo_data!,
                                `${r.district} — ${r.rainfall_mm.toFixed(1)} mm (${r.recorded_at.replace('T', ' ')})`
                              )
                            }
                            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-[#0B5C8E] dark:text-sky-300 hover:underline cursor-pointer"
                          >
                            <Camera className="w-4 h-4" aria-hidden="true" />
                            <span>{t.history.viewPhoto}</span>
                          </button>
                        ) : (
                          <span className="text-sm text-[var(--text-muted)]">{t.history.noPhoto}</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteReading(r.id)}
                          aria-label={t.common.deleteReading}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-red-600 rounded-xl transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Private Google Drive Backup & CSV Export Card */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6">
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
    </section>
  );
}
