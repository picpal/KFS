import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { crossReference } from "../knowledge/mapper.js";
import { searchWeaknesses } from "../knowledge/search.js";

export function registerCrossReference(server: McpServer): void {
  server.tool(
    "kfs_cross_reference",
    "CWE, 행안부 보안약점, ISMS-P 코드 간의 교차 매핑을 조회합니다. 하나의 기준에서 관련된 모든 한국 보안기준을 찾을 수 있습니다.",
    {
      id: z.string().describe("조회할 ID (예: CWE-89, SR1-01, 2.7.2, PM-03)"),
      type: z
        .enum(["cwe", "mois", "ismsp", "privacy", "keyword"])
        .describe("ID 유형: cwe, mois (행안부), ismsp, privacy, keyword (키워드 검색)"),
    },
    async ({ id, type }) => {
      const references = crossReference(id, type);

      if (references.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  query: { id, type },
                  result: "no_mapping_found",
                  message: `'${id}' (${type})에 대한 교차 매핑 정보를 찾을 수 없습니다.`,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      const enrichedRefs = references.map((ref) => {
        const relatedWeaknesses = ref.mois49Ids.map((moisId) => {
          const weaknesses = searchWeaknesses({ query: moisId });
          const w = weaknesses.find((item) => item.id === moisId);
          return w
            ? { id: w.id, name: w.name, severity: w.severity }
            : { id: moisId, name: "Unknown", severity: "중" as const };
        });

        return {
          cweId: ref.cweId,
          cweName: ref.cweName,
          mois49: relatedWeaknesses,
          ismspCodes: ref.ismspCodes,
          privacyMeasures: ref.privacyMeasures,
          mobileEgovIds: ref.mobileEgovIds,
          commonCvePatterns: ref.commonCvePatterns,
        };
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                query: { id, type },
                totalMappings: enrichedRefs.length,
                mappings: enrichedRefs,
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
