import React, { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/theme/useTheme';
import { AppHeader } from './AppHeader';

export function Screen({
  title,
  subtitle,
  eyebrow,
  children,
  back = true,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
  back?: boolean;
  rightSlot?: ReactNode;
}) {
  const theme = useTheme();
  const navigate = useNavigate();

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: theme.colors.bgCanvas }}
    >
      <AppHeader
        title={title}
        subtitle={subtitle}
        eyebrow={eyebrow}
        onBackPress={
          back
            ? () => {
                if (window.history.length > 1) navigate(-1);
                else navigate('/', { replace: true });
              }
            : undefined
        }
        rightSlot={rightSlot}
      />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 py-4 pb-12">
        {children}
      </main>
    </div>
  );
}
