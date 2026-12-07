// One adapter between the app and a model vendor (docs/ARCHITECTURE.md). Everything else depends on this interface only.
export interface LlmRequest { system: string; user: string }
export interface LlmProvider { name: string; complete(req: LlmRequest): Promise<string> }

export class ProviderError extends Error {}

const TIMEOUT_MS = 60_000;
// Thinking counts against this limit, so it needs room beyond the answer itself.
const MAX_TOKENS = 8_000;

export function anthropicProvider(model: string, apiKey: string): LlmProvider {
  return {
    name: `anthropic:${model}`,
    async complete({ system, user }) {
      let res: Response;
      try {
        res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
          // No temperature: current Claude models reject it with a 400.
          body: JSON.stringify({ model, max_tokens: MAX_TOKENS, system, messages: [{ role: "user", content: user }] }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch {
        throw new ProviderError("model request failed or timed out");
      }
      // The body can echo request details, so report only the status. The key is never logged.
      if (!res.ok) throw new ProviderError(`model request failed with status ${res.status}`);
      const json = (await res.json()) as { content?: { type: string; text?: string }[] };
      const text = json.content?.find((b) => b.type === "text")?.text;
      if (!text) throw new ProviderError("model returned no text");
      return text;
    },
  };
}

// null means "AI unavailable": the app then shows the deterministic results (rule 3 fallback, docs/UX.md states).
export function providerFromEnv(env: Record<string, string | undefined> = process.env): LlmProvider | null {
  const { LLM_PROVIDER = "anthropic", LLM_MODEL, LLM_API_KEY } = env;
  if (!LLM_MODEL || !LLM_API_KEY) return null;
  if (LLM_PROVIDER === "anthropic") return anthropicProvider(LLM_MODEL, LLM_API_KEY);
  return null; // unknown provider: treat as unavailable rather than guess
}
