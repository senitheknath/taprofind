import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/appContextStore";
import { usesFirebase } from "@/services/backendMode";

export function ImageSourceControl({
  busy,
  onSave,
  prominent = false,
}: {
  busy: boolean;
  onSave: (source: File | string) => Promise<boolean>;
  prominent?: boolean;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const fileField = useRef<HTMLInputElement>(null);
  const variant = prominent ? "primary" : "secondary";
  const label = t(
    usesFirebase ? "actions.addImageLink" : "actions.uploadImage",
  );

  function close() {
    setOpen(false);
    setUrl("");
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        disabled={busy}
        onClick={() => {
          if (usesFirebase) setOpen(true);
          else fileField.current?.click();
        }}
      >
        <ImagePlus size={16} strokeWidth={1.75} />
        {busy ? t("states.uploading") : label}
      </Button>
      {usesFirebase ? (
        <Dialog
          open={open}
          onClose={() => {
            if (!busy) close();
          }}
          title={label}
          maxWidth="max-w-sm"
          initialFocus={field}
        >
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!busy && (await onSave(url))) close();
            }}
          >
            <label className="block space-y-1.5 text-sm">
              <span>{t("fields.imageUrl")}</span>
              <Input
                ref={field}
                type="url"
                placeholder="https://"
                value={url}
                required
                disabled={busy}
                onChange={(event) => setUrl(event.target.value)}
                className="w-full"
              />
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={busy}>
                {t("actions.saveChanges")}
              </Button>
            </div>
          </form>
        </Dialog>
      ) : (
        <input
          ref={fileField}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          disabled={busy}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void onSave(file);
          }}
        />
      )}
    </>
  );
}
