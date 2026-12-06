import { useState } from "react";
import { ApiError } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";
import { useAuth } from "@/features/auth/authContextStore";

export function useLogin() {
  const { login, sessionExpired } = useAuth();
  const { t } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorNonce, setErrorNonce] = useState(0);

  const displayedError =
    errorMsg ?? (sessionExpired ? t("auth.sessionExpired") : null);

  const handleSubmit = async (username: string, password: string) => {
    if (!username.trim() || !password) {
      setErrorMsg(t("auth.invalidCredentials"));
      setErrorNonce((n) => n + 1);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await login(username.trim(), password);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const details = err.details as
          { retry_after_minutes?: number } | undefined;
        const mins =
          typeof details?.retry_after_minutes === "number"
            ? details.retry_after_minutes
            : Number(err.message.match(/\d+/)?.[0] ?? 15);
        setErrorMsg(
          mins === 1
            ? t("auth.rateLimitedOne")
            : t("auth.rateLimited", { count: mins }),
        );
      } else if (err instanceof ApiError && err.status >= 500) {
        setErrorMsg(t("auth.unavailable"));
      } else {
        setErrorMsg(t("auth.invalidCredentials"));
      }
      setErrorNonce((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return { t, submitting, errorNonce, displayedError, handleSubmit };
}
