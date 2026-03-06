import { describe, it, expect } from "vitest";
import {
  extractSrId,
  detectLanguage,
  splitNumberedList,
  parseWeaknessSection,
} from "../../src/enrichment/section-parser.js";
import type { Section } from "../../src/enrichment/pdf-extractor.js";

describe("extractSrId", () => {
  it("should extract SR1-01 from text", () => {
    expect(extractSrId("SR1-01. SQL 삽입(SQL Injection)")).toBe("SR1-01");
  });

  it("should extract SR2-16 from text", () => {
    expect(extractSrId("SR2-16. 솔트 없이 일방향 해쉬 함수 사용")).toBe(
      "SR2-16",
    );
  });

  it("should extract SR7-01 from text", () => {
    expect(extractSrId("내용 중에 SR7-01 항목이 포함")).toBe("SR7-01");
  });

  it("should return undefined when no SR ID is found", () => {
    expect(extractSrId("이것은 일반 텍스트입니다")).toBeUndefined();
  });

  it("should return undefined for empty string", () => {
    expect(extractSrId("")).toBeUndefined();
  });

  it("should return the first SR ID when multiple exist", () => {
    expect(extractSrId("SR1-01 관련 항목으로 SR2-05도 참조")).toBe("SR1-01");
  });

  it("should not match invalid SR IDs like SR8-01 or SR0-01", () => {
    expect(extractSrId("SR8-01. 잘못된 ID")).toBeUndefined();
    expect(extractSrId("SR0-01. 잘못된 ID")).toBeUndefined();
  });
});

describe("detectLanguage", () => {
  it("should detect Java", () => {
    expect(detectLanguage("■ 나쁜 예 (Java)")).toBe("java");
  });

  it("should detect Python", () => {
    expect(detectLanguage("■ 좋은 예 (Python)")).toBe("python");
  });

  it("should detect C#", () => {
    expect(detectLanguage("코드예제 C# 기반")).toBe("csharp");
  });

  it("should detect JavaScript", () => {
    expect(detectLanguage("■ 나쁜 예 (JavaScript)")).toBe("javascript");
  });

  it("should detect C/C++", () => {
    expect(detectLanguage("■ 좋은 예 (C)")).toBe("c");
    expect(detectLanguage("■ 좋은 예 (C++)")).toBe("cpp");
    expect(detectLanguage("C/C++ 코드 예제")).toBe("c");
  });

  it("should return unknown for unrecognized languages", () => {
    expect(detectLanguage("알 수 없는 언어입니다")).toBe("unknown");
  });

  it("should be case-insensitive", () => {
    expect(detectLanguage("JAVA 코드")).toBe("java");
    expect(detectLanguage("python 코드")).toBe("python");
    expect(detectLanguage("javascript 코드")).toBe("javascript");
  });
});

describe("splitNumberedList", () => {
  it("should split by 1), 2), 3) numbering", () => {
    const text = "1) First item\n2) Second item\n3) Third item";
    const result = splitNumberedList(text);
    expect(result).toEqual(["First item", "Second item", "Third item"]);
  });

  it("should split by circled numbers", () => {
    const text = "① 첫 번째 항목\n② 두 번째 항목\n③ 세 번째 항목";
    const result = splitNumberedList(text);
    expect(result).toEqual([
      "첫 번째 항목",
      "두 번째 항목",
      "세 번째 항목",
    ]);
  });

  it("should split by Korean letter numbering (가., 나., 다.)", () => {
    const text = "가. 첫 번째\n나. 두 번째\n다. 세 번째";
    const result = splitNumberedList(text);
    expect(result).toEqual(["첫 번째", "두 번째", "세 번째"]);
  });

  it("should handle multiline items", () => {
    const text =
      "1) First item\n   continuation of first\n2) Second item\n   continuation of second";
    const result = splitNumberedList(text);
    expect(result.length).toBe(2);
    expect(result[0]).toContain("continuation of first");
  });

  it("should return single-element array for text without numbering", () => {
    const text = "단순한 텍스트 내용";
    const result = splitNumberedList(text);
    expect(result).toEqual(["단순한 텍스트 내용"]);
  });

  it("should handle empty string", () => {
    const result = splitNumberedList("");
    expect(result).toEqual([""]);
  });
});

