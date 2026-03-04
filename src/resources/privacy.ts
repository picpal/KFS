import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadPrivacyMeasures } from "../knowledge/loader.js";

export function registerPrivacyResources(server: McpServer): void {
  // Static resource: returns all privacy measures
  server.resource(
    "privacy-measures",
    "kfs://privacy/measures",
    async (uri) => {
      const measures = loadPrivacyMeasures();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(measures, null, 2),
          },
        ],
      };
    },
  );
}
