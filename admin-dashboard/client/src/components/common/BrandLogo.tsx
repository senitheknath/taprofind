import type { CSSProperties } from "react";
import { BRAND_NAME, getBrandLogo, type BrandLogoVariant } from "../../brand";

interface BrandLogoProps {
  size?: number | null;
  variant?: BrandLogoVariant;
  surface?: "auto" | "dark";
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function BrandLogo({
  size = 34,
  variant = "main",
  surface = "auto",
  decorative = variant === "main",
  className = "",
  style,
}: BrandLogoProps) {
  const asset = getBrandLogo(variant, true);
  const height = size ?? asset.height;
  const width = Math.round((asset.width / asset.height) * height);

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : BRAND_NAME}
      aria-hidden={decorative || undefined}
      data-horizontal={variant === "horizontal" ? "" : undefined}
      data-reversed={surface === "dark" ? "" : undefined}
      className={"brand-logo inline-block shrink-0 " + className}
      style={{ width, height, maskImage: `url("${asset.src}")`, ...style }}
    />
  );
}
