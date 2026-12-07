# Metric definitions

Period = calendar month. Scope = records whose lead has a campaign in scope (all, a channel or one campaign).

| Metric | Definition |
|---|---|
| spend | sum of ad_spend by date |
| leads | scoped leads by created_date |
| qualified | those leads with status = qualified |
| appointments | scoped appointments by scheduled_date |
| shown | those with showed = 1 |
| sales | scoped (attributed) sales by sale_date |
| cost_per_lead | spend / leads |
| cost_per_qualified_lead | spend / qualified |
| cost_per_sale | spend / sales |
| qualification_rate | qualified / leads |
| appointment_rate | appointments / qualified |
| show_rate | shown / appointments |
| close_rate | sales / shown |

Zero denominator = "not available", never 0.

These are activity ratios within a month, not a cohort followed over time. Say so in the UI.
Attribution is single-source: the campaign on the lead.

## Decomposition of the cost per sale change
cost_per_sale = (spend/leads) x (leads/qualified) x (qualified/appointments) x (appointments/shown) x (shown/sales)

Share of change for factor i = ln(f_i_new / f_i_old) / ln(CPS_new / CPS_old). Shares sum to 1.
A negative share means that factor pushed the other way. If CPS barely moves (under 2%), or any term is zero, show the factor values without shares.
This is arithmetic accounting, not proof of cause.

The Why screen chart shows each factor in dollars: share_i x (CPS_new - CPS_old). The steps add up to the total change. No chart when shares are withheld.
