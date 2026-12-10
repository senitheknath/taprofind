import { useEffect, useState } from 'react';

export function useOnboardingLayout() {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isCompact = size.width < 380 || size.height < 680;
  const isTablet = size.width >= 768;
  const logoSize = isTablet ? 116 : isCompact ? 96 : 108;

  return {
    width: size.width,
    height: size.height,
    isCompact,
    isTablet,
    logoSize,
    contentInsets: {
      paddingTop: Math.max(28, Math.round(size.height * (isCompact ? 0.05 : 0.075))),
      paddingBottom: 24,
      paddingLeft: isTablet ? 40 : isCompact ? 20 : 24,
      paddingRight: isTablet ? 40 : isCompact ? 20 : 24,
    },
  };
}