describe("parseWeaknessSection", () => {
  const sampleSection: Section = {
    title: "SR1-01. SQL 삽입(SQL Injection)",
    pageStart: 1,
    pageEnd: 3,
    content: `SR1-01. SQL 삽입(SQL Injection)

가. 개요
검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용되어
DB에서 비정상적인 쿼리가 실행될 수 있는 보안약점

나. 보안위협
SQL 삽입 공격은 데이터베이스에 대한 비인가 접근을 허용하여,
데이터 유출, 변조, 삭제 등의 보안위협을 발생시킨다.

다. 보안대책
1) PreparedStatement 객체를 사용하여 파라미터 바인딩
2) ORM 프레임워크 사용 시 파라미터 바인딩 적용
3) 입력값에 대한 화이트리스트 검증 수행

라. 코드예제

■ 나쁜 예 (Java)
String query = "SELECT * FROM users WHERE id = '" + userInput + "'";
Statement stmt = conn.createStatement();
ResultSet rs = stmt.executeQuery(query);

■ 좋은 예 (Java)
String query = "SELECT * FROM users WHERE id = ?";
PreparedStatement pstmt = conn.prepareStatement(query);
pstmt.setString(1, userInput);`,
  };

  it("should extract SR ID from section", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.id).toBe("SR1-01");
  });

  it("should extract name from section title", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.name).toContain("SQL 삽입");
  });

  it("should extract description from 개요 section", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.description).toBeDefined();
    expect(result.description).toContain("검증되지 않은 외부 입력값");
  });

  it("should extract security threat from 보안위협 section", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.securityThreat).toBeDefined();
    expect(result.securityThreat).toContain("비인가 접근");
  });

  it("should extract remediation steps from 보안대책 section", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.remediation).toBeDefined();
    expect(result.remediation!.length).toBeGreaterThanOrEqual(3);
    expect(result.remediation![0]).toContain("PreparedStatement");
  });

  it("should extract code examples with language and vulnerability status", () => {
    const result = parseWeaknessSection(sampleSection);
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(2);

    const vulnerableExample = result.codeExamples!.find(
      (e) => e.isVulnerable,
    );
    expect(vulnerableExample).toBeDefined();
    expect(vulnerableExample!.language).toBe("java");
    expect(vulnerableExample!.code).toContain("createStatement");

    const secureExample = result.codeExamples!.find((e) => !e.isVulnerable);
    expect(secureExample).toBeDefined();
    expect(secureExample!.language).toBe("java");
    expect(secureExample!.code).toContain("prepareStatement");
  });

  it("should handle section without code examples", () => {
    const sectionNoCode: Section = {
      title: "SR2-01. 부적절한 인가",
      pageStart: 1,
      pageEnd: 1,
      content: `SR2-01. 부적절한 인가

가. 개요
인증된 사용자가 권한 범위를 벗어난 기능에 접근

나. 보안위협
권한 없는 사용자가 중요 기능에 접근 가능

다. 보안대책
1) 접근제어 정책을 수립하여 적용`,
    };

    const result = parseWeaknessSection(sectionNoCode);
    expect(result.id).toBe("SR2-01");
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(0);
  });

  it("should handle section with minimal content", () => {
    const minSection: Section = {
      title: "SR3-01. 검사 시점과 사용 시점",
      pageStart: 1,
      pageEnd: 1,
      content: "SR3-01. 검사 시점과 사용 시점(TOCTOU)",
    };

    const result = parseWeaknessSection(minSection);
    expect(result.id).toBe("SR3-01");
    expect(result.name).toContain("검사 시점과 사용 시점");
  });
});
