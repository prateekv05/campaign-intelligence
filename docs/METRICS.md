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
| attributed_gross_profit | sum of gross_profit on scoped sales, by sale_date |
| gross_profit_per_sale | attributed_gross_profit / sales |
| gross_profit_per_ad_dollar | attributed_gross_profit / spend |

Zero denominator = "not available", never 0.

These are activity ratios within a month, not a cohort followed over time. Say so in the UI.
Attribution is single-source: the campaign on the lead.

## Gross profit
Never call it ROI or profit: gross profit excludes other costs.
Gross profit from sales not linked to a campaign (walk-in or unmatched) is not in these numbers; report it as an unknown.
SEO and marketplace spend are program fees, so their gross profit per ad dollar is not comparable with paid search or Meta.
Flag all three as a small sample under 10 sales. Gross profit is not part of the decomposition below.

## Where the funnel moved
For the account, each channel and each campaign, compare the four step rates month over month.

| Step | Denominator | Group |
|---|---|---|
| qualification_rate | leads | lead quality |
| appointment_rate | qualified | follow-up and showroom |
| show_rate | appointments | follow-up and showroom |
| close_rate | shown | follow-up and showroom |

Rule:
1. Skip a step with fewer than 10 events in its denominator in either month.
2. Relative change = new rate / old rate - 1. Name the step with the most negative value.
3. Tie (equal within 1e-9): name all tied steps, in funnel order.
4. No step qualifies: "not enough data". Qualifying steps but none fell: "no step fell".
5. Flag the named step as a small sample if its numerator is under 10 in either month.

The groups say where to look. They are not causes: write "may be". We have no data on response time or staffing.
These are activity ratios within a month, so a rate can exceed 100%. A blank CRM status counts as not qualified, so part of a qualification fall may be missing data.

## Decomposition of the cost per sale change
cost_per_sale = (spend/leads) x (leads/qualified) x (qualified/appointments) x (appointments/shown) x (shown/sales)

Share of change for factor i = ln(f_i_new / f_i_old) / ln(CPS_new / CPS_old). Shares sum to 1.
A negative share means that factor pushed the other way. If CPS barely moves (under 2%), or any term is zero, show the factor values without shares.
This is arithmetic accounting, not proof of cause.

The Why screen chart shows each factor in dollars: share_i x (CPS_new - CPS_old). The steps add up to the total change. No chart when shares are withheld.
