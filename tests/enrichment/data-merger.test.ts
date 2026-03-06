import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  mergeIntoWeaknessFile,
  mergeAll,
} from "../../src/enrichment/data-merger.js";
import type { MOIS49Weakness } from "../../src/types/mois49.js";

/** Create a minimal weakness fixture for testing */
function createWeaknessFixture(
  overrides: Partial<MOIS49Weakness> = {},
): MOIS49Weakness {
  return {
    id: "SR1-01",
    category: { code: "SR1", name: "입력데이터 검증 및 표현" },
    name: "SQL 삽입",
    nameEn: "SQL Injection",
    cweIds: ["CWE-89"],
    severity: "상",
    description: "검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용",
    diagnosisCriteria: "외부 입력값이 SQL 쿼리문 생성에 직접 사용되는지 확인",
    codeExamples: {
      vulnerable: [
        {
          language: "java",
          code: 'String query = "SELECT * FROM users WHERE id = \'" + input + "\'"',
          explanation: "외부 입력값이 SQL 쿼리에 직접 결합",
        },
      ],
      secure: [
        {
          language: "java",
          code: 'PreparedStatement pstmt = conn.prepareStatement("SELECT * FROM users WHERE id = ?")',
          explanation: "PreparedStatement로 파라미터 바인딩",
        },
      ],
    },
    remediation:
      "PreparedStatement 객체를 사용하여 파라미터 바인딩 방식으로 쿼리 실행",
    references: ["CWE-89", "OWASP Top 10 2021 A03"],
    ...overrides,
  };
}

