import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStrings } from '@/content/useStrings';
import type { ServiceItem } from '@/domain/types';
import { safeOpenUrl } from '@/utils/safeOpenUrl';
export function useOpenService() {
  const router = useRouter();
  const t = useStrings();
  return (item: ServiceItem) => {
    if (item.type === 'guide') router.push({ pathname: '/guide/[id]', params: { id: item.id } });
    else if (item.sourceUrl) void safeOpenUrl(item.sourceUrl).then((opened) => { if (!opened) Alert.alert(t.data.linkUnavailable); });
  };
}
