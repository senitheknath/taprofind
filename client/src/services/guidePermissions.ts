import type { Guide } from "@shared/index";
import type { ActorIdentity } from "./api";

export function guidePermissions(actor: ActorIdentity, guide: Guide | null) {
  const isOwner =
    (guide?.lifecycle.created_by || "").trim().toLowerCase() ===
    actor.name.trim().toLowerCase();
  const isSuperAdmin = actor.role === "super_admin";
  const isAdmin = actor.role === "admin" || isSuperAdmin;
  return {
    showSelfApprovalNote: !isSuperAdmin && isOwner,
    canApprove: isSuperAdmin || (actor.role === "admin" && !isOwner),
    canPublish: isAdmin,
    canManageRecords: isAdmin,
    canDelete: isSuperAdmin,
    canManageUsers: isSuperAdmin,
  };
}

export function roleCapabilities(role: ActorIdentity["role"]) {
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || isSuperAdmin;
  return {
    isAuthor: role === "author",
    isAdmin,
    isSuperAdmin,
    canApprove: isAdmin,
    canPublish: isAdmin,
    canManageRecords: isAdmin,
    canDelete: isSuperAdmin,
    canManageUsers: isSuperAdmin,
  };
}
