import * as cheerio from "cheerio";
import { logger } from "../utils/logger.js";

export interface ScrapedWeaknessContent {
  srId?: string;
  title?: string;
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
  sourceUrl: string;
}

/**
 * Scrape weakness content from a URL.
 * Designed for KISA-style security guideline pages.
 */
export async function scrapeWeaknessPage(
  url: string,
): Promise<ScrapedWeaknessContent> {
  logger.info(`Scraping weakness content from: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${url} (status: ${response.status})`);
  }

  const html = await response.text();
  return parseWeaknessHtml(html, url);
}

/**
 * Parse weakness HTML content using cheerio.
 * Exported for testing with fixture HTML.
 */
export function parseWeaknessHtml(
  html: string,
  sourceUrl: string,
): ScrapedWeaknessContent {
  const $ = cheerio.load(html);
  const result: ScrapedWeaknessContent = { sourceUrl };

  // Extract SR ID from title or heading
  const titleText = $("h1, h2, h3, .title, .heading").first().text();
  const srMatch = titleText.match(/SR[1-7]-\d{2}/);
  if (srMatch) {
    result.srId = srMatch[0];
  }
  result.title = titleText.trim() || undefined;

  // Extract description from content area
  // Look for common Korean security doc patterns
  const contentArea = $(
    ".content, .article-body, article, main, .post-content",
  ).first();
  const contentText =
    contentArea.length > 0 ? contentArea.text() : $("body").text();

  // Try to extract structured sections
  result.description = extractSection(contentText, [
    "개요",
    "설명",
    "overview",
  ]);
  result.securityThreat = extractSection(contentText, [
    "보안위협",
    "위협",
    "threat",
  ]);

  const remediationText = extractSection(contentText, [
    "보안대책",
    "대응방안",
    "대책",
    "remediation",
  ]);
  if (remediationText) {
    result.remediation = splitItems(remediationText);
  }

  const diagnosisText = extractSection(contentText, [
    "진단기준",
    "점검항목",
    "diagnosis",
  ]);
  if (diagnosisText) {
    result.diagnosisCriteria = splitItems(diagnosisText);
  }

  // Extract code blocks
  result.codeExamples = extractCodeBlocks($);

  return result;
}

/**
 * Extract a section from text by heading keywords.
 * Searches for a line containing the keyword, then captures text
 * until the next heading-like line or end of text.
 */
function extractSection(
  text: string,
  keywords: string[],
): string | undefined {
  const lines = text.split("\n");

  for (const keyword of keywords) {
    const keywordLower = keyword.toLowerCase();

    for (let i = 0; i < lines.length; i++) {
      const lineLower = lines[i].toLowerCase().trim();

      // Check if this line contains the keyword as a heading
      if (
        lineLower.includes(keywordLower) &&
        isSectionHeading(lines[i].trim())
      ) {
        // Collect lines until next heading or end
        const sectionLines: string[] = [];
        for (let j = i + 1; j < lines.length; j++) {
          const nextLine = lines[j].trim();
          if (nextLine && isSectionHeading(nextLine)) {
            break;
          }
          if (nextLine) {
            sectionLines.push(nextLine);
          }
        }

        const result = sectionLines.join(" ").trim();
        if (result) {
          return result;
        }
      }
    }
  }

  return undefined;
}

/**
 * Check if a line looks like a section heading.
 * Korean security docs use patterns like "가. 개요", "나. 보안위협",
 * or numbered patterns like "1. 개요", or standalone heading words.
 */
function isSectionHeading(line: string): boolean {
  // Korean letter headings: 가., 나., 다., etc.
  if (/^[가나다라마바사아자차카타파하]\.\s/.test(line)) return true;

  // Numbered headings: 1., 2., 3., etc.
  if (/^\d+\.\s/.test(line)) return true;

  // Short lines with keywords (likely headings)
  if (line.length < 30) {
    const headingKeywords = [
      "개요",
      "설명",
      "보안위협",
      "위협",
      "보안대책",
      "대응방안",
      "대책",
      "진단기준",
      "점검항목",
      "코드예제",
      "예시",
      "참고",
      "overview",
      "threat",
      "remediation",
      "diagnosis",
    ];
    return headingKeywords.some((kw) =>
      line.toLowerCase().includes(kw.toLowerCase()),
    );
  }

  return false;
}

/**
 * Split items (numbered list or line-by-line).
 * Handles "1) ...\n2) ..." and "- ...\n- ..." patterns.
 */
