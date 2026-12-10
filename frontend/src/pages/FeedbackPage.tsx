import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useStrings } from '@/content/useStrings';
import { feedbackInputSchema, idSchema } from '@/domain/public';
import { feedbackReference, submitFeedback } from '@/repositories/feedbackRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';

type FeedbackKind = 'feedback' | 'content_issue';

export default function FeedbackPage() {
  const t = useStrings();
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const serviceId = idSchema.safeParse(searchParams.get('serviceId') ?? undefined).data ?? '';
  const [kind, setKind] = useState<FeedbackKind>(serviceId ? 'content_issue' : 'feedback');
  const [message, setMessage] = useState('');
  const [invalid, setInvalid] = useState(false);
  const requestId = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in first.');
      const input = feedbackInputSchema.parse({
        kind,
        serviceId: kind === 'content_issue' ? serviceId : '',
        message,
      });
      requestId.current ??= feedbackReference(user.uid).id;
      await submitFeedback(user.uid, requestId.current, input);
    },
  });

  const send = () => {
    if (mutation.isPending) return;
    if (message.trim().length < 10 || message.trim().length > 2000) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    mutation.mutate();
  };

  if (!user) {
    return (
      <Screen title={t.feedback.title}>
        <Card className="flex flex-col gap-3">
          <h2 className="text-base font-medium" style={{ color: theme.colors.textPrimary }}>
            {t.feedback.title}
          </h2>
          <p className="text-[15px] leading-6" style={{ color: theme.colors.textBody }}>
            {t.auth.guestPromptFeedback}
          </p>
          <Button
            label={t.auth.googleButton}
            iconName="User"
            pill
            onPress={() => navigate('/welcome')}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title={t.feedback.title}>
      {mutation.isSuccess ? (
        <Card className="flex flex-col gap-3">
          <p role="status" aria-live="polite" className="text-[15px]" style={{ color: theme.colors.textBody }}>
            {t.feedback.success}
          </p>
          <Button
            label={t.common.backA11y}
            onPress={() => {
              if (window.history.length > 1) navigate(-1);
              else navigate('/more', { replace: true });
            }}
          />
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-3">
            <SegmentedControl
              options={[
                { value: 'feedback', label: t.feedback.tabGeneral },
                { value: 'content_issue', label: t.feedback.tabIssue },
              ]}
              selectedValue={kind}
              onSelect={setKind}
              disabled={mutation.isPending}
            />
            {serviceId && kind === 'content_issue' ? (
              <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                {t.feedback.linkedGuide}
              </p>
            ) : null}
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (invalid) setInvalid(false);
              }}
              placeholder={t.feedback.placeholder}
              aria-label={t.feedback.message}
              rows={5}
              maxLength={2000}
              disabled={mutation.isPending}
              className="min-h-[120px] w-full resize-y rounded-2xl p-3 text-[15px] leading-6 outline-none"
              style={{
                backgroundColor: theme.colors.bgField,
                color: theme.colors.textPrimary,
              }}
            />
            <Button
              label={t.feedback.submit}
              onPress={send}
              disabled={mutation.isPending || !message.trim()}
            />
          </Card>
          <DataState
            loading={mutation.isPending}
            error={mutation.error}
            onRetry={send}
            message={invalid ? t.feedback.invalid : undefined}
          />
        </>
      )}
    </Screen>
  );
}
