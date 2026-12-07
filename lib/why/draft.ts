import { count, money, monthLabel, pct, plural, signedPct } from "@/lib/format";
import type { WhyReport } from "./build";

// Plain-template client draft. Only computed values are inserted; wording says "contributed to" and "may be", never "caused".
export function buildDraft(r: WhyReport): string {
  const m = monthLabel(r.month);
  const c = monthLabel(r.compare_month);
  const o = r.old.total;
  const n = r.new.total;
  const d = r.decomposition;
  const lines: string[] = [`Subject: ${m} results: cost per sale`, "", "Hi,", ""];

  if (n.cost_per_sale === null || o.cost_per_sale === null) {
    lines.push(`Cost per sale is not available for one of the two months (${m}: ${count(n.sales)} attributed sales; ${c}: ${count(o.sales)}), so there is no change to explain yet.`);
  } else {
    lines.push(
      `Cost per sale was ${money(n.cost_per_sale)} in ${m} against ${money(o.cost_per_sale)} in ${c} (${signedPct(d.cost_per_sale_change_pct)}). ` +
        `That is ${money(n.spend)} of spend over ${count(n.sales)} attributed sales, compared with ${money(o.spend)} over ${count(o.sales)}.`,
    );
    if (d.shares_available) {
      const [a, b] = r.factors.filter((f) => (f.share ?? 0) > 0);
      const top = [a, b].filter((f): f is NonNullable<typeof a> => f !== undefined);
      if (top.length > 0) {
        lines.push("", `Splitting cost per sale into its funnel steps, ${top.map((f) => `${f.label.toLowerCase()} (${pct(f.share, 0)})`).join(" and ")} contributed most to the increase. This is arithmetic, not proof of cause.`);
      }
      const offset = r.factors.find((f) => (f.share ?? 0) < 0);
      if (offset) lines.push(`${offset.label} moved the other way (${pct(offset.share, 0)}) and partly offset it.`);
    } else {
      lines.push("", "The change is too small, or a funnel step is zero, so we are not splitting it into contributors.");
    }
  }

  if (r.new.unattributed.leads_status_blank > 0) {
    lines.push("", `One caution: ${plural(r.new.unattributed.leads_status_blank, "lead")} in ${m} ${r.new.unattributed.leads_status_blank === 1 ? "has" : "have"} no recorded CRM status, so the drop in qualification may be partly missing data rather than lower-quality leads.`);
  }
  lines.push(
    "", `Also note ${plural(r.new.unattributed.leads, "lead")} and ${plural(r.new.unattributed.sales, "sale")} in ${m} cannot be tied to a campaign, and sales counts are small, so month-to-month swings may be noise.`,
    "", "Proposed next step: a small one-variable test on one campaign, described below. Nothing changes until you approve it.",
    "", "Best regards",
  );
  return lines.join("\n");
}
