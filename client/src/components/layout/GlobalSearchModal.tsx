import { Dialog } from "@/components/ui/dialog";
import {
  Building2,
  FileCheck2,
  FileText,
  Link2,
  Phone,
  Search,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/common/UiPrimitives";
import { useGlobalSearchModal } from "@/hooks/useGlobalSearchModal";

export function GlobalSearchModal() {
  const {
    searchOpen,
    setSearchOpen,
    t,
    query,
    setQuery,
    results,
    loading,
    failed,
    retry,
    inputRef,
    goTo,
    totalMatches,
  } = useGlobalSearchModal();

  if (!searchOpen) return null;

  return (
    <Dialog
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title={t("actions.search")}
      maxWidth="max-w-2xl"
      initialFocus={inputRef}
      hideTitle
      hideClose
    >
      <div className="flex items-center gap-2.5 border-b border-[var(--color-border-subtle)] p-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[12px] border border-[var(--color-border-control)] bg-[var(--color-bg-surface-subtle)] px-3 py-2 transition-colors focus-within:border-[var(--color-focus)] focus-within:bg-[var(--color-bg-surface)] focus-within:outline-2 focus-within:outline-[var(--color-focus)]">
          <Search
            size={16}
            className="shrink-0 text-[var(--color-text-muted)]"
            strokeWidth={1.75}
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            className="w-full min-w-0 rounded-[8px] bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] outline-none focus:outline-none focus-visible:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen(false)}
          aria-label={t("actions.close")}
          className="shrink-0 rounded-[10px] p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] cursor-pointer"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </div>

      <div className="max-h-[65vh] overflow-y-auto p-3">
        {loading && (
          <p
            role="status"
            className="py-6 text-center text-sm text-[var(--color-text-muted)]"
          >
            {t("states.searching")}
          </p>
        )}
        {failed && (
          <div className="space-y-2 py-6 text-center">
            <p
              role="alert"
              className="text-sm text-[var(--color-text-secondary)]"
            >
              {t("search.failed")}
            </p>
            <button
              type="button"
              onClick={retry}
              className="rounded-md px-2 py-1 text-xs font-semibold text-[var(--color-text-link)] hover:underline"
            >
              {t("actions.retry")}
            </button>
          </div>
        )}
        {!loading && results && totalMatches === 0 && (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm text-[var(--color-text-muted)]">
              {t("states.noResultsFor", { query })}
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-semibold text-[var(--color-text-link)] hover:underline cursor-pointer"
            >
              {t("actions.clearFilters")}
            </button>
          </div>
        )}

        {!loading && results && totalMatches > 0 && (
          <div className="space-y-4">
            {results.guides.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("search.sectionGuides", { count: results.guides.length })}
                </div>
                <div className="space-y-1">
                  {results.guides.slice(0, 6).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => goTo(`/guides/${g.slug}`)}
                      className="flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FileText
                          size={16}
                          className="shrink-0 text-[var(--color-action-text)]"
                          strokeWidth={1.75}
                        />
                        <span className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                          {g.title}
                        </span>
                      </span>
                      <StatusBadge status={g.status} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.contacts.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("search.sectionContacts", {
                    count: results.contacts.length,
                  })}
                </div>
                <div className="space-y-1">
                  {results.contacts.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => goTo("/contacts")}
                      className="flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Phone
                          size={16}
                          className="shrink-0 text-[var(--color-action-text)]"
                          strokeWidth={1.75}
                        />
                        <span className="truncate text-sm text-[var(--color-text-primary)]">
                          {c.label.en}
                        </span>
                      </span>
                      <span className="text-xs font-mono text-[var(--color-text-secondary)]">
                        {c.value}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.agencies.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("search.sectionAgencies", {
                    count: results.agencies.length,
                  })}
                </div>
                <div className="space-y-1">
                  {results.agencies.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => goTo("/agencies")}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                    >
                      <Building2
                        size={16}
                        className="shrink-0 text-[var(--color-action-text)]"
                        strokeWidth={1.75}
                      />
                      <span className="truncate text-sm text-[var(--color-text-primary)]">
                        {a.name.en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.documents.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("search.sectionDocuments", {
                    count: results.documents.length,
                  })}
                </div>
                <div className="space-y-1">
                  {results.documents.slice(0, 5).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => goTo("/documents")}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                    >
                      <FileCheck2
                        size={16}
                        className="shrink-0 text-[var(--color-action-text)]"
                        strokeWidth={1.75}
                      />
                      <span className="truncate text-sm text-[var(--color-text-primary)]">
                        {d.name.en}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.sources.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {t("search.sectionSources", {
                    count: results.sources.length,
                  })}
                </div>
                <div className="space-y-1">
                  {results.sources.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo("/sources")}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                    >
                      <Link2
                        size={16}
                        className="shrink-0 text-[var(--color-action-text)]"
                        strokeWidth={1.75}
                      />
                      <span className="truncate text-sm text-[var(--color-text-primary)]">
                        {s.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
