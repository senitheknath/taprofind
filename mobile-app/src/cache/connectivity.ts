import NetInfo from '@react-native-community/netinfo';
// Read caches offline; require connectivity before queuing citizen mutations.
export async function requireConnection() {
  const state = await NetInfo.fetch();
  if (state.isConnected === false || state.isInternetReachable === false) {
    throw Object.assign(new Error('Reconnect before saving changes.'), { code: 'app/offline' });
  }
}
