import { RefreshCw, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
} from "@/components/common/UiPrimitives";
import { formatStandardDateTime } from "@/i18n/translations";
import { useTrash } from "@/hooks/useTrash";

export function TrashPage() {
  const {
    capabilities,
    items,
    loading,
    busyId,
    pendingDelete,
    setPendingDelete,
    load,
    handleRestore,
    confirmPermanentDelete,
    t,
  } = useTrash();

  if (!capabilities.canDelete) {
    return (
      <PageContainer>
        <EmptyState
          icon={<ShieldAlert size={16} strokeWidth={1.75} />}
          title={t("trash.superAdminOnly")}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
            {t("nav.trash")}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {t("trash.subtitle")}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          <RefreshCw size={16} strokeWidth={1.75} />
          {t("actions.refresh")}
        </Button>
      </div>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("trash.loading")}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Trash2 size={16} strokeWidth={1.75} />}
          title={t("trash.empty")}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const busy = busyId === item.id;
            return (
              <Card key={item.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-[var(--color-text-primary)]">
                        {item.title}
                      </span>
                      <Badge tone="neutral" className="capitalize">
                        {item.kind}
                      </Badge>
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {item.deleted_by ? `${t("fields.owner")}: ${item.deleted_by} · ` : ""}
                      {item.timestamp ? formatStandardDateTime(item.timestamp) : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleRestore(item)}
                    >
                      <RotateCcw size={15} strokeWidth={1.75} />
                      {t("actions.restore")}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-ghost"
                      disabled={busy}
                      onClick={() => setPendingDelete(item)}
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                      {t("trash.deleteForever")}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("confirm.deleteTitle", { item: pendingDelete?.title ?? "" })}
        body={t("trash.deleteForeverBody")}
        confirmLabel={t("trash.deleteForever")}
        busy={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={() => void confirmPermanentDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </PageContainer>
  );
}
