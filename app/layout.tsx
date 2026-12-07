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
      <body className="bg-white text-slate-900">
        <SyntheticBanner />
        {/* Nav reads the month from the URL; Suspense lets pages still render on the server */}
        <Suspense><Nav /></Suspense>
        <main className="mx-auto max-w-5xl p-6">{children}</main>
      </body>
    </html>
  );
}
