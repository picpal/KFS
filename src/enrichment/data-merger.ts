import fs from "node:fs";
import path from "node:path";
import { logger } from "../utils/logger.js";
import type { MOIS49Weakness } from "../types/mois49.js";
import type { ParsedWeaknessContent } from "./section-parser.js";
import type { ScrapedWeaknessContent } from "./web-scraper.js";

export interface MergeReport {
  totalProcessed: number;
  updated: number;
  skipped: number;
  errors: Array<{ id: string; error: string }>;
}

/** Union type for content that can be merged */
type MergeableContent = ParsedWeaknessContent | ScrapedWeaknessContent;

/**
 * Merge parsed/scraped content into an existing weakness JSON file.
 * Only updates fields that are currently missing or less detailed.
 * Returns true if the file was updated, false if skipped.
 */
export function mergeIntoWeaknessFile(
  srId: string,
  content: MergeableContent,
  source: string,
  dataDir = "data/mois-49",
): boolean {
  const filePath = path.join(dataDir, "weaknesses", `${srId}.json`);

  if (!fs.existsSync(filePath)) {
    logger.warn(`Weakness file not found: ${filePath}`);
    return false;
  }

  const existing: MOIS49Weakness = JSON.parse(
    fs.readFileSync(filePath, "utf-8"),
  );
  let updated = false;

  // Merge securityThreat if not present
  if (!existing.securityThreat && hasSecurityThreat(content)) {
    existing.securityThreat = content.securityThreat;
    updated = true;
  }

  // Merge diagnosisCriteria: upgrade from string to array (more detailed)
  if (
    content.diagnosisCriteria &&
    Array.isArray(content.diagnosisCriteria) &&
    content.diagnosisCriteria.length > 0 &&
    typeof existing.diagnosisCriteria === "string"
  ) {
    existing.diagnosisCriteria = content.diagnosisCriteria;
    updated = true;
  }

  // Merge remediation: upgrade from string to array (more detailed)
  if (
    content.remediation &&
    Array.isArray(content.remediation) &&
    content.remediation.length > 0 &&
    typeof existing.remediation === "string"
  ) {
    existing.remediation = content.remediation;
    updated = true;
  }

  // Merge code examples (add new languages, don't replace existing)
  if (content.codeExamples && content.codeExamples.length > 0) {
    const existingLangs = new Set([
      ...existing.codeExamples.vulnerable.map((e) =>
        e.language.toLowerCase(),
      ),
      ...existing.codeExamples.secure.map((e) =>
        e.language.toLowerCase(),
      ),
    ]);

    for (const example of content.codeExamples) {
      if (!existingLangs.has(example.language.toLowerCase())) {
        if (example.isVulnerable) {
          existing.codeExamples.vulnerable.push({
            language: example.language,
            code: example.code,
            explanation: example.explanation ?? "",
          });
        } else {
          existing.codeExamples.secure.push({
            language: example.language,
            code: example.code,
            explanation: example.explanation ?? "",
          });
        }
        existingLangs.add(example.language.toLowerCase());
        updated = true;
      }
    }
  }

  // Add enrichment metadata and write file if updated
  if (updated) {
    existing._enrichment = {
      source,
      extractedAt: new Date().toISOString(),
      confidence: source === "pdf" ? 0.9 : 0.7,
    };

    fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), "utf-8");
    logger.info(`Updated weakness file: ${srId}`);
  }

  return updated;
}

/**
 * Merge multiple parsed contents into weakness files.
 */
export function mergeAll(
  contents: Array<{
    srId: string;
    content: MergeableContent;
  }>,
  source: string,
  dataDir = "data/mois-49",
): MergeReport {
  const report: MergeReport = {
    totalProcessed: contents.length,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (const { srId, content } of contents) {
    try {
      const wasUpdated = mergeIntoWeaknessFile(srId, content, source, dataDir);
      if (wasUpdated) {
        report.updated++;
      } else {
        report.skipped++;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      report.errors.push({ id: srId, error: message });
    }
  }

  logger.info(
    `Merge complete: ${report.updated} updated, ${report.skipped} skipped, ${report.errors.length} errors`,
  );
  return report;
}

/**
 * Type guard to check if content has securityThreat field.
 */
function hasSecurityThreat(
  content: MergeableContent,
): content is MergeableContent & { securityThreat: string } {
  return (
    "securityThreat" in content &&
    typeof content.securityThreat === "string" &&
    content.securityThreat.length > 0
  );
}
