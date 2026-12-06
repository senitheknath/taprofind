import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, type SearchResultsResponse } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

type SearchOutcome =
  | { query: string; results: SearchResultsResponse["results"] }
  | { query: string; results: null };

export function useGlobalSearchModal() {
  const { searchOpen, setSearchOpen, t } = useApp();
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const term = query.trim().normalize("NFC");

  useEffect(() => {
    if (!searchOpen || !term) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await api.search(term, controller.signal);
        if (!controller.signal.aborted) {
          setOutcome({ query: term, results: response.results });
        }
      } catch {
        if (!controller.signal.aborted) {
          setOutcome({ query: term, results: null });
        }
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, searchOpen, retryCount]);

  const current = term && outcome?.query === term ? outcome : null;
  const results = current?.results ?? null;
  const loading = Boolean(term && !current);

  return {
    searchOpen,
    setSearchOpen,
    t,
    query,
    setQuery,
    results,
    loading,
    failed: Boolean(current && !current.results),
    retry: () => {
      setOutcome(null);
      setRetryCount((count) => count + 1);
    },
    inputRef,
    goTo: (path: string) => {
      setSearchOpen(false);
      navigate(path);
    },
    totalMatches: results
      ? Object.values(results).reduce((count, group) => count + group.length, 0)
      : 0,
  };
}
