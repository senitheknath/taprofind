export const BRAND_NAME = 'Taprofind';

export type BrandLogoVariant = 'main' | 'horizontal';

export interface BrandLogoAsset {
  src: string;
  width: number;
  height: number;
}

export const BRAND_LOGOS: Record<
  BrandLogoVariant,
  { light: BrandLogoAsset; dark: BrandLogoAsset }
> = {
  main: {
    light: { src: '/brand/main_blue.png', width: 584, height: 584 },
    dark: { src: '/brand/main.png', width: 584, height: 584 },
  },
  horizontal: {
    light: { src: '/brand/horizontal_blue.png', width: 935, height: 233 },
    dark: { src: '/brand/horizontal.png', width: 935, height: 233 },
  },
};

export function getBrandLogo(variant: BrandLogoVariant, isDark: boolean): BrandLogoAsset {
  return isDark ? BRAND_LOGOS[variant].dark : BRAND_LOGOS[variant].light;
}
