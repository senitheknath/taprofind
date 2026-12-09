import {
  KeyRound,
  Moon,
  Palette,
  RefreshCw,
  Sun,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import { UserRoleSchema, type UserRole } from "@shared/index";
import {
  Badge,
  Button,
  Card,
  INPUT_CLASS,
  LABEL_CLASS,
  SideDrawer,
} from "@/components/common/UiPrimitives";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { PageContainer } from "@/components/layout/PageContainer";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useSettings } from "@/hooks/useSettings";

const sectionGrid = "grid min-w-0 sm:grid-cols-[12rem_minmax(0,1fr)]";
const sectionHeading = "flex items-center gap-3 px-4 py-4 sm:px-5";
const sectionIcon =
  "grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-secondary)]";
const sectionContent =
  "min-w-0 border-t border-[var(--color-border-subtle)] sm:border-l sm:border-t-0";
const detailRow =
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5";
const detailLabel = "text-sm text-[var(--color-text-secondary)]";

function formatRoleLabel(role: UserRole): string {
  if (role === "super_admin") return "Super Admin";
  if (role === "admin") return "Admin";
  return "Author";
}

export function SettingsPage() {
  const {
    actor,
    capabilities,
    theme,
    setTheme,
    t,
    THEME_OPTIONS,
    users,
    usersLoading,
    loadUsers,
    addOpen,
    setAddOpen,
    openAddUser,
    creating,
    busyUid,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    role,
    setRole,
    handleCreateUser,
    handleRoleChange,
    handleToggleActive,
    handlePasswordReset,
  } = useSettings();

  const themeItems = THEME_OPTIONS.map(({ value, label }) => {
    const Icon = value === "light" ? Sun : Moon;
    return {
      id: value,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Icon size={16} strokeWidth={1.75} aria-hidden />
          {label}
        </span>
      ),
    };
  });

  const internalDomain =
    import.meta.env.VITE_FIREBASE_STAFF_DOMAIN || "staff.taprofind";

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl space-y-5">
        <h1 className="text-balance text-2xl font-semibold">
          {t("nav.settings")}
        </h1>

        <section aria-labelledby="settings-account">
          <Card className={sectionGrid}>
            <div className={sectionHeading}>
              <span className={sectionIcon}>
                <UserRound size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <div>
                <h2
                  id="settings-account"
                  className="text-balance text-sm font-semibold"
                >
                  {t("settings.accountTitle")}
                </h2>
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {t("settings.readOnly")}
                </span>
              </div>
            </div>
            <dl className={sectionContent}>
              <div className={detailRow}>
                <dt className={detailLabel}>{t("fields.officerName")}</dt>
                <dd className="min-w-0 break-all text-sm font-medium">
                  {actor.name}
                </dd>
              </div>
              {actor.email && (
                <div
                  className={
                    detailRow + " border-t border-[var(--color-border-subtle)]"
                  }
                >
                  <dt className={detailLabel}>{t("fields.email")}</dt>
                  <dd className="min-w-0 break-all text-sm font-mono text-[var(--color-text-secondary)]">
                    {actor.email}
                  </dd>
                </div>
              )}
              <div
                className={
                  detailRow + " border-t border-[var(--color-border-subtle)]"
                }
              >
                <dt className={detailLabel}>{t("fields.assignedRole")}</dt>
                <dd>
                  <Badge tone="primary">{formatRoleLabel(actor.role)}</Badge>
                </dd>
              </div>
            </dl>
          </Card>
        </section>

        <section aria-labelledby="settings-appearance">
          <Card className={sectionGrid}>
            <div className={sectionHeading}>
              <span className={sectionIcon}>
                <Palette size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <h2
                id="settings-appearance"
                className="text-balance text-sm font-semibold"
              >
                {t("fields.appearance")}
              </h2>
            </div>
            <div className={sectionContent + " " + detailRow}>
              <span className={detailLabel}>
                {t("settings.systemThemeTitle")}
              </span>
              <SegmentedControl
                label={t("settings.systemThemeTitle")}
                items={themeItems}
                value={theme}
                onChange={setTheme}
              />
            </div>
          </Card>
        </section>

        {capabilities.canManageUsers && (
          <section aria-labelledby="settings-staff">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] px-4 py-4 sm:px-5">
                <div className="flex items-center gap-3">
                  <span className={sectionIcon}>
                    <Users size={18} strokeWidth={1.75} aria-hidden />
                  </span>
                  <div>
                    <h2
                      id="settings-staff"
                      className="text-balance text-sm font-semibold"
                    >
                      {t("settings.staffTitle")}
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {t("settings.staffSubtitle")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void loadUsers()}
                    disabled={usersLoading}
                  >
                    <RefreshCw size={15} strokeWidth={1.75} />
                    {t("actions.refresh")}
                  </Button>
                  <Button size="sm" variant="primary" onClick={openAddUser}>
                    <UserPlus size={15} strokeWidth={1.75} />
                    {t("settings.addUser")}
                  </Button>
                </div>
              </div>

              {usersLoading ? (
                <div className="p-5 text-sm text-[var(--color-text-muted)]">
                  {t("settings.loadingUsers")}
                </div>
              ) : users.length === 0 ? (
                <div className="p-5 text-sm text-[var(--color-text-muted)]">
                  {t("settings.noUsers")}
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-border-subtle)]">
                  {users.map((u) => {
                    const isSelf = actor.uid === u.uid;
                    const busy = busyUid === u.uid;
                    const hasRealEmail =
                      Boolean(u.email) &&
                      !u.email.toLowerCase().endsWith(`@${internalDomain}`);

                    return (
                      <div
                        key={u.uid}
                        className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                              {u.name}
                            </span>
                            {isSelf && (
                              <Badge tone="neutral">You</Badge>
                            )}
                            <Badge tone={u.active ? "success" : "danger"}>
                              {u.active
                                ? t("status.active")
                                : t("settings.disabled")}
                            </Badge>
                          </div>
                          <div className="truncate font-mono text-xs text-[var(--color-text-muted)]">
                            {u.email || u.uid}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <NativeSelect
                            aria-label={`${t("fields.assignedRole")} ${u.name}`}
                            value={u.role}
                            disabled={isSelf || busy}
                            onChange={(e) =>
                              void handleRoleChange(
                                u,
                                e.target.value as UserRole,
                              )
                            }
                            className="h-8 rounded-md border border-[var(--color-border-control)] bg-[var(--color-bg-surface)] px-2 text-xs font-medium disabled:opacity-60"
                          >
                            {UserRoleSchema.options.map((r) => (
                              <option key={r} value={r}>
                                {formatRoleLabel(r)}
                              </option>
                            ))}
                          </NativeSelect>

                          {hasRealEmail && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => void handlePasswordReset(u)}
                              title={t("settings.sendReset")}
                            >
                              <KeyRound size={15} strokeWidth={1.75} />
                              {t("settings.sendReset")}
                            </Button>
                          )}

                          {!isSelf && (
                            <Button
                              size="sm"
                              variant={u.active ? "danger-ghost" : "secondary"}
                              disabled={busy}
                              onClick={() => void handleToggleActive(u)}
                            >
                              {u.active
                                ? t("settings.disableUser")
                                : t("settings.enableUser")}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>
        )}
      </div>

      <SideDrawer
        open={addOpen}
        onClose={() => {
          if (!creating) setAddOpen(false);
        }}
        title={t("settings.addUserTitle")}
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.officerName")} *</span>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nimali Perera"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.email")} *</span>
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="editor@example.com"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("auth.password")} *</span>
              <Input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.assignedRole")} *</span>
              <NativeSelect
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={INPUT_CLASS}
              >
                {UserRoleSchema.options.map((r) => (
                  <option key={r} value={r}>
                    {formatRoleLabel(r)}
                  </option>
                ))}
              </NativeSelect>
              <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                {t("settings.roleHelp")}
              </p>
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-3">
            <Button
              variant="secondary"
              disabled={creating}
              onClick={() => setAddOpen(false)}
            >
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? t("states.saving") : t("settings.createUser")}
            </Button>
          </div>
        </form>
      </SideDrawer>
    </PageContainer>
  );
}
