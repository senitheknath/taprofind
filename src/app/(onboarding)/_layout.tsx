import React from 'react';
import { Stack } from 'expo-router';
import { useWelcomeReducedMotion } from '@/components/welcome/WelcomeMotion';

export default function OnboardingLayout() {
  const reduced = useWelcomeReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduced ? 'none' : 'fade',
        animationDuration: 180,
      }}
    />
  );
}
