import fs from "fs";
import path from "path";
import { logger } from "../utils/logger.js";
import type { MOIS49Weakness, MOIS49WeaknessIndex } from "../types/mois49.js";

export interface MigrationReport {
  fileCount: number;
  totalSize: number;
  indexSize: number;
}

interface WeaknessesFile {
  standard: string;
  version: string;
  items: MOIS49Weakness[];
}

/**
 * Extract a description summary (first sentence or truncated to max length).
 * Truncates at the first period followed by a space, or at maxLength characters.
 */
function extractDescriptionSummary(description: string, maxLength = 200): string {
  if (description.length <= maxLength) {
    return description;
  }

  // Try to find a natural break point (Korean period or regular period)
  const periodIndex = description.indexOf(". ");
  if (periodIndex > 0 && periodIndex <= maxLength) {
    return description.substring(0, periodIndex + 1);
  }

  // Fallback: truncate at maxLength with ellipsis
  return description.substring(0, maxLength - 3) + "...";
}

/**
 * Extract unique languages from code examples.
 */
function extractLanguages(weakness: MOIS49Weakness): string[] {
  const languages = new Set<string>();

  for (const example of weakness.codeExamples.vulnerable) {
    languages.add(example.language);
  }
  for (const example of weakness.codeExamples.secure) {
    languages.add(example.language);
  }

  return [...languages].sort();
}

/**
 * Build a lightweight index entry from a full weakness.
 */
function buildIndexEntry(weakness: MOIS49Weakness): MOIS49WeaknessIndex {
  return {
    id: weakness.id,
    name: weakness.name,
    nameEn: weakness.nameEn,
    category: { code: weakness.category.code, name: weakness.category.name },
    cweIds: [...weakness.cweIds],
    severity: weakness.severity,
    descriptionSummary: extractDescriptionSummary(weakness.description),
    languages: extractLanguages(weakness),
  };
}

/**
 * Migrate the monolithic weaknesses.json into index.json + individual files.
 *
 * @param dataDir - Path to the data/mois-49 directory (defaults to data/mois-49)
 * @returns Migration report with file count and total size
 */
export async function migrateWeaknesses(
  dataDir = "data/mois-49",
): Promise<MigrationReport> {
  const weaknessesPath = path.join(dataDir, "weaknesses.json");

  if (!fs.existsSync(weaknessesPath)) {
    throw new Error(`Source file not found: ${weaknessesPath}`);
  }

  logger.info(`Reading source file: ${weaknessesPath}`);
  const raw = fs.readFileSync(weaknessesPath, "utf-8");
  const source: WeaknessesFile = JSON.parse(raw);

  if (!source.items || !Array.isArray(source.items)) {
    throw new Error("Invalid source file: missing items array");
  }

  logger.info(`Found ${source.items.length} weakness items`);

  // Build index entries
  const indexEntries = source.items.map(buildIndexEntry);

  // Build index.json
  const indexData = {
    standard: source.standard,
    version: source.version,
    totalCount: source.items.length,
    items: indexEntries,
  };

  // Write index.json
  const indexPath = path.join(dataDir, "index.json");
  const indexContent = JSON.stringify(indexData, null, 2);
  fs.writeFileSync(indexPath, indexContent, "utf-8");
  const indexSize = Buffer.byteLength(indexContent, "utf-8");
  logger.info(`Created index.json (${indexSize} bytes)`);

  // Create weaknesses/ subdirectory
  const weaknessesDir = path.join(dataDir, "weaknesses");
  if (!fs.existsSync(weaknessesDir)) {
    fs.mkdirSync(weaknessesDir, { recursive: true });
  }

  // Write individual weakness files
  let totalSize = indexSize;
  for (const weakness of source.items) {
    const filePath = path.join(weaknessesDir, `${weakness.id}.json`);
    const content = JSON.stringify(weakness, null, 2);
    fs.writeFileSync(filePath, content, "utf-8");
    totalSize += Buffer.byteLength(content, "utf-8");
  }

  logger.info(
    `Created ${source.items.length} individual weakness files in ${weaknessesDir}`,
  );
  logger.info(`Total size: ${totalSize} bytes`);

  return {
    fileCount: source.items.length,
    totalSize,
    indexSize,
  };
}
