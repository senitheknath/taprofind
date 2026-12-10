import { useCallback, useState } from "react";
import type {
  Agency,
  Contact,
  GuideIndexItem,
  RequiredDocument,
  SourceRef,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";

export function useGuideCollections() {
  const [contacts, setContacts] = useState<Array<WithUsage<Contact>>>([]);
  const [agencies, setAgencies] = useState<Array<WithUsage<Agency>>>([]);
  const [documents, setDocuments] = useState<
    Array<WithUsage<RequiredDocument>>
  >([]);
  const [sources, setSources] = useState<Array<WithUsage<SourceRef>>>([]);
  const [allGuides, setAllGuides] = useState<GuideIndexItem[]>([]);

  const loadCollections = useCallback(async () => {
    try {
      const [cRes, aRes, dRes, sRes, gRes] = await Promise.all([
        api.listContacts(),
        api.listAgencies(),
        api.listDocuments(),
        api.listSources(),
        api.listGuides(),
      ]);
      setContacts(cRes.items);
      setAgencies(aRes.items);
      setDocuments(dRes.items);
      setSources(sRes.items);
      setAllGuides(gRes.items);
    } catch {
      // non-fatal background refresh error handled elsewhere
    }
  }, []);

  return {
    contacts,
    agencies,
    documents,
    sources,
    allGuides,
    loadCollections,
  };
}
