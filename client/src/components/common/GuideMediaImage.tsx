import { useEffect, useState, type ComponentProps } from "react";
import { usesFirebase } from "@/services/backendMode";

export function GuideMediaImage({
  asset,
  ...props
}: Omit<ComponentProps<"img">, "src"> & { asset: string }) {
  const [resolved, setResolved] = useState<{ asset: string; url: string }>();

  useEffect(() => {
    if (!usesFirebase || !asset) return;
    let current = true;
    void import("@/services/firebase/media")
      .then(({ mediaUrl }) => mediaUrl(asset))
      .then((url) => {
        if (current) setResolved({ asset, url });
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [asset]);

  const src = usesFirebase
    ? resolved?.asset === asset
      ? resolved.url
      : undefined
    : "/" + asset;
  return <img {...props} src={src || undefined} referrerPolicy="no-referrer" />;
}
