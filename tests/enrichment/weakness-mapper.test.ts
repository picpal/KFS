import { describe, it, expect } from "vitest";
import {
  findBestMatch,
  mapToWeaknesses,
} from "../../src/enrichment/weakness-mapper.js";
import type { ParsedWeaknessContent } from "../../src/enrichment/section-parser.js";
import type { MOIS49WeaknessIndex } from "../../src/types/mois49.js";

const sampleIndex: MOIS49WeaknessIndex[] = [
  {
    id: "SR1-01",
    name: "SQL 삽입",
    nameEn: "SQL Injection",
    category: { code: "SR1", name: "입력데이터 검증 및 표현" },
    cweIds: ["CWE-89"],
    severity: "상",
    descriptionSummary: "검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용",
    languages: ["java", "python"],
  },
  {
    id: "SR1-02",
    name: "경로 조작 및 자원 삽입",
    nameEn: "Path Traversal and Resource Injection",
    category: { code: "SR1", name: "입력데이터 검증 및 표현" },
    cweIds: ["CWE-22", "CWE-99"],
    severity: "상",
    descriptionSummary: "검증되지 않은 외부 입력값이 파일 경로에 사용",
    languages: ["java"],
  },
  {
    id: "SR2-01",
    name: "적절한 인증 없는 중요기능 허용",
    nameEn: "Missing Authentication for Critical Function",
    category: { code: "SR2", name: "보안기능" },
    cweIds: ["CWE-306"],
    severity: "상",
    descriptionSummary: "인증 없이 중요 기능에 접근 가능",
    languages: ["java"],
  },
  {
    id: "SR2-16",
    name: "솔트 없이 일방향 해쉬 함수 사용",
    nameEn: "Use of One-Way Hash without Salt",
    category: { code: "SR2", name: "보안기능" },
    cweIds: ["CWE-759"],
    severity: "중",
    descriptionSummary: "솔트 값 없이 해시 함수를 사용하여 비밀번호 저장",
    languages: ["java", "python"],
  },
];

describe("findBestMatch", () => {
  it("should match by exact SR ID with confidence 1.0", () => {
    const content: ParsedWeaknessContent = {
      id: "SR1-01",
      name: "SQL 삽입(SQL Injection)",
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeDefined();
    expect(result!.srId).toBe("SR1-01");
    expect(result!.confidence).toBe(1.0);
    expect(result!.matchedBy).toBe("id");
  });

  it("should match by name when SR ID is not available", () => {
    const content: ParsedWeaknessContent = {
      name: "SQL 삽입",
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeDefined();
    expect(result!.srId).toBe("SR1-01");
    expect(result!.confidence).toBe(0.8);
    expect(result!.matchedBy).toBe("name");
  });

  it("should match by CWE ID from references", () => {
    const content: ParsedWeaknessContent = {
      name: "해시 함수 취약점",
      references: ["CWE-759"],
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeDefined();
    expect(result!.srId).toBe("SR2-16");
    expect(result!.confidence).toBe(0.7);
    expect(result!.matchedBy).toBe("cwe");
  });

  it("should match by keyword in description", () => {
    const content: ParsedWeaknessContent = {
      name: "인증 관련 취약점",
      description: "인증 없이 중요기능에 접근 가능한 보안약점",
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeDefined();
    expect(result!.srId).toBe("SR2-01");
    expect(result!.confidence).toBe(0.5);
    expect(result!.matchedBy).toBe("keyword");
  });

  it("should return undefined when no match is found", () => {
    const content: ParsedWeaknessContent = {
      name: "완전히 관련 없는 내용",
      description: "이 내용은 어떤 보안약점과도 일치하지 않습니다",
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeUndefined();
  });

  it("should prefer exact ID match over name match", () => {
    const content: ParsedWeaknessContent = {
      id: "SR1-02",
      name: "SQL 삽입", // Name matches SR1-01, but ID is SR1-02
    };

    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeDefined();
    expect(result!.srId).toBe("SR1-02");
    expect(result!.confidence).toBe(1.0);
    expect(result!.matchedBy).toBe("id");
  });

  it("should return undefined for empty content", () => {
    const content: ParsedWeaknessContent = {};
    const result = findBestMatch(content, sampleIndex);
    expect(result).toBeUndefined();
  });

  it("should return undefined for empty index", () => {
    const content: ParsedWeaknessContent = {
      id: "SR1-01",
      name: "SQL 삽입",
    };
    const result = findBestMatch(content, []);
    expect(result).toBeUndefined();
  });
});

describe("mapToWeaknesses", () => {
  it("should map multiple contents to their corresponding weaknesses", () => {
    const contents: ParsedWeaknessContent[] = [
      { id: "SR1-01", name: "SQL 삽입(SQL Injection)" },
      { id: "SR1-02", name: "경로 조작" },
      { id: "SR2-01", name: "적절한 인증 없는 중요기능 허용" },
    ];

    const results = mapToWeaknesses(contents, sampleIndex);
    expect(results.length).toBe(3);
    expect(results[0].srId).toBe("SR1-01");
    expect(results[1].srId).toBe("SR1-02");
    expect(results[2].srId).toBe("SR2-01");
  });

  it("should skip contents that have no match", () => {
    const contents: ParsedWeaknessContent[] = [
      { id: "SR1-01", name: "SQL 삽입" },
      { name: "완전히 관련 없는 내용" },
    ];

    const results = mapToWeaknesses(contents, sampleIndex);
    expect(results.length).toBe(1);
    expect(results[0].srId).toBe("SR1-01");
  });

  it("should return empty array when no contents match", () => {
    const contents: ParsedWeaknessContent[] = [
      { name: "관련 없음 1" },
      { name: "관련 없음 2" },
    ];

    const results = mapToWeaknesses(contents, sampleIndex);
    expect(results).toEqual([]);
  });

  it("should return empty array for empty input", () => {
    const results = mapToWeaknesses([], sampleIndex);
    expect(results).toEqual([]);
  });

  it("should preserve content in mapping results", () => {
    const content: ParsedWeaknessContent = {
      id: "SR1-01",
      name: "SQL 삽입",
      description: "SQL 삽입 취약점 설명",
      remediation: ["PreparedStatement 사용"],
    };

    const results = mapToWeaknesses([content], sampleIndex);
    expect(results.length).toBe(1);
    expect(results[0].content).toBe(content);
    expect(results[0].content.description).toBe("SQL 삽입 취약점 설명");
  });

  it("should handle mixed match types (id, name, cwe)", () => {
    const contents: ParsedWeaknessContent[] = [
      { id: "SR1-01" },                           // id match
      { name: "경로 조작 및 자원 삽입" },              // name match
      { name: "unknown", references: ["CWE-306"] }, // cwe match
    ];

    const results = mapToWeaknesses(contents, sampleIndex);
    expect(results.length).toBe(3);
    expect(results[0].matchedBy).toBe("id");
    expect(results[1].matchedBy).toBe("name");
    expect(results[2].matchedBy).toBe("cwe");
  });
});
