export interface Limits { perClient: number; total: number; windowMs: number }

// Sliding window held in memory. On serverless hosting each instance counts separately and a restart forgets,
// so this slows abuse down; the spending cap on the API key is the hard limit.
export function createRateLimiter({ perClient, total, windowMs }: Limits) {
  let hits: { client: string; at: number }[] = []; // oldest first, never longer than `total`

  // Returns 0 if the request may proceed, otherwise the milliseconds to wait.
  return function check(client: string, now = Date.now()): number {
    hits = hits.filter((h) => now - h.at < windowMs);
    const own = hits.filter((h) => h.client === client);
    const oldest = own.length >= perClient ? own[0] : hits.length >= total ? hits[0] : undefined;
    if (oldest) return oldest.at + windowMs - now;
    hits.push({ client, at: now });
    return 0;
  };
}
