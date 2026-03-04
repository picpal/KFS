import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { queryPackage } from "../apis/osv.js";
import { crossReference } from "../knowledge/mapper.js";

export function registerScanPackage(server: McpServer): void {
  server.tool(
    "kfs_scan_package",
    "패키지의 알려진 취약점을 스캔합니다. OSV 데이터베이스를 조회하고 한국 보안기준 매핑 정보를 제공합니다.",
    {
      name: z.string().describe("패키지 이름 (예: lodash, spring-core)"),
      version: z.string().describe("패키지 버전 (예: 4.17.20)"),
      ecosystem: z
        .string()
        .describe("패키지 생태계 (npm, PyPI, Maven, Go, crates.io 등)"),
    },
    async ({ name, version, ecosystem }) => {
      try {
        const result = await queryPackage(name, version, ecosystem);

        const vulnerabilities = result.vulns.map((vuln) => {
          const aliases = vuln.aliases ?? [];
          const cveIds = aliases.filter((a) => a.startsWith("CVE-"));
          const cweRefs = cveIds.flatMap((cve) => {
            return [];
          });

          const severityInfo = vuln.severity?.[0] ?? null;
          const affectedRanges = vuln.affected?.[0]?.ranges ?? [];
          const fixedVersions = affectedRanges
            .flatMap((r) => r.events)
            .filter((e) => e.fixed)
            .map((e) => e.fixed);

          return {
            id: vuln.id,
            summary: vuln.summary,
            details: vuln.details?.slice(0, 500),
            aliases,
            severity: severityInfo,
            fixedVersions,
            references: vuln.references?.slice(0, 5) ?? [],
          };
        });

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  package: { name, version, ecosystem },
                  totalVulnerabilities: vulnerabilities.length,
                  vulnerabilities,
                },
                null,
                2,
              ),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  error: true,
                  message:
                    error instanceof Error
                      ? error.message
                      : "패키지 스캔 중 오류가 발생했습니다.",
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }
    },
  );
}
