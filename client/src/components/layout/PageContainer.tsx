import type { ComponentProps } from "react";

export function PageContainer({
  className = "",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={
        "mx-auto w-full min-w-0 max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7 " +
        className
      }
    />
  );
}
