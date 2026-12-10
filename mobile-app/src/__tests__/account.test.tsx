import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AccountScreen from '@/app/account';
import { strings } from '@/content/strings';
import { getOrCreateProfile } from '@/repositories/profileRepository';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({ user: { uid: 'citizen', displayName: 'Citizen' }, logout: jest.fn() }),
}));
jest.mock('@/components/ui/Screen', () => ({
  Screen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/repositories/profileRepository', () => ({ getOrCreateProfile: jest.fn() }));

it('lets the user retry loading the language preference after a sync error', async () => {
  jest.mocked(getOrCreateProfile)
    .mockRejectedValueOnce(new Error('Profile read failed'))
    .mockResolvedValueOnce({ preferredLanguage: 'en', createdAt: null, updatedAt: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const screen = await render(
    <QueryClientProvider client={client}>
      <AccountScreen />
    </QueryClientProvider>,
  );

  await fireEvent.press(await screen.findByText(strings.common.retry));
  await waitFor(() => expect(screen.queryByText(strings.common.retry)).toBeNull());
  expect(getOrCreateProfile).toHaveBeenCalledTimes(2);
  expect(screen.getByText(strings.account.language)).toBeTruthy();
  await screen.unmount();
  client.clear();
});
