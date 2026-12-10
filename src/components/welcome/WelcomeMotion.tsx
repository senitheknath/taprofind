import React, { type CSSProperties, type ReactNode } from 'react';

export function useWelcomeReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function WelcomeReveal({
  children,
  delay = 0,
  duration = 550,
  style,
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  kind?: 'text' | 'logo' | 'background';
  translateY?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      className="animate-fade-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationDuration: `${duration}ms`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
