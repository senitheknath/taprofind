import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';

export interface SignInPromptSheetProps {
  visible: boolean;
  message: string;
  onClose: () => void;
}

export function SignInPromptSheet({ visible, message, onClose }: SignInPromptSheetProps) {
  const t = useStrings();
  const theme = useTheme();
  const navigate = useNavigate();

  return (
    <BottomSheet visible={visible} title={t.auth.signInRequiredTitle} onClose={onClose}>
      <div className="flex flex-col items-center gap-3 py-1">
        <div
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
          style={{ backgroundColor: theme.colors.brand100 }}
        >
          <Icon name="User" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
        </div>
        <p className="text-center text-[15px] leading-6" style={{ color: theme.colors.textSecondary }}>
          {message}
        </p>
      </div>
      <div className="flex flex-col gap-2 pt-1">
        <Button
          label={t.auth.googleButton}
          iconName="User"
          pill
          onPress={() => {
            onClose();
            navigate('/welcome');
          }}
        />
        <Button label={t.common.cancel} variant="secondary" pill onPress={onClose} />
      </div>
    </BottomSheet>
  );
}
