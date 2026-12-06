import { Button } from "@/components/ui/button";
import { Loader2, Lock, User } from "lucide-react";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { TextField } from "@/features/auth/components/TextField";
import { useLoginForm } from "@/hooks/useLoginForm";

interface LoginFormLabels {
  title: string;
  organization: string;
  username: string;
  password: string;
  showPassword: string;
  hidePassword: string;
  submit: string;
  submitting: string;
}

interface LoginFormProps {
  labels: LoginFormLabels;
  error: string | null;
  errorNonce: number;
  submitting: boolean;
  onSubmit: (username: string, password: string) => void;
}

export function LoginForm({
  labels,
  error,
  errorNonce,
  submitting,
  onSubmit,
}: LoginFormProps) {
  const { username, setUsername, password, setPassword, handleSubmit } =
    useLoginForm({ submitting, onSubmit });

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-1">
        <h1 id="login-heading" className="text-balance text-2xl font-semibold">
          {labels.title}
        </h1>
        <p className="text-pretty text-sm font-medium text-[var(--color-text-secondary)]">
          {labels.organization}
        </p>
      </div>

      <div className="space-y-4">
        <TextField
          id="auth-username"
          label={labels.username}
          value={username}
          onChange={setUsername}
          icon={<User size={16} strokeWidth={1.75} />}
          autoComplete="username"
          autoFocus
          disabled={submitting}
        />

        <PasswordField
          id="auth-password"
          label={labels.password}
          value={password}
          onChange={setPassword}
          icon={<Lock size={16} strokeWidth={1.75} />}
          showLabel={labels.showPassword}
          hideLabel={labels.hidePassword}
          autoComplete="current-password"
          disabled={submitting}
        />
      </div>

      {error && (
        <p
          key={errorNonce}
          role="alert"
          aria-live="assertive"
          className="text-[13px] font-medium text-[var(--color-semantic-danger)]"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={submitting}
      >
        {submitting && (
          <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
        )}
        <span>{submitting ? labels.submitting : labels.submit}</span>
      </Button>
    </form>
  );
}
