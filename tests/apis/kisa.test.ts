import { vi, describe, it, expect, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

vi.mock("../../src/utils/config.js", () => ({
  loadConfig: () => ({
    nvdApiKey: undefined,
    cacheEnabled: true,
    debug: false,
  }),
}));

import { listNotices, searchNotices, clearCache } from "../../src/apis/kisa.js";

const sampleHtml = `
<html>
<body>
<table>
  <thead>
    <tr><th>번호</th><th>제목</th><th>분류</th><th>날짜</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>1234</td>
      <td><a href="/kr/bbs/view.do?bbsId=B0000133&nttId=1234">Apache Log4j 보안 업데이트 권고</a></td>
      <td>보안공지</td>
      <td>2023-12-15</td>
    </tr>
    <tr>
      <td>1233</td>
      <td><a href="/kr/bbs/view.do?bbsId=B0000133&nttId=1233">MS 12월 보안 위협에 따른 정기 보안 업데이트 권고</a></td>
      <td>보안공지</td>
      <td>2023-12-13</td>
    </tr>
  </tbody>
</table>
</body>
</html>
`;

function mockHtmlResponse(html: string) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    statusText: "OK",
    text: async () => html,
  });
}

describe("KISA Security Notice Scraper", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    clearCache();
  });

  describe("listNotices", () => {
    it("fetches and parses security notices from HTML", async () => {
      mockHtmlResponse(sampleHtml);

      const notices = await listNotices();

      expect(mockFetch).toHaveBeenCalledOnce();
      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("bbsId=B0000133");
      expect(calledUrl).toContain("pageIndex=1");

      expect(notices).toHaveLength(2);
      expect(notices[0].id).toBe("1234");
      expect(notices[0].title).toBe("Apache Log4j 보안 업데이트 권고");
      expect(notices[0].date).toBe("2023-12-15");
      expect(notices[0].url).toContain("boho.or.kr");
      expect(notices[0].category).toBe("보안공지");
    });

    it("passes page number as query parameter", async () => {
      mockHtmlResponse(sampleHtml);

      await listNotices(3);

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("pageIndex=3");
    });

    it("returns cached response on second call", async () => {
      mockHtmlResponse(sampleHtml);

      const first = await listNotices();
      const second = await listNotices();

      expect(mockFetch).toHaveBeenCalledOnce();
      expect(first).toEqual(second);
    });

    it("returns empty array on network failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const notices = await listNotices();

      expect(notices).toEqual([]);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("Failed to fetch KISA notices")
      );

      warnSpy.mockRestore();
    });

    it("returns empty array on HTTP error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
      });
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const notices = await listNotices();

      expect(notices).toEqual([]);
      expect(warnSpy).toHaveBeenCalled();

      warnSpy.mockRestore();
    });
  });

  describe("searchNotices", () => {
    it("fetches notices with search keyword", async () => {
      mockHtmlResponse(sampleHtml);

      const notices = await searchNotices("Apache");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("searchWrd=Apache");
      expect(calledUrl).toContain("searchCnd=1");
      expect(notices).toHaveLength(2);
    });

    it("encodes Korean keywords properly", async () => {
      mockHtmlResponse(sampleHtml);

      await searchNotices("보안 취약점");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("searchWrd=");
      // Encoded Korean characters
      expect(calledUrl).toContain(encodeURIComponent("보안 취약점"));
    });

    it("returns cached response on repeated search", async () => {
      mockHtmlResponse(sampleHtml);

      const first = await searchNotices("Apache");
      const second = await searchNotices("Apache");

      expect(mockFetch).toHaveBeenCalledOnce();
      expect(first).toEqual(second);
    });

    it("returns empty array on network failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("DNS resolution failed"));
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const notices = await searchNotices("test");

      expect(notices).toEqual([]);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("Failed to search KISA notices")
      );

      warnSpy.mockRestore();
    });
  });

  describe("HTML parsing edge cases", () => {
    it("handles empty table body", async () => {
      const emptyHtml = `
        <html><body>
          <table><thead><tr><th>번호</th></tr></thead><tbody></tbody></table>
        </body></html>
      `;
      mockHtmlResponse(emptyHtml);

      const notices = await listNotices();
      expect(notices).toEqual([]);
    });

    it("handles rows with insufficient cells", async () => {
      const sparseHtml = `
        <html><body>
          <table><tbody>
            <tr><td>only one cell</td></tr>
            <tr><td>1234</td><td><a href="/test">Valid</a></td><td>2023-01-01</td></tr>
          </tbody></table>
        </body></html>
      `;
      mockHtmlResponse(sparseHtml);

      const notices = await listNotices();
      expect(notices).toHaveLength(1);
      expect(notices[0].id).toBe("1234");
    });
  });
});
