import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerSecureCodeReview(server: McpServer): void {
  server.prompt(
    "kfs_secure_code_review",
    "한국 보안기준(행안부 49개, ISMS-P) 기반 시큐어 코드 리뷰",
    {
      code: z.string().describe("리뷰할 소스 코드"),
      language: z.string().describe("프로그래밍 언어 (예: java, python, javascript)"),
      standard: z
        .string()
        .optional()
        .describe("적용할 보안 기준 (mois49 | ismsp, 기본값: mois49)"),
    },
    async ({ code, language, standard }) => {
      const appliedStandard = standard || "mois49";

      const standardLabel =
        appliedStandard === "ismsp"
          ? "ISMS-P 인증기준"
          : "행정안전부 소프트웨어 보안약점 49개 항목";

      const text = `당신은 한국 보안 기준에 정통한 시큐어 코딩 전문가입니다.

아래 ${language} 코드를 ${standardLabel} 기준으로 시큐어 코드 리뷰를 수행해 주세요.

## 리뷰 대상 코드

\`\`\`${language}
${code}
\`\`\`

## 리뷰 요구사항

1. **보안약점 진단**: 행안부 49개 소프트웨어 보안약점 항목 중 해당 코드에서 발견되는 보안약점을 식별하세요.
2. **ISMS-P 연관 분석**: 발견된 보안약점이 ISMS-P 인증기준의 어떤 항목과 관련되는지 매핑하세요.
3. **CWE 매핑**: 각 보안약점에 해당하는 CWE(Common Weakness Enumeration) ID를 명시하세요.
4. **위험도 평가**: 각 보안약점의 위험도를 상/중/하로 평가하세요.
5. **개선 방안**: 각 보안약점에 대한 구체적인 시큐어 코딩 개선 코드를 제시하세요.

## 출력 형식

각 발견 항목에 대해 다음 형식으로 작성해 주세요:

### [보안약점 ID] 보안약점명
- **행안부 항목**: SR분류-번호
- **CWE**: CWE-XXX
- **ISMS-P 관련 항목**: 해당 항목 코드
- **위험도**: 상/중/하
- **설명**: 해당 보안약점에 대한 설명
- **발견 위치**: 코드 내 위치
- **개선 코드**: 수정된 코드 예시

발견된 보안약점이 없는 경우, 코드가 안전한 이유를 설명해 주세요.`;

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
