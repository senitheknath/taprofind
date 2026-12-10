import { Linking } from 'react-native';
import {
  buildMapsUrl,
  extractSriLankaArea,
  isSafeGoogleMapsUrl,
  isValidGeoPoint,
  isWithinSriLanka,
  openMapsDirections,
} from '@/utils/openMaps';

describe('openMaps helpers', () => {
  it('builds safe HTTPS Google Maps URLs from coordinates or addresses', () => {
    expect(buildMapsUrl({ geo: { lat: 6.9001, lng: 79.9182 } })).toBe(
      'https://www.google.com/maps/search/?api=1&query=6.900100%2C79.918200',
    );
    expect(buildMapsUrl({ address: '170 High Level Road, Nugegoda' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=170%20High%20Level%20Road%2C%20Nugegoda%2C%20Sri%20Lanka',
    );
    expect(buildMapsUrl({ address: 'Colombo 10, Sri Lanka' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Colombo%2010%2C%20Sri%20Lanka',
    );
    expect(buildMapsUrl({ address: '   ' })).toBeNull();
    expect(buildMapsUrl({ geo: { lat: 999, lng: 79.9 } })).toBeNull();
  });

  it('prefers verified HTTPS Google Maps links and rejects unsafe URLs', () => {
    expect(isSafeGoogleMapsUrl('https://maps.app.goo.gl/xyz123')).toBe(true);
    expect(isSafeGoogleMapsUrl('https://www.google.com/maps/place/CEB/@6.93,79.85,17z')).toBe(true);
    expect(isSafeGoogleMapsUrl('https://evil.example/maps/place/x')).toBe(false);
    expect(isSafeGoogleMapsUrl('http://maps.app.goo.gl/xyz123')).toBe(false);
    expect(
      buildMapsUrl({
        mapsUrl: 'https://maps.app.goo.gl/xyz123',
        geo: { lat: 6.9001, lng: 79.9182 },
        address: 'Colombo 02',
      }),
    ).toBe('https://maps.app.goo.gl/xyz123');
    // Falls back to address when mapsUrl is invalid
    expect(
      buildMapsUrl({
        mapsUrl: 'https://evil.example/phish',
        address: 'Colombo 02',
      }),
    ).toBe('https://www.google.com/maps/search/?api=1&query=Colombo%2002%2C%20Sri%20Lanka');
  });

  it('validates Sri Lanka bounds and extracts areas from addresses', () => {
    expect(isValidGeoPoint({ lat: 6.9271, lng: 79.8612 })).toBe(true);
    expect(isWithinSriLanka({ lat: 6.9271, lng: 79.8612 })).toBe(true);
    expect(isWithinSriLanka({ lat: 51.5074, lng: -0.1278 })).toBe(false);
    expect(extractSriLankaArea('16th Floor, Suhurupaya, Battaramulla')).toBe('Battaramulla');
    expect(extractSriLankaArea('170 High Level Road, Nugegoda')).toBe('Nugegoda');
    expect(extractSriLankaArea('Unknown road')).toBeNull();
  });

  it('opens Maps safely via Linking', async () => {
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    try {
      const opened = await openMapsDirections({ geo: { lat: 6.9001, lng: 79.9182 } });
      expect(opened).toBe(true);
      expect(openSpy).toHaveBeenCalledWith(
        'https://www.google.com/maps/search/?api=1&query=6.900100%2C79.918200',
      );
    } finally {
      canOpenSpy.mockRestore();
      openSpy.mockRestore();
    }
  });
});
