#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { logger } from "./utils/logger.js";

async function main() {
  const server = createServer();
  const transport = new StdioServerTransport();

  logger.info("Starting KFS MCP Server via stdio...");
  await server.connect(transport);
  logger.info("KFS MCP Server running");
}

main().catch((error) => {
  logger.error("Fatal error:", error);
  process.exit(1);
});
