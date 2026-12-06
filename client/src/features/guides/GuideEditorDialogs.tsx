import { AlertTriangle } from "lucide-react";
import { Button, ConfirmDialog, Modal } from "@/components/common/UiPrimitives";
import { formatStandardDateTime } from "@/i18n/translations";

import type { GuideEditorModel } from "./types";

export function GuideEditorDialogs({
  t,
  conflictData,
  setConflictData,
  reloadConflict,
  blocker,
  performSave,
  publishErrors,
  setPublishErrors,
}: Pick<
  GuideEditorModel,
  | "t"
  | "conflictData"
  | "setConflictData"
  | "reloadConflict"
  | "blocker"
  | "performSave"
  | "publishErrors"
  | "setPublishErrors"
>) {
  return (
    <>
      <Modal
        open={publishErrors.length > 0}
        onClose={() => setPublishErrors([])}
        title={t("msg.publishBlocked")}
      >
        <ul className="list-disc space-y-2 pl-5 text-sm">
          {publishErrors.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      </Modal>

      <Modal
        open={Boolean(conflictData)}
        onClose={() => setConflictData(null)}
        title={t("editor.conflictTitle")}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-[12px] bg-[var(--color-semantic-warning-soft)] p-3 text-xs text-[var(--color-semantic-warning)]">
            <AlertTriangle
              size={16}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0"
            />
            <div>
              {t("editor.conflictBody", {
                time: formatStandardDateTime(
                  conflictData?.diskGuide.lifecycle.updated_at ?? "",
                ),
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={reloadConflict}>
              {t("actions.reloadDisk")}
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                void performSave({
                  force: true,
                  transition: conflictData?.transition,
                  silent: conflictData?.transition === "in_review",
                })
              }
            >
              {t("actions.overwriteDisk")}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title={t("confirm.leaveTitle")}
        body={t("confirm.leaveBody")}
        confirmLabel={t("actions.leave")}
        cancelLabel={t("actions.stay")}
        confirmVariant="danger"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </>
  );
}