describe("mergeIntoWeaknessFile", () => {
  let tmpDir: string;
  let weaknessesDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kfs-merger-test-"));
    weaknessesDir = path.join(tmpDir, "weaknesses");
    fs.mkdirSync(weaknessesDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function writeFixture(
    srId: string,
    overrides: Partial<MOIS49Weakness> = {},
  ): void {
    const fixture = createWeaknessFixture({ id: srId, ...overrides });
    fs.writeFileSync(
      path.join(weaknessesDir, `${srId}.json`),
      JSON.stringify(fixture, null, 2),
      "utf-8",
    );
  }

  function readResult(srId: string): MOIS49Weakness {
    return JSON.parse(
      fs.readFileSync(
        path.join(weaknessesDir, `${srId}.json`),
        "utf-8",
      ),
    );
  }

  it("should add securityThreat when missing in existing file", () => {
    writeFixture("SR1-01");

    const content = {
      securityThreat: "SQL 삽입 공격으로 데이터 유출 가능",
      diagnosisCriteria: ["항목 1"],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    expect(updated.securityThreat).toBe(
      "SQL 삽입 공격으로 데이터 유출 가능",
    );
  });

  it("should not overwrite existing securityThreat", () => {
    writeFixture("SR1-01", {
      securityThreat: "기존 보안위협 내용",
    });

    const content = {
      securityThreat: "새로운 보안위협 내용",
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    // securityThreat already exists, and no other fields to upgrade
    expect(result).toBe(false);

    const existing = readResult("SR1-01");
    expect(existing.securityThreat).toBe("기존 보안위협 내용");
  });

  it("should upgrade diagnosisCriteria from string to array", () => {
    writeFixture("SR1-01", {
      diagnosisCriteria: "단일 문자열 진단기준",
    });

    const content = {
      diagnosisCriteria: ["진단기준 1", "진단기준 2", "진단기준 3"],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    expect(Array.isArray(updated.diagnosisCriteria)).toBe(true);
    expect(updated.diagnosisCriteria).toEqual([
      "진단기준 1",
      "진단기준 2",
      "진단기준 3",
    ]);
  });

  it("should not downgrade diagnosisCriteria from array to string", () => {
    writeFixture("SR1-01", {
      diagnosisCriteria: ["기존 항목 1", "기존 항목 2"],
    });

    const content = {
      diagnosisCriteria: ["새 항목"],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    // diagnosisCriteria is already an array, so no upgrade needed
    expect(result).toBe(false);

    const existing = readResult("SR1-01");
    expect(existing.diagnosisCriteria).toEqual(["기존 항목 1", "기존 항목 2"]);
  });

  it("should upgrade remediation from string to array", () => {
    writeFixture("SR1-01", {
      remediation: "단일 문자열 대응방안",
    });

    const content = {
      remediation: ["대응방안 1", "대응방안 2"],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    expect(Array.isArray(updated.remediation)).toBe(true);
    expect(updated.remediation).toEqual(["대응방안 1", "대응방안 2"]);
  });

  it("should add code examples for new language", () => {
    writeFixture("SR1-01");
    // Fixture has java examples

    const content = {
      codeExamples: [
        {
          language: "python",
          code: "cursor.execute('SELECT * FROM users WHERE id = %s', (user_id,))",
          isVulnerable: false,
          explanation: "파라미터 바인딩 사용",
        },
      ],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "web", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    const pythonSecure = updated.codeExamples.secure.find(
      (e) => e.language === "python",
    );
    expect(pythonSecure).toBeDefined();
    expect(pythonSecure!.code).toContain("cursor.execute");
  });

  it("should not duplicate existing language code examples", () => {
    writeFixture("SR1-01");
    // Fixture already has java vulnerable + java secure

    const content = {
      codeExamples: [
        {
          language: "java",
          code: "다른 자바 코드",
          isVulnerable: true,
        },
      ],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "web", tmpDir);
    // Java already exists, no new language added
    expect(result).toBe(false);

    const existing = readResult("SR1-01");
    expect(existing.codeExamples.vulnerable.length).toBe(1);
    expect(existing.codeExamples.secure.length).toBe(1);
  });

  it("should add _enrichment metadata when file is updated", () => {
    writeFixture("SR1-01");

    const content = {
      securityThreat: "새로운 보안위협",
    };

    mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);

    const updated = readResult("SR1-01");
    expect(updated._enrichment).toBeDefined();
    expect(updated._enrichment!.source).toBe("pdf");
    expect(updated._enrichment!.confidence).toBe(0.9);
    expect(updated._enrichment!.extractedAt).toBeDefined();
  });

  it("should set confidence to 0.7 for web source", () => {
    writeFixture("SR1-01");

    const content = {
      securityThreat: "웹에서 추출한 보안위협",
    };

    mergeIntoWeaknessFile("SR1-01", content, "web", tmpDir);

    const updated = readResult("SR1-01");
    expect(updated._enrichment!.confidence).toBe(0.7);
  });

  it("should return false when no changes needed", () => {
    writeFixture("SR1-01", {
      securityThreat: "이미 있음",
      diagnosisCriteria: ["이미 배열"],
      remediation: ["이미 배열"],
    });

    const content = {
      // All fields already present in more detailed form
      securityThreat: "새 위협",
      diagnosisCriteria: ["새 기준"],
      remediation: ["새 방안"],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    expect(result).toBe(false);
  });

  it("should return false when weakness file does not exist", () => {
    const result = mergeIntoWeaknessFile(
      "SR9-99",
      { securityThreat: "test" },
      "pdf",
      tmpDir,
    );
    expect(result).toBe(false);
  });

  it("should handle ScrapedWeaknessContent (with sourceUrl)", () => {
    writeFixture("SR1-01");

    const scraped = {
      sourceUrl: "https://example.com/sr1-01",
      srId: "SR1-01",
      securityThreat: "스크래핑된 보안위협",
      codeExamples: [
        {
          language: "python",
          code: "vulnerable_code()",
          isVulnerable: true,
        },
      ],
    };

    const result = mergeIntoWeaknessFile("SR1-01", scraped, "web", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    expect(updated.securityThreat).toBe("스크래핑된 보안위협");
    expect(
      updated.codeExamples.vulnerable.find((e) => e.language === "python"),
    ).toBeDefined();
  });

  it("should add vulnerable code example correctly", () => {
    writeFixture("SR1-01");

    const content = {
      codeExamples: [
        {
          language: "python",
          code: "query = 'SELECT * FROM users WHERE id = ' + user_id",
          isVulnerable: true,
          explanation: "문자열 결합 사용",
        },
      ],
    };

    const result = mergeIntoWeaknessFile("SR1-01", content, "pdf", tmpDir);
    expect(result).toBe(true);

    const updated = readResult("SR1-01");
    const pythonVuln = updated.codeExamples.vulnerable.find(
      (e) => e.language === "python",
    );
    expect(pythonVuln).toBeDefined();
    expect(pythonVuln!.code).toContain("user_id");
    expect(pythonVuln!.explanation).toBe("문자열 결합 사용");
  });
});

describe("mergeAll", () => {
  let tmpDir: string;
  let weaknessesDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kfs-mergeall-test-"));
    weaknessesDir = path.join(tmpDir, "weaknesses");
    fs.mkdirSync(weaknessesDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function writeFixture(
    srId: string,
    overrides: Partial<MOIS49Weakness> = {},
  ): void {
    const fixture = createWeaknessFixture({ id: srId, ...overrides });
    fs.writeFileSync(
      path.join(weaknessesDir, `${srId}.json`),
      JSON.stringify(fixture, null, 2),
      "utf-8",
    );
  }

  it("should process multiple items and report results", () => {
    writeFixture("SR1-01");
    writeFixture("SR1-02", { name: "경로 조작" });

    const contents = [
      {
        srId: "SR1-01",
        content: { securityThreat: "SQL 삽입 위협" },
      },
      {
        srId: "SR1-02",
        content: { securityThreat: "경로 조작 위협" },
      },
    ];

    const report = mergeAll(contents, "pdf", tmpDir);
    expect(report.totalProcessed).toBe(2);
    expect(report.updated).toBe(2);
    expect(report.skipped).toBe(0);
    expect(report.errors.length).toBe(0);
  });

  it("should count skipped items when no changes needed", () => {
    writeFixture("SR1-01", {
      securityThreat: "이미 있음",
      diagnosisCriteria: ["이미 배열"],
      remediation: ["이미 배열"],
    });

    const contents = [
      {
        srId: "SR1-01",
        content: { securityThreat: "새 내용" },
      },
    ];

    const report = mergeAll(contents, "pdf", tmpDir);
    expect(report.totalProcessed).toBe(1);
    expect(report.updated).toBe(0);
    expect(report.skipped).toBe(1);
  });

  it("should report errors for missing files", () => {
    const contents = [
      {
        srId: "SR9-99",
        content: { securityThreat: "없는 파일" },
      },
    ];

    const report = mergeAll(contents, "pdf", tmpDir);
    expect(report.totalProcessed).toBe(1);
    expect(report.updated).toBe(0);
    expect(report.skipped).toBe(1); // returns false when file not found
  });

  it("should handle mixed results", () => {
    writeFixture("SR1-01");
    writeFixture("SR1-02", {
      name: "경로 조작",
      securityThreat: "이미 있음",
      diagnosisCriteria: ["이미 배열"],
      remediation: ["이미 배열"],
    });

    const contents = [
      {
        srId: "SR1-01",
        content: { securityThreat: "새 위협" },
      },
      {
        srId: "SR1-02",
        content: { securityThreat: "새 위협" }, // won't update - already has it
      },
      {
        srId: "SR9-99",
        content: { securityThreat: "없는 파일" }, // will be skipped
      },
    ];

    const report = mergeAll(contents, "web", tmpDir);
    expect(report.totalProcessed).toBe(3);
    expect(report.updated).toBe(1); // SR1-01
    expect(report.skipped).toBe(2); // SR1-02 + SR9-99
  });

  it("should return empty report for empty input", () => {
    const report = mergeAll([], "pdf", tmpDir);
    expect(report.totalProcessed).toBe(0);
    expect(report.updated).toBe(0);
    expect(report.skipped).toBe(0);
    expect(report.errors.length).toBe(0);
  });
});
