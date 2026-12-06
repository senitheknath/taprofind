import { useCallback, useEffect, useState } from "react";
import { api, type MediaAssetItem } from "@/services/api";
import { saveImage } from "@/services/mediaSource";
import { useApp } from "@/contexts/appContextStore";

export function useMedia() {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MediaAssetItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const { notify, t } = useApp();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listMedia();
      setAssets(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.media").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveImage = async (source: File | string) => {
    setUploading(true);
    try {
      const uploaded = await saveImage(source);
      notify({
        tone: "success",
        title: t("msg.imageUploaded"),
        message: uploaded.filename,
      });
      load();
      return true;
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.uploadFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
      return false;
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteMedia(pendingDelete.filename, true);
      notify({ tone: "success", title: t("msg.imageDeleted") });
      setPendingDelete(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.filename }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  return {
    assets,
    loading,
    uploading,
    pendingDelete,
    setPendingDelete,
    deleting,
    t,
    handleSaveImage,
    confirmDelete,
  };
}
