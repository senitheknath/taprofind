import { Linking } from 'react-native';
export async function callNumber(number: string) {
  const value = number.replace(/[ ()-]/g, '');
  if (!/^\+?[0-9]{2,15}$/.test(value)) return false;
  try { await Linking.openURL('tel:' + value); return true; } catch { return false; }
}
