import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSecureCodeReview } from "./secure-code-review.js";
import { registerComplianceChecklist } from "./compliance-checklist.js";
import { registerVulnerabilityReport } from "./vulnerability-report.js";
import { registerEgovframeReview } from "./egovframe-review.js";

export function registerPrompts(server: McpServer): void {
  registerSecureCodeReview(server);
  registerComplianceChecklist(server);
  registerVulnerabilityReport(server);
  registerEgovframeReview(server);
}
