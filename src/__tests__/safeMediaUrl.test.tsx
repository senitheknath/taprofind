import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeGuideImage } from '@/components/ui/SafeGuideImage';
import { strings } from '@/content/strings';
import { isAllowedMediaDomain, validateMediaUrl } from '@/utils/safeMediaUrl';

describe('External media URL validation', () => {
  it('allows trusted HTTPS Taprofind and Sri Lankan government hosts', () => {
    expect(isAllowedMediaDomain('taprofind-citizen.web.app')).toBe(true);
    expect(isAllowedMediaDomain('taprofind-web.web.app')).toBe(true);
    expect(isAllowedMediaDomain('gov.lk')).toBe(true);
    expect(isAllowedMediaDomain('www.immigration.gov.lk')).toBe(true);

    expect(validateMediaUrl('https://www.immigration.gov.lk/images/passport-sample.png').allowed).toBe(true);
    expect(validateMediaUrl('https://taprofind-citizen.web.app/assets/sample.webp').allowed).toBe(true);
  });

  it('rejects non-HTTPS, credentials, non-standard ports, IPs, localhost, deceptive hosts, and control chars', () => {
    const blocked = [
      '',
      'not-a-url',
      'http://www.immigration.gov.lk/a.png',
      'javascript:alert(1)',
      'data:image/png;base64,iVBORw0KGgo=',
      'https://user:pass@www.immigration.gov.lk/a.png',
      'https://www.immigration.gov.lk:8443/a.png',
      'https://127.0.0.1/a.png',
      'https://[::1]/a.png',
      'https://localhost/a.png',
      'https://server.local/a.png',
      'https://evilgov.lk/a.png',
      'https://gov.lk.evil.com/a.png',
      'https://gov.lk./a.png',
      'https://cdn.unapproved-host.example/a.png',
      'https://www.immigration.gov.lk/a.png\n',
    ];
    for (const candidate of blocked) {
      expect(validateMediaUrl(candidate).allowed).toBe(false);
    }
  });

  it('renders a safe fallback when URL is unapproved or image loading fails at runtime', async () => {
    const blockedScreen = await render(
      <SafeGuideImage uri="https://evil.example.com/phish.png" alt="Passport photo guide" />,
    );
    expect(blockedScreen.queryByTestId('safe-guide-image')).toBeNull();
    expect(blockedScreen.getByText('Passport photo guide')).toBeTruthy();

    const validScreen = await render(
      <SafeGuideImage uri="https://www.immigration.gov.lk/sample.png" />,
    );
    const img = validScreen.getByTestId('safe-guide-image');
    expect(img.props.source).toEqual({ uri: 'https://www.immigration.gov.lk/sample.png' });

    await fireEvent(img, 'error');
    expect(validScreen.getByText(strings.data.mediaUnavailable)).toBeTruthy();
  });
});
