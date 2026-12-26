import type { MenuItem, MenuVariant, ParsedOrderItem } from "./types";

export type ItemMatchConfidence = "exact" | "fuzzy" | "none";

export interface ParsedItemMatch {
  menuItem: MenuItem | null;
  variant: MenuVariant | null;
  confidence: ItemMatchConfidence;
}

const SMALL_WORDS = new Set(["the", "a", "an", "of", "and", "with", "for", "in", "to"]);

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function wordList(normalized: string) {
  return normalized.split(/\s+/).filter((word) => word.length > 0 && !SMALL_WORDS.has(word));
}

function nameTokens(value: string) {
  return wordList(normalize(value)).filter((word) => !/^\d+$/.test(word));
}

function numbersIn(value: string) {
  return (value.match(/\d+/g) ?? []).map((chunk) => String(Number(chunk)));
}

function tokensOverlap(left: string, right: string) {
  if (left === right) return true;
  if (left.length >= 4 && right.length >= 4) return left.startsWith(right) || right.startsWith(left);
  return false;
}

/** How well a chat phrase like "box of 8" or "1 kg" matches a menu variant label. */
export function scoreVariant(requested: string, variant: MenuVariant) {
  const phrase = normalize(requested);
  const label = normalize(variant.label);
  if (!phrase || !label) return 0;

  if (phrase === label || phrase.replace(/\s+/g, "") === label.replace(/\s+/g, "")) return 1.4;

  const phraseNumbers = numbersIn(phrase);
  const labelNumbers = numbersIn(label);
  let numberBonus = 0;
  if (phraseNumbers.length > 0 && labelNumbers.length > 0) {
    const shared = phraseNumbers.some((num) => labelNumbers.includes(num));
    // An explicit, conflicting number (e.g. "box of 6" vs "Box of 8") must not match.
    if (!shared) return 0;
    numberBonus = 0.45;
  }

  const left = wordList(phrase);
  const right = wordList(label);
  const overlap = left.filter((word) => right.some((candidate) => tokensOverlap(word, candidate))).length;
  if (left.length === 0) return 0;
  return overlap / left.length + numberBonus;
}

export function scoreMenuItemName(query: string, name: string) {
  const phrase = normalize(query);
  const label = normalize(name);
  if (!phrase || !label) return 0;
  if (phrase === label) return 1.2;
  if (label.includes(phrase) || phrase.includes(label)) return 1.0;

  const left = nameTokens(query);
  const right = nameTokens(name);
  if (left.length === 0 || right.length === 0) return 0;

  const matchedRight = new Set<number>();
  let matchedLeft = 0;
  left.forEach((word) => {
    const index = right.findIndex((candidate) => tokensOverlap(word, candidate));
    if (index >= 0) {
      matchedLeft += 1;
      matchedRight.add(index);
    }
  });

  const coverage = matchedLeft / left.length;
  const relevance = matchedRight.size / right.length;
  return coverage * 0.68 + relevance * 0.32 * Math.min(1, coverage * 2.5);
}

/**
 * Fuzzy-matches an OCR-extracted item to the current menu. Never mutates data:
 * the result only pre-fills the editable order form.
 */
export function matchParsedItemToMenu(item: ParsedOrderItem, menu: MenuItem[]): ParsedItemMatch {
  const candidates = menu.filter((entry) => !entry.is_archived);
  const pool = candidates.length > 0 ? candidates : menu;
  if (pool.length === 0) return { menuItem: null, variant: null, confidence: "none" };

  let best: { menuItem: MenuItem; score: number } | null = null;
  pool.forEach((menuItem) => {
    const raw = scoreMenuItemName(item.item_name, menuItem.name);
    // Gently prefer things the shop can actually bake today.
    const availabilityBias = menuItem.is_available ? 0.04 : 0;
    const score = raw + (raw > 0.35 ? availabilityBias : 0);
    if (!best || score > best.score) best = { menuItem, score };
  });

  if (!best || (best as { score: number }).score < 0.52) {
    return { menuItem: null, variant: null, confidence: "none" };
  }

  const matched: { menuItem: MenuItem; score: number } = best;
  const variants = matched.menuItem.variants.length > 0
    ? matched.menuItem.variants
    : [
        {
          label: matched.menuItem.variant_label,
          selling_price: matched.menuItem.selling_price,
          base_estimated_cost: matched.menuItem.base_estimated_cost ?? 0,
        },
      ];

  let bestVariant: { variant: MenuVariant; score: number } | null = null;
  variants.forEach((variant) => {
    const score = scoreVariant(item.quantity_or_weight, variant);
    if (score > 0 && (!bestVariant || score > bestVariant.score)) bestVariant = { variant, score };
  });

  const picked = bestVariant as { variant: MenuVariant; score: number } | null;
  const variant = picked ? picked.variant : variants[0];
  const normalizedPhrase = normalize(item.quantity_or_weight);
  const normalizedLabel = normalize(variant.label);
  const confidence: ItemMatchConfidence =
    normalizedPhrase === normalizedLabel || normalizedPhrase.replace(/\s+/g, "") === normalizedLabel.replace(/\s+/g, "")
      ? "exact"
      : matched.score >= 0.8 && picked
        ? "fuzzy"
        : "fuzzy";

  return { menuItem: matched.menuItem, variant, confidence };
}
