import React from 'react';
import { Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import ContactsScreen from '@/app/(tabs)/contacts';
import { getActiveContacts } from '@/repositories/contactsRepository';
import { getDocsFromServer } from '@/services/firebase/firestore';
import { usePreferencesStore } from '@/store/preferences';

jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: {} }) }));
jest.mock('@/services/firebase/firestore', () => ({
  collection: (...path: unknown[]) => ({ path }),
  where: (...args: unknown[]) => ({ kind: 'where', args }),
  limit: (value: number) => ({ kind: 'limit', value }),
  query: jest.fn((base, ...constraints) => ({ base, constraints })),
  getDocsFromServer: jest.fn(),
}));
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({ user: null, guest: true, loading: false, setupError: null }),
}));

const SAMPLE_DOCS = [
  {
    id: 'ct_drp_hotline',
    data: () => ({
      type: 'hotline',
      agency_id: 'drp',
      label: { en: 'DRP Hotline', si: 'පුද්ගලයන් ලියාපදිංචි කිරීමේ ක්ෂණික ඇමතුම', ta: 'DRP அவசர எண்' },
      value: '1919',
      hours: '8:30 AM - 4:15 PM',
      address: { en: 'Suhurupaya, Battaramulla', si: '', ta: '' },
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_portal',
    data: () => ({
      type: 'website',
      agency_id: 'gov',
      label: { en: 'Official Gov Portal', si: '', ta: '' },
      value: 'https://www.gov.lk',
      hours: '',
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_email',
    data: () => ({
      type: 'email',
      agency_id: 'drp',
      label: { en: 'Passport Helpdesk', si: '', ta: '' },
      value: 'info@immigration.gov.lk',
      hours: '',
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_office',
    data: () => ({
      type: 'address',
      agency_id: 'rgd',
      label: { en: 'Registrar Head Office', si: '', ta: '' },
      value: '234/A3 Denzil Kobbekaduwa Mawatha, Battaramulla',
      hours: '',
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_invalid_inactive',
    data: () => ({
      type: 'phone',
      agency_id: 'old',
      label: { en: 'Retired Line', si: '', ta: '' },
      value: '0110000000',
      status: 'inactive',
    }),
  },
];

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'light' });
  jest.mocked(getDocsFromServer).mockResolvedValue({
    size: SAMPLE_DOCS.length,
    docs: SAMPLE_DOCS,
  } as never);
});

describe('contacts repository and screen', () => {
  it('fetches active valid contacts, skips malformed docs, and caches on disk', async () => {
    const first = await getActiveContacts('public');
    expect(first.data.map((entry) => entry.id)).toEqual([
      'ct_drp_hotline',
      'ct_portal',
      'ct_email',
      'ct_office',
    ]);
    expect(getDocsFromServer).toHaveBeenCalledTimes(1);

    const second = await getActiveContacts('public');
    expect(second.data).toHaveLength(4);
    expect(getDocsFromServer).toHaveBeenCalledTimes(1);
  });

  it('filters by label, value, and address, and routes actions safely by contact type', async () => {
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    try {
      const { getByText, getByPlaceholderText, queryByText, queryByRole } = await render(
        <QueryClientProvider client={client}>
          <ContactsScreen />
        </QueryClientProvider>,
      );

      await waitFor(() => expect(getByText('DRP Hotline')).toBeTruthy());
      expect(getByText('Official Gov Portal')).toBeTruthy();
      expect(getByText('Passport Helpdesk')).toBeTruthy();
      expect(getByText('Registrar Head Office')).toBeTruthy();

      // Address contacts are rendered as non-interactive rows, not dialable buttons.
      expect(
        queryByRole('button', {
          name: 'Registrar Head Office 234/A3 Denzil Kobbekaduwa Mawatha, Battaramulla',
        }),
      ).toBeNull();
      expect(queryByText('Tap to call')).toBeNull();

      // Phone contact dials via tel:
      await fireEvent.press(getByText('DRP Hotline'));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('tel:1919'));

      // HTTPS website opens via official allowlisted safeOpenUrl
      await fireEvent.press(getByText('Official Gov Portal'));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('https://www.gov.lk/'));

      // Email opens via mailto:
      await fireEvent.press(getByText('Passport Helpdesk'));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('mailto:info@immigration.gov.lk'));
      expect(alertSpy).not.toHaveBeenCalled();

      // Search filters by phone number (`value`) and address, not only label
      const searchInput = getByPlaceholderText('Search contacts...');
      await fireEvent.changeText(searchInput, '1919');
      expect(getByText('DRP Hotline')).toBeTruthy();
      expect(queryByText('Official Gov Portal')).toBeNull();

      await fireEvent.changeText(searchInput, 'Battaramulla');
      expect(getByText('DRP Hotline')).toBeTruthy();
      expect(getByText('Registrar Head Office')).toBeTruthy();
      expect(queryByText('Official Gov Portal')).toBeNull();
    } finally {
      openSpy.mockRestore();
      canOpenSpy.mockRestore();
      alertSpy.mockRestore();
      client.clear();
    }
  });
});
