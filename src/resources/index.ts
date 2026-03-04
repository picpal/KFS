import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerMois49Resources } from "./mois49.js";
import { registerIsmspResources } from "./ismsp.js";
import { registerPrivacyResources } from "./privacy.js";
import { registerEgovframeResources } from "./egovframe.js";
import { registerMappingResources } from "./mappings.js";

export function registerResources(server: McpServer): void {
  registerMois49Resources(server);
  registerIsmspResources(server);
  registerPrivacyResources(server);
  registerEgovframeResources(server);
  registerMappingResources(server);
}
