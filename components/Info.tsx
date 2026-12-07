"use client";
import { useEffect, useId, useState } from "react";
import { GLOSSARY } from "@/lib/glossary";

// The small "i" button. The bubble is position: fixed so scrolling tables cannot clip it.
export function Info({ term, label }: { term: string; label: string }) {
  const id = useId();
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const text = GLOSSARY[term];

  const open = (button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    setAt({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left - 8, window.innerWidth - 232)) });
  };
  const close = () => setAt(null);

  useEffect(() => {
    if (!at) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAt(null);
    const onScroll = () => setAt(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll, true); };
  }, [at]);

  if (!text) return null;
  return (
    <span className="ml-1 inline-block align-middle" onMouseLeave={close}>
      <button type="button" aria-label={`What is ${label}?`} aria-describedby={at ? id : undefined}
        onMouseEnter={(e) => open(e.currentTarget)} onFocus={(e) => open(e.currentTarget)} onClick={(e) => open(e.currentTarget)} onBlur={close}
        className="flex size-3 cursor-help items-center justify-center rounded-full border border-current font-serif text-[8px] leading-none font-bold italic opacity-60 hover:opacity-100">
        i
      </button>
      {at && (
        <span id={id} role="tooltip" style={at} className="fixed z-50 w-56 rounded-xl bg-slate-900 p-3 text-left text-xs leading-relaxed font-normal whitespace-normal text-white shadow-lg">
          {text}
        </span>
      )}
    </span>
  );
}
