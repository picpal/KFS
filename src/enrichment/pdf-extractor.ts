import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";
import { logger } from "../utils/logger.js";

export interface PageText {
  pageNumber: number;
  text: string;
}

export interface PdfExtractionResult {
  totalPages: number;
  pages: PageText[];
  metadata?: {
    title?: string;
    author?: string;
  };
}

export interface Section {
  title: string;
  pageStart: number;
  pageEnd: number;
  content: string;
}

/** Pattern to match MOIS-49 SR weakness IDs like SR1-01, SR2-16, etc. */
const SR_ID_PATTERN = /SR[1-7]-\d{2}/;

/** Global pattern to find all SR ID section headers in text. */
const SR_SECTION_HEADER_PATTERN = /SR[1-7]-\d{2}\.\s*.+/g;

/**
 * Extract text from a PDF file (by file path).
 */
export async function extractPdfFromFile(
  filePath: string,
): Promise<PdfExtractionResult> {
  logger.info(`Extracting text from PDF file: ${filePath}`);

  const buffer = await readFile(filePath);
  const data = new Uint8Array(buffer);

  return extractPdfFromData(data);
}

/**
 * Extract text from a PDF URL.
 */
export async function extractPdfFromUrl(
  url: string,
): Promise<PdfExtractionResult> {
  logger.info(`Extracting text from PDF URL: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch PDF from URL: ${url} (status: ${response.status})`,
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  const data = new Uint8Array(arrayBuffer);

  return extractPdfFromData(data);
}

/**
 * Internal: extract text from PDF binary data.
 */
async function extractPdfFromData(
  data: Uint8Array,
): Promise<PdfExtractionResult> {
  const pdf = await getDocumentProxy(data);
  const totalPages = pdf.numPages;
  const pages: PageText[] = [];

  for (let i = 1; i <= totalPages; i++) {
    const { text } = await extractText(pdf, { mergePages: false });
    // extractText with mergePages: false returns array of page texts
    // But we need to handle it page by page
    if (Array.isArray(text)) {
      for (let j = 0; j < text.length; j++) {
        pages.push({ pageNumber: j + 1, text: text[j] });
      }
    }
    break; // only one call needed when mergePages is false
  }

  // Fill in any missing pages
  if (pages.length === 0) {
    const { text } = await extractText(pdf, { mergePages: true });
    pages.push({ pageNumber: 1, text: typeof text === "string" ? text : "" });
  }

  const metadata: PdfExtractionResult["metadata"] = {};
  try {
    const info = await pdf.getMetadata();
    const pdfInfo = info?.info as Record<string, unknown> | undefined;
    if (pdfInfo) {
      if (typeof pdfInfo["Title"] === "string") {
        metadata.title = pdfInfo["Title"];
      }
      if (typeof pdfInfo["Author"] === "string") {
        metadata.author = pdfInfo["Author"];
      }
    }
  } catch {
    logger.debug("Could not extract PDF metadata");
  }

  logger.info(`Extracted ${pages.length} pages from PDF`);

  return {
    totalPages,
    pages,
    metadata:
      metadata.title || metadata.author ? metadata : undefined,
  };
}

/**
 * Detect section boundaries in extracted text.
 *
 * Sections in Korean security guides typically start with patterns like:
 * - "SR1-01. SQL 삽입" (weakness ID)
 *
 * Each section spans from one SR ID header to the next.
 */
export function detectSections(pages: PageText[]): Section[] {
  if (pages.length === 0) {
    return [];
  }

  // Collect all SR ID occurrences with their positions
  const sectionStarts: {
    srId: string;
    title: string;
    pageNumber: number;
    charOffset: number;
    pageIndex: number;
  }[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const matches = page.text.matchAll(SR_SECTION_HEADER_PATTERN);

    for (const match of matches) {
      const srMatch = match[0].match(SR_ID_PATTERN);
      if (srMatch) {
        // Extract the full title line (up to newline)
        const titleLine = match[0].split("\n")[0].trim();
        sectionStarts.push({
          srId: srMatch[0],
          title: titleLine,
          pageNumber: page.pageNumber,
          charOffset: match.index ?? 0,
          pageIndex: i,
        });
      }
    }
  }

  if (sectionStarts.length === 0) {
    return [];
  }

  // Build sections from consecutive SR IDs
  const sections: Section[] = [];

  for (let i = 0; i < sectionStarts.length; i++) {
    const start = sectionStarts[i];
    const next = sectionStarts[i + 1];

    const pageStart = start.pageNumber;
    let pageEnd: number;
    let content: string;

    if (next) {
      // End page is the page before the next section starts,
      // or the same page if they share a page
      if (next.pageIndex === start.pageIndex) {
        // Same page: split text at the next section's offset
        pageEnd = start.pageNumber;
        const pageText = pages[start.pageIndex].text;
        content = pageText.substring(start.charOffset, next.charOffset).trim();
      } else {
        // Different pages: collect all text from start page to the page before next
        pageEnd = pages[next.pageIndex - 1]?.pageNumber ?? next.pageNumber;

        // If the next section starts on a different page, the end is page before that
        // unless the next section is on the very start of a page
        if (next.charOffset > 0) {
          pageEnd = next.pageNumber;
        }

        const textParts: string[] = [];

        // First page: from offset to end
        textParts.push(
          pages[start.pageIndex].text.substring(start.charOffset),
        );

        // Middle pages: full text
        for (let j = start.pageIndex + 1; j < next.pageIndex; j++) {
          textParts.push(pages[j].text);
        }

        // Last page: from start to next section offset (if on same ending page)
        if (next.pageIndex > start.pageIndex) {
          if (next.charOffset > 0) {
            textParts.push(
              pages[next.pageIndex].text.substring(0, next.charOffset),
            );
          }
          // If charOffset is 0, the whole last page belongs to next section
          pageEnd = next.charOffset > 0
            ? next.pageNumber
            : pages[next.pageIndex - 1].pageNumber;
        }

        content = textParts.join("\n").trim();
      }
    } else {
      // Last section: goes to the end of all pages
      pageEnd = pages[pages.length - 1].pageNumber;

      const textParts: string[] = [];

      // First page: from offset to end
      textParts.push(
        pages[start.pageIndex].text.substring(start.charOffset),
      );

      // Remaining pages: full text
      for (let j = start.pageIndex + 1; j < pages.length; j++) {
        textParts.push(pages[j].text);
      }

      content = textParts.join("\n").trim();
    }

    sections.push({
      title: start.title,
      pageStart,
      pageEnd,
      content,
    });
  }

  return sections;
}
