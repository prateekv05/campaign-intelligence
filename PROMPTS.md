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
