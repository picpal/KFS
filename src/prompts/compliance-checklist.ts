import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerComplianceChecklist(server: McpServer): void {
  server.prompt(
    "kfs_compliance_checklist",
    "시스템 유형별 한국 보안 컴플라이언스 체크리스트 생성",
    {
      systemType: z
        .enum(["web", "mobile", "api"])
        .describe("시스템 유형 (web | mobile | api)"),
      framework: z
        .string()
        .optional()
        .describe("사용 중인 프레임워크 (예: spring, django, express)"),
    },
    async ({ systemType, framework }) => {
      const systemTypeLabel: Record<string, string> = {
        web: "웹 애플리케이션",
        mobile: "모바일 애플리케이션",
        api: "API 서비스",
      };

      const systemLabel = systemTypeLabel[systemType] || systemType;
      const frameworkInfo = framework
        ? `\n사용 프레임워크: ${framework}`
        : "";

      const text = `당신은 한국 정보보안 컴플라이언스 전문가입니다.

다음 시스템에 대한 한국 보안 컴플라이언스 체크리스트를 생성해 주세요.

## 시스템 정보

- 시스템 유형: ${systemLabel}${frameworkInfo}

## 체크리스트 생성 요구사항

아래 한국 보안 기준을 모두 반영하여 체크리스트를 작성해 주세요:

### 1. ISMS-P 인증기준
- 관리체계 수립 및 운영
- 보호대책 요구사항
- 개인정보 처리 단계별 요구사항
- ${systemLabel}에 특히 관련되는 항목을 중심으로 작성

### 2. 개인정보보호법
- 개인정보 수집·이용·제공 관련 준수사항
- 개인정보 안전성 확보조치 기준
- 개인정보 처리방침 관련 사항

### 3. 행안부 소프트웨어 보안약점 49개
- ${systemLabel} 개발 시 반드시 점검해야 할 보안약점 항목
- 해당 시스템 유형에 특화된 보안약점 우선순위

## 출력 형식

각 체크리스트 항목은 다음 형식으로 작성해 주세요:

| 번호 | 기준 | 점검 항목 | 상세 설명 | 필수 여부 | 관련 법령/기준 |
|------|------|-----------|-----------|-----------|----------------|

체크리스트는 우선순위가 높은 항목부터 정렬하고, ${systemLabel}에 가장 관련성이 높은 항목을 중심으로 작성해 주세요.`;

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text },
          },
        ],
      };
    }
  );
}
