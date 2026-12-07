# Project: Campaign Intelligence Copilot

A decision-support prototype for an agency account manager serving a car dealership.
Core flow: "Why did cost per sale change?"

Read before coding: docs/PRD.md, docs/METRICS.md, docs/DATA_SPEC.md, docs/ARCHITECTURE.md, docs/UX.md.

## Stack
Next.js (App Router) + TypeScript, Tailwind, Recharts, CSV files loaded server-side, Vitest, Vercel.
No database, auth, n8n or Power BI.

## Non-negotiable rules
1. All numbers are calculated in TypeScript in `lib/metrics/`. The model never does arithmetic.
2. The model receives only a computed evidence bundle, never raw CSVs.
3. Every number in AI output must pass the verifier against the bundle. On failure, retry once, then show the deterministic summary.
4. Never state causation. Use "contributed to" for decomposition and "may be" for explanations.
5. Say what is unknown: unattributed records, missing CRM statuses, small samples.
6. Nothing is sent or changed without a human approving it.
7. Label data as synthetic and projections as assumption-based.
8. API keys live in `.env.local` only. Never commit them.

## Do not read while building features
`eval/answer_key.json`, `eval/PLANTED.md`, `scripts/generate_data.py`, `scripts/compute_answers.py`.
They exist to test the product independently. Never hardcode an expected answer or a planted campaign.

## Working style
- One prompt, one working increment. Run tests and the build before saying done.
- Keep files small and code plain. The owner must be able to explain it in an interview.
- If a spec is unclear or contradicts the data, say so and ask.
