import React from 'react';
import { welcomeTokens as tokens } from '@/theme/tokens';

export function WelcomeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ backgroundColor: tokens.primaryBlue }}
    >
      <img
        src="/assets/welcome/background.jpg"
        alt=""
        className="h-full w-full object-cover"
      />
    </div>
  );
}
