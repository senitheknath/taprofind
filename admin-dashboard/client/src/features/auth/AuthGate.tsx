import React from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/features/auth/authContextStore";
import { LoginPage } from "@/features/auth/LoginPage";
import { AuthLayout } from "@/features/auth/components/AuthLayout";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <AuthLayout>
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-8"
        >
          <Loader2
            size={16}
            strokeWidth={1.75}
            className="animate-spin text-[var(--color-text-primary)]"
          />
        </div>
      </AuthLayout>
    );
  }

  if (status !== "authenticated") {
    return <LoginPage />;
  }

  return <>{children}</>;
}
