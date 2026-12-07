"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS = [
  { href: "/", label: "Why" },
  { href: "/performance", label: "Performance" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/ask", label: "Ask" },
  { href: "/decisions", label: "Decisions" },
];

// Keeps the chosen month when moving between screens, so every screen talks about the same period.
export function Nav() {
  const path = usePathname();
  const month = useSearchParams().get("month");
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  return (
    <nav aria-label="Screens" className="border-b border-slate-200">
      <ul className="mx-auto flex max-w-5xl gap-1 px-6 text-sm">
        {LINKS.map((l) => {
          const current = path === l.href;
          return (
            <li key={l.href}>
              <Link href={`${l.href}${query}`} aria-current={current ? "page" : undefined}
                className={`inline-block border-b-2 px-3 py-2 ${current ? "border-slate-900 font-semibold" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
