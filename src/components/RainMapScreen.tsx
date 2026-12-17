import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  APILoadingStatus,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  type AdvancedMarkerProps,
  type MapCameraChangedEvent,
  type MapCameraProps,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Camera,
  Droplets,
  Lock,
  MapPin,
  Plus,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  findDistrictLocation,
  PROVINCE_CENTERS,
} from '../data/rwandaLocations';
import type { Translations } from '../i18n';
import {
  classifyRainfall,
  type PersonalProfile,
  type PersonalReading,
} from '../types';
import {
  getSharedReadingKey,
  type SharedRainReading,
} from '../services/sharedReadings';
import type { DisplayTheme } from './SettingsModal';
import {
  buildOfflineAreaPlan,
  formatBytesCompact,
  prefetchAreaTiles,
  syncTileConfigToServiceWorker,
} from '../storage/mapTileCache';
import { MAP_DEFAULTS, MAP_STYLE_URL } from '../data/mapConfig';

interface RainMapScreenProps {
  t: Translations;
  isOnline: boolean;
  displayTheme: DisplayTheme;
  profile: PersonalProfile;
  readings: PersonalReading[];
  sharedReadings: SharedRainReading[];
  sharedReadingsLoading: boolean;
  sharedReadingsError: string | null;
  onAddReading: () => void;
  onGoToHistory: () => void;
  onGoToAdvice: () => void;
  onPreviewPhoto: (src: string, caption: string) => void;
}

type MapMetricMode = 'latest' | 'seven_day';

setWorkerUrl(maplibreWorkerUrl);

function getSavedReadingPosition(
  reading: PersonalReading
): { lat: number; lng: number } | null {
  if (
    typeof reading.latitude !== 'number' ||
    !Number.isFinite(reading.latitude) ||
    typeof reading.longitude !== 'number' ||
    !Number.isFinite(reading.longitude)
  ) {
    return null;
  }
  return { lat: reading.latitude, lng: reading.longitude };
}

const Z_INDEX_SELECTED = 1000;
const Z_INDEX_HOVER = 999;

