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
import {
  BARE_INPUT_CLASS,
  StatusBadge,
} from "@/components/common/UiPrimitives";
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

  const rowClass =
    "group flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left text-sm text-[var(--text-body)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--brand-tint-fg)] focus-visible:bg-[var(--bg-hover)] focus-visible:text-[var(--brand-tint-fg)]";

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
      {/* Borderless 52px search row separated only by a 1px bottom divider */}
      <div className="flex h-[52px] items-center gap-3 border-b border-[var(--border-subtle)] px-4">
        <Search
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className="shrink-0 text-[var(--text-icon)]"
        />
        <input
          ref={inputRef}
          data-bare-input=""
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("search.placeholder")}
          aria-label={t("search.placeholder")}
          className={BARE_INPUT_CLASS}
        />
        <div className="flex shrink-0 items-center gap-1.5">
          <kbd
            aria-hidden
            className="hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-sans text-[11px] font-medium text-[var(--text-muted)] sm:inline-flex"
          >
            Esc
          </kbd>
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={t("actions.close")}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text-icon)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="max-h-[65vh] overflow-y-auto p-3">
        {loading && (
          <p
            role="status"
            className="py-8 text-center text-sm text-[var(--text-muted)]"
          >
            {t("states.searching")}
          </p>
        )}

        {failed && (
          <div className="space-y-2 py-8 text-center">
            <p role="alert" className="text-sm text-[var(--text-muted)]">
              {t("search.failed")}
            </p>
            <button
              type="button"
              onClick={retry}
              className="cursor-pointer rounded-[8px] px-2.5 py-1 text-xs font-semibold text-[var(--brand-600)] hover:bg-[var(--bg-hover)]"
            >
              {t("actions.retry")}
            </button>
          </div>
        )}

        {!loading && results && totalMatches === 0 && (
          <div className="space-y-2 py-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              {query.trim()
                ? t("states.noResultsFor", { query })
                : "No results"}
            </p>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="cursor-pointer rounded-[8px] px-2.5 py-1 text-xs font-semibold text-[var(--brand-600)] hover:bg-[var(--bg-hover)]"
              >
                {t("actions.clearFilters")}
              </button>
            )}
          </div>
        )}

        {!loading && results && totalMatches > 0 && (
          <div className="space-y-4">
            {results.guides.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.sectionGuides", { count: results.guides.length })}
                </div>
                <div className="space-y-0.5">
                  {results.guides.slice(0, 6).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => goTo(`/guides/${g.slug}`)}
                      className={rowClass}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <FileText
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-[var(--text-icon)] group-hover:text-[var(--brand-tint-fg)]"
                        />
                        <span className="truncate font-medium">{g.title}</span>
                      </span>
                      <StatusBadge status={g.status} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.contacts.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.sectionContacts", {
                    count: results.contacts.length,
                  })}
                </div>
                <div className="space-y-0.5">
                  {results.contacts.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => goTo("/contacts")}
                      className={rowClass}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Phone
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-[var(--text-icon)] group-hover:text-[var(--brand-tint-fg)]"
                        />
                        <span className="truncate font-medium">
                          {c.label.en}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
                        {c.value}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.agencies.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.sectionAgencies", {
                    count: results.agencies.length,
                  })}
                </div>
                <div className="space-y-0.5">
                  {results.agencies.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => goTo("/agencies")}
                      className={rowClass}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Building2
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-[var(--text-icon)] group-hover:text-[var(--brand-tint-fg)]"
                        />
                        <span className="truncate font-medium">
                          {a.name.en}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.documents.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.sectionDocuments", {
                    count: results.documents.length,
                  })}
                </div>
                <div className="space-y-0.5">
                  {results.documents.slice(0, 5).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => goTo("/documents")}
                      className={rowClass}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <FileCheck2
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-[var(--text-icon)] group-hover:text-[var(--brand-tint-fg)]"
                        />
                        <span className="truncate font-medium">
                          {d.name.en}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.sources.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.sectionSources", {
                    count: results.sources.length,
                  })}
                </div>
                <div className="space-y-0.5">
                  {results.sources.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo("/sources")}
                      className={rowClass}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Link2
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-[var(--text-icon)] group-hover:text-[var(--brand-tint-fg)]"
                        />
                        <span className="truncate font-medium">{s.title}</span>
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
