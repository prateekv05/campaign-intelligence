# Look
Left sidebar (top block on narrow screens), white cards on a flat warm off-white, dark green accent, Instrument Sans on every screen. Colours and shared shapes live in app/globals.css.

# Screens
Landing (`/`): plain-language introduction with a "Try it" link to Why. Static, no sidebar.
1. **Why (`/why`).** Month picker (default 2026-11 vs 2026-10). Five numbered sections: What changed; Likely contributors (expandable evidence); What this data can't tell you; Client draft (edit, approve, copy; no send button); Proposed experiment.
2. **Performance.** KPI tiles; cost per sale, leads and channel spend charts; spend, leads, appointments, sales by channel and campaign; funnel.
3. **Opportunities.** Up to three cards with the rule that fired and source numbers.
4. **Ask.** Free-form question; answer with claims, evidence, unknowns.
5. **Decisions.** Simulator, approve/reject with reason, log, before/after.
6. **Data sources (`/sources`).** Simulated. One card per source (ad platforms, SEO and marketplace invoices, web analytics, CRM, DMS, inventory system) with files, row counts, date range, validation issues and a disabled Connect button; then where records fail to join. ad_spend is split by channel; all campaigns.csv rows sit under ad platforms. No sync times or success messages.

States: loading, AI unavailable (show deterministic results), verification failed, no data, small sample.
Banner on every screen: "Synthetic data: Summit Motors is fictional."
Approval reverts to draft if the text is edited afterwards.
Before/after uses only months that exist; otherwise show "awaiting results".
