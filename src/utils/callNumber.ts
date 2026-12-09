import { Linking } from 'react-native';

const PHONE_PATTERN = /^\+?[0-9]{2,15}$/;

export function isCallableNumber(number: string): boolean {
  const value = number.replace(/[ ()-]/g, '');
  return PHONE_PATTERN.test(value);
}

export async function callNumber(number: string) {
  const value = number.replace(/[ ()-]/g, '');
  if (!PHONE_PATTERN.test(value)) return false;
  try { await Linking.openURL('tel:' + value); return true; } catch { return false; }
}
