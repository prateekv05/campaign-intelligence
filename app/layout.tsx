import type { Metadata } from "next";
import "./globals.css";
import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { SyntheticBanner } from "@/components/SyntheticBanner";

export const metadata: Metadata = {
  title: "Campaign Intelligence Copilot",
  description: "Decision support for explaining cost per sale changes (synthetic data).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="text-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 p-3 md:flex-row">
          <aside className="card flex shrink-0 flex-col gap-3 md:sticky md:top-3 md:h-[calc(100vh-1.5rem)] md:w-52">
            <p className="border-b border-slate-100 px-2 pb-3 font-bold">Campaign Copilot</p>
            {/* Nav reads the month from the URL; Suspense lets pages still render on the server */}
            <Suspense><Nav /></Suspense>
            <SyntheticBanner />
          </aside>
          <main className="min-w-0 flex-1 py-2">{children}</main>
        </div>
      </body>
    </html>
  );
}
