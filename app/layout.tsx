import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "Campaign Intelligence Copilot",
  description: "Decision support for explaining cost per sale changes (synthetic data).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="text-slate-900">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
