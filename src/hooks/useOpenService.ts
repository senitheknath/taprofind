import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStrings } from '@/content/useStrings';
import type { ServiceItem } from '@/domain/types';
import { useRememberGuide } from '@/hooks/useRecentGuides';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

export function useOpenService() {
  const router = useRouter();
  const t = useStrings();
  const rememberGuide = useRememberGuide();

  return (item: ServiceItem) => {
    if (item.type === 'guide') {
      rememberGuide({
        catalogId: item.id,
        categoryId: item.categoryId,
        locale: item.locale,
        title: item.title,
        agencyName: item.agency,
      });
      router.push({ pathname: '/guide/[id]', params: { id: item.id } });
    } else if (item.sourceUrl) {
      void safeOpenUrl(item.sourceUrl).then((opened) => {
        if (!opened) Alert.alert(t.data.linkUnavailable);
      });
    }
  };
}
