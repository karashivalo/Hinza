import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { APILoadingStatus, useApiLoadingStatus } from '@vis.gl/react-google-maps';
import {
  Camera,
  CheckCircle2,
  Droplets,
  Lock,
  MapPin,
  Sparkles,
  Sprout,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  getDistrictsForProvince,
  findDistrictLocation,
  RWANDA_PROVINCES,
  type RwandaProvince,
} from '../data/rwandaLocations';
import type { Translations } from '../i18n';
import {
  classifyRainfall,
  type CreatePersonalReadingPayload,
  type CreatePersonalReadingResult,
  type PersonalProfile,
  type PersonalReading,
} from '../types';

interface AddReadingScreenProps {
  t: Translations;
  profile: PersonalProfile;
  readings: PersonalReading[];
  prefilledMm: number | null;
  onClearPrefilledMm: () => void;
  onSubmitReading: (
    payload: CreatePersonalReadingPayload
  ) => Promise<CreatePersonalReadingResult>;
  onGoToAdvice: () => void;
  onGoToMap: () => void;
  onGoToHistory: () => void;
  onPreviewPhoto: (src: string, caption: string) => void;
}

function getLocalDateString(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getLocalTimeString(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AddReadingScreen({
  t,
  profile,
  readings,
  prefilledMm,
  onClearPrefilledMm,
  onSubmitReading,
  onGoToAdvice,
  onGoToMap,
  onGoToHistory,
  onPreviewPhoto,
}: AddReadingScreenProps) {
  const [province, setProvince] = useState<RwandaProvince>(profile.province);
  const [district, setDistrict] = useState<string>(profile.district);
  const [locationDetail, setLocationDetail] = useState('');
  const [gpsPosition, setGpsPosition] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [rainfallInput, setRainfallInput] = useState('12.5');
  const [dateInput, setDateInput] = useState(() => getLocalDateString());
  const [timeInput, setTimeInput] = useState(() => getLocalTimeString());
  const [crop, setCrop] = useState(profile.crop);
  const [notes, setNotes] = useState('');
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const mapsApiStatus = useApiLoadingStatus();
  const [savedSuccess, setSavedSuccess] = useState<{
    locationLabel: string;
    rainfall: number;
    recordedAt: string;
    locationApproximate: boolean;
    shared: boolean;
    shareError: string | null;
  } | null>(null);

  // Fill rainfall input when user arrives from the Rain Gauge Guide practice tool
  useEffect(() => {
    if (prefilledMm !== null) {
      setRainfallInput(String(prefilledMm));
      onClearPrefilledMm();
    }
  }, [prefilledMm, onClearPrefilledMm]);

  // Keep district list filtered strictly to the selected province
  const districtsInProvince = useMemo(
    () => getDistrictsForProvince(province),
    [province]
  );

  // Sync district when province changes so an invalid district is never selected
  const handleProvinceChange = (nextProvince: RwandaProvince) => {
    setProvince(nextProvince);
    setGpsPosition(null);
    const available = getDistrictsForProvince(nextProvince);
    if (!available.some((d) => d.name === district)) {
      setDistrict(available[0]?.name ?? '');
    }
  };

  const handleUseCurrentLocation = () => {
    setErrorMessage(null);
    if (!navigator.geolocation) {
      setErrorMessage(t.add.errGeolocationUnsupported);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsPosition({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
        });
        setIsLocating(false);
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? t.add.errGeolocationDenied
            : error.code === error.TIMEOUT
              ? t.add.errGeolocationTimeout
              : t.add.errGeolocationUnavailable;
        setErrorMessage(message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  };

  // Sync local defaults if profile changes (e.g. after Delete all my data)
  useEffect(() => {
    setProvince(profile.province);
    setDistrict(profile.district);
    setCrop(profile.crop);
  }, [profile.province, profile.district, profile.crop]);

  const recentReadings = useMemo(
    () => [...readings].reverse().slice(0, 5),
    [readings]
  );

  const parsedRainfall = Number(rainfallInput);
  const rainfallValid =
    rainfallInput.trim() !== '' &&
    Number.isFinite(parsedRainfall) &&
    parsedRainfall >= 0 &&
    parsedRainfall <= 500;
  const rainCategory = classifyRainfall(rainfallValid ? parsedRainfall : 0);
  const rainLevelText = t.rainLevels[rainCategory.key];

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const compressed = await compressImageFile(file);
      setPhotoData(compressed);
      setPhotoFileName(file.name);
    } catch (err) {
      console.error('Unable to process uploaded rain gauge photo:', err);
      setErrorMessage(t.add.errPhotoProcess);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSavedSuccess(null);

    if (!province) {
      setErrorMessage(t.add.errChooseProvince);
      return;
    }
    if (!district) {
      setErrorMessage(t.add.errChooseDistrict);
      return;
    }
    const districtLocation = findDistrictLocation(province, district);
    if (!districtLocation) {
      setErrorMessage(t.add.errChooseDistrict);
      return;
    }
    if (!rainfallValid) {
      setErrorMessage(t.add.errInvalidRain);
      return;
    }
    if (!dateInput || !timeInput) {
      setErrorMessage(t.add.errMissingDateTime);
      return;
    }
    const recordedAt = `${dateInput}T${timeInput}`;
    const requestedAddress = [
      locationDetail.trim(),
      district,
      province,
      'Rwanda',
    ]
      .filter(Boolean)
      .join(', ');
    setSubmitting(true);

    try {
      let address = `${district}, ${province}, Rwanda`;
      let latitude = gpsPosition?.latitude ?? districtLocation.latitude;
      let longitude = gpsPosition?.longitude ?? districtLocation.longitude;
      let locationApproximate = !gpsPosition;

      if (!gpsPosition && mapsApiStatus === APILoadingStatus.LOADED) {
        try {
          const geocodeResponse = await new google.maps.Geocoder().geocode({
            address: requestedAddress,
            componentRestrictions: { country: 'RW' },
          });
          const location = geocodeResponse.results[0]?.geometry.location;
          if (location) {
            address = requestedAddress;
            latitude = location.lat();
            longitude = location.lng();
            locationApproximate = false;
          }
        } catch (error) {
          console.warn(
            'Could not pinpoint rainfall reading; using district center instead:',
            error
          );
        }
      }

      const roundedRain = Math.round(parsedRainfall * 10) / 10;
      const result = await onSubmitReading({
        province,
        district,
        address,
        latitude,
        longitude,
        rainfall_mm: roundedRain,
        recorded_at: recordedAt,
        photo_data: photoData,
        crop: crop.trim(),
        notes: notes.trim(),
      });

      setSavedSuccess({
        locationLabel: `${district}, ${province}`,
        rainfall: roundedRain,
        recordedAt,
        locationApproximate,
        shared: result.shared,
        shareError: result.shareError ?? null,
      });

      setGpsPosition(null);
      setNotes('');
      setPhotoData(null);
      setPhotoFileName('');
      setLocationDetail('');
      // Refresh date & time to now for the next entry
      setDateInput(getLocalDateString());
      setTimeInput(getLocalTimeString());
    } catch (err) {
      console.error('Failed to save rainfall reading:', err);
      setErrorMessage(t.add.errSave);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label={t.add.title} className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
          {t.add.title}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-2xl">
          {t.add.subtitle}
        </p>
      </div>

      {savedSuccess && (
        <div
          role="status"
          className={`p-5 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${
            savedSuccess.shareError
              ? 'bg-amber-500/10 border-2 border-amber-500'
              : 'bg-[#2E8B57]/15 border-2 border-[#2E8B57]'
          }`}
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className={`w-6 h-6 shrink-0 mt-0.5 ${
                savedSuccess.shareError ? 'text-amber-700' : 'text-[#2E8B57]'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-base font-extrabold text-[var(--text-main)]">
                {savedSuccess.shared
                  ? t.add.savedSharedBannerTitle
                  : t.add.savedPrivateBannerTitle}
                : {savedSuccess.rainfall.toFixed(1)} {t.common.mmUnit} —{' '}
                {savedSuccess.locationLabel}
              </div>
              <div className="text-sm font-semibold text-[var(--text-muted)] mt-0.5">
                {t.add.savedAtPrefix} {savedSuccess.recordedAt.replace('T', ' ')}
              </div>
              {savedSuccess.locationApproximate && (
                <div className="mt-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
                  {t.add.savedApproximateLocation}
                </div>
              )}
              {savedSuccess.shareError && (
                <div className="mt-2 text-sm font-bold text-amber-800 dark:text-amber-200">
                  {t.add.shareFailurePrefix} {savedSuccess.shareError}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onGoToAdvice}
              className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold text-white bg-[#2E8B57] rounded-xl hover:bg-[#247045] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.common.seeMyAdvice}</span>
            </button>
            <button
              type="button"
              onClick={onGoToMap}
              className="min-h-[48px] px-4 py-2 text-sm font-bold text-[#0B5C8E] dark:text-sky-300 bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.common.viewOnMap}
            </button>
            <button
              type="button"
              onClick={onGoToHistory}
              className="min-h-[48px] px-4 py-2 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.common.viewHistory}
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 bg-red-500/15 border border-red-500 rounded-2xl text-base font-bold text-red-800 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Personal Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 space-y-5"
        >
          {/* 1 & 2. Province and District (Districts filtered by selected Province) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="province-select"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.chooseProvince}
              </label>
              <select
                id="province-select"
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value as RwandaProvince)}
                className="mt-2 w-full min-h-[50px] px-4 text-base font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
                required
              >
                {RWANDA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="district-select"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.chooseDistrict}
              </label>
              <select
                id="district-select"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setGpsPosition(null);
                }}
                className="mt-2 w-full min-h-[50px] px-4 text-base font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
                required
              >
                {districtsInProvince.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="reading-location-detail"
              className="block text-base font-extrabold text-[var(--text-main)]"
            >
              {t.add.locationLabel}
            </label>
            <input
              id="reading-location-detail"
              type="text"
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder={t.add.locationPlaceholder}
              maxLength={200}
              autoComplete="street-address"
              className="mt-2 w-full min-h-[50px] px-4 text-base bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
            />
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              {t.add.locationHint}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating || submitting}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--border-card)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-extrabold text-[var(--text-main)] hover:bg-[var(--bg-canvas)] disabled:opacity-60 cursor-pointer"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {isLocating ? t.add.gpsLocating : t.add.gpsLocationButton}
              </button>
              {gpsPosition && (
                <p
                  role="status"
                  className="text-sm font-bold text-[#2E8B57] dark:text-emerald-300"
                >
                  {t.add.gpsLocationReady.replace(
                    '{accuracy}',
                    String(Math.round(gpsPosition.accuracy))
                  )}
                </p>
              )}
            </div>
          </div>

          <fieldset className="rounded-xl border border-[var(--border-card)] p-4">
            <legend className="px-1 text-base font-extrabold text-[var(--text-main)]">
              {t.add.shareReadingLabel}
            </legend>
            <div className="mt-2 space-y-2 text-sm text-[var(--text-muted)]">
              <p>{t.add.sharePrivacyHint}</p>
              <p className="font-bold text-[#2E8B57] dark:text-emerald-300">
                {t.add.shareSignedIn}
              </p>
            </div>
          </fieldset>

          {/* 3. Rainfall (mm) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="rainfall-mm"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.rainfallLabel}
              </label>
              {rainfallValid && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-extrabold ${rainCategory.badgeBgClass} ${rainCategory.textClass}`}
                >
                  <Droplets
                    className="w-4 h-4 shrink-0"
                    style={{ color: rainCategory.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {rainLevelText.label} · {rainLevelText.description}
                  </span>
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <input
                  id="rainfall-mm"
                  type="number"
                  step="0.1"
                  min="0"
                  max="500"
                  value={rainfallInput}
                  onChange={(e) => setRainfallInput(e.target.value)}
                  placeholder="12.5"
                  className="w-full min-h-[52px] pl-4 pr-14 text-xl font-extrabold tabular-nums bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[var(--text-muted)]">
                  {t.common.mmUnit}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[0, 5, 15, 30].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRainfallInput(String(preset))}
                    className="min-h-[52px] px-3 text-sm font-extrabold text-[var(--text-main)] bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl hover:bg-[#0B5C8E]/10 transition-colors cursor-pointer tabular-nums"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Automatic Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reading-date"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.dateLabel}
              </label>
              <input
                id="reading-date"
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="mt-2 w-full min-h-[50px] px-4 text-base font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
                required
              />
            </div>
            <div>
              <label
                htmlFor="reading-time"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.timeLabel}
              </label>
              <input
                id="reading-time"
                type="time"
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                className="mt-2 w-full min-h-[50px] px-4 text-base font-semibold bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
                required
              />
            </div>
          </div>

          {/* 5. Photo Upload (Optional) */}
          <div>
            <span className="block text-base font-extrabold text-[var(--text-main)]">
              {t.add.photoLabel}
            </span>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">
              {t.add.photoHint}
            </p>

            {!photoData ? (
              <label
                htmlFor="gauge-photo-upload"
                className="mt-2 min-h-[112px] flex flex-col items-center justify-center gap-2 px-4 py-6 border-2 border-dashed border-[#0B5C8E]/40 rounded-2xl bg-[var(--bg-subtle)] hover:bg-[#0B5C8E]/10 transition-colors cursor-pointer text-center"
              >
                <Upload className="w-6 h-6 text-[#0B5C8E] dark:text-sky-300" aria-hidden="true" />
                <div className="text-base font-bold text-[var(--text-main)]">
                  {t.add.photoDropPrompt}
                </div>
                <div className="text-xs font-semibold text-[var(--text-muted)]">
                  {t.add.photoTypes}
                </div>
                <input
                  id="gauge-photo-upload"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="mt-2 flex items-center gap-4 p-3.5 bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-2xl">
                <img
                  src={photoData}
                  alt={t.add.photoAttached}
                  referrerPolicy="no-referrer"
                  className="w-24 h-20 object-cover rounded-xl border border-[var(--border-card)] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold text-[var(--text-main)] truncate">
                    {photoFileName || t.add.photoAttached}
                  </div>
                  <div className="text-sm text-[var(--text-muted)] mt-0.5">
                    {t.add.photoReady}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoData(null);
                    setPhotoFileName('');
                  }}
                  aria-label={t.common.removePhoto}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[var(--text-muted)] hover:text-red-600 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* 6. What crop do you grow? (Optional) & Field Note (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="crop-input"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.cropLabel}
              </label>
              <input
                id="crop-input"
                type="text"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                placeholder={t.add.cropPlaceholder}
                className="mt-2 w-full min-h-[50px] px-4 text-base bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
              />
            </div>
            <div>
              <label
                htmlFor="reading-notes"
                className="block text-base font-extrabold text-[var(--text-main)]"
              >
                {t.add.noteLabel}
              </label>
              <input
                id="reading-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.add.notePlaceholder}
                className="mt-2 w-full min-h-[50px] px-4 text-base bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[54px] px-6 py-3.5 text-base font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] disabled:opacity-60 rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              {submitting ? t.add.savingButton : t.add.saveButton}
            </button>
          </div>
        </form>

        {/* Right: Personal Location Summary, Recent Personal Readings & Quick Tips */}
        <aside className="lg:col-span-5 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-card)]">
              <div>
                <div className="text-sm font-semibold text-[var(--text-muted)]">
                  {province}
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-[var(--text-main)]">
                  {district}
                </h2>
                {crop.trim() && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E8B57] dark:text-emerald-300">
                    <Sprout className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{crop.trim()}</span>
                  </div>
                )}
              </div>
              <MapPin
                className="w-6 h-6 text-[#0B5C8E] dark:text-sky-300 shrink-0"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-muted)]">
              <Lock className="w-4 h-4 text-[#2E8B57] shrink-0" aria-hidden="true" />
              <span>{t.common.privacyNote}</span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[var(--text-main)]">
                  {t.add.myRecentReadings}
                </h3>
                <button
                  type="button"
                  onClick={onGoToHistory}
                  className="min-h-[44px] px-2 text-sm font-bold text-[#0B5C8E] dark:text-sky-300 hover:underline cursor-pointer"
                >
                  {t.add.fullHistory}
                </button>
              </div>

              {recentReadings.length === 0 ? (
                <div className="p-4 rounded-xl bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-muted)]">
                  {t.common.noReadingsEmpty}
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-card)] border border-[var(--border-card)] rounded-xl overflow-hidden">
                  {recentReadings.map((r) => {
                    const cat = classifyRainfall(r.rainfall_mm);
                    const levelText = t.rainLevels[cat.key].label;
                    return (
                      <li key={r.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--text-main)] tabular-nums">
                            {r.recorded_at.replace('T', ' ')}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] truncate">
                            {r.district} · {r.crop || r.notes || r.province}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {r.photo_data && (
                            <button
                              type="button"
                              onClick={() =>
                                onPreviewPhoto(
                                  r.photo_data!,
                                  `${r.district} — ${r.rainfall_mm.toFixed(1)} mm (${r.recorded_at.replace('T', ' ')})`
                                )
                              }
                              aria-label={t.history.viewPhoto}
                              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#0B5C8E] dark:text-sky-300 rounded-lg cursor-pointer"
                            >
                              <Camera className="w-4 h-4" />
                            </button>
                          )}
                          <div className="text-right">
                            <div className="text-base font-extrabold text-[var(--text-main)] tabular-nums">
                              {r.rainfall_mm.toFixed(1)} {t.common.mmUnit}
                            </div>
                            <div className={`inline-flex items-center gap-1 text-xs font-bold ${cat.textClass}`}>
                              <Droplets className="w-3.5 h-3.5" style={{ color: cat.color }} aria-hidden="true" />
                              <span>{levelText}</span>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Quick Tips */}
          <div className="p-4 bg-[#F2B134]/15 border border-[#F2B134] rounded-xl space-y-2">
            <h3 className="text-sm font-extrabold text-[var(--text-main)]">
              {t.add.tipsTitle}
            </h3>
            <ul className="text-sm text-[var(--text-main)] space-y-1.5 list-disc pl-5">
              <li>{t.add.tip1}</li>
              <li>{t.add.tip2}</li>
              <li>{t.add.tip3}</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
