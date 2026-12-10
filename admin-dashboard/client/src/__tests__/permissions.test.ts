import { describe, expect, it } from "vitest";
import { GuideSchema, createGuideFromTemplate } from "@shared/index";
import { guidePermissions, roleCapabilities } from "@/services/guidePermissions";

describe("3-role permissions (author, admin, super_admin)", () => {
  const guide = GuideSchema.parse({
    ...createGuideFromTemplate("apply", "Author One"),
    slug: "sample-guide",
    lifecycle: {
      status: "in_review",
      created_by: "Author One",
      updated_by: "Author One",
      created_at: "2026-12-09T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    },
  });

  it("restricts author to adding/editing guides only", () => {
    const caps = roleCapabilities("author");
    expect(caps.canApprove).toBe(false);
    expect(caps.canPublish).toBe(false);
    expect(caps.canManageRecords).toBe(false);
    expect(caps.canDelete).toBe(false);
    expect(caps.canManageUsers).toBe(false);

    const perms = guidePermissions({ name: "Other Author", role: "author" }, guide);
    expect(perms.canApprove).toBe(false);
    expect(perms.canPublish).toBe(false);
    expect(perms.canDelete).toBe(false);
  });

  it("allows admin to approve/publish and manage records, but blocks all deletes and user management", () => {
    const caps = roleCapabilities("admin");
    expect(caps.canApprove).toBe(true);
    expect(caps.canPublish).toBe(true);
    expect(caps.canManageRecords).toBe(true);
    expect(caps.canDelete).toBe(false);
    expect(caps.canManageUsers).toBe(false);

    // Different admin can approve & publish
    const otherAdmin = guidePermissions({ name: "Admin Two", role: "admin" }, guide);
    expect(otherAdmin.canApprove).toBe(true);
    expect(otherAdmin.canPublish).toBe(true);
    expect(otherAdmin.canDelete).toBe(false);

    // Same admin who created guide cannot self-approve
    const selfAdmin = guidePermissions({ name: "Author One", role: "admin" }, guide);
    expect(selfAdmin.canApprove).toBe(false);
    expect(selfAdmin.showSelfApprovalNote).toBe(true);
  });

  it("grants super_admin full access including self-approval, delete, and user management", () => {
    const caps = roleCapabilities("super_admin");
    expect(caps.canApprove).toBe(true);
    expect(caps.canPublish).toBe(true);
    expect(caps.canManageRecords).toBe(true);
    expect(caps.canDelete).toBe(true);
    expect(caps.canManageUsers).toBe(true);

    const selfSuper = guidePermissions({ name: "Author One", role: "super_admin" }, guide);
    expect(selfSuper.canApprove).toBe(true);
    expect(selfSuper.canPublish).toBe(true);
    expect(selfSuper.canDelete).toBe(true);
    expect(selfSuper.canManageUsers).toBe(true);
  });
});
