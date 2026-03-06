import { z } from "zod";
import fs from "fs";
import path from "path";
import { logger } from "../utils/logger.js";

// --- Shared sub-schemas ---

const CategorySchema = z.object({
  code: z.string(),
  name: z.string(),
});

const SeveritySchema = z.enum(["상", "중", "하"]);

const CodeExampleSchema = z.object({
  language: z.string(),
  code: z.string(),
  explanation: z.string(),
});

const EnrichmentMetaSchema = z.object({
  source: z.string(),
  extractedAt: z.string(),
  confidence: z.number().min(0).max(1),
});

// --- Index entry schema ---

export const MOIS49WeaknessIndexSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string(),
  category: CategorySchema,
  cweIds: z.array(z.string()),
  severity: SeveritySchema,
  descriptionSummary: z.string(),
  languages: z.array(z.string()),
});

// --- Full weakness schema (supports both original and enriched formats) ---

export const MOIS49WeaknessSchema = z.object({
  id: z.string(),
  category: CategorySchema,
  name: z.string(),
  nameEn: z.string(),
  cweIds: z.array(z.string()),
  severity: SeveritySchema,
  description: z.string(),
  diagnosisCriteria: z.union([z.string(), z.array(z.string())]),
  codeExamples: z.object({
    vulnerable: z.array(CodeExampleSchema),
    secure: z.array(CodeExampleSchema),
  }),
  remediation: z.union([z.string(), z.array(z.string())]),
  references: z.array(z.string()),
  // Optional enrichment fields
  securityThreat: z.string().optional(),
  detailedDiagnosisMethod: z.string().optional(),
  _enrichment: EnrichmentMetaSchema.optional(),
});

// --- Index file schema ---

const IndexFileSchema = z.object({
  standard: z.string(),
  version: z.string(),
  totalCount: z.number(),
  items: z.array(MOIS49WeaknessIndexSchema),
});

// --- Validation functions ---

export interface ValidationSuccess {
  success: true;
}

export interface ValidationFailure {
  success: false;
  errors: string[];
}

export type ValidationResult = ValidationSuccess | ValidationFailure;

export function validateIndex(data: unknown): ValidationResult {
  const result = IndexFileSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      ),
    };
  }
  return { success: true };
}

export function validateWeakness(data: unknown): ValidationResult {
  const result = MOIS49WeaknessSchema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`,
      ),
    };
  }
  return { success: true };
}

export interface ValidateAllReport {
  indexValid: boolean;
  totalFiles: number;
  validFiles: number;
  invalidFiles: number;
  errors: Array<{ file: string; errors: string[] }>;
}

export async function validateAll(dataDir: string): Promise<ValidateAllReport> {
  const report: ValidateAllReport = {
    indexValid: false,
    totalFiles: 0,
    validFiles: 0,
    invalidFiles: 0,
    errors: [],
  };

  // Validate index.json
  const indexPath = path.join(dataDir, "index.json");
  if (!fs.existsSync(indexPath)) {
    report.errors.push({
      file: "index.json",
      errors: ["index.json not found"],
    });
    return report;
  }

  const indexData = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
  const indexResult = validateIndex(indexData);
  report.indexValid = indexResult.success;

  if (!indexResult.success) {
    report.errors.push({
      file: "index.json",
      errors: indexResult.errors,
    });
  }

  // Validate individual weakness files
  const weaknessesDir = path.join(dataDir, "weaknesses");
  if (!fs.existsSync(weaknessesDir)) {
    report.errors.push({
      file: "weaknesses/",
      errors: ["weaknesses directory not found"],
    });
    return report;
  }

  const files = fs
    .readdirSync(weaknessesDir)
    .filter((f) => f.endsWith(".json"));
  report.totalFiles = files.length;

  for (const file of files) {
    const filePath = path.join(weaknessesDir, file);
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      const result = validateWeakness(data);
      if (result.success) {
        report.validFiles++;
      } else {
        report.invalidFiles++;
        report.errors.push({ file, errors: result.errors });
      }
    } catch (err) {
      report.invalidFiles++;
      const message = err instanceof Error ? err.message : String(err);
      report.errors.push({ file, errors: [`Parse error: ${message}`] });
    }
  }

  logger.info(
    `Validation complete: ${report.validFiles}/${report.totalFiles} valid, ${report.invalidFiles} invalid`,
  );

  return report;
}
