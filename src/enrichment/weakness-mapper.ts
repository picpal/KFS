import type { ParsedWeaknessContent } from "./section-parser.js";
import type { MOIS49WeaknessIndex } from "../types/mois49.js";

export interface MappingResult {
  srId: string;
  confidence: number;
  matchedBy: "id" | "name" | "cwe" | "keyword";
  content: ParsedWeaknessContent;
}

/**
 * Map extracted content to MOIS-49 weakness IDs.
 * Uses multiple matching strategies for robustness.
 * Results only include contents that have a match.
 */
export function mapToWeaknesses(
  contents: ParsedWeaknessContent[],
  index: MOIS49WeaknessIndex[],
): MappingResult[] {
  const results: MappingResult[] = [];

  for (const content of contents) {
    const match = findBestMatch(content, index);
    if (match) {
      results.push(match);
    }
  }

  return results;
}

/**
 * Match a single content item to the best weakness.
 *
 * Matching priority:
 * 1. Exact SR ID match (confidence: 1.0)
 * 2. Name matching (confidence: 0.8)
 * 3. CWE ID matching from references (confidence: 0.7)
 * 4. Keyword matching from description (confidence: 0.5)
 *
 * Returns undefined if no match is found.
 */
export function findBestMatch(
  content: ParsedWeaknessContent,
  index: MOIS49WeaknessIndex[],
): MappingResult | undefined {
  if (index.length === 0) {
    return undefined;
  }

  // Strategy 1: Exact SR ID match
  if (content.id) {
    const idMatch = index.find((item) => item.id === content.id);
    if (idMatch) {
      return {
        srId: idMatch.id,
        confidence: 1.0,
        matchedBy: "id",
        content,
      };
    }
  }

  // Strategy 2: Name matching
  if (content.name) {
    const nameMatch = findByName(content.name, index);
    if (nameMatch) {
      return {
        srId: nameMatch.id,
        confidence: 0.8,
        matchedBy: "name",
        content,
      };
    }
  }

  // Strategy 3: CWE ID matching from references
  if (content.references && content.references.length > 0) {
    const cweMatch = findByCweId(content.references, index);
    if (cweMatch) {
      return {
        srId: cweMatch.id,
        confidence: 0.7,
        matchedBy: "cwe",
        content,
      };
    }
  }

  // Strategy 4: Keyword matching from description
  if (content.description) {
    const keywordMatch = findByKeyword(content.description, index);
    if (keywordMatch) {
      return {
        srId: keywordMatch.id,
        confidence: 0.5,
        matchedBy: "keyword",
        content,
      };
    }
  }

  return undefined;
}

/**
 * Find weakness by name matching.
 * Checks if the content name contains the index name or vice versa.
 */
function findByName(
  name: string,
  index: MOIS49WeaknessIndex[],
): MOIS49WeaknessIndex | undefined {
  const normalizedName = name.toLowerCase().trim();

  // Try exact match first
  const exactMatch = index.find(
    (item) => item.name.toLowerCase() === normalizedName,
  );
  if (exactMatch) return exactMatch;

  // Try contains match (content name contains index name)
  const containsMatch = index.find((item) =>
    normalizedName.includes(item.name.toLowerCase()),
  );
  if (containsMatch) return containsMatch;

  // Try reverse contains (index name contains content name)
  const reverseMatch = index.find((item) =>
    item.name.toLowerCase().includes(normalizedName),
  );
  if (reverseMatch) return reverseMatch;

  // Try English name match
  const englishMatch = index.find(
    (item) =>
      item.nameEn.toLowerCase() === normalizedName ||
      normalizedName.includes(item.nameEn.toLowerCase()) ||
      item.nameEn.toLowerCase().includes(normalizedName),
  );
  if (englishMatch) return englishMatch;

  return undefined;
}

/**
 * Find weakness by CWE ID matching from references.
 * Extracts CWE IDs from references and matches against index.
 */
function findByCweId(
  references: string[],
  index: MOIS49WeaknessIndex[],
): MOIS49WeaknessIndex | undefined {
  const cweIds = extractCweIds(references);

  if (cweIds.length === 0) return undefined;

  for (const cweId of cweIds) {
    const match = index.find((item) => item.cweIds.includes(cweId));
    if (match) return match;
  }

  return undefined;
}

/**
 * Extract CWE IDs from an array of reference strings.
 * Matches patterns like "CWE-89", "CWE-306", etc.
 */
function extractCweIds(references: string[]): string[] {
  const cwePattern = /CWE-\d+/g;
  const ids: string[] = [];

  for (const ref of references) {
    const matches = ref.matchAll(cwePattern);
    for (const match of matches) {
      if (!ids.includes(match[0])) {
        ids.push(match[0]);
      }
    }
  }

  return ids;
}

/**
 * Find weakness by keyword matching from description text.
 * Computes a simple keyword overlap score with index description summaries.
 */
function findByKeyword(
  description: string,
  index: MOIS49WeaknessIndex[],
): MOIS49WeaknessIndex | undefined {
  const descKeywords = extractKeywords(description);

  if (descKeywords.length === 0) return undefined;

  let bestMatch: MOIS49WeaknessIndex | undefined;
  let bestScore = 0;

  for (const item of index) {
    const itemKeywords = extractKeywords(
      `${item.name} ${item.descriptionSummary}`,
    );
    const overlap = countOverlap(descKeywords, itemKeywords);

    if (overlap > bestScore) {
      bestScore = overlap;
      bestMatch = item;
    }
  }

  // Require at least 2 keyword overlaps for a match
  if (bestScore >= 2 && bestMatch) {
    return bestMatch;
  }

  return undefined;
}

/**
 * Extract meaningful keywords from text.
 * Filters out common Korean particles and short words.
 */
function extractKeywords(text: string): string[] {
  // Split by whitespace and punctuation
  const words = text
    .toLowerCase()
    .split(/[\s,.\-()（）\[\]{}:;!?'"]+/)
    .filter((w) => w.length >= 2);

  // Remove common Korean particles/postpositions
  const stopWords = new Set([
    "의",
    "가",
    "이",
    "은",
    "는",
    "을",
    "를",
    "에",
    "에서",
    "로",
    "으로",
    "와",
    "과",
    "도",
    "만",
    "등",
    "및",
    "또는",
    "대한",
    "통해",
    "위해",
    "있는",
    "없는",
    "하는",
    "되는",
    "수행",
    "사용",
    "경우",
    "보안약점",
  ]);

  return words.filter((w) => !stopWords.has(w));
}

/**
 * Count the number of overlapping keywords between two arrays.
 */
function countOverlap(a: string[], b: string[]): number {
  const setB = new Set(b);
  let count = 0;

  for (const word of a) {
    if (setB.has(word)) {
      count++;
    }
  }

  return count;
}
