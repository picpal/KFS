import type { Section } from "./pdf-extractor.js";

export interface ParsedWeaknessContent {
  id?: string;
  name?: string;
  description?: string;
  securityThreat?: string;
  diagnosisCriteria?: string[];
  codeExamples?: {
    language: string;
    code: string;
    isVulnerable: boolean;
    explanation?: string;
  }[];
  remediation?: string[];
  references?: string[];
}

/** Pattern to match MOIS-49 SR weakness IDs. */
const SR_ID_REGEX = /SR[1-7]-\d{2}/;

/**
 * Korean sub-section header patterns used in MOIS security guides.
 * These mark boundaries within a weakness section.
 */
const SUBSECTION_PATTERNS = [
  { key: "overview", pattern: /^가\.\s*(?:개요|설명)/m },
  { key: "threat", pattern: /^나\.\s*(?:보안위협|위협)/m },
  { key: "measures", pattern: /^다\.\s*(?:보안대책|대응방안)/m },
  { key: "codeExamples", pattern: /^라\.\s*(?:코드예제|예시|코드 예제)/m },
  { key: "diagnosis", pattern: /^마\.\s*(?:진단기준|점검항목)/m },
] as const;

/**
 * Language detection patterns. Order matters: more specific patterns first.
 */
const LANGUAGE_PATTERNS: { pattern: RegExp; language: string }[] = [
  { pattern: /C\/C\+\+/i, language: "c" },
  { pattern: /C\+\+/i, language: "cpp" },
  { pattern: /C#/i, language: "csharp" },
  { pattern: /\bJavaScript\b/i, language: "javascript" },
  { pattern: /\bTypeScript\b/i, language: "typescript" },
  { pattern: /\bPython\b/i, language: "python" },
  { pattern: /\bJava\b/i, language: "java" },
  { pattern: /\bKotlin\b/i, language: "kotlin" },
  { pattern: /\bSwift\b/i, language: "swift" },
  { pattern: /\bGo\b/i, language: "go" },
  { pattern: /\bRuby\b/i, language: "ruby" },
  { pattern: /\bPHP\b/i, language: "php" },
  { pattern: /(?<![A-Za-z/+])C(?![A-Za-z#+/+])/i, language: "c" },
];

/**
 * Patterns for vulnerable (bad) code examples.
 */
const VULNERABLE_PATTERNS = [
  /나쁜\s*예/,
  /취약/,
  /bad\s*example/i,
  /vulnerable/i,
  /안전하지\s*않은/,
];

/**
 * Patterns for secure (good) code examples.
 */
const SECURE_PATTERNS = [
  /좋은\s*예/,
  /안전/,
  /good\s*example/i,
  /secure/i,
];

/**
 * Extract SR ID from text content.
 */
export function extractSrId(text: string): string | undefined {
  const match = text.match(SR_ID_REGEX);
  return match ? match[0] : undefined;
}

/**
 * Detect programming language from code block context.
 * Returns lowercase language name.
 */
export function detectLanguage(context: string): string {
  for (const { pattern, language } of LANGUAGE_PATTERNS) {
    if (pattern.test(context)) {
      return language;
    }
  }
  return "unknown";
}

/**
 * Split numbered list text into individual items.
 *
 * Supports:
 * - "1) First item\n2) Second item" (Arabic numeral with paren)
 * - "①, ②, ③" (circled numbers)
 * - "가., 나., 다." (Korean letters)
 */
export function splitNumberedList(text: string): string[] {
  // Try Arabic numeral with paren: 1), 2), 3)
  const arabicPattern = /^\d+\)\s*/m;
  if (arabicPattern.test(text)) {
    return splitByPattern(text, /(?:^|\n)\d+\)\s*/);
  }

  // Try circled numbers: ①, ②, ③
  const circledPattern = /[①②③④⑤⑥⑦⑧⑨⑩]/;
  if (circledPattern.test(text)) {
    return splitByPattern(text, /(?:^|\n)[①②③④⑤⑥⑦⑧⑨⑩]\s*/);
  }

  // Try Korean letter numbering: 가., 나., 다.
  const koreanLetterPattern = /^[가나다라마바사아자차카타파하]\.\s*/m;
  if (koreanLetterPattern.test(text)) {
    return splitByPattern(text, /(?:^|\n)[가나다라마바사아자차카타파하]\.\s*/);
  }

  // No numbered pattern found — return as single item
  return [text];
}

/**
 * Internal: split text by a repeating delimiter pattern.
 */
function splitByPattern(text: string, pattern: RegExp): string[] {
  const parts = text.split(pattern).filter((part) => part.trim().length > 0);
  return parts.map((part) => part.trim());
}

/**
 * Parse a section of text into structured weakness content.
 */
export function parseWeaknessSection(section: Section): ParsedWeaknessContent {
  const content = section.content;
  const result: ParsedWeaknessContent = {};

  // Extract SR ID
  result.id = extractSrId(content);

  // Extract name from the first line (title line)
  result.name = extractWeaknessName(content);

  // Split content into sub-sections
  const subSections = splitSubSections(content);

  // Extract description from overview sub-section
  if (subSections.overview) {
    result.description = subSections.overview.trim();
  }

  // Extract security threat
  if (subSections.threat) {
    result.securityThreat = subSections.threat.trim();
  }

  // Extract diagnosis criteria
  if (subSections.diagnosis) {
    result.diagnosisCriteria = splitNumberedList(subSections.diagnosis.trim());
  }

  // Extract remediation steps
  if (subSections.measures) {
    result.remediation = splitNumberedList(subSections.measures.trim());
  }

  // Extract code examples
  result.codeExamples = subSections.codeExamples
    ? extractCodeExamples(subSections.codeExamples)
    : [];

  return result;
}

/**
 * Extract weakness name from the title line of content.
 * E.g., "SR1-01. SQL 삽입(SQL Injection)" -> "SQL 삽입(SQL Injection)"
 */
function extractWeaknessName(content: string): string | undefined {
  const firstLine = content.split("\n")[0].trim();

  // Try to extract name after "SR?-??. " pattern
  const match = firstLine.match(/SR[1-7]-\d{2}\.\s*(.+)/);
  if (match) {
    return match[1].trim();
  }

  // Fallback to the entire first line
  return firstLine || undefined;
}

/**
 * Split content into Korean sub-sections (가. 개요, 나. 보안위협, etc.)
 */
function splitSubSections(
  content: string,
): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};

  // Find all sub-section boundaries
  const boundaries: { key: string; index: number }[] = [];

  for (const { key, pattern } of SUBSECTION_PATTERNS) {
    const match = content.match(pattern);
    if (match?.index !== undefined) {
      boundaries.push({ key, index: match.index });
    }
  }

  // Sort by position in text
  boundaries.sort((a, b) => a.index - b.index);

  // Extract text between boundaries
  for (let i = 0; i < boundaries.length; i++) {
    const current = boundaries[i];
    const next = boundaries[i + 1];

    const startIndex = current.index;
    const endIndex = next ? next.index : content.length;

    // Get the raw text of this sub-section
    let sectionText = content.substring(startIndex, endIndex);

    // Remove the header line itself
    const headerEnd = sectionText.indexOf("\n");
    if (headerEnd !== -1) {
      sectionText = sectionText.substring(headerEnd + 1);
    }

    result[current.key] = sectionText.trim();
  }

  return result;
}

