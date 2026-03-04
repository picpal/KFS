import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerEgovframeReview(server: McpServer): void {
  server.prompt(
    "kfs_egovframe_review",
    "전자정부 프레임워크 보안 설정 리뷰",
    {
      configXml: z
        .string()
        .describe(
          "리뷰할 전자정부 프레임워크 XML 또는 Java 설정 파일 내용"
        ),
    },
    async ({ configXml }) => {
      const text = `당신은 전자정부 표준프레임워크(eGovFrame) 보안 설정 전문가입니다.

아래 전자정부 프레임워크 설정 파일을 보안 관점에서 리뷰해 주세요.

## 리뷰 대상 설정

\`\`\`xml
${configXml}
\`\`\`

## 리뷰 요구사항

다음 보안 항목을 중심으로 설정 파일을 점검해 주세요:

### 1. 인증 및 권한 설정
- Spring Security 설정의 적절성
- 인증 방식(폼 기반, 토큰 기반 등) 보안성
- 권한(Role) 설정의 적절성
- 세션 관리 설정 (타임아웃, 동시 세션 제한 등)

### 2. 입력값 검증
- XSS 필터 설정
- CSRF 방어 설정
- SQL Injection 방어 관련 설정
- 파라미터 검증 설정

### 3. 암호화 설정
- 비밀번호 암호화 방식 (bcrypt, PBKDF2 등)
- 통신 암호화 (HTTPS/TLS) 설정
- 중요 정보 암호화 설정

### 4. 로깅 및 감사
- 보안 이벤트 로깅 설정
- 감사 추적(audit trail) 설정
- 로그 내 민감정보 노출 여부

### 5. 에러 처리
- 에러 페이지 설정 (정보 노출 방지)
- 예외 처리 설정

### 6. 전자정부 프레임워크 보안 모듈
- 전자정부 프레임워크 보안 모듈 적용 여부
- 시큐어 코딩 가이드 준수 여부

## 출력 형식

각 점검 항목에 대해 다음 형식으로 작성해 주세요:

### [항목명]
- **현재 설정**: 현재 설정 내용 요약
- **보안 수준**: 양호/미흡/취약
- **행안부 보안약점 연관**: 관련 보안약점 항목 (해당 시)
- **문제점**: 발견된 보안 문제 설명
- **개선 권고**: 구체적인 설정 변경 방법 및 코드 예시

마지막에 전체 보안 설정에 대한 종합 평가와 우선 조치사항을 요약해 주세요.`;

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