interface AdvancedMarkerWithRefProps extends Omit<AdvancedMarkerProps, 'onClick'> {
  onMarkerClick: (marker: google.maps.marker.AdvancedMarkerElement) => void;
  onMarkerMount?: (marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}

function AdvancedMarkerWithRef({
  children,
  onMarkerClick,
  onMarkerMount,
  ...advancedMarkerProps
}: AdvancedMarkerWithRefProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const onMarkerMountRef = useRef(onMarkerMount);
  onMarkerMountRef.current = onMarkerMount;

  useEffect(() => {
    onMarkerMountRef.current?.(marker);
    return () => {
      onMarkerMountRef.current?.(null);
    };
  }, [marker]);

  return (
    <AdvancedMarker
      ref={markerRef}
      onClick={() => {
        if (marker) {
          onMarkerClick(marker);
        }
      }}
      {...advancedMarkerProps}
    >
      {children}
    </AdvancedMarker>
  );
}

export function RainMapScreen({
  t,
  isOnline,
  displayTheme,
  profile,
  readings,
  sharedReadings,
  sharedReadingsLoading,
  sharedReadingsError,
  onAddReading,
  onGoToHistory,
  onGoToAdvice,
  onPreviewPhoto,
}: RainMapScreenProps) {
  const apiStatus = useApiLoadingStatus();
  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const mapLoadFailed =
    !hasApiKey ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    apiStatus === APILoadingStatus.FAILED;
  const useLeafletMap = !isOnline || mapLoadFailed;
  const offlineMapRef = useRef<HTMLDivElement | null>(null);
  const offlineLeafletMapRef = useRef<L.Map | null>(null);
  const offlineAbortControllerRef = useRef<AbortController | null>(null);
  const [savingOfflineArea, setSavingOfflineArea] = useState(false);
  const [offlineAreaMessage, setOfflineAreaMessage] = useState<string | null>(null);
  const [offlineAreaProgress, setOfflineAreaProgress] = useState<string | null>(null);

  const [metricMode, setMetricMode] = useState<MapMetricMode>('latest');
  const [selectedReadingId, setSelectedReadingId] = useState<string>('');
  const [hoveredReadingId, setHoveredReadingId] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoWindowShown, setInfoWindowShown] = useState(false);
  const [homeInfoShown, setHomeInfoShown] = useState(false);
  const [homeMarker, setHomeMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [selectedSharedReading, setSelectedSharedReading] =
    useState<SharedRainReading | null>(null);
  const [selectedSharedMarker, setSelectedSharedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);

  const markerInstancesRef = useRef<
    Record<string, google.maps.marker.AdvancedMarkerElement | null>
  >({});
  const sharedMarkerInstancesRef = useRef<
    Record<string, google.maps.marker.AdvancedMarkerElement | null>
  >({});

  // Determine the user's home coordinates from their latest reading or saved profile
  const homeLocation = useMemo(() => {
    const latestReading = readings[readings.length - 1];
    if (latestReading) {
      const savedPosition = getSavedReadingPosition(latestReading);
      if (savedPosition) {
        return {
          latitude: savedPosition.lat,
          longitude: savedPosition.lng,
          zoom: 10,
        };
      }
      return (
        findDistrictLocation(latestReading.province, latestReading.district) ??
        PROVINCE_CENTERS[latestReading.province]
      );
    }
    return (
      findDistrictLocation(profile.province, profile.district) ??
      PROVINCE_CENTERS[profile.province]
    );
  }, [readings, profile.province, profile.district]);

  const homeLabel = useMemo(() => {
    const latest = readings[readings.length - 1];
    if (latest) return `${latest.district}, ${latest.province}`;
    return `${profile.district}, ${profile.province}`;
  }, [readings, profile.district, profile.province]);

  const [cameraProps, setCameraProps] = useState<MapCameraProps>(() => ({
    center: MAP_DEFAULTS.countryCenter,
    zoom: MAP_DEFAULTS.countryZoom,
  }));

  const handleCameraChange = useCallback((ev: MapCameraChangedEvent) => {
    setCameraProps(ev.detail);
  }, []);

  // Filter readings for the map according to Latest vs 7-Day mode
  const mapReadings = useMemo(() => {
    if (metricMode === 'latest') {
      return [...readings].reverse();
    }
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const cutoff = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;
    return readings.filter((r) => r.recorded_at.slice(0, 10) >= cutoff).reverse();
  }, [readings, metricMode]);

  useEffect(() => {
    if (mapReadings.length > 0 && !mapReadings.some((r) => r.id === selectedReadingId)) {
      setSelectedReadingId(mapReadings[0].id);
      setInfoWindowShown(false);
    } else if (mapReadings.length === 0) {
      setSelectedReadingId('');
      setSelectedMarker(null);
      setInfoWindowShown(false);
    }
  }, [mapReadings, selectedReadingId]);

  useEffect(() => {
    if (
      selectedSharedReading &&
      !sharedReadings.some(
        (reading) =>
          getSharedReadingKey(reading) === getSharedReadingKey(selectedSharedReading)
      )
    ) {
      setSelectedSharedReading(null);
      setSelectedSharedMarker(null);
    }
  }, [selectedSharedReading, sharedReadings]);

  const selectedReading = useMemo(
    () => mapReadings.find((r) => r.id === selectedReadingId) ?? mapReadings[0] ?? null,
    [mapReadings, selectedReadingId]
  );

  // Spread multiple readings in the same district slightly in a small spiral and sort by latitude for depth
  const positionedReadings = useMemo(() => {
    const districtIndexCount: Record<string, number> = {};

    const placed = mapReadings.map((reading) => {
      const savedPosition = getSavedReadingPosition(reading);
      if (savedPosition) {
        return { reading, position: savedPosition };
      }

      const districtLoc =
        findDistrictLocation(reading.province, reading.district) ??
        PROVINCE_CENTERS[reading.province];

      const key = `${reading.province}:${reading.district}`;
      const seenCount = districtIndexCount[key] ?? 0;
      districtIndexCount[key] = seenCount + 1;

      const angle = seenCount * 2.1;
      const offsetDist = seenCount === 0 ? 0 : 0.012 + seenCount * 0.004;
      const lat = districtLoc.latitude + Math.sin(angle) * offsetDist;
      const lng = districtLoc.longitude + Math.cos(angle) * offsetDist;

      return {
        reading,
        position: { lat, lng },
      };
    });

    return placed
      .sort((a, b) => b.position.lat - a.position.lat)
      .map((item, idx) => ({
        ...item,
        baseZIndex: idx + 1,
      }));
  }, [mapReadings]);

  useEffect(() => {
    void syncTileConfigToServiceWorker();
  }, []);

  useEffect(() => {
    if (!useLeafletMap || !offlineMapRef.current) return;

    const center = cameraProps.center as { lat: number; lng: number };
    const zoom = typeof cameraProps.zoom === 'number' ? cameraProps.zoom : 8;
    const map = L.map(offlineMapRef.current, {
      center: [center.lat, center.lng],
      zoom,
      minZoom: 6,
      maxZoom: 18,
      dragging: !L.Browser.mobile,
      scrollWheelZoom: false,
    });
    maplibreGL({ style: MAP_STYLE_URL }).addTo(map);
    L.control
      .attribution({ prefix: false })
      .addAttribution('© OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors')
      .addTo(map);

    for (const { reading, position } of positionedReadings) {
      const category = classifyRainfall(reading.rainfall_mm);
      L.circleMarker([position.lat, position.lng], {
        radius: 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: category.color,
        fillOpacity: 0.95,
      })
        .bindPopup(
          `${reading.district}: ${reading.rainfall_mm.toFixed(1)} ${t.common.mmUnit}`
        )
        .on('click', () => {
          setSelectedReadingId(reading.id);
          setMobileSheetOpen(true);
        })
        .addTo(map);
    }

    if (positionedReadings.length === 0) {
      L.circleMarker([homeLocation.latitude, homeLocation.longitude], {
        radius: 9,
        color: '#FFFFFF',
        weight: 3,
        fillColor: '#0B5C8E',
        fillOpacity: 0.9,
      })
        .bindPopup(`${homeLabel}<br>${t.map.emptyMapTitle}`)
        .addTo(map);
    }

    for (const reading of sharedReadings) {
      L.circleMarker([reading.latitude, reading.longitude], {
        radius: 9,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#2E8B57',
        fillOpacity: 0.9,
      })
        .bindPopup(
          `${reading.address}: ${reading.rainfall_mm.toFixed(1)} ${t.common.mmUnit}`
        )
        .on('click', () => {
          setSelectedSharedReading(reading);
          setMobileSheetOpen(true);
        })
        .addTo(map);
    }

    offlineLeafletMapRef.current = map;
    return () => {
      map.remove();
      offlineLeafletMapRef.current = null;
    };
  }, [
    useLeafletMap,
    cameraProps.center,
    cameraProps.zoom,
    positionedReadings,
    sharedReadings,
    homeLocation.latitude,
    homeLocation.longitude,
    homeLabel,
    t.common.mmUnit,
    t.map.emptyMapTitle,
  ]);

  const handleMarkerClick = useCallback(
    (reading: PersonalReading, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedReadingId(reading.id);
      setSelectedMarker(marker);
      setInfoWindowShown(true);
      setHomeInfoShown(false);
      setMobileSheetOpen(true);
      setSelectedSharedReading(null);
      setSelectedSharedMarker(null);
    },
    []
  );

  const focusReading = (reading: PersonalReading, openSheetOnMobile = false) => {
    setSelectedReadingId(reading.id);
    if (openSheetOnMobile) {
      setMobileSheetOpen(true);
    }
    const placed = positionedReadings.find((item) => item.reading.id === reading.id);
    const savedPosition = getSavedReadingPosition(reading);
    const loc =
      savedPosition ??
      placed?.position ??
      (() => {
        const fallback =
          findDistrictLocation(reading.province, reading.district) ??
          PROVINCE_CENTERS[reading.province];
        return { lat: fallback.latitude, lng: fallback.longitude };
      })();

    setCameraProps((prev) => ({
      ...prev,
      center: loc,
      zoom: Math.max(prev.zoom, 10),
    }));

    const existingMarker = markerInstancesRef.current[reading.id];
    if (existingMarker) {
      setSelectedMarker(existingMarker);
      setInfoWindowShown(true);
    }
  };

  const focusSharedReading = (reading: SharedRainReading) => {
    const key = getSharedReadingKey(reading);
    setSelectedSharedReading(reading);
    setSelectedSharedMarker(sharedMarkerInstancesRef.current[key] ?? null);
    setInfoWindowShown(false);
    setHomeInfoShown(false);
    setMobileSheetOpen(false);
    setCameraProps((prev) => ({
      ...prev,
      center: { lat: reading.latitude, lng: reading.longitude },
      zoom: Math.max(prev.zoom, 10),
    }));
  };

  const centerOnMyArea = () => {
    setCameraProps({
      center: { lat: homeLocation.latitude, lng: homeLocation.longitude },
      zoom: 10,
    });
  };

  const resetRwandaView = () => {
    setCameraProps({
      center: { lat: -1.94, lng: 29.87 },
      zoom: 8,
    });
  };

  const saveAreaOffline = async () => {
    if (!isOnline || savingOfflineArea) return;
    setSavingOfflineArea(true);
    setOfflineAreaMessage(null);
    setOfflineAreaProgress(t.map.offlineAreaPreparing);
    const controller = new AbortController();
    offlineAbortControllerRef.current = controller;
    try {
      const center = cameraProps.center as { lat: number; lng: number };
      const zoom = typeof cameraProps.zoom === 'number' ? cameraProps.zoom : 8;
      const latSpan = Math.max(0.15, 10.5 / Math.pow(2, zoom - 7));
      const lngSpan = latSpan * 1.35;
      const plan = await buildOfflineAreaPlan(
        {
          north: center.lat + latSpan,
          south: center.lat - latSpan,
          east: center.lng + lngSpan,
          west: center.lng - lngSpan,
        },
        zoom,
        controller.signal
      );
      if (plan.exceedsLimit) {
        setOfflineAreaMessage(t.map.offlineAreaTooLarge);
        return;
      }

      const result = await prefetchAreaTiles(
        plan.urls,
        (completed, total) => {
          setOfflineAreaProgress(
            `${t.map.savingOfflineArea} ${completed}/${total}`
          );
        },
        controller.signal
      );
      if (controller.signal.aborted) {
        setOfflineAreaMessage(t.map.offlineAreaCancelled);
      } else {
        const messages = [
          `${t.map.offlineAreaSaved} ${result.savedCount} ${t.map.offlineAreaAssets}`,
          formatBytesCompact(result.savedBytes),
        ];
        if (result.failedCount > 0) {
          messages.push(`${result.failedCount} ${t.map.offlineAreaFailedAssets}`);
        }
        if (result.cacheLimitReached) {
          messages.push(t.map.offlineAreaCacheLimit);
        }
        setOfflineAreaMessage(messages.join(' · '));
      }
    } catch (error) {
      if (controller.signal.aborted) {
        setOfflineAreaMessage(t.map.offlineAreaCancelled);
      } else {
        console.error('Could not save the selected offline map area:', error);
        setOfflineAreaMessage(t.map.offlineAreaError);
      }
    } finally {
      offlineAbortControllerRef.current = null;
      setOfflineAreaProgress(null);
      setSavingOfflineArea(false);
    }
  };

  // Personal statistics: My readings, My rain this week, My rain this month, My heaviest rain
  const personalStats = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weekCutoff = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const weekTotal = readings
      .filter((r) => r.recorded_at.slice(0, 10) >= weekCutoff)
      .reduce((sum, r) => sum + r.rainfall_mm, 0);

    const monthTotal = readings
      .filter((r) => r.recorded_at.slice(0, 7) === currentMonthPrefix)
      .reduce((sum, r) => sum + r.rainfall_mm, 0);

    const heaviest =
      readings.length > 0
        ? readings.reduce((best, cur) =>
            cur.rainfall_mm > best.rainfall_mm ? cur : best
          )
        : null;

    return {
      count: readings.length,
      weekTotal,
      monthTotal,
      heaviestMm: heaviest ? heaviest.rainfall_mm : 0,
      heaviestLabel: heaviest ? `${heaviest.recorded_at.slice(0, 10)} · ${heaviest.district}` : '—',
    };
  }, [readings]);

  const heaviestCategory = classifyRainfall(personalStats.heaviestMm);

  const renderReadingDetails = (reading: PersonalReading) => {
    const cat = classifyRainfall(reading.rainfall_mm);
    const levelText = t.rainLevels[cat.key].label;

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--text-muted)]">
              {reading.province}
            </div>
            <h2 className="mt-0.5 text-xl font-extrabold text-[var(--text-main)] leading-snug">
              {reading.district}
            </h2>
            {reading.address && (
              <div className="mt-1 text-sm text-[var(--text-muted)] break-words">
                {reading.address}
              </div>
            )}
          </div>
          <MapPin className="w-6 h-6 text-[#0B5C8E] dark:text-sky-300 shrink-0 mt-1" aria-hidden="true" />
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-card)]">
          <div className="text-xs font-bold text-[var(--text-muted)]">
            {t.map.selectedReading}
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-3 flex-wrap">
            <div className="text-3xl font-extrabold text-[var(--text-main)] tabular-nums">
              {reading.rainfall_mm.toFixed(1)} {t.common.mmUnit}
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold ${cat.badgeBgClass} ${cat.textClass}`}
            >
              <Droplets className="w-4 h-4 shrink-0" style={{ color: cat.color }} aria-hidden="true" />
              <span>{levelText}</span>
            </div>
          </div>
        </div>

        <div className="text-sm text-[var(--text-muted)] space-y-1.5">
          <div className="flex justify-between gap-2">
            <span>{t.common.lastUpdatedLabel}:</span>
            <span className="font-bold text-[var(--text-main)] text-right tabular-nums">
              {reading.recorded_at.replace('T', ' · ')}
            </span>
          </div>
          {reading.crop && (
            <div className="flex justify-between gap-2">
              <span>{t.common.cropLabel}:</span>
              <span className="font-bold text-[var(--text-main)] text-right">{reading.crop}</span>
            </div>
          )}
          {reading.notes && (
            <div className="flex justify-between gap-2">
              <span>{t.history.colNotes}:</span>
              <span className="font-bold text-[var(--text-main)] text-right">{reading.notes}</span>
            </div>
          )}
        </div>

        {reading.photo_data && (
          <button
            type="button"
            onClick={() =>
              onPreviewPhoto(
                reading.photo_data!,
                `${reading.district} — ${reading.rainfall_mm.toFixed(1)} mm (${reading.recorded_at.replace('T', ' ')})`
              )
            }
            className="group relative block w-full h-36 rounded-xl overflow-hidden border border-[var(--border-card)] bg-slate-100 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
          >
            <img
              src={reading.photo_data}
              alt={`${reading.district} rain gauge`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between text-xs text-white font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{t.map.latestPhoto}</span>
              </span>
              <span className="underline">{t.common.enlarge}</span>
            </div>
          </button>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setMobileSheetOpen(false);
              onGoToAdvice();
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{t.common.seeMyAdvice}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileSheetOpen(false);
              onGoToHistory();
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold text-[#0B5C8E] dark:text-sky-300 sunlight:text-black bg-[var(--bg-card)] border-2 border-[#0B5C8E] dark:border-sky-400 sunlight:border-black hover:bg-[var(--bg-subtle)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
            <span>{t.common.viewHistory}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <section aria-label={t.map.title} className="space-y-6">
      {/* Header + Private Note + Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
            {t.map.title}
          </h1>
          <p className="text-base text-[var(--text-muted)] max-w-2xl">
            {t.map.subtitle}
          </p>
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#2E8B57] dark:text-emerald-300">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.common.privacyNote}</span>
          </div>
        </div>

        {/* Latest / 7-Day switch and Map Centering */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label={t.map.latestSwitch}
            className="inline-flex items-center p-1 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl"
          >
            <button
              type="button"
              onClick={() => setMetricMode('latest')}
              className={`min-h-[44px] px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metricMode === 'latest'
                  ? 'bg-[#0B5C8E] text-white shadow-sm'
                  : 'text-[var(--text-main)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {t.map.latestSwitch}
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('seven_day')}
              className={`min-h-[44px] px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                metricMode === 'seven_day'
                  ? 'bg-[#0B5C8E] text-white shadow-sm'
                  : 'text-[var(--text-main)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {t.map.sevenDaySwitch}
            </button>
          </div>

          <button
            type="button"
            onClick={centerOnMyArea}
            className="min-h-[48px] px-4 text-sm font-bold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.map.centerMyArea} ({homeLabel.split(',')[0]})
          </button>

          <button
            type="button"
            onClick={resetRwandaView}
            className="min-h-[48px] px-4 text-sm font-bold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.map.resetView}
          </button>
          {isOnline && (
            <button
              type="button"
              onClick={() => void saveAreaOffline()}
              disabled={savingOfflineArea}
              className="min-h-[48px] px-4 text-sm font-bold bg-[#2E8B57] hover:bg-[#247045] disabled:opacity-60 text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savingOfflineArea ? t.map.savingOfflineArea : t.map.saveOfflineArea}
            </button>
          )}
          {savingOfflineArea && (
            <button
              type="button"
              onClick={() => offlineAbortControllerRef.current?.abort()}
              className="min-h-[48px] px-4 text-sm font-bold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {t.map.cancelOfflineSave}
            </button>
          )}
        </div>
      </div>

      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm font-bold text-[var(--text-main)]"
        >
          {t.map.offlineBanner}
        </div>
      )}

      {offlineAreaMessage && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 text-sm font-bold text-[var(--text-main)]"
        >
          {offlineAreaMessage}
        </div>
      )}
      {offlineAreaProgress && (
        <div
          role="status"
          className="rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] px-4 py-3 text-sm font-bold text-[var(--text-main)]"
        >
          {offlineAreaProgress}
        </div>
      )}

      {/* FULL-WIDTH PERSONAL GOOGLE MAP */}
      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden">
        <div className="relative h-[360px] sm:h-[440px] lg:h-[500px] w-full bg-slate-100 dark:bg-slate-900">
          {useLeafletMap ? (
            <div ref={offlineMapRef} className="h-full w-full" />
          ) : (
            <>
              <GoogleMap
                {...cameraProps}
                onCameraChanged={handleCameraChange}
                mapId="DEMO_MAP_ID"
                colorScheme={displayTheme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
                gestureHandling="cooperative"
                minZoom={7}
                maxZoom={17}
                streetViewControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                {positionedReadings.length === 0 ? (
                  <>
                    <AdvancedMarkerWithRef
                      position={{ lat: homeLocation.latitude, lng: homeLocation.longitude }}
                      title={homeLabel}
                      anchorLeft="-50%"
                      anchorTop="-50%"
                      onMarkerMount={(marker) => setHomeMarker(marker)}
                      onMarkerClick={(marker) => {
                        setHomeMarker(marker);
                        setHomeInfoShown((prev) => !prev);
                        setSelectedSharedReading(null);
                        setSelectedSharedMarker(null);
                      }}
                    >
                      <div
                        className="w-7 h-7 rounded-full border-[3px] border-[#0B5C8E] bg-[#38BDF8]/65 shadow-md flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                        aria-label={homeLabel}
                      >
                        <div className="w-2.5 h-2.5 rounded-full bg-[#0B5C8E]" />
                      </div>
                    </AdvancedMarkerWithRef>

                    {homeInfoShown && homeMarker && (
                      <InfoWindow
                        anchor={homeMarker}
                        onCloseClick={() => setHomeInfoShown(false)}
                      >
                        <div className="text-slate-900 text-xs sm:text-sm font-sans leading-snug pr-2">
                          <div className="font-extrabold">{homeLabel}</div>
                          <div className="text-slate-600 mt-0.5">{t.map.emptyMapTitle}</div>
                        </div>
                      </InfoWindow>
                    )}
                  </>
                ) : (
                  <>
                    {positionedReadings.map(({ reading, position, baseZIndex }) => {
                      const category = classifyRainfall(reading.rainfall_mm);
                      const isSelected = reading.id === selectedReading?.id;
                      const isHovered = reading.id === hoveredReadingId;
                      const sizePx = Math.round(
                        Math.max(24, Math.min(48, 24 + reading.rainfall_mm * 0.52))
                      );
                      const zIndex = isSelected
                        ? Z_INDEX_SELECTED
                        : isHovered
                          ? Z_INDEX_HOVER
                          : baseZIndex;

                      return (
                        <AdvancedMarkerWithRef
                          key={reading.id}
                          position={position}
                          zIndex={zIndex}
                          anchorLeft="-50%"
                          anchorTop="-50%"
                          title={`${reading.address ?? reading.district} · ${reading.rainfall_mm.toFixed(1)} mm`}
                          onMouseEnter={() => setHoveredReadingId(reading.id)}
                          onMouseLeave={() =>
                            setHoveredReadingId((cur) => (cur === reading.id ? null : cur))
                          }
                          onMarkerMount={(marker) => {
                            markerInstancesRef.current[reading.id] = marker;
                          }}
                          onMarkerClick={(marker) => handleMarkerClick(reading, marker)}
                        >
                          <div
                            style={{
                              width: `${sizePx}px`,
                              height: `${sizePx}px`,
                              backgroundColor: category.color,
                              borderColor: isSelected ? '#F2B134' : '#FFFFFF',
                              borderWidth: isSelected ? '3.5px' : '2px',
                              borderStyle: 'solid',
                            }}
                            className={`rounded-full shadow-md flex items-center justify-center text-white font-extrabold cursor-pointer transition-transform ${
                              isSelected ? 'scale-110 ring-2 ring-[#F2B134]/50' : 'hover:scale-110'
                            }`}
                          >
                            <span className="text-[10px] leading-none tabular-nums drop-shadow-sm">
                              {Math.round(reading.rainfall_mm)}
                            </span>
                          </div>
                        </AdvancedMarkerWithRef>
                      );
                    })}

                    {infoWindowShown && selectedMarker && selectedReading && (
                      <InfoWindow
                        anchor={selectedMarker}
                        onCloseClick={() => setInfoWindowShown(false)}
                      >
                        <div className="text-slate-900 text-xs sm:text-sm font-sans leading-snug pr-2 min-w-[160px]">
                          <div className="font-extrabold">
                            {selectedReading.address ?? selectedReading.district} ·{' '}
                            {selectedReading.recorded_at.replace('T', ' ')}
                          </div>
                          <div className="mt-1 font-bold text-slate-700 tabular-nums">
                            {selectedReading.rainfall_mm.toFixed(1)} {t.common.mmUnit} ·{' '}
                            {t.rainLevels[classifyRainfall(selectedReading.rainfall_mm).key].label}
                          </div>
                        </div>
                      </InfoWindow>
                    )}
                  </>
                )}

                {sharedReadings.map((reading) => {
                  const key = getSharedReadingKey(reading);
                  const category = classifyRainfall(reading.rainfall_mm);
                  const sizePx = Math.round(
                    Math.max(24, Math.min(48, 24 + reading.rainfall_mm * 0.52))
                  );
                  return (
                    <AdvancedMarkerWithRef
                      key={key}
                      position={{ lat: reading.latitude, lng: reading.longitude }}
                      zIndex={Z_INDEX_SELECTED + 100}
                      anchorLeft="-50%"
                      anchorTop="-50%"
                      title={`${t.map.communityTitle}: ${reading.address} · ${reading.rainfall_mm.toFixed(1)} mm`}
                      onMarkerMount={(marker) => {
                        if (marker) {
                          sharedMarkerInstancesRef.current[key] = marker;
                        } else {
                          delete sharedMarkerInstancesRef.current[key];
                        }
                      }}
                      onMarkerClick={(marker) => {
                        setSelectedSharedReading(reading);
                        setSelectedSharedMarker(marker);
                        setInfoWindowShown(false);
                        setHomeInfoShown(false);
                        setMobileSheetOpen(false);
                      }}
                    >
                      <div
                        style={{
                          width: `${sizePx}px`,
                          height: `${sizePx}px`,
                          backgroundColor: category.color,
                          borderColor: '#16A34A',
                          borderWidth: '3px',
                          borderStyle: 'solid',
                        }}
                        className="rounded-full shadow-lg flex items-center justify-center text-white font-extrabold cursor-pointer"
                      >
                        <span className="text-[10px] leading-none tabular-nums drop-shadow-sm">
                          {Math.round(reading.rainfall_mm)}
                        </span>
                      </div>
                    </AdvancedMarkerWithRef>
                  );
                })}

                {selectedSharedReading && selectedSharedMarker && (
                  <InfoWindow
                    anchor={selectedSharedMarker}
                    onCloseClick={() => {
                      setSelectedSharedReading(null);
                      setSelectedSharedMarker(null);
                    }}
                  >
                    <div className="text-slate-900 text-xs sm:text-sm font-sans leading-snug pr-2 min-w-[180px]">
                      <div className="font-extrabold">{selectedSharedReading.address}</div>
                      <div className="mt-1 text-slate-600">
                        {selectedSharedReading.recorded_at.replace('T', ' ')}
                      </div>
                      <div className="mt-1 font-bold text-slate-700 tabular-nums">
                        {selectedSharedReading.rainfall_mm.toFixed(1)} {t.common.mmUnit} ·{' '}
                        {t.rainLevels[classifyRainfall(selectedSharedReading.rainfall_mm).key].label}
                      </div>
                      {selectedSharedReading.phoneNumber && (
                        <div className="mt-2">
                          <span className="font-bold">{t.map.communityPhone}: </span>
                          <a
                            href={`tel:${selectedSharedReading.phoneNumber}`}
                            className="text-blue-700 underline"
                          >
                            {selectedSharedReading.phoneNumber}
                          </a>
                        </div>
                      )}
                      {selectedSharedReading.email && (
                        <div className="mt-1">
                          <span className="font-bold">{t.map.communityEmail}: </span>
                          <a
                            href={`mailto:${selectedSharedReading.email}`}
                            className="text-blue-700 underline"
                          >
                            {selectedSharedReading.email}
                          </a>
                        </div>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>

              {apiStatus === APILoadingStatus.LOADING && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--bg-subtle)]/75">
                  <div className="px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] text-sm font-bold text-[var(--text-main)] shadow-sm">
                    Loading Google Map...
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Accessible Rainfall Color + Word Legend */}
        <div className="px-4 sm:px-6 py-4 border-t border-[var(--border-card)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="font-extrabold text-[var(--text-main)]">
            {metricMode === 'latest' ? t.map.legendLatest : t.map.legendSevenDay}
          </span>
          <div className="flex flex-wrap items-center gap-4 font-bold text-[var(--text-main)]">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <span>{t.rainLevels.dry.label} (0)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>{t.rainLevels.light.label} (0.1–5)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#1976D2]" aria-hidden="true" />
              <span>{t.rainLevels.moderate.label} (5–25)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#083A63] dark:text-blue-300" aria-hidden="true" />
              <span>{t.rainLevels.heavy.label} (25–50)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-[#6D28D9] dark:text-purple-400" aria-hidden="true" />
              <span>{t.rainLevels.very_heavy.label} (50+ mm)</span>
            </span>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="community-readings-heading"
        className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-card)]">
          <h2
            id="community-readings-heading"
            className="text-base font-extrabold text-[var(--text-main)]"
          >
            {t.map.communityTitle} ({sharedReadings.length})
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t.map.communityHint}</p>
        </div>

        {sharedReadingsError && (
          <p role="alert" className="px-5 py-3 text-sm font-bold text-red-700 dark:text-red-300">
            {t.map.communityErrorPrefix} {sharedReadingsError}
          </p>
        )}

        {sharedReadingsLoading ? (
          <p className="px-5 py-4 text-sm font-semibold text-[var(--text-muted)]">
            {t.map.communityLoading}
          </p>
        ) : sharedReadings.length === 0 ? (
          <p className="px-5 py-4 text-sm font-semibold text-[var(--text-muted)]">
            {t.map.communityEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-card)]">
            {sharedReadings.map((reading) => {
              const key = getSharedReadingKey(reading);
              const category = classifyRainfall(reading.rainfall_mm);
              return (
                <li
                  key={key}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => focusSharedReading(reading)}
                      className="min-h-[48px] text-left cursor-pointer"
                    >
                      <span className="block truncate font-extrabold text-[var(--text-main)]">
                        {reading.address}
                      </span>
                      <span className="block text-sm text-[var(--text-muted)]">
                        {reading.recorded_at.replace('T', ' ')}
                      </span>
                    </button>
                    {reading.phoneNumber && (
                      <span className="block text-sm text-[var(--text-muted)]">
                        {t.map.communityPhone}:{' '}
                        <a
                          href={`tel:${reading.phoneNumber}`}
                          className="font-semibold text-[#0B5C8E] underline"
                        >
                          {reading.phoneNumber}
                        </a>
                      </span>
                    )}
                    {reading.email && (
                      <span className="block text-sm text-[var(--text-muted)]">
                        {t.map.communityEmail}:{' '}
                        <a
                          href={`mailto:${reading.email}`}
                          className="font-semibold text-[#0B5C8E] underline"
                        >
                          {reading.email}
                        </a>
                      </span>
                    )}
                  </div>
                  <span className={`font-extrabold tabular-nums ${category.textClass}`}>
                    {reading.rainfall_mm.toFixed(1)} {t.common.mmUnit}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 4 PERSONAL STAT CARDS: My readings, My rain this week, My rain this month, My heaviest rain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.map.statMyReadings}</div>
          <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0B5C8E] dark:text-sky-300 sunlight:text-black tabular-nums">
            {personalStats.count}
          </div>
          <div className="mt-2 text-sm font-semibold text-[var(--text-muted)]">
            {t.map.statMyReadingsSub}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.map.statThisWeek}</div>
          <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tabular-nums">
            {personalStats.weekTotal.toFixed(1)} {t.common.mmUnit}
          </div>
          <div className="mt-2 text-sm font-semibold text-[var(--text-muted)]">
            {t.map.statThisWeekSub}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.map.statThisMonth}</div>
          <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#2E8B57] dark:text-emerald-300 sunlight:text-black tabular-nums">
            {personalStats.monthTotal.toFixed(1)} {t.common.mmUnit}
          </div>
          <div className="mt-2 text-sm font-semibold text-[var(--text-muted)]">
            {t.map.statThisMonthSub}
          </div>
        </div>

        <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6">
          <div className="text-sm font-bold text-[var(--text-muted)]">{t.map.statHeaviest}</div>
          <div className="mt-2 text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tabular-nums">
            {personalStats.heaviestMm.toFixed(1)} {t.common.mmUnit}
          </div>
          <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-muted)]">
            <Droplets className="w-4 h-4 shrink-0" style={{ color: heaviestCategory.color }} aria-hidden="true" />
            <span className="truncate">
              {readings.length > 0 ? personalStats.heaviestLabel : t.map.statHeaviestSub}
            </span>
          </div>
        </div>
      </div>

      {/* PERSONAL READING INSPECTOR & LIST */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Selected Reading Card */}
        <div className="hidden lg:block lg:col-span-5 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-6">
          {selectedReading ? (
            renderReadingDetails(selectedReading)
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[var(--text-muted)]">
                    {profile.province}
                  </div>
                  <h2 className="mt-0.5 text-xl font-extrabold text-[var(--text-main)]">
                    {profile.district}
                  </h2>
                </div>
                <MapPin className="w-6 h-6 text-[#0B5C8E] dark:text-sky-300 shrink-0" aria-hidden="true" />
              </div>
              <p className="text-base text-[var(--text-muted)]">{t.map.emptyMapDesc}</p>
              <button
                type="button"
                onClick={onAddReading}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>{t.common.addReading}</span>
              </button>
            </div>
          )}
        </div>

        {/* My Saved Readings List */}
        <div className="lg:col-span-7 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[var(--text-main)]">
              {t.map.myReadingsHeading} ({mapReadings.length})
            </h2>
            <span className="text-xs font-bold text-[var(--text-muted)]">
              {metricMode === 'latest' ? t.map.latestSwitch : t.map.sevenDaySwitch}
            </span>
          </div>

          {mapReadings.length === 0 ? (
            <div className="p-6 text-center space-y-4">
              <div className="text-base font-bold text-[var(--text-main)]">
                {t.map.emptyMapTitle}
              </div>
              <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
                {t.map.emptyMapDesc}
              </p>
              <button
                type="button"
                onClick={onAddReading}
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>{t.common.addReading}</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-card)]">
              {mapReadings.map((r) => {
                const cat = classifyRainfall(r.rainfall_mm);
                const levelText = t.rainLevels[cat.key].label;
                const active = r.id === selectedReading?.id;

                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => focusReading(r, true)}
                      className={`w-full min-h-[64px] px-5 py-3.5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B5C8E]/10 dark:bg-sky-900/30'
                          : 'hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-base font-extrabold text-[var(--text-main)] truncate tabular-nums">
                          {r.district} · {r.recorded_at.replace('T', ' ')}
                        </div>
                        <div className="text-sm text-[var(--text-muted)] truncate">
                          {r.province}
                          {r.crop ? ` · ${r.crop}` : ''}
                          {r.notes ? ` · ${r.notes}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-lg font-extrabold text-[var(--text-main)] tabular-nums">
                          {r.rainfall_mm.toFixed(1)} {t.common.mmUnit}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-extrabold ${cat.textClass}`}
                        >
                          <Droplets className="w-3.5 h-3.5 shrink-0" style={{ color: cat.color }} aria-hidden="true" />
                          <span>{levelText}</span>
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* MOBILE SLIDE-UP READING CARD (phones < lg) */}
      {mobileSheetOpen && selectedReading && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/45 flex items-end"
          onClick={() => setMobileSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedReading.district}
        >
          <div
            className="w-full bg-[var(--bg-card)] border-t-2 border-[var(--border-card)] rounded-t-3xl p-5 pb-24 max-h-[82vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto" />
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label={t.common.close}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderReadingDetails(selectedReading)}
          </div>
        </div>
      )}
    </section>
  );
}
