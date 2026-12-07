import type { Context } from "@/lib/metrics";
import { buildWhy, pickCampaign } from "@/lib/why";
import { buildBundle } from "./bundle";
import { generate, type AiResult } from "./generate";
import type { Task } from "./prompts";
import type { LlmProvider } from "./provider";

export const TASKS: Task[] = ["contributors", "draft", "experiment", "ask"];

// The one path from a request to a verified answer. The API route and the evaluation runner both call this,
// so the evaluation measures what the app does.
export async function runTask(
  ctx: Context, task: Task, month: string, provider: LlmProvider | null, question?: string,
): Promise<AiResult> {
  const report = buildWhy(ctx, month);
  const bundle = buildBundle(report, ctx);
  if (task === "ask") return generate(task, bundle, provider, { question });
  if (task !== "experiment") return generate(task, bundle, provider);

  const campaign = pickCampaign(report);
  if (!campaign) return { status: "unavailable", reason: "No campaign qualifies for an experiment, so there is nothing to refine." };
  return generate(task, bundle, provider, { experiment_campaign: { id: campaign.campaign_id, name: campaign.campaign_name } });
}
