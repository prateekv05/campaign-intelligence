# Paste into Claude Code in order

## 1. Setup
Read CLAUDE.md and docs/. Summarize the plan in 10 lines and list anything unclear. Then scaffold the app, a CSV loader with validation from docs/DATA_SPEC.md, and the synthetic-data banner. Don't read the files CLAUDE.md excludes.

## 2. Metric engine
Implement docs/METRICS.md in lib/metrics as pure functions with unit tests on small hand-made fixtures, including zero denominators and the decomposition summing to 1. Add `npm run metrics` that prints totals, by channel and by campaign for 2026-10 and 2026-11 as JSON.

## Check (you, not a new feature)
Now allow one test only: "Write a test that compares our metrics output to eval/answer_key.json. Do not change formulas to fit; if they differ, explain why." Review any difference yourself.

## 3. Why flow, deterministic
Build the Why screen from docs/UX.md using computed values only: what changed, decomposition, evidence by campaign, data-quality unknowns, small-sample flags. Draft and experiment can use plain templates. It must work with no API key.

## 4. AI layer
Add the evidence bundle, provider adapter, JSON response validation and number verifier from docs/ARCHITECTURE.md. Use the model for contributor explanations, client draft and experiment. Add edit and approve. Add tests showing the verifier rejects an invented number.

## 5. Evaluation
Build `npm run eval`: send each question in eval/questions.json through the same pipeline the app uses and write eval/results.md with the question, answer, verifier status and empty score columns. Do not give the pipeline the expected answers.
(Then score by hand using eval/QUESTIONS.md. Paste failures back with: "Find the general cause. No question-specific fixes.")

## 6. Dashboard, opportunities, ask
Build the Performance, Opportunities and Ask screens per docs/UX.md and docs/PRD.md. Ask uses the same pipeline as the evaluation. Rerun the evaluation.

## 7. Simulator and decisions
Build the simulator, approve/reject with reason, decision log and before/after view per docs. If time allows, add CSV upload using the same validation as the loader.

## 8. Ship
Run tests and build. Check for committed secrets. Add AI route rate limiting. Write a short project README with limitations, then walk me through deploying to Vercel.

## 9. Learn it
Explain the cost per sale calculation, attribution, decomposition and verifier to me simply, then quiz me with five interview questions.

## 10. CSV upload
Read CLAUDE.md, docs/PRD.md, docs/DATA_SPEC.md and docs/ARCHITECTURE.md. Add an `/upload` screen where a user picks the seven CSV files in DATA_SPEC.md and checks their own data.
- Parse and compute in the browser, reusing `loadFromTexts` and `lib/metrics`. Files are never sent to the server or stored, and a reload clears them. No second parser and no copied formulas.
- Show every validation issue (file, line, kind, kept or excluded), the data-quality counts, and which files or columns are missing.
- If at least two comparable months remain, show the deterministic Why results: what changed, contributors, unknowns, small-sample flags. Otherwise say why not.
- No AI, draft approval or decision logging on uploaded data. Say so on the screen.
- The "Summit Motors is fictional" banner must not label uploaded data. Show "Your uploaded files, not verified" on this screen.
- Tests: missing file, missing column, bad rows, one month only, and a valid set giving the same totals as the server loader.
Record the browser-only decision in docs/ARCHITECTURE.md and add the screen to docs/UX.md. Run tests, typecheck and build.

## 11. Profit view
Read CLAUDE.md and docs/METRICS.md. Add gross profit to the analysis.
- First define in METRICS.md: attributed_gross_profit (sum of gross_profit on scoped sales, by sale_date), gross_profit_per_sale, and gross_profit_per_ad_dollar (attributed_gross_profit / spend). Zero denominator = "not available".
- Implement in lib/metrics with unit tests on hand-made fixtures, including walk-in sales and zero spend.
- Show on Performance (KPI tile, channel and campaign tables) and in "What changed" on Why, with glossary entries and small-sample flags under 10 sales.
- Add the values and their changes to the evidence bundle so the AI can quote them and the verifier can check them.
- Never call it ROI or profit: gross profit excludes other costs. Keep the note that SEO and marketplace spend are program fees, and report unattributed gross profit as an unknown.
- Do not change the cost per sale decomposition.
Run tests, typecheck, build and `npm run eval`.

## 12. Where the funnel moved
Read CLAUDE.md and docs/METRICS.md. Performance already has an account-level funnel and Why already splits cost per sale into factors, so extend those; do not build a second funnel.
- In lib/metrics, compare the four step rates (qualification, appointment, show, close) month over month for the account, each channel and each campaign.
- Name the step with the largest relative fall, using a written rule added to METRICS.md. Skip steps with fewer than 10 events in the denominator of either month, and say "not enough data" when none qualify.
- Label qualification as "lead quality" and appointment, show and close as "follow-up and showroom". These are groupings, not causes: use "may be", and note that we have no data on response time or staffing.
- Remember these are activity ratios within a month, not a cohort. A rate can exceed 100%.
- Show it as a column in the channel and campaign tables and one line on Why, and add it to the evidence bundle.
- Tests: tie, all steps too small, a rate that rose everywhere.
Run tests, typecheck, build and `npm run eval`.

## 13. Data sources screen (simulated connections)
Read CLAUDE.md, docs/PRD.md, docs/DATA_SPEC.md and docs/UX.md. Add a `/sources` screen showing where each dataset would come from at a real dealership. Nothing is actually connected.
- One card per source, with generic names only (no vendor names or logos): Ad platforms (campaigns, ad_spend), SEO and marketplace invoices (ad_spend program fees), Web analytics (website_sessions), CRM (leads, appointments), DMS (vehicle_sales), Inventory system (inventory).
- Each card shows the files it supplies, row counts, the first and last date in the data, and validation issues for those files. All computed from the loaded CSVs. If a file is split between two sources, split by channel; do not count rows twice.
- A "Where records fail to join" section: leads with no campaign, blank CRM status, sales not linked to a campaign, and unknown IDs, each with a plain note on what a real integration would need (tracking tags, call tracking, matching CRM to DMS).
- Every card is labelled "Simulated: no live connection". Any Connect button is disabled and says why. No fake sync times, progress bars or success messages.
- Do not add auth, a database, API keys, network calls or dependencies.
- Counting goes in lib/ as pure functions with tests on hand-made fixtures.
- If /upload exists, link to it as the way to check your own files.
Add the screen to docs/UX.md and the nav, and note in docs/PRD.md that it is a simulation and live integrations remain out of scope. Run tests, typecheck and build.
