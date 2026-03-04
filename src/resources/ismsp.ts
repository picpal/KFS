import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadISMSPChecklist, loadISMSPDomains } from "../knowledge/loader.js";

export function registerIsmspResources(server: McpServer): void {
  // Static resource: returns full ISMS-P checklist
  server.resource(
    "ismsp-checklist",
    "kfs://ismsp/checklist",
    async (uri) => {
      const checklist = loadISMSPChecklist();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(checklist, null, 2),
          },
        ],
      };
    },
  );

  // Dynamic resource template: returns domain-filtered checklist items
  server.resource(
    "ismsp-domain",
    new ResourceTemplate("kfs://ismsp/domain/{code}", { list: undefined }),
    async (uri, { code }) => {
      const checklist = loadISMSPChecklist();
      const domains = loadISMSPDomains();

      const domain = domains.find((d) => d.code === code);
      const filtered = checklist.filter((item) => item.domain === code);

      if (filtered.length === 0) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "application/json",
              text: JSON.stringify({ error: `No items found for domain: ${code}` }),
            },
          ],
        };
      }

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                domain: domain ?? { code, name: "Unknown" },
                items: filtered,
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
