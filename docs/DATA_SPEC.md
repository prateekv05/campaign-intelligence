# Data (June to November 2026, synthetic)

| File | Columns |
|---|---|
| campaigns.csv | campaign_id, campaign_name, channel |
| ad_spend.csv | date, campaign_id, spend |
| website_sessions.csv | date, campaign_id, sessions |
| leads.csv | lead_id, created_date, campaign_id, model_interest, status |
| appointments.csv | appointment_id, lead_id, scheduled_date, showed (0/1) |
| vehicle_sales.csv | sale_id, sale_date, lead_id, model, gross_profit |
| inventory.csv | month, model, units_available |

## Caveats the product must handle
- `leads.campaign_id` may be blank: unattributed lead.
- `leads.status` is qualified, unqualified or blank. Blank means not recorded, not unqualified.
- `vehicle_sales.lead_id` may be blank: walk-in or unmatched. We cannot tell which.
- SEO and marketplace "spend" are program fees, not auction spend.
- No data on competitors, pricing, incentives, staffing or response time.

Validate on load: unknown IDs, duplicate keys, bad dates, negative spend. Report, do not silently drop.
