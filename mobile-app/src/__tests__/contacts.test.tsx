import React from 'react';
import { Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import DepartmentsScreen from '@/app/(tabs)/contacts';
import DepartmentDetailScreen from '@/app/department/[id]';
import { strings } from '@/content/strings';
import { getActiveAgencies } from '@/repositories/agenciesRepository';
import { getActiveContacts } from '@/repositories/contactsRepository';
import { getDocsFromServer } from '@/services/firebase/firestore';
import { usePreferencesStore } from '@/store/preferences';

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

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

const SAMPLE_AGENCIES = [
  {
    id: 'ag_dmt',
    data: () => ({
      name: { en: 'Department of Motor Traffic', si: 'මෝටර් රථ ප්‍රවාහන දෙපාර්තමේන්තුව', ta: '' },
      website: 'https://dmt.gov.lk/',
      hotline: '0112694331',
      email: 'info@dmt.gov.lk',
      hours: 'Weekdays 8:30 a.m.–4:15 p.m.',
      address: { en: '341 Elvitigala Mawatha, Colombo 05', si: '', ta: '' },
      geo: { lat: 6.8935, lng: 79.8768 },
      status: 'active',
    }),
  },
  {
    id: 'ag_rgd',
    data: () => ({
      name: { en: "Registrar General's Department", si: '', ta: '' },
      website: 'https://www.rgd.gov.lk/',
      hotline: '',
      email: '',
      hours: '',
      address: { en: '', si: '', ta: '' },
      geo: null,
      status: 'active',
    }),
  },
  {
    id: 'ag_ntmi',
    data: () => ({
      name: { en: 'National Transport Medical Institute', si: '', ta: '' },
      website: '',
      hotline: '',
      email: '',
      hours: '',
      address: { en: '', si: '', ta: '' },
      geo: null,
      status: 'active',
    }),
  },
];

const SAMPLE_CONTACTS = [
  {
    id: 'ct_dmt_hotline',
    data: () => ({
      type: 'hotline',
      agency_id: 'ag_dmt',
      label: { en: 'Driving Licence Inquiries', si: '', ta: '' },
      value: '1919',
      hours: '8:30 AM - 4:15 PM',
      address: { en: 'Werahera Branch, Boralesgamuwa', si: '', ta: '' },
      geo: { lat: 6.837, lng: 79.904 },
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_dmt_email',
    data: () => ({
      type: 'email',
      agency_id: 'ag_dmt',
      label: { en: 'DMT Licensing Helpdesk', si: '', ta: '' },
      value: 'licensing@dmt.gov.lk',
      hours: '',
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_office',
    data: () => ({
      type: 'office',
      agency_id: 'ag_rgd',
      label: { en: 'Registrar Head Office', si: '', ta: '' },
      value: '0112889518',
      hours: 'Weekdays 8:30 a.m.–4:15 p.m.',
      address: { en: '234/A3 Denzil Kobbekaduwa Mawatha, Battaramulla', si: '', ta: '' },
      geo: { lat: 6.902, lng: 79.919 },
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_address_only',
    data: () => ({
      type: 'address',
      agency_id: 'ag_ntmi',
      label: { en: 'NTMI Nugegoda Branch', si: '', ta: '' },
      value: '170 High Level Road, Nugegoda',
      hours: '',
      address: { en: '170 High Level Road, Nugegoda', si: '', ta: '' },
      geo: null,
      status: 'active',
      last_verified: '2026-11-01',
    }),
  },
  {
    id: 'ct_invalid_inactive',
    data: () => ({
      type: 'phone',
      agency_id: 'ag_dmt',
      label: { en: 'Retired Line', si: '', ta: '' },
      value: '0110000000',
      status: 'inactive',
    }),
  },
];

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await AsyncStorage.clear();
  usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'light' });
  jest.mocked(getDocsFromServer).mockImplementation(async (q: unknown) => {
    const path = ((q as { base?: { path?: string[] } })?.base?.path ?? []).join('/');
    if (path.includes('agencies')) {
      return { size: SAMPLE_AGENCIES.length, docs: SAMPLE_AGENCIES } as never;
    }
    return { size: SAMPLE_CONTACTS.length, docs: SAMPLE_CONTACTS } as never;
  });
});

describe('departments, contacts repository, detail view, and office map', () => {
  it('fetches active contacts and agencies, skips invalid docs, and caches on disk', async () => {
    const firstContacts = await getActiveContacts('public');
    expect(firstContacts.data.map((entry) => entry.id)).toEqual([
      'ct_dmt_hotline',
      'ct_dmt_email',
      'ct_office',
      'ct_address_only',
    ]);
    const firstAgencies = await getActiveAgencies('public');
    expect(firstAgencies.data.map((entry) => entry.id)).toEqual(['ag_dmt', 'ag_rgd', 'ag_ntmi']);
    expect(getDocsFromServer).toHaveBeenCalledTimes(2);

    // Second reads hit disk cache
    await getActiveContacts('public');
    await getActiveAgencies('public');
    expect(getDocsFromServer).toHaveBeenCalledTimes(2);
  });

  it('renders compact Department cards and filters by department or linked contact info', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    try {
      const { getByText, getByPlaceholderText, queryByText, unmount } = await render(
        <QueryClientProvider client={client}>
          <DepartmentsScreen />
        </QueryClientProvider>,
      );

      await waitFor(() => expect(getByText('Department of Motor Traffic')).toBeTruthy());
      expect(getByText("Registrar General's Department")).toBeTruthy();
      expect(getByText('National Transport Medical Institute')).toBeTruthy();
      expect(queryByText('Offices & Map')).toBeNull();
      expect(queryByText('Sri Lanka office map')).toBeNull();

      // Tapping a department card navigates to /department/[id]
      await fireEvent.press(getByText('Department of Motor Traffic'));
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/department/[id]',
        params: { id: 'ag_dmt' },
      });

      // Searching by a linked contact's phone number matches the owning department
      const searchInput = getByPlaceholderText('Search departments, hotlines, contacts...');
      await fireEvent.changeText(searchInput, '1919');
      expect(getByText('Department of Motor Traffic')).toBeTruthy();
      expect(queryByText("Registrar General's Department")).toBeNull();
      await unmount();
    } finally {
      client.clear();
    }
  });

  it('displays all contacts, hotline, website, email, and offices inside DepartmentDetailScreen', async () => {
    mockParams = { id: 'ag_dmt' };
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    try {
      const { getByText, getAllByText, getByRole, unmount } = await render(
        <QueryClientProvider client={client}>
          <DepartmentDetailScreen />
        </QueryClientProvider>,
      );

      await waitFor(() =>
        expect(getByRole('button', { name: 'Driving Licence Inquiries 1919' })).toBeTruthy(),
      );
      expect(getByText('DMT Licensing Helpdesk')).toBeTruthy();
      expect(getAllByText('341 Elvitigala Mawatha, Colombo 05').length).toBeGreaterThanOrEqual(1);

      // Call a linked contact
      await fireEvent.press(getByRole('button', { name: 'Driving Licence Inquiries 1919' }));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('tel:1919'));

      // Open department website
      await fireEvent.press(getByRole('button', { name: 'Website Department of Motor Traffic' }));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('https://dmt.gov.lk/'));

      // Open linked email
      canOpenSpy.mockClear().mockResolvedValue(false);
      await fireEvent.press(getByText('DMT Licensing Helpdesk'));
      await waitFor(() => expect(openSpy).toHaveBeenCalledWith('mailto:licensing@dmt.gov.lk'));
      expect(canOpenSpy).not.toHaveBeenCalled();

      openSpy.mockRejectedValueOnce(new Error('No email app installed'));
      await fireEvent.press(getByText('DMT Licensing Helpdesk'));
      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith(strings.data.linkUnavailable));
      await unmount();
    } finally {
      alertSpy.mockRestore();
      openSpy.mockRestore();
      canOpenSpy.mockRestore();
      client.clear();
    }
  });

  it('shows verified default HQ location and Directions when agency has no address in Firestore', async () => {
    mockParams = { id: 'ag_ceb' };
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const canOpenSpy = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    jest.mocked(getDocsFromServer).mockImplementation(async (q: unknown) => {
      const path = ((q as { base?: { path?: string[] } })?.base?.path ?? []).join('/');
      if (path.includes('agencies')) {
        const err = Object.assign(new Error('Missing or insufficient permissions'), {
          code: 'permission-denied',
        });
        throw err;
      }
      return {
        size: 1,
        docs: [
          {
            id: 'ct_ceb_hotline',
            data: () => ({
              type: 'hotline',
              agency_id: 'ag_ceb',
              label: { en: 'Ceylon Electricity Board hotline', si: '', ta: '' },
              value: '1987',
              hours: '',
              status: 'active',
              last_verified: '2026-11-01',
            }),
          },
        ],
      } as never;
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    try {
      const { getByText, getAllByText, getAllByRole, queryByText, unmount } = await render(
        <QueryClientProvider client={client}>
          <DepartmentDetailScreen />
        </QueryClientProvider>,
      );

      await waitFor(() =>
        expect(
          getAllByText('No. 50, Sir Chittampalam A. Gardiner Mawatha, Colombo 02'),
        ).toHaveLength(1),
      );

      // Department name, address, and hotline each appear once without repetition
      expect(getAllByText('Ceylon Electricity Board')).toHaveLength(1);
      expect(getByText('Hotline')).toBeTruthy();
      expect(getAllByText('1987')).toHaveLength(1);
      expect(queryByText('OFFICE LOCATIONS & HOURS')).toBeNull();

      const [firstDirectionsBtn] = getAllByRole('button', {
        name: 'Directions Ceylon Electricity Board',
      });
      expect(firstDirectionsBtn).toBeDefined();
      await fireEvent.press(firstDirectionsBtn!);
      await waitFor(() =>
        expect(openSpy).toHaveBeenCalledWith(
          expect.stringContaining('https://www.google.com/maps/search/?api=1&query='),
        ),
      );
      await unmount();
    } finally {
      openSpy.mockRestore();
      canOpenSpy.mockRestore();
      client.clear();
    }
  });
});
