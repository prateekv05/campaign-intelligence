"use client";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Nav } from "@/components/Nav";
import { SyntheticBanner } from "@/components/SyntheticBanner";
import { SmallSampleNote } from "@/components/why/parts";

// The tool screens get the sidebar; the landing page ("/") stands alone but carries its own synthetic data label.
export function Shell({ children }: { children: React.ReactNode }) {
  if (usePathname() === "/") return <>{children}</>;
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 md:flex-row md:gap-6 md:p-8">
      <aside className="card flex shrink-0 flex-col gap-3 md:sticky md:top-8 md:h-[calc(100vh-4rem)] md:w-52">
        <p className="border-b border-slate-100 px-2 pb-3 font-bold">Campaign Copilot</p>
        {/* Nav reads the month from the URL; Suspense lets pages still render on the server */}
        <Suspense><Nav /></Suspense>
        <SyntheticBanner />
      </aside>
      <main className="min-w-0 flex-1 py-2 md:py-4">
        <SmallSampleNote />
        {children}
      </main>
    </div>
  );
}
