import { useNavigate } from 'react-router-dom';
import { useStrings } from '@/content/useStrings';
import type { ServiceItem } from '@/domain/types';
import { useRememberGuide } from '@/hooks/useRecentGuides';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

export function useOpenService() {
  const navigate = useNavigate();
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
      navigate(`/guide/${encodeURIComponent(item.id)}`);
    } else if (item.sourceUrl) {
      void safeOpenUrl(item.sourceUrl).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(t.data.linkUnavailable);
      });
    }
  };
}
