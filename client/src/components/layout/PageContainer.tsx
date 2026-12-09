import type { ComponentProps } from "react";

export function PageContainer({
  className = "",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={
        "mx-auto w-full min-w-0 max-w-[1440px] space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 " +
        className
      }
    />
  );
}
