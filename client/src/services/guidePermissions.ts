import type { Guide } from "@shared/index";
import type { ActorIdentity } from "./api";

export function guidePermissions(actor: ActorIdentity, guide: Guide | null) {
  const isOwner =
    (guide?.lifecycle.created_by || "").trim().toLowerCase() ===
    actor.name.trim().toLowerCase();
  const canOverrideApproval = actor.role === "super_admin";
  return {
    showSelfApprovalNote: !canOverrideApproval && isOwner,
    canApprove: canOverrideApproval || (actor.role !== "author" && !isOwner),
    canPublish:
      actor.role === "publisher" ||
      actor.role === "admin" ||
      actor.role === "super_admin",
  };
}
