import { NextResponse } from "next/server";
import { providerFromEnv, runTask, TASKS } from "@/lib/ai";
import { loadDataset } from "@/lib/data";
import { createContext } from "@/lib/metrics";
import { createRateLimiter } from "@/lib/rateLimit";
import { comparableMonths } from "@/lib/why";

// Seconds Vercel allows this route: two 60 s model attempts plus margin.
export const maxDuration = 150;

const MAX_QUESTION_CHARS = 500;
// Each allowed request can make two model calls (one retry), so these bound spend as well as traffic.
const checkRate = createRateLimiter({ perClient: 10, total: 60, windowMs: 10 * 60_000 });

// The client sends only a month, a task and (for "ask") a question. The evidence bundle is rebuilt here from the
// CSV files, so a caller can never feed the model its own numbers.
export async function POST(req: Request): Promise<NextResponse> {
  const body = (await req.json().catch(() => null)) as { month?: unknown; task?: unknown; question?: unknown } | null;
  const task = TASKS.find((t) => t === body?.task);
  const ctx = createContext(loadDataset().data);
  const month = comparableMonths(ctx).find((m) => m === body?.month);
  const question = typeof body?.question === "string" ? body.question.trim() : undefined;
  if (!task || !month || (task === "ask" && (!question || question.length > MAX_QUESTION_CHARS))) {
    return NextResponse.json({ status: "error", reason: "Unknown task or month, or a missing or too long question." }, { status: 400 });
  }
  // Vercel sets x-real-ip. Elsewhere callers may share one bucket, which only makes the limit stricter.
  const waitMs = checkRate(req.headers.get("x-real-ip") ?? "unknown");
  if (waitMs > 0) {
    const seconds = Math.ceil(waitMs / 1000);
    return NextResponse.json(
      { status: "unavailable", reason: `Too many AI requests. Try again in ${Math.ceil(seconds / 60)} min.` },
      { status: 429, headers: { "retry-after": String(seconds) } },
    );
  }
  return NextResponse.json(await runTask(ctx, task, month, providerFromEnv(), question));
}
