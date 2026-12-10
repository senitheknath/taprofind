import React from 'react';
import { welcomeTokens as tokens } from '@/theme/tokens';

export interface WelcomeLogoProps {
  size: number;
  accessibilityLabel?: string;
}

export function WelcomeLogo({ size, accessibilityLabel }: WelcomeLogoProps) {
  const imgSize = Math.round(size * 0.76);

  return (
    <div
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      className="flex items-center justify-center shadow-2xl"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.25),
        backgroundColor: tokens.white,
      }}
    >
      <img
        src="/assets/welcome/logo.png"
        alt={accessibilityLabel ?? 'Taprofind'}
        style={{ width: imgSize, height: imgSize }}
        className="object-contain"
      />
    </div>
  );
}
