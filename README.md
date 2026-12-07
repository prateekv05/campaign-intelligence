# Build kit: Campaign Intelligence Copilot (Summit Motors, fictional)

## Start
1. Unzip, open a terminal in this folder, run `git init`, then start Claude Code.
2. Have one LLM API key ready (Anthropic or OpenAI) and a Vercel account.
3. Open `PROMPTS.md` and paste the prompts in order. Commit after each one passes.

## Contents
| File | Use |
|---|---|
| CLAUDE.md | Rules Claude Code reads automatically |
| PROMPTS.md | The build, step by step |
| docs/PRD.md | Problem, users, scope, acceptance criteria |
| docs/DATA_SPEC.md | Tables and data caveats |
| docs/METRICS.md | Exact formulas |
| docs/ARCHITECTURE.md | Stack, AI contract, guardrails |
| docs/UX.md | Screens and states |
| docs/BUILD_PLAN.md | Order, time boxes, cut line |
| docs/EXPERIMENT_DESIGN.md | How a recommendation gets tested |
| docs/CASE_STUDY.md | Interview write-up to complete |
| docs/DEMO_SCRIPT.md | Two-minute demo |
| eval/ | 20 questions, scoring, answer key, planted problems |
| scripts/, data/ | Synthetic data (already generated) and reference calculations |

Regenerate: `python3 scripts/generate_data.py && python3 scripts/compute_answers.py`

All data is synthetic. This is not affiliated with or built from C-4 Analytics data.
