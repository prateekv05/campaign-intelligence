// Shared by the server page that computes before/after numbers and the client log that looks them up.
export const historyKey = (month: string, campaignId: string | null): string => `${month}|${campaignId ?? ""}`;
