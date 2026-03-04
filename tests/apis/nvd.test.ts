import { vi, describe, it, expect, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock config to enable caching by default
vi.mock("../../src/utils/config.js", () => ({
  loadConfig: () => ({
    nvdApiKey: undefined,
    cacheEnabled: true,
    debug: false,
  }),
}));

import {
  searchByCveId,
  searchByKeyword,
  searchByCwe,
  clearCache,
} from "../../src/apis/nvd.js";
import type { NvdCveResponse } from "../../src/apis/nvd.js";

const sampleResponse: NvdCveResponse = {
  totalResults: 1,
  vulnerabilities: [
    {
      cve: {
        id: "CVE-2023-12345",
        descriptions: [
          { lang: "en", value: "A test vulnerability" },
          { lang: "ko", value: "테스트 취약점" },
        ],
        metrics: {
          cvssMetricV31: [
            {
              cvssData: {
                baseScore: 7.5,
                baseSeverity: "HIGH",
              },
            },
          ],
        },
        weaknesses: [
          {
            description: [{ lang: "en", value: "CWE-79" }],
          },
        ],
        references: [
          { url: "https://example.com/advisory", source: "vendor" },
        ],
        published: "2023-06-15T10:00:00.000",
        lastModified: "2023-06-16T12:00:00.000",
      },
    },
  ],
};

function mockSuccessResponse(data: unknown) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    statusText: "OK",
    json: async () => data,
  });
}

describe("NVD API Client", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    clearCache();
  });

  describe("searchByCveId", () => {
    it("fetches CVE by ID and returns parsed response", async () => {
      mockSuccessResponse(sampleResponse);

      const result = await searchByCveId("CVE-2023-12345");

      expect(mockFetch).toHaveBeenCalledOnce();
      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("cveId=CVE-2023-12345");
      expect(result.totalResults).toBe(1);
      expect(result.vulnerabilities).toHaveLength(1);
      expect(result.vulnerabilities[0].cve.id).toBe("CVE-2023-12345");
      expect(result.vulnerabilities[0].cve.metrics?.cvssMetricV31?.[0].cvssData.baseScore).toBe(7.5);
    });

    it("returns cached response on second call", async () => {
      mockSuccessResponse(sampleResponse);

      const first = await searchByCveId("CVE-2023-12345");
      const second = await searchByCveId("CVE-2023-12345");

      expect(mockFetch).toHaveBeenCalledOnce();
      expect(first).toEqual(second);
    });

    it("makes separate requests for different CVE IDs", async () => {
      const otherResponse: NvdCveResponse = {
        totalResults: 0,
        vulnerabilities: [],
      };
      mockSuccessResponse(sampleResponse);
      mockSuccessResponse(otherResponse);

      await searchByCveId("CVE-2023-12345");
      const second = await searchByCveId("CVE-2023-99999");

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(second.totalResults).toBe(0);
    });
  });

  describe("searchByKeyword", () => {
    it("fetches CVEs by keyword", async () => {
      mockSuccessResponse(sampleResponse);

      const result = await searchByKeyword("sql injection");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("keywordSearch=sql+injection");
      expect(result.totalResults).toBe(1);
    });
  });

  describe("searchByCwe", () => {
    it("fetches CVEs by CWE ID", async () => {
      mockSuccessResponse(sampleResponse);

      const result = await searchByCwe("CWE-79");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("cweId=CWE-79");
      expect(result.totalResults).toBe(1);
    });
  });

  describe("error handling", () => {
    it("throws descriptive error on 403 (rate limit)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: "Forbidden",
      });

      await expect(searchByCveId("CVE-2023-12345")).rejects.toThrow(
        /rate limit exceeded.*403/i
      );
    });

    it("throws descriptive error on 429 (rate limit)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
      });

      await expect(searchByKeyword("test")).rejects.toThrow(
        /rate limit exceeded.*429/i
      );
    });

    it("throws error on other HTTP failures", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      });

      await expect(searchByCwe("CWE-79")).rejects.toThrow(
        /failed with status 500/i
      );
    });
  });

  describe("API key header", () => {
    it("adds apiKey header when NVD_API_KEY is configured", async () => {
      // Re-mock config with an API key
      const configModule = await import("../../src/utils/config.js");
      vi.spyOn(configModule, "loadConfig").mockReturnValue({
        nvdApiKey: "test-api-key-123",
        cacheEnabled: false,
        debug: false,
      });

      mockSuccessResponse(sampleResponse);

      // Need to re-import to pick up the new mock — but since nvdFetch reads config
      // each call, we can just call directly
      const { searchByCveId: searchFn } = await import("../../src/apis/nvd.js");
      await searchFn("CVE-2023-12345");

      const callOptions = mockFetch.mock.calls[0][1] as { headers: Record<string, string> };
      expect(callOptions.headers.apiKey).toBe("test-api-key-123");

      vi.restoreAllMocks();
    });
  });
});
