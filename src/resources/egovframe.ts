import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadEgovframeSecurity } from "../knowledge/loader.js";

export function registerEgovframeResources(server: McpServer): void {
  // Static resource: returns all eGovFrame security configs
  server.resource(
    "egovframe-security",
    "kfs://egovframe/security",
    async (uri) => {
      const configs = loadEgovframeSecurity();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(configs, null, 2),
          },
        ],
      };
    },
  );

  // Dynamic resource template: returns topic-filtered security configs
  server.resource(
    "egovframe-security-topic",
    new ResourceTemplate("kfs://egovframe/security/{topic}", { list: undefined }),
    async (uri, { topic }) => {
      const configs = loadEgovframeSecurity();
      const filtered = configs.filter((c) => c.topic === topic);

      if (filtered.length === 0) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "application/json",
              text: JSON.stringify({ error: `No configs found for topic: ${topic}` }),
            },
          ],
        };
      }

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(filtered, null, 2),
          },
        ],
      };
    },
  );
}
