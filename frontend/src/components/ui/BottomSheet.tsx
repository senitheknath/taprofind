import React, { useEffect, type ReactNode } from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

export interface BottomSheetProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}

export const BottomSheet = React.memo(function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: BottomSheetProps) {
  const theme = useTheme();
  const strings = useStrings();

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? strings.common.closeA11y}
    >
      <div
        className="fixed inset-0 transition-opacity"
        style={{ backgroundColor: theme.colors.scrim }}
        onClick={() => {
          haptics.selection();
          onClose();
        }}
      />

      <div
        className="animate-fade-slide-up relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] pb-6 shadow-2xl sm:rounded-[28px]"
        style={{ backgroundColor: theme.colors.bgElevated }}
      >
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div
            className="h-1 w-9 rounded-full"
            style={{ backgroundColor: theme.colors.borderStrong }}
          />
        </div>

        {title ? (
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <h2
              className="flex-1"
              style={{ ...theme.typography.screenTitle, color: theme.colors.textPrimary }}
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={() => {
                haptics.selection();
                onClose();
              }}
              aria-label={strings.common.closeA11y}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-80"
              style={{ backgroundColor: theme.colors.bgField }}
            >
              <Icon name="Close" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
            </button>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 px-5 pt-2">{children}</div>
      </div>
    </div>
  );
});
