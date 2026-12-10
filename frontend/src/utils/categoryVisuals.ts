import type { IconName } from '@/domain/types';

/**
 * Resolves a human-friendly Lucide icon for a category id/fallback iconName
 * matching the Taprofind citizen reference UI (Identity, Transport, Business, etc.).
 */
export function resolveCategoryIcon(categoryId?: string, fallback?: IconName): IconName {
  const id = (categoryId ?? '').toLowerCase();
  if (id.includes('identity') || id.includes('nic') || id.includes('passport') || id.includes('birth')) {
    return 'CreditCard';
  }
  if (id.includes('transport') || id.includes('vehicle') || id.includes('driv') || id.includes('motor')) {
    return 'Car';
  }
  if (id.includes('business') || id.includes('tax') || id.includes('trade') || id.includes('company')) {
    return 'Briefcase';
  }
  if (id.includes('legal') || id.includes('law') || id.includes('gazette') || id.includes('court')) {
    return 'Scale';
  }
  if (id.includes('health') || id.includes('emergency') || id.includes('police')) {
    return 'Phone';
  }
  return fallback ?? 'FileText';
}

/**
 * Extracts up to 2 uppercase initials from a citizen display name or email.
 */
export function getUserInitials(displayName?: string | null, email?: string | null, fallback = 'U'): string {
  const name = (displayName ?? '').trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]!.slice(0, 1)}${parts[1]!.slice(0, 1)}`.toLocaleUpperCase();
    }
    return name.slice(0, 2).toLocaleUpperCase();
  }
  const mail = (email ?? '').trim();
  if (mail) return mail.slice(0, 2).toLocaleUpperCase();
  return fallback.slice(0, 1).toLocaleUpperCase();
}
