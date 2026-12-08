# PRD

## Problem (hypothesis, not yet validated with users)
Agency account managers can report clicks and leads, but explaining why a dealer's cost per sale moved takes manual work across ad, CRM and sales data, and it is easy to overstate causes.

## Users
- **Primary: account manager.** Needs a defensible explanation and a next step before a client call.
- **Secondary: dealership marketing manager.** Wants to know where money goes and what happens next.
- **Secondary: dealer principal.** Wants sales and cost, briefly.

## Goal
From picking a month to an approved client explanation in under 10 minutes (target to test, not a measured result).

## Scope
P0, core: CSV load; metric engine; five-part "why" flow (what changed, contributors with evidence, unknowns, editable client draft with approve, one experiment); evaluation.
P1: landing page; dashboard; funnel; three detected opportunities; free-form analyst.
P2: budget simulator; decision log; before/after view; CSV upload.
Out: live ad, CRM or DMS integrations; automated budget changes; multi-dealership; login.
The `/sources` screen is a simulation of where each file would come from. Nothing is connected; live integrations remain out of scope.

## Acceptance criteria
- Metrics match `eval/answer_key.json` (counts exact, money within $0.01).
- Every claim in the "why" flow shows source metric, period and record count.
- Unattributed leads and sales, and blank CRM statuses, are visibly reported.
- Any rate or comparison built on fewer than 10 events carries a "small sample" flag.
- The draft cannot be marked approved without an explicit click; edits are kept.
- The experiment has hypothesis, change, owner, duration, success measure, guardrail, stop rule.
- Causal or unanswerable questions get a qualified answer or a refusal.

## Opportunity detection (P1): rules, not model judgment
1. Campaign whose cost per qualified lead rose more than 25% month over month.
2. Campaign with at least 10% of leads share and qualification rate below 70% of the account rate.
3. Model with inventory down more than 40% that still has campaign spend or lead interest.
Rank by spend at stake. Show the top three that fire; show fewer if fewer fire.

## Success measures for the prototype
Numerical accuracy 100% on evaluation numbers; zero unsupported causal claims; all missing-data questions acknowledged.

## Risks
Synthetic data flatters results; small sales counts; last-touch attribution is crude; user need unvalidated.
