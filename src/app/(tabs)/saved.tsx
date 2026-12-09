import React from 'react';
import { Redirect } from 'expo-router';

/**
 * Legacy /saved route preserved as a redirect to the Guides tab's Saved segment
 * so deep links and bookmarks continue working without duplicating Saved UI.
 */
export default function SavedRedirectScreen() {
  return <Redirect href={{ pathname: '/(tabs)/categories', params: { tab: 'saved' } }} />;
}
