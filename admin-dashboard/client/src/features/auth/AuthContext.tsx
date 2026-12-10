import React from "react";
import { AuthContext } from "@/features/auth/authContextStore";
import { useAuthSession } from "@/hooks/useAuthSession";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, status, sessionExpired, login, logout } = useAuthSession();

  return (
    <AuthContext.Provider
      value={{ user, status, sessionExpired, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
