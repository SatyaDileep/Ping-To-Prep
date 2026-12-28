export type AiUsageKind = "voiceParses" | "whatsappDrafts" | "assistantQueries";

export interface AiUsageStats {
  voiceParses: number;
  whatsappDrafts: number;
  assistantQueries: number;
  lastUsedAt: string | null;
}

const STORAGE_KEY = "bakehub:ai-usage:v1";

const EMPTY_USAGE: AiUsageStats = {
  voiceParses: 0,
  whatsappDrafts: 0,
  assistantQueries: 0,
  lastUsedAt: null,
};

export function getAiUsage(): AiUsageStats {
  if (typeof window === "undefined") return { ...EMPTY_USAGE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_USAGE };
    const parsed = JSON.parse(raw) as Partial<AiUsageStats>;
    return {
      voiceParses: typeof parsed.voiceParses === "number" ? parsed.voiceParses : 0,
      whatsappDrafts: typeof parsed.whatsappDrafts === "number" ? parsed.whatsappDrafts : 0,
      assistantQueries: typeof parsed.assistantQueries === "number" ? parsed.assistantQueries : 0,
      lastUsedAt: typeof parsed.lastUsedAt === "string" ? parsed.lastUsedAt : null,
    };
  } catch {
    return { ...EMPTY_USAGE };
  }
}

export function recordAiUsage(kind: AiUsageKind): AiUsageStats {
  const current = getAiUsage();
  const next: AiUsageStats = {
    ...current,
    [kind]: current[kind] + 1,
    lastUsedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent("bakehub:ai-usage-updated"));
    } catch {
      // Ignore storage quota errors in restricted modes.
    }
  }
  return next;
}

export function resetAiUsage(): AiUsageStats {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("bakehub:ai-usage-updated"));
    } catch {
      // Ignore storage errors.
    }
  }
  return { ...EMPTY_USAGE };
}
