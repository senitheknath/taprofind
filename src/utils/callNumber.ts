const PHONE_PATTERN = /^\+?[0-9]{2,15}$/;

export function isCallableNumber(number: string): boolean {
  const value = number.replace(/[ ()-]/g, '');
  return PHONE_PATTERN.test(value);
}

export async function callNumber(number: string) {
  const value = number.replace(/[ ()-]/g, '');
  if (!PHONE_PATTERN.test(value)) return false;
  try {
    if (typeof window !== 'undefined') {
      window.location.href = 'tel:' + value;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
