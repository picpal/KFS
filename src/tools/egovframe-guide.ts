import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchEgovframeSecurity } from "../knowledge/search.js";

export function registerEgovframeGuide(server: McpServer): void {
  server.tool(
    "kfs_egovframe_guide",
    "전자정부 프레임워크 보안 설정 가이드를 조회합니다. 인증, XSS 방지, SQL Injection 방지, 파일 업로드, 세션 관리, 에러 처리 등의 토픽별 설정 가이드를 제공합니다.",
    {
      topic: z
        .string()
        .optional()
        .describe(
          "토픽 (authentication, xss-prevention, sql-injection, file-upload, session-management, error-handling). 미지정 시 전체 가이드 반환",
        ),
    },
    async ({ topic }) => {
      const items = searchEgovframeSecurity(topic);

      if (items.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  result: "not_found",
                  message: `'${topic}' 토픽에 대한 보안 설정 가이드를 찾을 수 없습니다.`,
                  availableTopics: [
                    "authentication",
                    "xss-prevention",
                    "sql-injection",
                    "file-upload",
                    "session-management",
                    "error-handling",
                  ],
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                topic: topic ?? "all",
                totalItems: items.length,
                items: items.map((item) => ({
                  id: item.id,
                  topic: item.topic,
                  title: item.title,
                  description: item.description,
                  xmlConfig: item.xmlConfig,
                  javaConfig: item.javaConfig,
                  properties: item.properties,
                  notes: item.notes,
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
