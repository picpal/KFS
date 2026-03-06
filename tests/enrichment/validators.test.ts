import { describe, it, expect } from "vitest";
import {
  MOIS49WeaknessIndexSchema,
  MOIS49WeaknessSchema,
  validateIndex,
  validateWeakness,
  validateAll,
} from "../../src/enrichment/validators.js";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../data/mois-49");

describe("MOIS49WeaknessIndexSchema", () => {
  it("should parse a valid index entry", () => {
    const valid = {
      id: "SR1-01",
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      cweIds: ["CWE-89"],
      severity: "상",
      descriptionSummary: "검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용되어...",
      languages: ["java"],
    };
    const result = MOIS49WeaknessIndexSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("should reject an index entry with missing required fields", () => {
    const invalid = {
      id: "SR1-01",
      name: "SQL 삽입",
      // missing nameEn, category, etc.
    };
    const result = MOIS49WeaknessIndexSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("should reject an index entry with invalid severity", () => {
    const invalid = {
      id: "SR1-01",
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      cweIds: ["CWE-89"],
      severity: "critical",
      descriptionSummary: "summary",
      languages: ["java"],
    };
    const result = MOIS49WeaknessIndexSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("should accept empty arrays for cweIds and languages", () => {
    const valid = {
      id: "SR1-01",
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      cweIds: [],
      severity: "상",
      descriptionSummary: "summary",
      languages: [],
    };
    const result = MOIS49WeaknessIndexSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
});

describe("MOIS49WeaknessSchema", () => {
  it("should parse a valid weakness without enrichment fields", () => {
    const valid = {
      id: "SR1-01",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      cweIds: ["CWE-89"],
      severity: "상",
      description: "검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용되어...",
      diagnosisCriteria: "외부 입력값이 SQL 쿼리문 생성에 직접 사용되는지 확인",
      codeExamples: {
        vulnerable: [
          {
            language: "java",
            code: "String q = \"SELECT * FROM users WHERE id = '\" + input + \"'\";",
            explanation: "SQL injection possible",
          },
        ],
        secure: [
          {
            language: "java",
            code: "PreparedStatement ps = conn.prepareStatement(\"SELECT * FROM users WHERE id = ?\");",
            explanation: "Uses parameterized query",
          },
        ],
      },
      remediation: "PreparedStatement 사용",
      references: ["CWE-89"],
    };
    const result = MOIS49WeaknessSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("should parse a valid weakness with optional enrichment fields", () => {
    const valid = {
      id: "SR1-01",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      cweIds: ["CWE-89"],
      severity: "상",
      description: "desc",
      diagnosisCriteria: ["criteria 1", "criteria 2"],
      codeExamples: {
        vulnerable: [],
        secure: [],
      },
      remediation: ["step 1", "step 2"],
      references: ["CWE-89"],
      securityThreat: "SQL injection allows attackers to...",
      detailedDiagnosisMethod: "Check all SQL queries for...",
      _enrichment: {
        source: "pdf",
        extractedAt: "2025-01-01T00:00:00Z",
        confidence: 0.95,
      },
    };
    const result = MOIS49WeaknessSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("should accept diagnosisCriteria as string or string array", () => {
    const baseWeakness = {
      id: "SR1-01",
      category: { code: "SR1", name: "test" },
      name: "test",
      nameEn: "test",
      cweIds: [],
      severity: "중" as const,
      description: "desc",
      codeExamples: { vulnerable: [], secure: [] },
      remediation: "fix it",
      references: [],
    };

    // String form
    const withString = { ...baseWeakness, diagnosisCriteria: "criteria text" };
    expect(MOIS49WeaknessSchema.safeParse(withString).success).toBe(true);

    // Array form
    const withArray = {
      ...baseWeakness,
      diagnosisCriteria: ["criteria 1", "criteria 2"],
    };
    expect(MOIS49WeaknessSchema.safeParse(withArray).success).toBe(true);
  });

  it("should accept remediation as string or string array", () => {
    const baseWeakness = {
      id: "SR1-01",
      category: { code: "SR1", name: "test" },
      name: "test",
      nameEn: "test",
      cweIds: [],
      severity: "하" as const,
      description: "desc",
      diagnosisCriteria: "criteria",
      codeExamples: { vulnerable: [], secure: [] },
      references: [],
    };

    // String form
    const withString = { ...baseWeakness, remediation: "fix it" };
    expect(MOIS49WeaknessSchema.safeParse(withString).success).toBe(true);

    // Array form
    const withArray = {
      ...baseWeakness, remediation: ["step 1", "step 2"] };
    expect(MOIS49WeaknessSchema.safeParse(withArray).success).toBe(true);
  });

  it("should reject weakness with missing required fields", () => {
    const invalid = {
      id: "SR1-01",
      name: "SQL 삽입",
    };
    const result = MOIS49WeaknessSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("should reject weakness with invalid severity", () => {
    const invalid = {
      id: "SR1-01",
      category: { code: "SR1", name: "test" },
      name: "test",
      nameEn: "test",
      cweIds: [],
      severity: "high",
      description: "desc",
      diagnosisCriteria: "criteria",
      codeExamples: { vulnerable: [], secure: [] },
      remediation: "fix",
      references: [],
    };
    const result = MOIS49WeaknessSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe("validateIndex", () => {
  it("should validate a well-formed index object", () => {
    const validIndex = {
      standard: "MOIS Software Development Security Guide",
      version: "2021",
      totalCount: 1,
      items: [
        {
          id: "SR1-01",
          name: "SQL 삽입",
          nameEn: "SQL Injection",
          category: { code: "SR1", name: "입력데이터 검증 및 표현" },
          cweIds: ["CWE-89"],
          severity: "상",
          descriptionSummary: "summary",
          languages: ["java"],
        },
      ],
    };
    const result = validateIndex(validIndex);
    expect(result.success).toBe(true);
  });

  it("should reject an index with invalid items", () => {
    const invalidIndex = {
      standard: "MOIS Software Development Security Guide",
      version: "2021",
      totalCount: 1,
      items: [{ id: "SR1-01" }], // missing fields
    };
    const result = validateIndex(invalidIndex);
    expect(result.success).toBe(false);
  });
});

describe("validateWeakness", () => {
  it("should validate a well-formed weakness", () => {
    const valid = {
      id: "SR1-01",
      category: { code: "SR1", name: "입력데이터 검증 및 표현" },
      name: "SQL 삽입",
      nameEn: "SQL Injection",
      cweIds: ["CWE-89"],
      severity: "상",
      description: "desc",
      diagnosisCriteria: "criteria",
      codeExamples: { vulnerable: [], secure: [] },
      remediation: "fix",
      references: [],
    };
    const result = validateWeakness(valid);
    expect(result.success).toBe(true);
  });

  it("should return errors for invalid weakness", () => {
    const result = validateWeakness({ id: "bad" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });
});

describe("validateAll", () => {
  it("should validate all migrated files in data directory", async () => {
    // This test depends on migration having been run.
    // We test with actual data dir only if index.json exists.
    const fs = await import("fs");
    const indexPath = path.join(DATA_DIR, "index.json");
    if (!fs.existsSync(indexPath)) {
      // Skip gracefully if migration hasn't run
      return;
    }

    const report = await validateAll(DATA_DIR);
    expect(report.indexValid).toBe(true);
    expect(report.totalFiles).toBe(49);
    expect(report.validFiles).toBe(49);
    expect(report.invalidFiles).toBe(0);
    expect(report.errors).toHaveLength(0);
  });
});