/**
 * Extract code examples from the "라. 코드예제" sub-section text.
 *
 * Code examples are typically delimited by "■" markers:
 * - "■ 나쁜 예 (Java)" -> vulnerable
 * - "■ 좋은 예 (Java)" -> secure
 */
function extractCodeExamples(
  text: string,
): ParsedWeaknessContent["codeExamples"] {
  const examples: NonNullable<ParsedWeaknessContent["codeExamples"]> = [];

  // Split by ■ marker
  const blocks = text.split(/■\s*/);

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    // First line is the header (e.g., "나쁜 예 (Java)")
    const firstNewline = trimmed.indexOf("\n");
    if (firstNewline === -1) continue; // No code content

    const headerLine = trimmed.substring(0, firstNewline).trim();
    const codeContent = trimmed.substring(firstNewline + 1).trim();

    if (!codeContent) continue;

    const language = detectLanguage(headerLine);
    const isVulnerable = isVulnerableExample(headerLine);

    examples.push({
      language,
      code: codeContent,
      isVulnerable,
    });
  }

  return examples;
}

/**
 * Determine if a code example header indicates a vulnerable example.
 */
function isVulnerableExample(header: string): boolean {
  for (const pattern of VULNERABLE_PATTERNS) {
    if (pattern.test(header)) {
      return true;
    }
  }

  // If no vulnerable pattern found, check for secure pattern
  for (const pattern of SECURE_PATTERNS) {
    if (pattern.test(header)) {
      return false;
    }
  }

  // Default to vulnerable if no clear indicator
  return true;
}
