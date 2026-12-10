import { Linking } from 'react-native';
import { isAllowedDomain, safeOpenUrl, validateExternalUrl } from '@/utils/safeOpenUrl';

describe('safeOpenUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('allows HTTPS URLs on allowlisted official domains and subdomains', () => {
    expect(isAllowedDomain('immigration.gov.lk')).toBe(true);
    expect(isAllowedDomain('eservices.immigration.gov.lk')).toBe(true);
    expect(isAllowedDomain('rgd.gov.lk')).toBe(true);
    expect(isAllowedDomain('drp.gov.lk')).toBe(true);
    expect(isAllowedDomain('gov.lk')).toBe(true);
  });

  it('blocks lookalike domains, http scheme, javascript scheme, and embedded credentials', () => {
    expect(validateExternalUrl('http://immigration.gov.lk/').allowed).toBe(false);
    expect(validateExternalUrl('javascript:alert(1)').allowed).toBe(false);
    expect(validateExternalUrl('https://evilgov.lk/').allowed).toBe(false);
    expect(validateExternalUrl('https://immigration.gov.lk.evil.com/').allowed).toBe(false);
    expect(validateExternalUrl('https://user:pass@immigration.gov.lk/').allowed).toBe(false);
    expect(validateExternalUrl('').allowed).toBe(false);
    expect(validateExternalUrl('not a url').allowed).toBe(false);
  });

  it('opens valid HTTPS allowlisted URLs via Linking when supported', async () => {
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    const opened = await safeOpenUrl('https://www.immigration.gov.lk/pages_e.php?id=1');
    expect(opened).toBe(true);
    expect(canOpenSpy).toHaveBeenCalledWith('https://www.immigration.gov.lk/pages_e.php?id=1');
    expect(openSpy).toHaveBeenCalledWith('https://www.immigration.gov.lk/pages_e.php?id=1');
  });

  it('does not invoke Linking for disallowed URLs', async () => {
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL');
    const openSpy = jest.spyOn(Linking, 'openURL');

    const opened = await safeOpenUrl('http://immigration.gov.lk/');
    expect(opened).toBe(false);
    expect(canOpenSpy).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
