# Landing Page Implementation Plan

**Goal:** Landing page at `/`, Why screen at `/why`.
**Spec:** docs/superpowers/specs/2026-12-07-landing-page-design.md

1. Test then add the `/?month=` redirect (`next.config.ts`, `next.config.test.ts`).
2. Move `app/page.tsx` to `app/why/page.tsx`; repoint `Nav` and `KpiTiles`.
3. `components/Shell.tsx` hides the sidebar on `/`; new static `app/page.tsx`.
4. Update `docs/UX.md`, `docs/PRD.md`, `docs/DEMO_SCRIPT.md`.
5. Verify: test, typecheck, build, check in a running server.
