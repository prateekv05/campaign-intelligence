import { NextResponse } from "next/server";
import { providerFromEnv, runTask, TASKS } from "@/lib/ai";
import { loadDataset } from "@/lib/data";
import { createContext } from "@/lib/metrics";
import { comparableMonths } from "@/lib/why";

const MAX_QUESTION_CHARS = 500;

// The client sends only a month, a task and (for "ask") a question. The evidence bundle is rebuilt here from the
// CSV files, so a caller can never feed the model its own numbers. (Rate limiting is added in prompt 8.)
export async function POST(req: Request): Promise<NextResponse> {
  const body = (await req.json().catch(() => null)) as { month?: unknown; task?: unknown; question?: unknown } | null;
  const task = TASKS.find((t) => t === body?.task);
  const ctx = createContext(loadDataset().data);
  const month = comparableMonths(ctx).find((m) => m === body?.month);
  const question = typeof body?.question === "string" ? body.question.trim() : undefined;
  if (!task || !month || (task === "ask" && (!question || question.length > MAX_QUESTION_CHARS))) {
    return NextResponse.json({ status: "error", reason: "Unknown task or month, or a missing or too long question." }, { status: 400 });
  }
  return NextResponse.json(await runTask(ctx, task, month, providerFromEnv(), question));
}
