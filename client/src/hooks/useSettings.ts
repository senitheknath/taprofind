import { useCallback, useEffect, useState } from "react";
import type { UserRole } from "@shared/index";
import { api, type StaffUserRecord } from "@/services/api";
import { useApp, type ThemeMode } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";

export function useSettings() {
  const { actor, theme, setTheme, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);

  const [users, setUsers] = useState<StaffUserRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Add user form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("author");

  const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
    { value: "light", label: t("settings.themeLight") },
    { value: "dark", label: t("settings.themeDark") },
  ];

  const loadUsers = useCallback(async () => {
    if (!capabilities.canManageUsers) return;
    setUsersLoading(true);
    try {
      const res = await api.listUsers();
      setUsers(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("settings.usersLoadFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setUsersLoading(false);
    }
  }, [capabilities.canManageUsers, notify, t]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openAddUser = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("author");
    setAddOpen(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.createUser({ name, email, password, role });
      notify({
        tone: "success",
        title: t("settings.userCreated"),
        message: `${res.user.name} (${res.user.email})`,
      });
      setAddOpen(false);
      void loadUsers();
    } catch (err) {
      notify({
        tone: "error",
        title: t("settings.userCreateFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (user: StaffUserRecord, nextRole: UserRole) => {
    setBusyUid(user.uid);
    try {
      await api.updateUser(user.uid, { role: nextRole });
      notify({ tone: "success", title: t("settings.userUpdated") });
      void loadUsers();
    } catch (err) {
      notify({
        tone: "error",
        title: t("settings.userUpdateFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleActive = async (user: StaffUserRecord) => {
    setBusyUid(user.uid);
    try {
      await api.updateUser(user.uid, { active: !user.active });
      notify({ tone: "success", title: t("settings.userUpdated") });
      void loadUsers();
    } catch (err) {
      notify({
        tone: "error",
        title: t("settings.userUpdateFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handlePasswordReset = async (user: StaffUserRecord) => {
    setBusyUid(user.uid);
    try {
      await api.sendPasswordReset(user.email);
      notify({
        tone: "success",
        title: t("settings.resetSent"),
        message: user.email,
      });
    } catch (err) {
      notify({
        tone: "error",
        title: t("settings.resetFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyUid(null);
    }
  };

  return {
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
  };
}
