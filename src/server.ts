import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerResources } from "./resources/index.js";
import { registerTools } from "./tools/index.js";
import { registerPrompts } from "./prompts/index.js";
import { logger } from "./utils/logger.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "kfs",
    version: "0.1.0",
  });

  logger.info("Registering MCP resources...");
  registerResources(server);

  logger.info("Registering MCP tools...");
  registerTools(server);

  logger.info("Registering MCP prompts...");
  registerPrompts(server);

  logger.info("KFS MCP Server initialized");
  return server;
}
