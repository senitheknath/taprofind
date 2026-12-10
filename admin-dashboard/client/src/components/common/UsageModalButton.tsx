import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { GuideUsage } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";
import { Badge, Modal, StatusBadge } from "@/components/common/UiPrimitives";

export function UsageBadgeButton({
  itemName,
  usedInCount,
  usedInGuides,
}: {
  itemName: string;
  usedInCount: number;
  usedInGuides: GuideUsage[];
}) {
  const [open, setOpen] = useState(false);
  const { t } = useApp();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer"
      >
        <Badge tone={usedInCount > 0 ? "primary" : "neutral"}>
          {usedInCount === 1
            ? t("usage.badgeSingle")
            : t("usage.badge", { count: usedInCount })}
        </Badge>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("usage.modalTitle", { item: itemName })}
      >
        {usedInGuides.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {t("usage.empty")}
          </p>
        ) : (
          <div className="space-y-2">
            {usedInGuides.map((g) => (
              <Link
                key={g.id}
                to={`/guides/${g.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-[12px] border border-[var(--color-border-subtle)] p-3 hover:bg-[var(--color-bg-surface-subtle)]"
              >
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {g.title}
                </span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={g.status} />
                  <ExternalLink
                    size={16}
                    strokeWidth={1.75}
                    className="text-[var(--color-text-muted)]"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
