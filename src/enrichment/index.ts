import { logger } from "../utils/logger.js";
import { migrateWeaknesses } from "./migrate.js";
import { validateAll } from "./validators.js";
import {
  extractPdfFromFile,
  extractPdfFromUrl,
  detectSections,
} from "./pdf-extractor.js";
import { parseWeaknessSection } from "./section-parser.js";
import { mapToWeaknesses } from "./weakness-mapper.js";
import { scrapeWeaknessPage } from "./web-scraper.js";
import { mergeIntoWeaknessFile, mergeAll } from "./data-merger.js";
import { loadWeaknessIndex } from "../knowledge/loader.js";

/**
 * Parse a named argument from the CLI args array.
 * E.g., getNamedArg(args, "--path") returns the value after "--path".
 */
function getNamedArg(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

/**
 * Handle --source pdf extraction workflow.
 * Extracts text from PDF, detects sections, parses content,
 * maps to weaknesses, and merges into individual files.
 */
async function handlePdfSource(args: string[]): Promise<void> {
  const filePath = getNamedArg(args, "--path");
  const url = getNamedArg(args, "--url");

  if (!filePath && !url) {
    logger.error("PDF source requires --path <file> or --url <url>");
    process.exit(1);
  }

  logger.info("Starting PDF extraction...");

  const extraction = filePath
    ? await extractPdfFromFile(filePath)
    : await extractPdfFromUrl(url!);

  logger.info(
    `Extracted ${extraction.pages.length} pages from PDF (total: ${extraction.totalPages})`,
  );

  // Detect sections (each SR weakness)
  const sections = detectSections(extraction.pages);
  logger.info(`Detected ${sections.length} weakness sections`);

  if (sections.length === 0) {
    logger.warn("No weakness sections found in PDF");
    return;
  }

  // Parse each section into structured content
  const parsedContents = sections.map((section) =>
    parseWeaknessSection(section),
  );
  logger.info(`Parsed ${parsedContents.length} weakness contents`);

  // Map parsed contents to weakness IDs using the index
  const index = loadWeaknessIndex();
  const mappingResults = mapToWeaknesses(parsedContents, index);
  logger.info(
    `Mapped ${mappingResults.length}/${parsedContents.length} contents to weakness IDs`,
  );

  // Merge into individual files
  const mergeItems = mappingResults.map((result) => ({
    srId: result.srId,
    content: result.content,
  }));
  const report = mergeAll(mergeItems, "pdf");

  logger.info("PDF extraction complete:");
  logger.info(`  Updated: ${report.updated}`);
  logger.info(`  Skipped: ${report.skipped}`);
  logger.info(`  Errors: ${report.errors.length}`);

  if (report.errors.length > 0) {
    for (const err of report.errors) {
      logger.error(`  ${err.id}: ${err.error}`);
    }
  }
}

/**
 * Handle --source web scraping workflow.
 * Scrapes a web page, extracts weakness content,
 * and merges into the corresponding file.
 */
async function handleWebSource(args: string[]): Promise<void> {
  const url = getNamedArg(args, "--url");

  if (!url) {
    logger.error("Web source requires --url <url>");
    process.exit(1);
  }

  logger.info(`Starting web scraping from: ${url}`);

  const scraped = await scrapeWeaknessPage(url);

  if (!scraped.srId) {
    logger.error("Could not extract SR ID from scraped page");
    process.exit(1);
  }

  logger.info(`Scraped content for: ${scraped.srId}`);

  const wasUpdated = mergeIntoWeaknessFile(scraped.srId, scraped, "web");

  if (wasUpdated) {
    logger.info(`Successfully updated ${scraped.srId} from web source`);
  } else {
    logger.info(`No updates needed for ${scraped.srId}`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    printUsage();
    process.exit(1);
  }

  const command = args[0];

  switch (command) {
    case "--migrate": {
      logger.info("Starting MOIS-49 migration...");
      try {
        const report = await migrateWeaknesses();
        logger.info("Migration completed successfully.");
        logger.info(
          `Files created: ${report.fileCount}, Total size: ${report.totalSize} bytes`,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.error(`Migration failed: ${message}`);
        process.exit(1);
      }
      break;
    }

    case "--validate": {
      logger.info("Validating MOIS-49 data files...");
      try {
        const report = await validateAll("data/mois-49");
        logger.info(
          `Validation: ${report.validFiles}/${report.totalFiles} files valid`,
        );
        if (report.indexValid) {
          logger.info("index.json: VALID");
        } else {
          logger.error("index.json: INVALID");
        }
        if (report.errors.length > 0) {
          for (const err of report.errors) {
            logger.error(`${err.file}: ${err.errors.join(", ")}`);
          }
          process.exit(1);
        }
        logger.info("All files are valid.");
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.error(`Validation failed: ${message}`);
        process.exit(1);
      }
      break;
    }

    case "--source": {
      const sourceType = args[1];
      if (sourceType === "pdf") {
        try {
          await handlePdfSource(args);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          logger.error(`PDF extraction failed: ${message}`);
          process.exit(1);
        }
      } else if (sourceType === "web") {
        try {
          await handleWebSource(args);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          logger.error(`Web scraping failed: ${message}`);
          process.exit(1);
        }
      } else {
        logger.error(
          `Unknown source type: ${sourceType}. Use 'pdf' or 'web'.`,
        );
        process.exit(1);
      }
      break;
    }

    default: {
      logger.error(`Unknown command: ${command}`);
      printUsage();
      process.exit(1);
    }
  }
}

function printUsage(): void {
  logger.info("Usage: npm run enrich -- <command>");
  logger.info("");
  logger.info("Commands:");
  logger.info(
    "  --migrate                        Split weaknesses.json into individual files",
  );
  logger.info(
    "  --validate                       Validate all generated data files",
  );
  logger.info(
    "  --source pdf --path <file>       Extract from local PDF file",
  );
  logger.info(
    "  --source pdf --url <url>         Extract from PDF at URL",
  );
  logger.info(
    "  --source web --url <url>         Scrape weakness from web page",
  );
}

main();
