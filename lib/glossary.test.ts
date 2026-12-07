import { expect, test } from "vitest";
import { GLOSSARY } from "./glossary";

test("every metric in docs/METRICS.md has a definition", () => {
  const metrics = ["spend", "leads", "qualified", "appointments", "shown", "sales", "cost_per_lead", "cost_per_qualified_lead",
    "cost_per_sale", "qualification_rate", "appointment_rate", "show_rate", "close_rate"];
  for (const key of metrics) expect(GLOSSARY, key).toHaveProperty(key);
});
