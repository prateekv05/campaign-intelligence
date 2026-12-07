# Campaign Intelligence Copilot

A decision-support prototype for an agency account manager serving a car dealership (Summit Motors, fictional). It answers one question: **why did cost per sale change?**

All data is synthetic. Projections are assumption-based.

## What it does
- **Why:** what changed, what contributed, what is unknown, an editable client draft that needs approval, and one experiment to run.
- **Performance:** metrics and funnel.
- **Opportunities:** campaigns and models flagged by fixed rules.
- **Ask:** free-form questions answered from the calculated evidence.
- **Decisions:** a budget simulator and a decision log with a before/after view, saved in the browser.

## How the AI is constrained
`CSV -> validation -> lib/metrics -> evidence bundle -> model -> verifier -> UI`

- All numbers are calculated in TypeScript. The model gets a computed evidence bundle, not the CSV files.
- A verifier checks the numbers, evidence ids and causal wording in the model's reply. On failure it retries once, then the app shows the calculated version.
- Nothing is sent or changed without a person approving it.
- The AI route is rate limited.

## Run it
Needs Node.js. The app works without a model key; the AI features then say they are unavailable.

```sh
npm install
cp .env.example .env.local   # set LLM_MODEL and LLM_API_KEY (Anthropic)
npm run dev
```

`npm test` runs the tests, `npm run typecheck` checks types, and `npm run eval` sends the 20 questions in `eval/` to the model for hand scoring.

## Limitations
- **Not validated with users.** The problem itself is a hypothesis.
- **Synthetic data flatters results.** Behavior on real dealership exports is untested.
- **No evaluation score yet.** The 20 questions have not been hand scored.
- **The verifier is partial.** It cannot catch a correct number used wrongly or a bad inference.
- **Attribution is crude.** One campaign per lead. A sale with no lead may be a walk-in or unmatched.
- **Metrics are monthly activity ratios,** not a cohort followed over time.
- **The cost per sale breakdown is arithmetic,** not proof of cause.
- **Small samples.** Sales counts are low, especially per campaign.
- **Missing data:** competitors, pricing, incentives, staffing and response time.
- **The simulator's elasticity is an assumption,** not estimated from the data.
- **Rate limiting is per server instance** and resets on restart. Set a spending cap on the API key too.
- **Out of scope:** live ad or CRM integrations, automated budget changes, multiple dealerships, login.

## More
Specs are in `docs/`: [PRD](docs/PRD.md), [metrics](docs/METRICS.md), [data](docs/DATA_SPEC.md), [architecture](docs/ARCHITECTURE.md).
