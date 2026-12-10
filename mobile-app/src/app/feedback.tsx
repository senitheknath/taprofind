import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataState } from '@/components/ui/DataState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Screen, usePageStyles } from '@/components/ui/Screen';
import { useStrings } from '@/content/useStrings';
import { feedbackInputSchema, idSchema } from '@/domain/public';
import { feedbackReference, submitFeedback } from '@/repositories/feedbackRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';

type FeedbackKind = 'feedback' | 'content_issue';

export default function FeedbackScreen() {
  const t = useStrings();
  const s = usePageStyles();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ serviceId?: string }>();
  const serviceId = idSchema.safeParse(params.serviceId).data ?? '';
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
        <Card style={styles.guestCard}>
          <Text style={s.title}>{t.feedback.title}</Text>
          <Text style={s.text}>{t.auth.guestPromptFeedback}</Text>
          <Button
            label={t.auth.googleButton}
            iconName="User"
            pill
            onPress={() => router.push('/(onboarding)/welcome')}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title={t.feedback.title}>
      {mutation.isSuccess ? (
        <Card style={styles.guestCard}>
          <Text accessibilityLiveRegion="polite" style={s.text}>{t.feedback.success}</Text>
          <Button label={t.common.backA11y} onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/more');
          }} />
        </Card>
      ) : (
        <>
          <Card style={styles.guestCard}>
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
              <Text style={s.secondary}>{t.feedback.linkedGuide}</Text>
            ) : null}
            <TextInput
              value={message}
              onChangeText={(value) => {
                setMessage(value);
                if (invalid) setInvalid(false);
              }}
              placeholder={t.feedback.placeholder}
              placeholderTextColor={theme.colors.textMuted}
              keyboardAppearance={theme.mode}
              accessibilityLabel={t.feedback.message}
              multiline
              maxLength={2000}
              editable={!mutation.isPending}
              style={s.input}
            />
            <Button label={t.feedback.submit} onPress={send} disabled={mutation.isPending || !message.trim()} />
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

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    guestCard: {
      gap: theme.spacing.md,
    },
  });
  return styles;
}