function splitItems(text: string): string[] {
  // Try numbered list: 1), 2), 3)
  if (/\d+\)\s/.test(text)) {
    return text
      .split(/\d+\)\s*/)
      .filter((item) => item.trim().length > 0)
      .map((item) => item.trim());
  }

  // Try dash list: - item
  if (/^-\s/m.test(text)) {
    return text
      .split(/\n-\s*/)
      .filter((item) => item.trim().length > 0)
      .map((item) => item.replace(/^-\s*/, "").trim());
  }

  // Try bullet (middle dot): · item
  if (/·\s/.test(text)) {
    return text
      .split(/·\s*/)
      .filter((item) => item.trim().length > 0)
      .map((item) => item.trim());
  }

  // Fallback: split by newlines if multiple lines
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length > 1) {
    return lines;
  }

  // Single item
  return [text.trim()];
}

/**
 * Extract code blocks from cheerio-parsed HTML.
 * Looks for <pre>, <code>, and common code container classes.
 */
function extractCodeBlocks(
  $: cheerio.CheerioAPI,
): ScrapedWeaknessContent["codeExamples"] {
  const examples: NonNullable<ScrapedWeaknessContent["codeExamples"]> = [];

  // Find code blocks in <pre> or <code> elements
  $("pre, code, .code-block, .code-example").each((_index, element) => {
    const $el = $(element);
    const code = $el.text().trim();

    if (!code || code.length < 10) return;

    // Skip nested code elements (already captured by parent pre)
    if (
      element.tagName === "code" &&
      $el.parent().is("pre")
    ) {
      return;
    }

    // Try to detect language from class or surrounding context
    const langClass =
      $el.attr("class") || $el.parent().attr("class") || "";
    const language = detectLanguageFromClass(langClass);

    // Try to detect vulnerability status from surrounding context
    const contextText = getContextText($, $el);
    const isVulnerable = detectVulnerability(contextText);

    // Extract explanation from surrounding text
    const explanation = extractExplanation($, $el);

    examples.push({
      language,
      code,
      isVulnerable,
      explanation: explanation || undefined,
    });
  });

  return examples;
}

/**
 * Detect programming language from CSS class names.
 * Common patterns: "language-java", "lang-python", "java", etc.
 */
function detectLanguageFromClass(classStr: string): string {
  const classLower = classStr.toLowerCase();

  // Match "language-xxx" or "lang-xxx" patterns
  const langMatch = classLower.match(/(?:language|lang)-(\w+)/);
  if (langMatch) {
    return normalizeLanguage(langMatch[1]);
  }

  // Match standalone language class names
  const languages = [
    "java",
    "python",
    "javascript",
    "typescript",
    "csharp",
    "cpp",
    "go",
    "ruby",
    "php",
    "kotlin",
    "swift",
  ];
  for (const lang of languages) {
    if (classLower.includes(lang)) {
      return lang;
    }
  }

  return "unknown";
}

/**
 * Normalize language name to consistent format.
 */
function normalizeLanguage(lang: string): string {
  const mapping: Record<string, string> = {
    js: "javascript",
    ts: "typescript",
    py: "python",
    cs: "csharp",
    "c#": "csharp",
    "c++": "cpp",
    rb: "ruby",
    kt: "kotlin",
  };
  return mapping[lang.toLowerCase()] ?? lang.toLowerCase();
}

/**
 * Get surrounding context text for a code element.
 * Focuses on the immediately preceding sibling to avoid
 * mixing context from unrelated code blocks.
 */
function getContextText(
  $: cheerio.CheerioAPI,
  $el: ReturnType<cheerio.CheerioAPI>,
): string {
  // Use the immediately preceding sibling text as primary context
  const prev = $el.prev().text().trim();
  if (prev) {
    return prev;
  }

  // Fall back to the parent's direct text nodes (not nested elements)
  const parentClone = $el.parent().clone();
  parentClone.find("pre, code").remove();
  return parentClone.text().trim().substring(0, 200);
}

/**
 * Detect if a code example is vulnerable based on context.
 */
function detectVulnerability(context: string): boolean {
  const vulnerablePatterns = [
    /나쁜\s*예/,
    /취약/,
    /bad\s*example/i,
    /vulnerable/i,
    /안전하지\s*않은/,
    /insecure/i,
    /unsafe/i,
  ];

  const securePatterns = [
    /좋은\s*예/,
    /안전한/,
    /good\s*example/i,
    /secure/i,
    /safe/i,
  ];

  for (const pattern of vulnerablePatterns) {
    if (pattern.test(context)) return true;
  }

  for (const pattern of securePatterns) {
    if (pattern.test(context)) return false;
  }

  // Default to vulnerable if no clear indicator
  return true;
}

/**
 * Extract explanation text near a code block.
 */
function extractExplanation(
  $: cheerio.CheerioAPI,
  $el: ReturnType<cheerio.CheerioAPI>,
): string {
  // Look for explanation in the next sibling paragraph or div
  const next = $el.next("p, div, .explanation, .description");
  if (next.length > 0) {
    const text = next.text().trim();
    if (text.length > 10 && text.length < 500) {
      return text;
    }
  }

  return "";
}
