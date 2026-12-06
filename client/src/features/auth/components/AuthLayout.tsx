import type { ReactNode } from "react";
import bgMainWebp from "../../../assets/auth/BG_main.webp";
import { BrandLogo } from "@/components/common/BrandLogo";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh w-full lg:grid-cols-2">
      <main className="flex min-w-0 flex-col">
        <header className="flex px-5 pt-5 sm:px-8 sm:pt-7 xl:px-12">
          <BrandLogo variant="main" size={40} />
        </header>

        <div className="grid min-w-0 flex-1 place-items-center px-5 pt-5 pb-10 sm:px-8 lg:pb-24">
          <div className="flex w-full max-w-md flex-col items-center gap-6 sm:gap-7">
            <BrandLogo variant="horizontal" size={52} className="max-w-full" />
            {children}
          </div>
        </div>
      </main>

      <div
        aria-hidden="true"
        className="relative hidden bg-[var(--brand-blue)] lg:block"
      >
        <img
          src={bgMainWebp}
          alt=""
          width={1920}
          height={1080}
          className="absolute inset-0 size-full select-none object-cover"
        />
      </div>
    </div>
  );
}
