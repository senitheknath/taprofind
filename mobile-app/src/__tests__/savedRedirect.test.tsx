import React from 'react';
import { render } from '@testing-library/react-native';
import SavedRedirectScreen from '@/app/(tabs)/saved';

const mockRedirect = jest.fn((_props: { href: unknown }) => null);

jest.mock('expo-router', () => ({
  Redirect: (props: { href: unknown }) => mockRedirect(props),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

it('redirects the legacy /(tabs)/saved route to the Guides Saved segment', async () => {
  await render(<SavedRedirectScreen />);
  expect(mockRedirect).toHaveBeenCalledWith(
    expect.objectContaining({
      href: { pathname: '/(tabs)/categories', params: { tab: 'saved' } },
    }),
  );
});
