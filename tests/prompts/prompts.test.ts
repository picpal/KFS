import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSecureCodeReview } from "../../src/prompts/secure-code-review.js";
import { registerComplianceChecklist } from "../../src/prompts/compliance-checklist.js";
import { registerVulnerabilityReport } from "../../src/prompts/vulnerability-report.js";
import { registerEgovframeReview } from "../../src/prompts/egovframe-review.js";
import { registerPrompts } from "../../src/prompts/index.js";

function createTestServer(): McpServer {
  return new McpServer({ name: "test-server", version: "0.0.1" });
}

describe("prompts", () => {
  describe("registerSecureCodeReview", () => {
    it("registers without error", () => {
      const server = createTestServer();
      expect(() => registerSecureCodeReview(server)).not.toThrow();
    });
  });

  describe("registerComplianceChecklist", () => {
    it("registers without error", () => {
      const server = createTestServer();
      expect(() => registerComplianceChecklist(server)).not.toThrow();
    });
  });

  describe("registerVulnerabilityReport", () => {
    it("registers without error", () => {
      const server = createTestServer();
      expect(() => registerVulnerabilityReport(server)).not.toThrow();
    });
  });

  describe("registerEgovframeReview", () => {
    it("registers without error", () => {
      const server = createTestServer();
      expect(() => registerEgovframeReview(server)).not.toThrow();
    });
  });

  describe("registerPrompts (all)", () => {
    it("registers all prompts without error", () => {
      const server = createTestServer();
      expect(() => registerPrompts(server)).not.toThrow();
    });
  });
});
