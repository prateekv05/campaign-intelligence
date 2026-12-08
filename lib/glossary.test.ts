import { expect, test } from "vitest";
import { GLOSSARY } from "./glossary";

test("every metric in docs/METRICS.md has a definition", () => {
  const metrics = ["spend", "leads", "qualified", "appointments", "shown", "sales", "cost_per_lead", "cost_per_qualified_lead",
    "cost_per_sale", "qualification_rate", "appointment_rate", "show_rate", "close_rate",
    "attributed_gross_profit", "gross_profit_per_sale", "gross_profit_per_ad_dollar", "funnel_move"];
  for (const key of metrics) expect(GLOSSARY, key).toHaveProperty(key);
});
