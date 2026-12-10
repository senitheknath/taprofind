import { usesFirebase } from "@/services/backendMode";
import { ImageSourceControl } from "@/components/common/ImageSourceControl";
import { PageContainer } from "@/components/layout/PageContainer";
import { Image as ImageIcon, Trash2 } from "lucide-react";
import {
  Card,
  ConfirmDialog,
  EmptyState,
} from "@/components/common/UiPrimitives";
import { UsageBadgeButton } from "@/components/common/UsageModalButton";
import { useMedia } from "@/hooks/useMedia";

export function MediaPage() {
  const {
    capabilities,
    assets,
    loading,
    uploading,
    pendingDelete,
    setPendingDelete,
    deleting,
    t,
    handleSaveImage,
    confirmDelete,
  } = useMedia();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.media")}
        </h1>

        {capabilities.canManageRecords && (
          <ImageSourceControl
            busy={uploading}
            onSave={handleSaveImage}
            prominent
          />
        )}
      </div>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingMedia")}
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={<ImageIcon size={16} strokeWidth={1.75} />}
          title={t("empty.noMedia")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((item) => (
            <Card key={item.filename} className="overflow-hidden">
              <div className="aspect-video bg-[var(--color-bg-canvas)] flex items-center justify-center overflow-hidden">
                <img
                  src={item.url}
                  alt={item.filename}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="p-4 space-y-2">
                <div className="truncate text-sm font-bold">
                  {item.filename}
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                  <span className="tabular-nums">
                    {item.size < 1024
                      ? item.size + " B"
                      : Math.round(item.size / 1024) + " KB"}
                  </span>
                  <UsageBadgeButton
                    itemName={item.filename}
                    usedInCount={item.used_in_count}
                    usedInGuides={item.used_in_guides}
                  />
                </div>
                {capabilities.canDelete && (
                  <button
                    type="button"
                    onClick={() => setPendingDelete(item)}
                    aria-label={`${t("actions.delete")} ${item.filename}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-semantic-danger)] hover:underline cursor-pointer"
                  >
                    <Trash2 size={16} strokeWidth={1.75} /> {t("actions.delete")}
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("confirm.deleteTitle", {
          item: pendingDelete?.filename ?? "",
        })}
        body={
          pendingDelete && pendingDelete.used_in_count > 0
            ? t("confirm.deleteInUseBody", {
                count: pendingDelete.used_in_count,
              })
            : usesFirebase
              ? t("confirm.moveToTrashBody")
              : t("confirm.deleteBody")
        }
        confirmLabel={t("actions.delete")}
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </PageContainer>
  );
}
