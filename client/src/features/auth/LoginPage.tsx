import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { LoginCard } from "@/features/auth/components/LoginCard";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { useLogin } from "@/hooks/useLogin";

export function LoginPage() {
  const { t, submitting, errorNonce, displayedError, handleSubmit } =
    useLogin();

  return (
    <AuthLayout>
      <LoginCard>
        <LoginForm
          labels={{
            title: t("auth.signIn"),
            organization: t("auth.organization"),
            username: t("auth.username"),
            password: t("auth.password"),
            showPassword: t("auth.showPassword"),
            hidePassword: t("auth.hidePassword"),
            submit: t("auth.signIn"),
            submitting: t("auth.signingIn"),
          }}
          error={displayedError}
          errorNonce={errorNonce}
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      </LoginCard>
    </AuthLayout>
  );
}
