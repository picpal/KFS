import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadWeaknessIndex, loadWeaknessDetail } from "../knowledge/loader.js";

export function registerMois49Resources(server: McpServer): void {
  // Static resource: returns lightweight index (not full data)
  server.resource(
    "mois49-weaknesses",
    "kfs://mois49/weaknesses",
    async (uri) => {
      const index = loadWeaknessIndex();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(index, null, 2),
          },
        ],
      };
    },
  );

  // Dynamic resource: returns individual full weakness by ID
  server.resource(
    "mois49-weakness",
    new ResourceTemplate("kfs://mois49/weakness/{id}", { list: undefined }),
    async (uri, { id }) => {
      const weakness = loadWeaknessDetail(id as string);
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

  // Section resource: code examples only
  server.resource(
    "mois49-weakness-examples",
    new ResourceTemplate("kfs://mois49/weakness/{id}/examples", { list: undefined }),
    async (uri, { id }) => {
      const weakness = loadWeaknessDetail(id as string);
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
            text: JSON.stringify(
              {
                id: weakness.id,
                name: weakness.name,
                codeExamples: weakness.codeExamples,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // Section resource: diagnosis info only
  server.resource(
    "mois49-weakness-diagnosis",
    new ResourceTemplate("kfs://mois49/weakness/{id}/diagnosis", { list: undefined }),
    async (uri, { id }) => {
      const weakness = loadWeaknessDetail(id as string);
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
      const diagnosisInfo: Record<string, unknown> = {
        id: weakness.id,
        name: weakness.name,
        diagnosisCriteria: weakness.diagnosisCriteria,
      };
      if (weakness.detailedDiagnosisMethod) {
        diagnosisInfo.detailedDiagnosisMethod = weakness.detailedDiagnosisMethod;
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(diagnosisInfo, null, 2),
          },
        ],
      };
    },
  );
}
