import { Linking } from 'react-native';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface MapTarget {
  mapsUrl?: string | null;
  geo?: GeoPoint | null;
  address?: string;
  label?: string;
}

const GOOGLE_MAPS_EXACT_HOSTS = new Set([
  'maps.app.goo.gl',
  'maps.google.com',
  'maps.google.lk',
]);

const GOOGLE_MAPS_PATH_HOSTS = new Set([
  'www.google.com',
  'google.com',
  'www.google.lk',
  'google.lk',
  'goo.gl',
]);

export function isSafeGoogleMapsUrl(url: string | null | undefined): url is string {
  const trimmed = (url ?? '').trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (GOOGLE_MAPS_EXACT_HOSTS.has(host)) {
      return parsed.pathname.length > 1 || parsed.search.length > 1;
    }
    if (GOOGLE_MAPS_PATH_HOSTS.has(host)) {
      return parsed.pathname === '/maps' || parsed.pathname.startsWith('/maps/');
    }
    return false;
  } catch {
    return false;
  }
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/g;

/**
 * Sri Lanka geographic bounds used for plotting pinned offices accurately on the island map.
 */
export const SRI_LANKA_BOUNDS = Object.freeze({
  minLat: 5.85,
  maxLat: 9.9,
  minLng: 79.45,
  maxLng: 81.95,
});

const KNOWN_SRI_LANKA_AREAS = [
  'Colombo',
  'Battaramulla',
  'Nugegoda',
  'Rajagiriya',
  'Ratmalana',
  'Boralesgamuwa',
  'Sri Jayawardenepura Kotte',
  'Dehiwala',
  'Maharagama',
  'Gampaha',
  'Negombo',
  'Kalutara',
  'Kandy',
  'Matale',
  'Nuwara Eliya',
  'Galle',
  'Matara',
  'Hambantota',
  'Jaffna',
  'Kilinochchi',
  'Mannar',
  'Vavuniya',
  'Mullaitivu',
  'Batticaloa',
  'Ampara',
  'Trincomalee',
  'Kurunegala',
  'Puttalam',
  'Anuradhapura',
  'Polonnaruwa',
  'Badulla',
  'Monaragala',
  'Ratnapura',
  'Kegalle',
] as const;

export function isValidGeoPoint(geo: GeoPoint | null | undefined): geo is GeoPoint {
  if (!geo) return false;
  return (
    Number.isFinite(geo.lat) &&
    Number.isFinite(geo.lng) &&
    geo.lat >= -90 &&
    geo.lat <= 90 &&
    geo.lng >= -180 &&
    geo.lng <= 180
  );
}

export function isWithinSriLanka(geo: GeoPoint | null | undefined): geo is GeoPoint {
  if (!isValidGeoPoint(geo)) return false;
  return (
    geo.lat >= SRI_LANKA_BOUNDS.minLat &&
    geo.lat <= SRI_LANKA_BOUNDS.maxLat &&
    geo.lng >= SRI_LANKA_BOUNDS.minLng &&
    geo.lng <= SRI_LANKA_BOUNDS.maxLng
  );
}

export function extractSriLankaArea(address: string): string | null {
  const cleaned = address.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  for (const area of KNOWN_SRI_LANKA_AREAS) {
    if (lower.includes(area.toLowerCase())) {
      return area;
    }
  }
  return null;
}

/**
 * Builds a safe HTTPS Google Maps lookup URL from a pasted Google Maps link,
 * verified coordinates, or a Sri Lankan office address.
 * Never returns non-HTTPS schemes.
 */
export function buildMapsUrl(target: MapTarget): string | null {
  if (isSafeGoogleMapsUrl(target.mapsUrl)) {
    return target.mapsUrl.trim();
  }

  if (isValidGeoPoint(target.geo)) {
    const query = `${target.geo.lat.toFixed(6)},${target.geo.lng.toFixed(6)}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  const rawAddress = (target.address ?? '').replace(CONTROL_CHAR_PATTERN, ' ').trim().slice(0, 240);
  if (!rawAddress) return null;

  const lowerAddress = rawAddress.toLowerCase();
  const hasCountry =
    lowerAddress.includes('sri lanka') || lowerAddress.includes('united kingdom');
  const withCountry = hasCountry ? rawAddress : `${rawAddress}, Sri Lanka`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(withCountry)}`;
}

export async function openMapsDirections(target: MapTarget): Promise<boolean> {
  const url = buildMapsUrl(target);
  if (!url) return false;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
