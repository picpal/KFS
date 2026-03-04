import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchISMSP } from "../knowledge/search.js";
import { loadISMSPDomains } from "../knowledge/loader.js";

export function registerCheckIsmsp(server: McpServer): void {
  server.tool(
    "kfs_check_ismsp",
    "ISMS-P 인증기준 체크리스트를 조회합니다. 도메인별, 키워드별로 필터링하고 기술적 보호조치 관련 항목만 조회할 수 있습니다.",
    {
      domain: z.string().optional().describe("도메인 코드 (1: 관리체계, 2: 보호대책, 3: 개인정보)"),
      keyword: z.string().optional().describe("검색 키워드"),
      techOnly: z.boolean().optional().describe("기술적 항목만 조회 (행안부 보안약점/CWE 연관 항목)"),
    },
    async ({ domain, keyword, techOnly }) => {
      const items = searchISMSP({ query: keyword, domain, techOnly });
      const domains = loadISMSPDomains();

      const domainInfo = domain
        ? domains.find((d) => d.code === domain)
        : null;

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                filter: { domain: domainInfo ?? domain ?? "all", keyword, techOnly },
                totalItems: items.length,
                items: items.map((item) => ({
                  code: item.code,
                  name: item.name,
                  domainName: item.domainName,
                  description: item.description,
                  detailedChecks: item.detailedChecks,
                  relatedMOIS: item.relatedMOIS,
                  relatedCWE: item.relatedCWE,
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );
}
