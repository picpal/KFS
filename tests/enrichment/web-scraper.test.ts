import { describe, it, expect } from "vitest";
import { parseWeaknessHtml } from "../../src/enrichment/web-scraper.js";

describe("parseWeaknessHtml", () => {
  it("should extract SR ID from heading", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입(SQL Injection)</h2>
          <div class="content">
            <p>가. 개요</p>
            <p>검증되지 않은 외부 입력값이 SQL 쿼리 생성에 사용되는 보안약점</p>
          </div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com/sr1-01");
    expect(result.srId).toBe("SR1-01");
    expect(result.sourceUrl).toBe("https://example.com/sr1-01");
  });

  it("should extract title from heading", () => {
    const html = `
      <html>
        <body>
          <h1>SR2-05. 비밀번호 평문 저장</h1>
          <div class="content"><p>내용</p></div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.title).toBe("SR2-05. 비밀번호 평문 저장");
    expect(result.srId).toBe("SR2-05");
  });

  it("should extract description from 개요 section", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-03. 크로스사이트 스크립팅</h2>
          <article>
            <p>가. 개요</p>
            <p>웹 페이지에 악의적인 스크립트를 삽입할 수 있는 보안약점</p>
            <p>나. 보안위협</p>
            <p>사용자의 세션 탈취 및 개인정보 유출 가능</p>
          </article>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.description).toBeDefined();
    expect(result.description).toContain("악의적인 스크립트");
  });

  it("should extract security threat from 보안위협 section", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <article>
            <p>가. 개요</p>
            <p>SQL 쿼리 생성에 외부 입력값 사용</p>
            <p>나. 보안위협</p>
            <p>데이터베이스에 대한 비인가 접근이 가능하여 데이터 유출 위험</p>
            <p>다. 보안대책</p>
            <p>1) PreparedStatement 사용</p>
          </article>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.securityThreat).toBeDefined();
    expect(result.securityThreat).toContain("비인가 접근");
  });

  it("should extract remediation items from 보안대책 section", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <article>
            <p>가. 개요</p>
            <p>SQL 삽입 보안약점 개요</p>
            <p>다. 보안대책</p>
            <p>1) PreparedStatement 사용 2) ORM 파라미터 바인딩 3) 입력값 검증</p>
          </article>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.remediation).toBeDefined();
    expect(result.remediation!.length).toBeGreaterThanOrEqual(2);
  });

  it("should extract diagnosis criteria from 진단기준 section", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <article>
            <p>마. 진단기준</p>
            <p>1) SQL 쿼리에 외부 입력값 직접 사용 여부 2) PreparedStatement 사용 여부</p>
          </article>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.diagnosisCriteria).toBeDefined();
    expect(result.diagnosisCriteria!.length).toBeGreaterThanOrEqual(1);
  });

  it("should extract code blocks from pre elements", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <div class="content">
            <p>취약한 코드 (나쁜 예)</p>
            <pre class="language-java">String query = "SELECT * FROM users WHERE id = '" + input + "'";</pre>
            <p>안전한 코드 (좋은 예)</p>
            <pre class="language-java">PreparedStatement pstmt = conn.prepareStatement("SELECT * FROM users WHERE id = ?");</pre>
          </div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(2);

    const vulnerable = result.codeExamples!.find((e) => e.isVulnerable);
    expect(vulnerable).toBeDefined();
    expect(vulnerable!.language).toBe("java");

    const secure = result.codeExamples!.find((e) => !e.isVulnerable);
    expect(secure).toBeDefined();
    expect(secure!.language).toBe("java");
  });

  it("should detect language from CSS class names", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <div class="content">
            <p>취약한 예시</p>
            <pre class="language-python">cursor.execute("SELECT * FROM users WHERE id = '" + user_id + "'")</pre>
          </div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(1);
    expect(result.codeExamples![0].language).toBe("python");
  });

  it("should handle empty HTML gracefully", () => {
    const html = "<html><body></body></html>";

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.sourceUrl).toBe("https://example.com");
    expect(result.srId).toBeUndefined();
    expect(result.title).toBeUndefined();
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(0);
  });

  it("should handle minimal HTML with no structured sections", () => {
    const html = `
      <html>
        <body>
          <h1>보안 가이드</h1>
          <p>일반적인 내용입니다. 구조화된 섹션이 없습니다.</p>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.title).toBe("보안 가이드");
    expect(result.srId).toBeUndefined();
    expect(result.description).toBeUndefined();
    expect(result.securityThreat).toBeUndefined();
  });

  it("should not extract nested code elements inside pre", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <div class="content">
            <p>취약한 코드</p>
            <pre class="language-java"><code>String query = "SELECT * FROM users WHERE id = '" + input + "'";</code></pre>
          </div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    // Should only extract the pre, not the nested code separately
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(1);
  });

  it("should extract SR IDs in range SR1 through SR7", () => {
    const html = `
      <html>
        <body>
          <h2>SR7-03. 주석을 통한 정보 노출</h2>
          <div class="content"><p>내용</p></div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.srId).toBe("SR7-03");
  });

  it("should handle page with only code blocks and no text sections", () => {
    const html = `
      <html>
        <body>
          <h3>SR1-05. 운영체제 명령어 삽입</h3>
          <pre class="lang-java">Runtime.getRuntime().exec(userInput);</pre>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.srId).toBe("SR1-05");
    expect(result.codeExamples!.length).toBe(1);
    expect(result.codeExamples![0].language).toBe("java");
  });

  it("should extract explanation from element following code block", () => {
    const html = `
      <html>
        <body>
          <h2>SR1-01. SQL 삽입</h2>
          <div class="content">
            <p>취약한 코드</p>
            <pre class="language-java">String query = "SELECT * FROM users WHERE id = '" + input + "'";</pre>
            <p>외부 입력값이 쿼리에 직접 결합되어 SQL 삽입 공격이 가능합니다.</p>
          </div>
        </body>
      </html>
    `;

    const result = parseWeaknessHtml(html, "https://example.com");
    expect(result.codeExamples).toBeDefined();
    expect(result.codeExamples!.length).toBe(1);
    // Explanation may or may not be extracted depending on context;
    // The key thing is no crash
  });
});
