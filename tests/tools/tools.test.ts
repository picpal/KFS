import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDiagnoseWeakness } from "../../src/tools/diagnose-weakness.js";
import { registerLookupVulnerability } from "../../src/tools/lookup-vulnerability.js";
import { registerSearchKisaNotice } from "../../src/tools/search-kisa-notice.js";
import { registerScanPackage } from "../../src/tools/scan-package.js";
import { registerCrossReference } from "../../src/tools/cross-reference.js";
import { registerCheckIsmsp } from "../../src/tools/check-ismsp.js";
import { registerEgovframeGuide } from "../../src/tools/egovframe-guide.js";
import { registerTools } from "../../src/tools/index.js";

describe("tool registration", () => {
  it("registers all 7 tools without error", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerTools(server)).not.toThrow();
  });

  it("registers diagnose weakness tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerDiagnoseWeakness(server)).not.toThrow();
  });

  it("registers lookup vulnerability tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerLookupVulnerability(server)).not.toThrow();
  });

  it("registers search kisa notice tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerSearchKisaNotice(server)).not.toThrow();
  });

  it("registers scan package tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerScanPackage(server)).not.toThrow();
  });

  it("registers cross reference tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerCrossReference(server)).not.toThrow();
  });

  it("registers check ismsp tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerCheckIsmsp(server)).not.toThrow();
  });

  it("registers egovframe guide tool", () => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    expect(() => registerEgovframeGuide(server)).not.toThrow();
  });
});

describe("diagnose weakness - handler logic", () => {
  let handler: Function;

  beforeEach(() => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    const origTool = server.tool.bind(server);
    server.tool = ((...args: unknown[]) => {
      handler = args[args.length - 1] as Function;
      return origTool(...(args as Parameters<typeof origTool>));
    }) as typeof server.tool;
    registerDiagnoseWeakness(server);
  });

  it("detects SQL injection pattern in Java code", async () => {
    const result = await handler({
      code: 'String query = "SELECT * FROM users WHERE id = " + userInput;\nStatement stmt = conn.createStatement();\nstmt.executeQuery(query);',
      language: "java",
    });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("weaknesses_detected");
    expect(data.weaknesses.length).toBeGreaterThan(0);
    const sqlInjection = data.weaknesses.find(
      (w: { id: string }) => w.id === "SR1-01",
    );
    expect(sqlInjection).toBeDefined();
  });

  it("detects XSS pattern in JavaScript code", async () => {
    const result = await handler({
      code: "element.innerHTML = userInput;",
      language: "javascript",
    });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("weaknesses_detected");
  });

  it("returns no weakness for safe code", async () => {
    const result = await handler({
      code: "const x = 1 + 2;\nconst y = x * 3;",
      language: "javascript",
    });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("no_weakness_detected");
  });

  it("filters by category", async () => {
    const result = await handler({
      code: 'stmt.executeQuery("SELECT * FROM " + table)',
      language: "java",
      category: "SR1",
    });
    const data = JSON.parse(result.content[0].text);
    if (data.result === "weaknesses_detected") {
      data.weaknesses.forEach((w: { id: string }) => {
        expect(w.id).toMatch(/^SR1/);
      });
    }
  });

  it("includes securityThreat when present in weakness data", async () => {
    const result = await handler({
      code: 'String query = "SELECT * FROM users WHERE id = " + userInput;\nStatement stmt = conn.createStatement();\nstmt.executeQuery(query);',
      language: "java",
    });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("weaknesses_detected");
    const sqlInjection = data.weaknesses.find(
      (w: { id: string }) => w.id === "SR1-01",
    );
    expect(sqlInjection).toBeDefined();
    // securityThreat is optional enriched data; if present it should be a string
    if (sqlInjection.securityThreat) {
      expect(typeof sqlInjection.securityThreat).toBe("string");
    }
  });
});

describe("cross reference - handler logic", () => {
  let handler: Function;

  beforeEach(() => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    const origTool = server.tool.bind(server);
    server.tool = ((...args: unknown[]) => {
      handler = args[args.length - 1] as Function;
      return origTool(...(args as Parameters<typeof origTool>));
    }) as typeof server.tool;
    registerCrossReference(server);
  });

  it("finds cross-references for CWE-89", async () => {
    const result = await handler({ id: "CWE-89", type: "cwe" });
    const data = JSON.parse(result.content[0].text);
    expect(data.totalMappings).toBe(1);
    expect(data.mappings[0].mois49.length).toBeGreaterThan(0);
    expect(data.mappings[0].mois49[0].id).toBe("SR1-01");
  });

  it("finds cross-references for MOIS ID", async () => {
    const result = await handler({ id: "SR1-01", type: "mois" });
    const data = JSON.parse(result.content[0].text);
    expect(data.totalMappings).toBeGreaterThan(0);
  });

  it("returns no mapping for unknown ID", async () => {
    const result = await handler({ id: "CWE-99999", type: "cwe" });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("no_mapping_found");
  });
});

describe("check ismsp - handler logic", () => {
  let handler: Function;

  beforeEach(() => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    const origTool = server.tool.bind(server);
    server.tool = ((...args: unknown[]) => {
      handler = args[args.length - 1] as Function;
      return origTool(...(args as Parameters<typeof origTool>));
    }) as typeof server.tool;
    registerCheckIsmsp(server);
  });

  it("returns all ISMS-P items without filter", async () => {
    const result = await handler({});
    const data = JSON.parse(result.content[0].text);
    expect(data.totalItems).toBeGreaterThan(0);
  });

  it("filters by domain", async () => {
    const result = await handler({ domain: "2" });
    const data = JSON.parse(result.content[0].text);
    expect(data.totalItems).toBeGreaterThan(0);
  });

  it("filters tech-only items", async () => {
    const result = await handler({ techOnly: true });
    const data = JSON.parse(result.content[0].text);
    data.items.forEach((item: { relatedMOIS: string[]; relatedCWE: string[] }) => {
      expect(item.relatedMOIS.length + item.relatedCWE.length).toBeGreaterThan(0);
    });
  });
});

describe("egovframe guide - handler logic", () => {
  let handler: Function;

  beforeEach(() => {
    const server = new McpServer({ name: "test", version: "0.0.1" });
    const origTool = server.tool.bind(server);
    server.tool = ((...args: unknown[]) => {
      handler = args[args.length - 1] as Function;
      return origTool(...(args as Parameters<typeof origTool>));
    }) as typeof server.tool;
    registerEgovframeGuide(server);
  });

  it("returns all guides without topic", async () => {
    const result = await handler({});
    const data = JSON.parse(result.content[0].text);
    expect(data.totalItems).toBe(6);
  });

  it("returns specific topic guide", async () => {
    const result = await handler({ topic: "authentication" });
    const data = JSON.parse(result.content[0].text);
    expect(data.totalItems).toBe(1);
    expect(data.items[0].topic).toBe("authentication");
  });

  it("returns not found for unknown topic", async () => {
    const result = await handler({ topic: "nonexistent-topic" });
    const data = JSON.parse(result.content[0].text);
    expect(data.result).toBe("not_found");
  });
});
