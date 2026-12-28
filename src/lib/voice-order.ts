import { matchParsedItemToMenu } from "./ocr-match";
import type { MenuItem, ParsedOrder, ParsedOrderItem } from "./types";

const WORD_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  ek: 1,
  two: 2,
  couple: 2,
  do: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const LEAD_PATTERN =
  /\b(maybe|might|probable|probably|lead|enquiry|inquiry|enquiring|asking|asked|interested|tentative|possibly|check(?:ing)?|not sure|will confirm|let me know|word of mouth|thinking of|could be)\b/i;

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatYmd(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function extractPhone(text: string): string | null {
  const match = text.match(/(?:\+?91[\s-]?)?([6-9](?:[\s-]?\d){9})\b/);
  if (!match) return null;
  const digits = match[1].replace(/\D/g, "");
  return digits.length === 10 ? digits : null;
}

function extractQuotedPrice(text: string): number | null {
  const currencyMatch = text.match(/(?:₹|rs\.?|inr|rupees?)\s*([0-9][0-9,]{1,6})/i);
  if (currencyMatch) {
    const val = Number(currencyMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) return val;
  }
  const trailingRupees = text.match(/\b([0-9][0-9,]{1,6})\s*(?:rs\.?|rupees?|inr|bucks)\b/i);
  if (trailingRupees) {
    const val = Number(trailingRupees[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) return val;
  }
  const totalMatch = text.match(/\b(?:total|price|quoted|quote|bill|amount)\s*(?:is|of|:)?\s*₹?\s*([0-9][0-9,]{1,6})\b/i);
  if (totalMatch) {
    const val = Number(totalMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) return val;
  }
  const forAmountMatch = text.match(/\bfor\s+₹?\s*([1-9][0-9,]{1,6})\b(?!\s*(?:g|gm|gms|gram|grams|kg|kgs|ml|am|pm|box|boxes|pcs?|pieces?))/i);
  if (forAmountMatch) {
    const val = Number(forAmountMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val >= 50) return val;
  }
  return null;
}

function extractDate(text: string, now: Date): string | null {
  const lower = text.toLowerCase();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);

  if (/\bday after tomorrow\b/.test(lower)) {
    base.setDate(base.getDate() + 2);
    return formatYmd(base);
  }
  if (/\btomorrow\b|\btmrw\b|\btmr\b/.test(lower)) {
    base.setDate(base.getDate() + 1);
    return formatYmd(base);
  }
  if (/\btoday\b|\btonight\b|\bthis evening\b|\bthis afternoon\b/.test(lower)) {
    return formatYmd(base);
  }
  if (/\bthis weekend\b|\bweekend\b/.test(lower)) {
    const day = base.getDay();
    const daysUntilSat = (6 - day + 7) % 7 || 7;
    base.setDate(base.getDate() + daysUntilSat);
    return formatYmd(base);
  }

  for (let i = 0; i < WEEKDAYS.length; i += 1) {
    const dayName = WEEKDAYS[i];
    if (new RegExp(`\\b(?:this |next |on )?${dayName}\\b`).test(lower)) {
      let diff = (i - base.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      base.setDate(base.getDate() + diff);
      return formatYmd(base);
    }
  }

  // e.g. "29 Dec" / "Dec 29" / "3rd Jan"
  const monthNames = Object.keys(MONTHS).join("|");
  const dayFirst = lower.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${monthNames})\\b`));
  if (dayFirst) {
    const day = Number(dayFirst[1]);
    const month = MONTHS[dayFirst[2]];
    const candidate = new Date(now.getFullYear(), month, day, 12, 0, 0, 0);
    if (candidate < base) candidate.setFullYear(candidate.getFullYear() + 1);
    return formatYmd(candidate);
  }
  const monthFirst = lower.match(new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  if (monthFirst) {
    const month = MONTHS[monthFirst[1]];
    const day = Number(monthFirst[2]);
    const candidate = new Date(now.getFullYear(), month, day, 12, 0, 0, 0);
    if (candidate < base) candidate.setFullYear(candidate.getFullYear() + 1);
    return formatYmd(candidate);
  }

  return null;
}

function extractTime(text: string): string | null {
  const lower = text.toLowerCase();
  const match = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/);
  if (match) {
    let hour = Number(match[1]);
    const minute = Number(match[2] ?? "0");
    const period = match[3].replace(/\./g, "");
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      if (period === "pm" && hour !== 12) hour += 12;
      if (period === "am" && hour === 12) hour = 0;
      return `${pad2(hour)}:${pad2(minute)}`;
    }
  }
  const at24 = lower.match(/\bat\s+(\d{1,2}):(\d{2})\b/);
  if (at24) {
    const hour = Number(at24[1]);
    const minute = Number(at24[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return `${pad2(hour)}:${pad2(minute)}`;
    }
  }
  if (/\bmorning\b/.test(lower)) return "10:00";
  if (/\bafternoon\b|\blunch\b/.test(lower)) return "14:00";
  if (/\bevening\b|\btea time\b/.test(lower)) return "17:00";
  if (/\bnight\b|\bdinner\b/.test(lower)) return "19:00";
  return null;
}

const NON_NAME_WORDS = new Set([
  "me",
  "us",
  "today",
  "tomorrow",
  "tonight",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "pickup",
  "delivery",
  "home",
  "office",
  "gift",
  "birthday",
  "order",
  "lead",
  "evening",
  "morning",
  "afternoon",
  "night",
  "a",
  "an",
  "the",
  "this",
  "that",
  "my",
  "egg",
  "eggless",
  "one",
  "two",
  "three",
  "four",
  "five",
  "box",
  "boxes",
]);

function titleCaseName(raw: string) {
  return raw
    .trim()
    .split(/\s+/)
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part))
    .join(" ");
}

function extractCustomerName(text: string): string | null {
  const patterns = [
    /\b(?:order|lead|enquiry|inquiry)\s+(?:for|from)\s+([\p{L}\p{M}]+(?:'s\s+[\p{L}\p{M}]+|\s+[\p{L}\p{M}]+)?)/iu,
    /\b(?:customer|name(?:\s+is)?)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)/iu,
    /\b(?:for|from)\s+([\p{L}\p{M}]+(?:'s\s+(?:wife|husband|friend|sister|brother|mom|mother|dad|father|colleague|boss))?(?:\s+[\p{L}\p{M}]+)?)/iu,
    /^([\p{L}\p{M}]+(?:'s\s+(?:wife|husband|friend|sister|brother|mom|mother|dad|father|colleague|boss))?(?:\s+[\p{L}\p{M}]+)?)\s+(?:wants?|wanted|ordered?|needs?|might|may|asked|is asking|called|messaged|texted)\b/iu,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (!match) continue;
    const cleaned = match[1]
      .replace(/\s+(?:wants?|ordered?|needs?|might|may|for|from|on|at|by|with|tomorrow|today|next|this|and|maybe|who|called|is|was|a|an|the).*$/iu, "")
      .trim();
    if (!cleaned) continue;
    const firstWord = cleaned.toLowerCase().replace(/'s$/, "").split(/\s+/)[0];
    if (firstWord.length < 2 || NON_NAME_WORDS.has(firstWord)) continue;
    // Keep possessive lead descriptions like "Suresh's friend"
    if (cleaned.includes("'s")) return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    return /^[a-z]/i.test(cleaned) ? titleCaseName(cleaned) : cleaned;
  }
  return null;
}

function parseQuantity(segment: string): { qty: number; cleaned: string } {
  const lower = segment.toLowerCase().trim();
  const digitMatch = lower.match(/\b(\d{1,2})\s*(?:x|×|boxes?|box|packs?|pack|pcs?|pieces?|trays?)?\b/);
  if (digitMatch) {
    const val = Number(digitMatch[1]);
    // Ignore weights like 500 g or times like 5 pm
    const after = lower.slice((digitMatch.index ?? 0) + digitMatch[0].length);
    if (!/^\s*(?:g|gm|gms|gram|grams|kg|kgs|ml|am|pm|₹|rs|rupees)\b/.test(after) && val >= 1 && val <= 50) {
      return {
        qty: val,
        cleaned: lower.replace(digitMatch[0], " ").replace(/\s+/g, " ").trim(),
      };
    }
  }

  for (const [word, value] of Object.entries(WORD_NUMBERS)) {
    const regex = new RegExp(`^${word}\\b|\\b${word}\\s+(?=box|boxes|egg|eggless|fudg|cakey|blondie|brownie|cake|pack|kg|half)`);
    if (regex.test(lower)) {
      return {
        qty: value,
        cleaned: lower.replace(regex, " ").replace(/\s+/g, " ").trim(),
      };
    }
  }
  return { qty: 1, cleaned: lower };
}

function extractWeight(segment: string): string {
  const match = segment.match(/\b(half\s*kg|1\s*\/\s*2\s*kg|\d+(?:\.\d+)?\s*(?:kg|g|gm|gms|grams)|box of \d+)\b/i);
  if (!match) return "";
  return match[1].replace(/half\s*kg/i, "500 g").replace(/1\s*\/\s*2\s*kg/i, "500 g").trim();
}

function extractItems(text: string, menu: MenuItem[]): ParsedOrderItem[] {
  const activeMenu = menu.filter((item) => !item.is_archived);
  const pool = activeMenu.length > 0 ? activeMenu : menu;
  const results: ParsedOrderItem[] = [];
  const seen = new Set<string>();

  // Split into natural clauses around conjunctions and punctuation
  const rawClauses = text
    .split(/(?:,|\.|;|\n|\band\b|\bplus\b|\balso\b|\bwith\b)/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3);

  for (const clause of rawClauses) {
    // Strip leading "wants / needs / ordered / for X" framing so item tokens stay focused
    const focused = clause
      .replace(/^.*?\b(?:wants?|wanted|needs?|ordered?|ordering|like|asked for|asking for|interested in|might want|maybe)\s+/i, "")
      .replace(/\b(?:tomorrow|today|tonight|day after tomorrow|this weekend|next \w+|on \w+day|by \d{1,2}(?::\d{2})?\s*(?:am|pm)?|at \d{1,2}(?::\d{2})?\s*(?:am|pm)?).*$/i, "")
      .replace(/\b(?:total|price|quoted|less sugar|no nuts|extra|deliver(?:y)?|pickup|pick up|call|phone|number)\b.*$/i, "")
      .replace(/\bfor\s+(?:₹|rs\.?|inr|\d{2,6})\b.*$/i, "")
      .trim();

    if (focused.length < 3) continue;

    // Handle shorthand phrases directly against menu
    const { qty, cleaned } = parseQuantity(focused);
    const weight = extractWeight(focused);

    // Strip noise words to test menu matching cleanly
    const itemProbe = cleaned
      .replace(/\b(?:boxes?|packs?|pieces?|pcs?|of|please|pls|maybe|might|just|want|order|confirm|would|could)\b/g, " ")
      .replace(/\b(?:\d+(?:\.\d+)?\s*(?:kg|g|gm|gms|grams))\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (itemProbe.length < 3) continue;

    // Prefer explicit egg vs eggless distinction when both exist on the menu
    const mentionsEggless = /\begg\s*-?\s*less\b|\begg\s*free\b|\bno egg\b/i.test(itemProbe);
    const mentionsEgg = !mentionsEggless && /\begg\b/i.test(itemProbe);
    const scopedPool = mentionsEggless
      ? pool.filter((m) => /eggless|egg-free/i.test(m.name))
      : mentionsEgg
        ? pool.filter((m) => !/eggless|egg-free/i.test(m.name))
        : pool;

    const match = matchParsedItemToMenu(
      { item_name: itemProbe, quantity_or_weight: weight, quantity: qty },
      scopedPool.length > 0 ? scopedPool : pool,
    );

    if (match.menuItem && match.variant) {
      const key = `${match.menuItem.id}::${match.variant.label}`;
      if (seen.has(key)) {
        const existing = results.find((r) => r.item_name === match.menuItem!.name && r.quantity_or_weight === match.variant!.label);
        if (existing) existing.quantity = Math.min(100, existing.quantity + qty);
      } else {
        seen.add(key);
        results.push({
          item_name: match.menuItem.name,
          quantity_or_weight: match.variant.label,
          quantity: Math.max(1, Math.min(100, qty)),
          notes: null,
        });
      }
    }
  }

  return results.slice(0, 10);
}

function extractNotes(text: string): string | null {
  const hints: string[] = [];
  const patterns: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
    [/\b(less sugar|sugar\s*free|no sugar|low sugar)\b/i, (m) => m[1]],
    [/\b(no nuts?|nut\s*free|without nuts?|allergic to [^,.;]+)\b/i, (m) => m[1]],
    [/\b(biscoff|nutella|pista|pistachio|walnut|almond|hazelnut|oreo)\b/i, (m) => m[1]],
    [/\b(gift(?:ing)?(?:\s+wrap(?:ped)?)?|separate(?:ly)?(?:\s+pack(?:ed)?)?|pack separately)\b/i, (m) => m[1]],
    [/\b(write\s+['"]?[^,.;"']+['"]?)/i, (m) => m[1]],
    [/\b(deliver(?:y)?\s+to\s+[^,.;]+)/i, (m) => m[1]],
    [/\b(pickup|pick\s*up)\b/i, () => "Pickup"],
  ];

  for (const [regex, format] of patterns) {
    const match = text.match(regex);
    if (match) {
      const val = format(match).trim();
      if (val && !hints.some((h) => h.toLowerCase() === val.toLowerCase())) {
        hints.push(val.charAt(0).toUpperCase() + val.slice(1));
      }
    }
  }

  return hints.length > 0 ? hints.join(" · ") : null;
}

const MULTILINGUAL_REPLACEMENTS: Array<[RegExp, string]> = [
  // Telugu — dates & times
  [/ఎల్లుండి/g, "day after tomorrow"],
  [/రేపు/g, "tomorrow"],
  [/ఈ\s?రోజు|ఈరోజు|ఇవాళ/g, "today"],
  [/ఉదయం/g, "morning"],
  [/మధ్యాహ్నం/g, "afternoon"],
  [/సాయంత్రం/g, "evening"],
  [/రాత్రి/g, "night"],
  [/ఆదివారం/g, "sunday"],
  [/సోమవారం/g, "monday"],
  [/మంగళవారం/g, "tuesday"],
  [/బుధవారం/g, "wednesday"],
  [/గురువారం/g, "thursday"],
  [/శుక్రవారం/g, "friday"],
  [/శనివారం/g, "saturday"],
  // Telugu — numbers & quantities
  [/అర\s?కేజీ|హాఫ్\s?కేజీ|500\s?గ్రాములు/g, "500g"],
  [/ఒక\s?కేజీ|కేజీ|కిలో/g, "1kg"],
  [/(?<![\u0C00-\u0C7F])(?:ఒకటి|ఒక)(?![\u0C00-\u0C7F])/g, "1"],
  [/(?<![\u0C00-\u0C7F])రెండు(?![\u0C00-\u0C7F])/g, "2"],
  [/(?<![\u0C00-\u0C7F])మూడు(?![\u0C00-\u0C7F])/g, "3"],
  [/(?<![\u0C00-\u0C7F])నాలుగు(?![\u0C00-\u0C7F])/g, "4"],
  [/(?<![\u0C00-\u0C7F])ఐదు(?![\u0C00-\u0C7F])/g, "5"],
  [/(?<![\u0C00-\u0C7F])ఆరు(?![\u0C00-\u0C7F])/g, "6"],
  [/(?<![\u0C00-\u0C7F])ఏడు(?![\u0C00-\u0C7F])/g, "7"],
  [/(?<![\u0C00-\u0C7F])ఎనిమిది(?![\u0C00-\u0C7F])/g, "8"],
  [/(?<![\u0C00-\u0C7F])తొమ్మిది(?![\u0C00-\u0C7F])/g, "9"],
  [/(?<![\u0C00-\u0C7F])పది(?![\u0C00-\u0C7F])/g, "10"],
  // Telugu — bakery & order terms
  [/ఎగ్\s?లెస్|ఎగ్‌లెస్/g, "eggless"],
  [/ఎగ్\s?బేస్డ్|ఎగ్‌బేస్డ్/g, "egg-based"],
  [/బ్రౌనీలు|బ్రౌనీ/g, "brownie"],
  [/బ్లాండీలు|బ్లాండీ/g, "blondie"],
  [/ఫడ్జీ/g, "fudgy"],
  [/కేకీ/g, "cakey"],
  [/కేక్/g, "cake"],
  [/బాక్స్‌లు|బాక్సులు|బాక్స్|డబ్బా/g, "box"],
  [/రూపాయలు|రూపాయల|రూ\./g, "rupees"],
  [/ఫోన్|నంబర్/g, "phone"],
  [/తక్కువ\s?చక్కెర|షుగర్\s?లెస్|తక్కువ\s?షుగర్/g, "less sugar"],
  [/నట్స్\s?వద్దు|వితౌట్\s?నట్స్/g, "no nuts"],
  [/పికప్|తీసుకుంటా/g, "pickup"],
  [/బహుశా|అడిగారు|కన్ఫర్మ్\s?చేస్తా|తెలియజేస్తా|లీడ్|ఎన్క్వైరీ/g, "maybe lead"],
  [/ఆర్డర్/g, "order"],

  // Hindi — dates & times
  [/(?<![\u0900-\u097F])परसों(?![\u0900-\u097F])/g, "day after tomorrow"],
  [/(?<![\u0900-\u097F])कल(?![\u0900-\u097F])/g, "tomorrow"],
  [/(?<![\u0900-\u097F])आज(?![\u0900-\u097F])/g, "today"],
  [/सुबह/g, "morning"],
  [/दोपहर/g, "afternoon"],
  [/(?<![\u0900-\u097F])शाम(?![\u0900-\u097F])/g, "evening"],
  [/(?<![\u0900-\u097F])रात(?![\u0900-\u097F])/g, "night"],
  [/रविवार/g, "sunday"],
  [/सोमवार/g, "monday"],
  [/मंगलवार/g, "tuesday"],
  [/बुधवार/g, "wednesday"],
  [/गुरुवार|वीरवार/g, "thursday"],
  [/शुक्रवार/g, "friday"],
  [/शनिवार/g, "saturday"],
  // Hindi — numbers & quantities
  [/आधा\s?किलो|हाफ\s?केजी|500\s?ग्राम/g, "500g"],
  [/एक\s?किलो|किलो|केजी/g, "1kg"],
  [/(?<![\u0900-\u097F])एक(?![\u0900-\u097F])/g, "1"],
  [/(?<![\u0900-\u097F])दो(?![\u0900-\u097F])/g, "2"],
  [/(?<![\u0900-\u097F])तीन(?![\u0900-\u097F])/g, "3"],
  [/(?<![\u0900-\u097F])चार(?![\u0900-\u097F])/g, "4"],
  [/(?<![\u0900-\u097F])(?:पांच|पाँच)(?![\u0900-\u097F])/g, "5"],
  [/(?<![\u0900-\u097F])(?:छह|छः)(?![\u0900-\u097F])/g, "6"],
  [/(?<![\u0900-\u097F])सात(?![\u0900-\u097F])/g, "7"],
  [/(?<![\u0900-\u097F])आठ(?![\u0900-\u097F])/g, "8"],
  [/(?<![\u0900-\u097F])नौ(?![\u0900-\u097F])/g, "9"],
  [/(?<![\u0900-\u097F])दस(?![\u0900-\u097F])/g, "10"],
  // Hindi — bakery & order terms
  [/एग\s?लेस|एगलेस/g, "eggless"],
  [/एग\s?बेस्ड|एगबेस्ड/g, "egg-based"],
  [/ब्राउनीज़|ब्राउनी/g, "brownie"],
  [/ब्लॉन्डी/g, "blondie"],
  [/फजी/g, "fudgy"],
  [/केकी/g, "cakey"],
  [/केक/g, "cake"],
  [/बॉक्स|डिब्बा/g, "box"],
  [/रुपये|रुपए|रु\./g, "rupees"],
  [/फोन|नंबर/g, "phone"],
  [/कम\s?चीनी|कम\s?शुगर/g, "less sugar"],
  [/बिना\s?नट्स/g, "no nuts"],
  [/पिकअप/g, "pickup"],
  [/शायद|पूछा|कन्फर्म|लीड|इन्क्वायरी/g, "maybe lead"],
  [/ऑर्डर/g, "order"],
];

function normalizeMultilingualTranscript(raw: string): string {
  let text = raw;
  for (const [pattern, replacement] of MULTILINGUAL_REPLACEMENTS) {
    text = text.replace(pattern, ` ${replacement} `);
  }
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Deterministic client-side / fallback voice transcript parser.
 * Works completely offline with zero API keys — ideal for instant
 * push-to-talk demos and fast word-of-mouth lead capture.
 * Supports English, Telugu (te-IN), and Hindi (hi-IN).
 */
export function parseOrderFromTranscript(
  rawTranscript: string,
  menu: MenuItem[],
  now = new Date(),
): ParsedOrder {
  const transcript = rawTranscript.trim();
  const normalized = normalizeMultilingualTranscript(transcript);
  const isLead = LEAD_PATTERN.test(normalized);
  const customer_name = extractCustomerName(normalized);
  const phone = extractPhone(normalized);
  const items = extractItems(normalized, menu);
  const delivery_date = extractDate(normalized, now);
  const delivery_time = extractTime(normalized);
  const quoted_price = extractQuotedPrice(normalized);
  const extractedNotes = extractNotes(normalized);

  const noteParts: string[] = [];
  if (extractedNotes) noteParts.push(extractedNotes);
  // Preserve full spoken context when items couldn't be matched cleanly or it's a probable lead
  if (items.length === 0 && transcript.length > 0) {
    noteParts.push(transcript);
  } else if (isLead && !extractedNotes && transcript.length > 0) {
    noteParts.push(`“${transcript}”`);
  }

  const filledCount = [customer_name, items.length > 0, delivery_date, phone || isLead].filter(Boolean).length;
  const confidence: ParsedOrder["confidence"] =
    filledCount >= 4 ? "high" : filledCount >= 2 ? "medium" : "low";

  return {
    customer_name,
    phone,
    items,
    delivery_date,
    delivery_time,
    custom_notes: noteParts.length > 0 ? noteParts.join("\n").slice(0, 800) : null,
    quoted_price,
    confidence,
    is_lead: isLead,
    transcript,
  };
}

export const VOICE_EXAMPLES = {
  order:
    "Order for Meera Nair, 2 eggless fudgy brownies tomorrow at 5 pm, phone 98860 44521, less sugar",
  lead:
    "Word of mouth lead from Suresh's friend, might want an egg blondie this Saturday evening, will confirm",
} as const;
