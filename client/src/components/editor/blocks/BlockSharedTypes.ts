import type {
  Agency,
  Contact,
  Guide,
  GuideIndexItem,
  LocaleCode,
  RequiredDocument,
  SourceRef,
} from "@shared/index";
import type { WithUsage } from "@/services/api";

export interface BlockEditorProps {
  refId: string;
  guide: Guide;
  locale: LocaleCode;
  onChangeGuide: (updater: (prev: Guide) => Guide) => void;
  contacts: Array<WithUsage<Contact>>;
  agencies: Array<WithUsage<Agency>>;
  documents: Array<WithUsage<RequiredDocument>>;
  sources: Array<WithUsage<SourceRef>>;
  guides: GuideIndexItem[];
  onRefreshCollections: () => void;
}
