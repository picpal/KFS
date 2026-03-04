import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadCrossReferences } from "../knowledge/loader.js";

export function registerMappingResources(server: McpServer): void {
  // Static resource: returns full cross-reference table
  server.resource(
    "cross-reference",
    "kfs://mappings/cross-reference",
    async (uri) => {
      const crossReferences = loadCrossReferences();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(crossReferences, null, 2),
          },
        ],
      };
    },
  );
}
