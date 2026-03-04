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

import {
  queryPackage,
  getVulnerability,
  clearCache,
} from "../../src/apis/osv.js";
import type { OsvVulnerability, OsvResponse } from "../../src/apis/osv.js";

const sampleVulnerability: OsvVulnerability = {
  id: "GHSA-1234-abcd-5678",
  summary: "Cross-site scripting in example-package",
  details: "A detailed description of the vulnerability.",
  aliases: ["CVE-2023-99999"],
  severity: [{ type: "CVSS_V3", score: "7.5" }],
  affected: [
    {
      package: { name: "example-package", ecosystem: "npm" },
      ranges: [
        {
          type: "SEMVER",
          events: [{ introduced: "1.0.0" }, { fixed: "1.2.3" }],
        },
      ],
    },
  ],
  references: [
    { type: "ADVISORY", url: "https://example.com/advisory" },
  ],
};

const sampleQueryResponse: OsvResponse = {
  vulns: [sampleVulnerability],
};

function mockSuccessJson(data: unknown) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    statusText: "OK",
    json: async () => data,
  });
}

describe("OSV API Client", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    clearCache();
  });

  describe("queryPackage", () => {
    it("sends POST request with correct body", async () => {
      mockSuccessJson(sampleQueryResponse);

      const result = await queryPackage("example-package", "1.1.0", "npm");

      expect(mockFetch).toHaveBeenCalledOnce();
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toBe("https://api.osv.dev/v1/query");
      expect(options.method).toBe("POST");

      const body = JSON.parse(options.body);
      expect(body.package.name).toBe("example-package");
      expect(body.package.ecosystem).toBe("npm");
      expect(body.version).toBe("1.1.0");
    });

    it("returns parsed vulnerability list", async () => {
      mockSuccessJson(sampleQueryResponse);

      const result = await queryPackage("example-package", "1.1.0", "npm");

      expect(result.vulns).toHaveLength(1);
      expect(result.vulns[0].id).toBe("GHSA-1234-abcd-5678");
      expect(result.vulns[0].aliases).toContain("CVE-2023-99999");
      expect(result.vulns[0].affected[0].package.name).toBe("example-package");
    });

    it("normalizes empty response to { vulns: [] }", async () => {
      // OSV returns {} when no vulns found
      mockSuccessJson({});

      const result = await queryPackage("safe-package", "2.0.0", "npm");

      expect(result.vulns).toEqual([]);
    });

    it("returns cached response on second call", async () => {
      mockSuccessJson(sampleQueryResponse);

      const first = await queryPackage("example-package", "1.1.0", "npm");
      const second = await queryPackage("example-package", "1.1.0", "npm");

      expect(mockFetch).toHaveBeenCalledOnce();
      expect(first).toEqual(second);
    });

    it("throws error on HTTP failure", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      });

      await expect(
        queryPackage("example-package", "1.1.0", "npm")
      ).rejects.toThrow(/failed with status 500/i);
    });
  });

  describe("getVulnerability", () => {
    it("sends GET request to correct URL", async () => {
      mockSuccessJson(sampleVulnerability);

      await getVulnerability("GHSA-1234-abcd-5678");

      expect(mockFetch).toHaveBeenCalledOnce();
      const [url] = mockFetch.mock.calls[0];
      expect(url).toBe("https://api.osv.dev/v1/vulns/GHSA-1234-abcd-5678");
    });

    it("returns parsed vulnerability details", async () => {
      mockSuccessJson(sampleVulnerability);

      const result = await getVulnerability("GHSA-1234-abcd-5678");

      expect(result.id).toBe("GHSA-1234-abcd-5678");
      expect(result.summary).toBe("Cross-site scripting in example-package");
      expect(result.severity).toHaveLength(1);
      expect(result.severity[0].score).toBe("7.5");
      expect(result.references).toHaveLength(1);
    });

    it("returns cached response on second call", async () => {
      mockSuccessJson(sampleVulnerability);

      const first = await getVulnerability("GHSA-1234-abcd-5678");
      const second = await getVulnerability("GHSA-1234-abcd-5678");

      expect(mockFetch).toHaveBeenCalledOnce();
      expect(first).toEqual(second);
    });

    it("throws error on HTTP failure", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: "Not Found",
      });

      await expect(getVulnerability("NONEXISTENT")).rejects.toThrow(
        /failed with status 404/i
      );
    });
  });
});
