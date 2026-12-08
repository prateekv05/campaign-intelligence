import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/Shell";

const font = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata: Metadata = {
  title: "Campaign Intelligence Copilot",
  description: "Decision support for explaining cost per sale changes (synthetic data).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body className="text-slate-900">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
