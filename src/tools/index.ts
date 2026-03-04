import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDiagnoseWeakness } from "./diagnose-weakness.js";
import { registerLookupVulnerability } from "./lookup-vulnerability.js";
import { registerSearchKisaNotice } from "./search-kisa-notice.js";
import { registerScanPackage } from "./scan-package.js";
import { registerCrossReference } from "./cross-reference.js";
import { registerCheckIsmsp } from "./check-ismsp.js";
import { registerEgovframeGuide } from "./egovframe-guide.js";

export function registerTools(server: McpServer): void {
  registerDiagnoseWeakness(server);
  registerLookupVulnerability(server);
  registerSearchKisaNotice(server);
  registerScanPackage(server);
  registerCrossReference(server);
  registerCheckIsmsp(server);
  registerEgovframeGuide(server);
}
