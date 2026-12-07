# Landing page design

## Intent
A front page for a general audience, so someone arriving cold understands what the tool does before seeing numbers.

## Goals and non-goals
- Goals: explain the question in plain language, show what the tool gives, say why it can be trusted and where it falls short, lead into the tool.
- Not included: sign-up, contact form, pricing, analytics, new dependencies.
- Failure would be: jargon, or claims that have not been measured (time saved, accuracy, user testimonials).

## Approaches
- **A (chosen):** landing page at `/`, tool moves to `/why`. Visitors get context first; links need updating.
- B: landing page at `/about`. Smallest change, but few visitors would see it.
- C: intro above the Why screen. Pushes numbers down for repeat users.

## Page content, in order
1. Headline "Why did cost per sale change?", one line saying what the tool is, a "Try it" button to `/why`, and "Synthetic data: Summit Motors is fictional."
2. The question: what cost per sale is (ad spend divided by cars sold) and why a change is hard to explain.
3. What you get: what changed, likely contributors, what the data can't tell you, a client draft you approve, one experiment.
4. Why trust it: code does the math; AI only words it; its numbers are checked; nothing is sent without your approval.
5. What it can't do: not validated with users; synthetic data; cannot prove cause; the number check is partial.
6. "Try it" again.

## Changes
- `app/page.tsx` becomes the landing page. The current screen moves to `app/why/page.tsx` unchanged.
- `components/Nav.tsx`: "Why" points to `/why`.
- `components/perf/KpiTiles.tsx`: "See why" points to `/why?month=...`.
- Old `/?month=...` links redirect to `/why?month=...`.
- Add the screen to `docs/UX.md` and `docs/PRD.md`; update `docs/DEMO_SCRIPT.md` if it assumes `/`.

## Builder's calls
- The screen navigation is hidden on the landing page; the synthetic data banner stays.
- Reuse the existing colors, type and button styles. Images are screenshots of the app; one entrance animation. Layout follows the reference https://heroui.pro.
- The page is static: it loads no data and calls no model.
- Wording follows the project rules: "contributed to" and "may be", never causation.

## Done when
Tests, typecheck and build pass; `/` shows the landing page at phone and desktop widths; month links still work.
