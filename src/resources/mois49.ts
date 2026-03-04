import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadWeaknesses } from "../knowledge/loader.js";

export function registerMois49Resources(server: McpServer): void {
  // Static resource: returns all 49 weaknesses
  server.resource(
    "mois49-weaknesses",
    "kfs://mois49/weaknesses",
    async (uri) => {
      const weaknesses = loadWeaknesses();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(weaknesses, null, 2),
          },
        ],
      };
    },
  );

  // Dynamic resource template: returns individual weakness by ID
  server.resource(
    "mois49-weakness",
    new ResourceTemplate("kfs://mois49/weakness/{id}", { list: undefined }),
    async (uri, { id }) => {
      const weaknesses = loadWeaknesses();
      const weakness = weaknesses.find((w) => w.id === id);
      if (!weakness) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "application/json",
              text: JSON.stringify({ error: `Weakness not found: ${id}` }),
            },
          ],
        };
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(weakness, null, 2),
          },
        ],
      };
    },
  );
}
