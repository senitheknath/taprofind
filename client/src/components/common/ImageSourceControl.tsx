import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/appContextStore";

export function ImageSourceControl({
  busy,
  onSave,
  prominent = false,
  disabled = false,
}: {
  busy: boolean;
  onSave: (source: File) => Promise<boolean>;
  prominent?: boolean;
  disabled?: boolean;
}) {
  const { t } = useApp();
  const fileField = useRef<HTMLInputElement>(null);
  const variant = prominent ? "primary" : "secondary";
  const label = t("actions.uploadImage");

  return (
    <>
      <Button
        type="button"
        variant={variant}
        disabled={busy || disabled}
        onClick={() => fileField.current?.click()}
      >
        <ImagePlus size={16} strokeWidth={1.75} />
        {busy ? t("states.uploading") : label}
      </Button>
      <input
        ref={fileField}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        disabled={busy || disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void onSave(file);
        }}
      />
    </>
  );
}
