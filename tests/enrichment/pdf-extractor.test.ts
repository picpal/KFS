import { describe, it, expect } from "vitest";
import {
  detectSections,
  type PageText,
  type Section,
} from "../../src/enrichment/pdf-extractor.js";

describe("detectSections", () => {
  it("should detect sections from SR ID patterns", () => {
    const pages: PageText[] = [
      {
        pageNumber: 1,
        text: "SR1-01. SQL 삽입(SQL Injection)\n\n가. 개요\n검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용되어...",
      },
      {
        pageNumber: 2,
        text: "나. 보안위협\nSQL 삽입 공격은 데이터베이스에 대한 비인가 접근을 허용...\n\n다. 보안대책\n1) PreparedStatement 사용",
      },
      {
        pageNumber: 3,
        text: "라. 코드예제\n■ 나쁜 예 (Java)\nString query = \"SELECT * FROM users WHERE id = '\" + userInput + \"'\";",
      },
      {
        pageNumber: 4,
        text: "SR1-02. 경로 조작 및 자원 삽입(Path Traversal)\n\n가. 개요\n검증되지 않은 외부 입력값이 파일 경로에 사용되어...",
      },
      {
        pageNumber: 5,
        text: "나. 보안위협\n경로 조작 공격으로 시스템 파일 접근 가능...\n\n다. 보안대책\n1) 입력값 필터링",
      },
    ];

    const sections = detectSections(pages);

    expect(sections.length).toBe(2);
    expect(sections[0].title).toContain("SR1-01");
    expect(sections[0].pageStart).toBe(1);
    expect(sections[0].pageEnd).toBe(3);
    expect(sections[0].content).toContain("SQL 삽입");
    expect(sections[0].content).toContain("보안대책");

    expect(sections[1].title).toContain("SR1-02");
    expect(sections[1].pageStart).toBe(4);
    expect(sections[1].pageEnd).toBe(5);
    expect(sections[1].content).toContain("경로 조작");
  });

  it("should detect sections from Korean section headers (가, 나, 다, 라)", () => {
    const pages: PageText[] = [
      {
        pageNumber: 1,
        text: "SR2-01. 부적절한 인가(Improper Authorization)\n\n가. 개요\n인증된 사용자가 권한 범위를 벗어나...",
      },
    ];

    const sections = detectSections(pages);

    expect(sections.length).toBe(1);
    expect(sections[0].title).toContain("SR2-01");
    expect(sections[0].content).toContain("부적절한 인가");
  });

  it("should return an empty array for empty pages", () => {
    const pages: PageText[] = [];
    const sections = detectSections(pages);
    expect(sections).toEqual([]);
  });

  it("should return an empty array when no section patterns are found", () => {
    const pages: PageText[] = [
      {
        pageNumber: 1,
        text: "이것은 일반 텍스트입니다. 보안약점 관련 내용이 없습니다.",
      },
      {
        pageNumber: 2,
        text: "목차\n1. 개요\n2. 보안약점 목록\n3. 참고문헌",
      },
    ];

    const sections = detectSections(pages);
    expect(sections).toEqual([]);
  });

  it("should handle a single-page section", () => {
    const pages: PageText[] = [
      {
        pageNumber: 10,
        text: "SR7-01. 잘못된 세션에 의한 데이터 정보노출\n\n가. 개요\n다중 스레드 환경에서...\n\n나. 보안대책\n1) ThreadLocal 사용",
      },
    ];

    const sections = detectSections(pages);

    expect(sections.length).toBe(1);
    expect(sections[0].title).toContain("SR7-01");
    expect(sections[0].pageStart).toBe(10);
    expect(sections[0].pageEnd).toBe(10);
  });

  it("should handle multiple sections starting on the same page", () => {
    const pages: PageText[] = [
      {
        pageNumber: 1,
        text: "SR1-01. SQL 삽입\n가. 개요\n간단한 설명\n\nSR1-02. 경로 조작\n가. 개요\n간단한 설명",
      },
    ];

    const sections = detectSections(pages);

    expect(sections.length).toBe(2);
    expect(sections[0].title).toContain("SR1-01");
    expect(sections[1].title).toContain("SR1-02");
    // Both on the same page
    expect(sections[0].pageStart).toBe(1);
    expect(sections[1].pageStart).toBe(1);
  });

  it("should handle SR IDs across all 7 categories", () => {
    const pages: PageText[] = [
      { pageNumber: 1, text: "SR1-01. 입력 검증\n가. 개요\n설명" },
      { pageNumber: 2, text: "SR2-01. 보안기능\n가. 개요\n설명" },
      { pageNumber: 3, text: "SR3-01. 시간 및 상태\n가. 개요\n설명" },
      { pageNumber: 4, text: "SR4-01. 에러 처리\n가. 개요\n설명" },
      { pageNumber: 5, text: "SR5-01. 코드 오류\n가. 개요\n설명" },
      { pageNumber: 6, text: "SR6-01. 캡슐화\n가. 개요\n설명" },
      { pageNumber: 7, text: "SR7-01. API 오용\n가. 개요\n설명" },
    ];

    const sections = detectSections(pages);
    expect(sections.length).toBe(7);

    for (let i = 0; i < 7; i++) {
      expect(sections[i].title).toContain(`SR${i + 1}-01`);
    }
  });
});
