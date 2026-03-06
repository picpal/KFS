import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchWeaknesses } from "../knowledge/search.js";

export function registerDiagnoseWeakness(server: McpServer): void {
  server.tool(
    "kfs_diagnose_weakness",
    "코드에서 행안부 49개 보안약점을 진단합니다. 코드와 언어를 입력하면 관련 보안약점, 진단기준, 안전한 코드 예시를 제공합니다.",
    {
      code: z.string().describe("진단할 소스코드"),
      language: z.string().describe("프로그래밍 언어 (java, python, c, javascript 등)"),
      category: z.string().optional().describe("카테고리 필터 (SR1~SR7)"),
    },
    async ({ code, language, category }) => {
      const codeLower = code.toLowerCase();
      const weaknesses = searchWeaknesses({ category });

      const matched = weaknesses.filter((w) => {
        const patterns = getDetectionPatterns(w.id, language);
        return patterns.some((p) => codeLower.includes(p.toLowerCase()));
      });

      if (matched.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  result: "no_weakness_detected",
                  message:
                    "정적 패턴 매칭으로는 보안약점이 탐지되지 않았습니다. 더 정밀한 분석을 위해 kfs_secure_code_review 프롬프트를 사용해 보세요.",
                  analyzedLanguage: language,
                  codeLength: code.length,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      const results = matched.map((w) => ({
        id: w.id,
        name: w.name,
        nameEn: w.nameEn,
        severity: w.severity,
        cweIds: w.cweIds,
        description: w.description,
        diagnosisCriteria: w.diagnosisCriteria,
        remediation: w.remediation,
        ...(w.securityThreat ? { securityThreat: w.securityThreat } : {}),
        secureExample: w.codeExamples.secure
          .filter((ex) => ex.language.toLowerCase() === language.toLowerCase())
          .slice(0, 1),
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                result: "weaknesses_detected",
                count: results.length,
                analyzedLanguage: language,
                weaknesses: results,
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

function getDetectionPatterns(
  weaknessId: string,
  language: string,
): string[] {
  const lang = language.toLowerCase();
  const patterns: Record<string, Record<string, string[]>> = {
    "SR1-01": {
      java: ["createStatement", "executeQuery", '+', "Statement"],
      python: ["execute(", "cursor.execute", "f\"SELECT", "f'SELECT"],
      javascript: ["query(", "raw("],
      default: ["SELECT", "INSERT", "UPDATE", "DELETE"],
    },
    "SR1-02": {
      java: ["eval(", "ScriptEngine", "Runtime.exec"],
      python: ["eval(", "exec(", "compile("],
      javascript: ["eval(", "Function(", "setTimeout("],
      default: ["eval("],
    },
    "SR1-03": {
      default: ["..", "getParameter", "fileName", "filePath"],
    },
    "SR1-04": {
      java: ["println(", "getParameter", "out.print"],
      javascript: ["innerHTML", "document.write", "outerHTML"],
      default: ["innerHTML", "document.write"],
    },
    "SR1-05": {
      java: ["Runtime.getRuntime().exec", "ProcessBuilder"],
      python: ["os.system(", "subprocess", "os.popen"],
      default: ["exec(", "system(", "popen("],
    },
    "SR1-06": {
      default: ["upload", "multipart", "getSubmittedFileName"],
    },
    "SR1-08": {
      default: ["csrf"],
    },
    "SR1-09": {
      default: ["openConnection", "HttpURLConnection", "fetch(", "axios"],
    },
    "SR1-15": {
      java: ["DocumentBuilderFactory", "SAXParser", "XMLReader"],
      default: ["xml", "parse", "DOCTYPE"],
    },
    "SR2-04": {
      default: ["MD5", "SHA-1", "DES", "RC4", "SHA1"],
    },
    "SR2-05": {
      default: ["http://", "password", "cleartext"],
    },
    "SR2-06": {
      default: ["password", "apiKey", "secret", "credential"],
    },
    "SR2-08": {
      java: ["new Random(", "java.util.Random"],
      default: ["Math.random", "random("],
    },
    "SR4-01": {
      default: ["printStackTrace", "e.getMessage", "stackTrace"],
    },
    "SR4-02": {
      default: ["catch"],
    },
    "SR5-01": {
      default: [".length", ".size(", "toString("],
    },
    "SR5-05": {
      java: ["ObjectInputStream", "readObject("],
      default: ["deserialize", "unserialize", "pickle.load"],
    },
    "SR6-02": {
      default: ["DEBUG", "TODO", "FIXME", "console.log"],
    },
  };

  const weaknessPatterns = patterns[weaknessId];
  if (!weaknessPatterns) return [];

  return weaknessPatterns[lang] ?? weaknessPatterns["default"] ?? [];
}
