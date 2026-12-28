export type AiUsageKind = "voiceParses" | "whatsappDrafts" | "assistantQueries";

export interface GeminiTokenUsage {
  promptTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface AiUsageStats {
  voiceParses: number;
  whatsappDrafts: number;
  assistantQueries: number;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  todayDate: string;
  todayCalls: number;
  todayTokens: number;
  limitHitCount: number;
  lastLimitErrorAt: string | null;
  lastUsedAt: string | null;
}

/**
 * Conservative soft daily cap for surfacing usage warnings before hitting
 * free-tier request limits. Check Google AI Studio for exact account quota.
 */
export const DAILY_CALL_SOFT_LIMIT = 1000;

const STORAGE_KEY = "bakehub:ai-usage:v1";

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function emptyUsage(): AiUsageStats {
  return {
    voiceParses: 0,
    whatsappDrafts: 0,
    assistantQueries: 0,
    promptTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    todayDate: todayKey(),
    todayCalls: 0,
    todayTokens: 0,
    limitHitCount: 0,
    lastLimitErrorAt: null,
    lastUsedAt: null,
  };
}

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function getAiUsage(): AiUsageStats {
  if (typeof window === "undefined") return emptyUsage();
  const today = todayKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyUsage();
    const parsed = JSON.parse(raw) as Partial<AiUsageStats>;
    const isToday = parsed.todayDate === today;
    return {
      voiceParses: num(parsed.voiceParses),
      whatsappDrafts: num(parsed.whatsappDrafts),
      assistantQueries: num(parsed.assistantQueries),
      promptTokens: num(parsed.promptTokens),
      outputTokens: num(parsed.outputTokens),
      totalTokens: num(parsed.totalTokens),
      todayDate: today,
      todayCalls: isToday ? num(parsed.todayCalls) : 0,
      todayTokens: isToday ? num(parsed.todayTokens) : 0,
      limitHitCount: num(parsed.limitHitCount),
      lastLimitErrorAt: typeof parsed.lastLimitErrorAt === "string" ? parsed.lastLimitErrorAt : null,
      lastUsedAt: typeof parsed.lastUsedAt === "string" ? parsed.lastUsedAt : null,
    };
  } catch {
    return emptyUsage();
  }
}

function saveUsage(next: AiUsageStats) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("bakehub:ai-usage-updated"));
  } catch {
    // Ignore storage quota errors in restricted modes.
  }
}

export function recordAiUsage(kind: AiUsageKind, tokens?: GeminiTokenUsage): AiUsageStats {
  const current = getAiUsage();
  const promptAdd = num(tokens?.promptTokens);
  const outputAdd = num(tokens?.outputTokens);
  const totalAdd = num(tokens?.totalTokens) || promptAdd + outputAdd;

  const next: AiUsageStats = {
    ...current,
    [kind]: current[kind] + 1,
    promptTokens: current.promptTokens + promptAdd,
    outputTokens: current.outputTokens + outputAdd,
    totalTokens: current.totalTokens + totalAdd,
    todayDate: todayKey(),
    todayCalls: current.todayCalls + 1,
    todayTokens: current.todayTokens + totalAdd,
    lastUsedAt: new Date().toISOString(),
  };
  saveUsage(next);
  return next;
}

export function recordAiLimitHit(): AiUsageStats {
  const current = getAiUsage();
  const next: AiUsageStats = {
    ...current,
    limitHitCount: current.limitHitCount + 1,
    lastLimitErrorAt: new Date().toISOString(),
  };
  saveUsage(next);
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
  return emptyUsage();
}
