"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LINKS = [
  { href: "/why", label: "Why" },
  { href: "/performance", label: "Performance" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/ask", label: "Ask" },
  { href: "/decisions", label: "Decisions" },
  { href: "/sources", label: "Data sources" },
];

// Keeps the chosen month when moving between screens, so every screen talks about the same period.
export function Nav() {
  const path = usePathname();
  const month = useSearchParams().get("month");
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  return (
    <nav aria-label="Screens" >
      <ul className="flex flex-wrap gap-1 text-sm md:flex-col">
        {LINKS.map((l) => {
          const current = path === l.href;
          return (
            <li key={l.href}>
              <Link href={`${l.href}${query}`} aria-current={current ? "page" : undefined}
                className={`block rounded-xl px-3 py-2 ${current ? "bg-brand font-semibold text-white" : "text-slate-600 hover:bg-slate-100"}`}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
