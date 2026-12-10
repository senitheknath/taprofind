import React from "react";

export function LoginCard({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="login-heading"
      className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8"
    >
      {children}
    </section>
  );
}
