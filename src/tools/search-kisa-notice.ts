import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listNotices, searchNotices } from "../apis/kisa.js";

export function registerSearchKisaNotice(server: McpServer): void {
  server.tool(
    "kfs_search_kisa_notice",
    "KISA(한국인터넷진흥원) 보안공지를 검색합니다. 키워드로 최신 보안공지를 조회할 수 있습니다.",
    {
      keyword: z.string().optional().describe("검색 키워드"),
      page: z.number().optional().describe("페이지 번호 (기본값: 1)"),
    },
    async ({ keyword, page }) => {
      try {
        let notices;

        if (keyword) {
          notices = await searchNotices(keyword);
        } else {
          notices = await listNotices(page);
        }

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  totalResults: notices.length,
                  keyword: keyword ?? null,
                  notices,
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
                      : "KISA 보안공지 검색 중 오류가 발생했습니다.",
                  notices: [],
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
