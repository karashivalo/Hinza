/**
 * Rwanda Provinces and all 30 Districts with approximate center coordinates.
 * Used for personal location selection on Add Reading, personal Map centering,
 * and province-level farming advice.
 */

export const RWANDA_PROVINCES = [
  'Kigali City',
  'Northern',
  'Southern',
  'Eastern',
  'Western',
] as const;

export type RwandaProvince = (typeof RWANDA_PROVINCES)[number];

export interface DistrictLocation {
  name: string;
  province: RwandaProvince;
  latitude: number;
  longitude: number;
}

export const RWANDA_DISTRICTS: DistrictLocation[] = [
  // Kigali City (3)
  { name: 'Gasabo', province: 'Kigali City', latitude: -1.8944, longitude: 30.1235 },
  { name: 'Kicukiro', province: 'Kigali City', latitude: -1.9942, longitude: 30.1045 },
  { name: 'Nyarugenge', province: 'Kigali City', latitude: -1.9536, longitude: 30.0606 },

  // Northern Province (5)
  { name: 'Burera', province: 'Northern', latitude: -1.484, longitude: 29.832 },
  { name: 'Gakenke', province: 'Northern', latitude: -1.696, longitude: 29.789 },
  { name: 'Gicumbi', province: 'Northern', latitude: -1.576, longitude: 30.067 },
  { name: 'Musanze', province: 'Northern', latitude: -1.5, longitude: 29.634 },
  { name: 'Rulindo', province: 'Northern', latitude: -1.756, longitude: 29.984 },

  // Southern Province (8)
  { name: 'Gisagara', province: 'Southern', latitude: -2.613, longitude: 29.839 },
  { name: 'Huye', province: 'Southern', latitude: -2.596, longitude: 29.74 },
  { name: 'Kamonyi', province: 'Southern', latitude: -2.008, longitude: 29.883 },
  { name: 'Muhanga', province: 'Southern', latitude: -2.084, longitude: 29.754 },
  { name: 'Nyamagabe', province: 'Southern', latitude: -2.467, longitude: 29.566 },
  { name: 'Nyanza', province: 'Southern', latitude: -2.352, longitude: 29.751 },
  { name: 'Nyaruguru', province: 'Southern', latitude: -2.707, longitude: 29.527 },
  { name: 'Ruhango', province: 'Southern', latitude: -2.231, longitude: 29.78 },

  // Eastern Province (7)
  { name: 'Bugesera', province: 'Eastern', latitude: -2.226, longitude: 30.145 },
  { name: 'Gatsibo', province: 'Eastern', latitude: -1.613, longitude: 30.431 },
  { name: 'Kayonza', province: 'Eastern', latitude: -1.883, longitude: 30.517 },
  { name: 'Kirehe', province: 'Eastern', latitude: -2.273, longitude: 30.728 },
  { name: 'Ngoma', province: 'Eastern', latitude: -2.181, longitude: 30.533 },
  { name: 'Nyagatare', province: 'Eastern', latitude: -1.298, longitude: 30.326 },
  { name: 'Rwamagana', province: 'Eastern', latitude: -1.948, longitude: 30.435 },

  // Western Province (7)
  { name: 'Karongi', province: 'Western', latitude: -2.067, longitude: 29.349 },
  { name: 'Ngororero', province: 'Western', latitude: -1.868, longitude: 29.625 },
  { name: 'Nyabihu', province: 'Western', latitude: -1.653, longitude: 29.506 },
  { name: 'Nyamasheke', province: 'Western', latitude: -2.323, longitude: 29.148 },
  { name: 'Rubavu', province: 'Western', latitude: -1.682, longitude: 29.26 },
  { name: 'Rusizi', province: 'Western', latitude: -2.484, longitude: 28.908 },
  { name: 'Rutsiro', province: 'Western', latitude: -1.942, longitude: 29.327 },
];

export const PROVINCE_CENTERS: Record<
  RwandaProvince,
  { latitude: number; longitude: number; zoom: number }
> = {
  'Kigali City': { latitude: -1.944, longitude: 30.089, zoom: 11 },
  Northern: { latitude: -1.61, longitude: 29.85, zoom: 10 },
  Southern: { latitude: -2.36, longitude: 29.72, zoom: 10 },
  Eastern: { latitude: -1.91, longitude: 30.45, zoom: 9 },
  Western: { latitude: -1.98, longitude: 29.25, zoom: 9 },
};

export function getDistrictsForProvince(province: RwandaProvince): DistrictLocation[] {
  return RWANDA_DISTRICTS.filter((d) => d.province === province);
}

export function findDistrictLocation(
  province: string,
  district: string
): DistrictLocation | null {
  return (
    RWANDA_DISTRICTS.find(
      (d) => d.province === province && d.name === district
    ) ?? null
  );
}
