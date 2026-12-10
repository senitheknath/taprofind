import {
  Combobox,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/components/ui/combobox";
import { Edit3, Plus, Search, X } from "lucide-react";
import type {
  Agency,
  Contact,
  GuideIndexItem,
  RequiredDocument,
  SourceRef,
} from "@shared/index";
import type { WithUsage } from "@/services/api";
import { Badge, LABEL_CLASS } from "@/components/common/UiPrimitives";
import { useSearchOrCreatePicker } from "@/hooks/useSearchOrCreatePicker";
import { useApp } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";
import { SharedEntityDrawer } from "./SharedEntityDrawer";

type PickerEntityKind =
  | "contacts"
  | "agencies"
  | "documents"
  | "sources"
  | "guides";

interface SearchOrCreatePickerProps {
  kind: PickerEntityKind;
  label: string;
  placeholder?: string;
  selectedIds: string[];
  onAdd: (id: string) => void;
  onRemove?: (id: string) => void;
  contacts: Array<WithUsage<Contact>>;
  agencies: Array<WithUsage<Agency>>;
  documents: Array<WithUsage<RequiredDocument>>;
  sources: Array<WithUsage<SourceRef>>;
  guides?: GuideIndexItem[];
  onCreatedOrUpdated?: () => void;
  singleSelect?: boolean;
}

const addRecordLabels = {
  agencies: "actions.addAgency",
  contacts: "actions.addContact",
  documents: "actions.addDocument",
  sources: "actions.addSource",
} as const;

export function SearchOrCreatePicker({
  kind,
  label,
  placeholder,
  selectedIds,
  onAdd,
  onRemove,
  contacts,
  agencies,
  documents,
  sources,
  guides = [],
  onCreatedOrUpdated,
  singleSelect = false,
}: SearchOrCreatePickerProps) {
  const { actor } = useApp();
  const canManageRecords = roleCapabilities(actor.role).canManageRecords;
  const {
    query,
    setQuery,
    open,
    setOpen,
    drawerOpen,
    setDrawerOpen,
    editingId,
    notify,
    t,
    resolvedPlaceholder,
    filtered,
    selectedItems,
    openCreateDrawer,
    openEditDrawer,
  } = useSearchOrCreatePicker({
    kind,
    placeholder,
    selectedIds,
    contacts,
    agencies,
    documents,
    sources,
    guides,
  });

  return (
    <div className="space-y-2">
      <label className={LABEL_CLASS}>{label}</label>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedItems.map((item) => {
            if (!item) return null;
            return (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] px-2.5 py-1 text-xs"
              >
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {item.title}
                </span>
                {kind !== "guides" && (
                  <span className="text-[10px] text-[var(--color-text-muted)]">
                    ·{" "}
                    {item.usedInCount === 1
                      ? t("usage.badgeSingle")
                      : t("usage.badge", { count: item.usedInCount })}
                  </span>
                )}
                {kind !== "guides" && canManageRecords && (
                  <button
                    type="button"
                    onClick={() => openEditDrawer(item.id)}
                    aria-label={`${t("actions.edit")} ${item.title}`}
                    className="rounded p-0.5 text-[var(--color-action-text)] hover:bg-[var(--color-bg-active-nav)] cursor-pointer"
                  >
                    <Edit3 size={16} strokeWidth={1.75} />
                  </button>
                )}
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`${t("actions.remove")} ${item.title}`}
                    className="rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
                  >
                    <X size={16} strokeWidth={1.75} />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {(!singleSelect || selectedIds.length === 0) && (
        <Combobox
          open={open}
          onOpenChange={setOpen}
          items={[
            ...filtered.map((item) => item.id),
            ...(kind === "guides" || !canManageRecords ? [] : ["__create"]),
          ]}
          filter={null}
          openOnInputClick
          inputValue={query}
          onInputValueChange={(value, details) => {
            if (details.reason === "input-change") {
              setQuery(value);
              setOpen(true);
            }
          }}
          value={null}
          onValueChange={(id: string | null) => {
            if (id === null) return;
            if (id === "__create") {
              openCreateDrawer();
              return;
            }
            onAdd(id);
            setQuery("");
            setOpen(false);
          }}
        >
          <div className="ui-field-shell flex min-h-10 items-center gap-2.5 px-3.5">
            <Search
              size={16}
              strokeWidth={1.5}
              aria-hidden
              className="shrink-0 text-[var(--text-icon)]"
            />
            <ComboboxInput
              data-bare-input=""
              onFocus={() => setOpen(true)}
              placeholder={resolvedPlaceholder}
              aria-label={label}
              className="w-full min-w-0 border-0 bg-transparent text-sm text-[var(--text-body)] placeholder:text-[var(--text-muted)] outline-none shadow-none"
            />
            {open && (
              <button
                type="button"
                aria-label={t("actions.close")}
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
                onClick={() => setOpen(false)}
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            )}
          </div>
          <ComboboxPopup>
            {filtered.length === 0 && (
              <p className="px-2.5 py-2 text-xs text-[var(--color-text-muted)]">
                {t("empty.noMatches")}
              </p>
            )}
            <ComboboxList>
              {filtered.map((item) => (
                <ComboboxItem
                  key={item.id}
                  value={item.id}
                  disabled={selectedIds.includes(item.id)}
                  className="ui-option"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {item.title}
                    </span>
                    <span className="block truncate text-xs text-[var(--color-text-muted)]">
                      {item.subtitle}
                    </span>
                  </span>
                  {kind !== "guides" && (
                    <Badge tone="neutral">
                      {t("usage.badgeShort", { count: item.usedInCount })}
                    </Badge>
                  )}
                </ComboboxItem>
              ))}
              {kind !== "guides" && canManageRecords && (
                <ComboboxItem
                  value="__create"
                  className="ui-option justify-start border-t border-[var(--color-border-subtle)] font-medium"
                >
                  <Plus size={16} strokeWidth={1.75} className="shrink-0" />
                  <span className="truncate">
                    {t(addRecordLabels[kind])}
                    {query.trim() ? ` "${query.trim()}"` : ""}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxPopup>
        </Combobox>
      )}

      {kind !== "guides" && (
        <SharedEntityDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          kind={kind}
          initialQuery={query.trim()}
          editingId={editingId}
          contacts={contacts}
          agencies={agencies}
          documents={documents}
          sources={sources}
          onSaved={(savedId) => {
            if (!editingId) {
              onAdd(savedId);
            }
            setQuery("");
            setDrawerOpen(false);
            onCreatedOrUpdated?.();
            notify({
              tone: "success",
              title: editingId
                ? t("msg.sharedUpdated")
                : t("msg.sharedAttached"),
            });
          }}
        />
      )}
    </div>
  );
}
