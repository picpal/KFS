import { describe, it, expect, beforeAll } from "vitest";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerMois49Resources } from "../../src/resources/mois49.js";
import { registerIsmspResources } from "../../src/resources/ismsp.js";
import { registerPrivacyResources } from "../../src/resources/privacy.js";
import { registerEgovframeResources } from "../../src/resources/egovframe.js";
import { registerMappingResources } from "../../src/resources/mappings.js";
import type { ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";

/**
 * Helper: creates an McpServer and captures the registered resource/template callbacks.
 * We use the real McpServer but intercept registrations via a wrapper.
 */
interface CapturedResource {
  name: string;
  uri: string;
  callback: (uri: URL, extra: unknown) => Promise<ReadResourceResult>;
}

interface CapturedTemplate {
  name: string;
  template: ResourceTemplate;
  callback: (uri: URL, variables: Record<string, string>, extra: unknown) => Promise<ReadResourceResult>;
}

function createCapturingServer(): {
  server: McpServer;
  resources: CapturedResource[];
  templates: CapturedTemplate[];
} {
  const resources: CapturedResource[] = [];
  const templates: CapturedTemplate[] = [];

  const server = new McpServer({ name: "test", version: "0.0.1" });

  // Wrap server.resource to capture registrations
  const originalResource = server.resource.bind(server);
  server.resource = function (...args: unknown[]) {
    const name = args[0] as string;
    const second = args[1];

    if (typeof second === "string") {
      // Static resource: server.resource(name, uri, callback)
      const uri = second;
      const callback = args[2] as CapturedResource["callback"];
      resources.push({ name, uri, callback });
    } else if (second instanceof ResourceTemplate) {
      // Template resource: server.resource(name, template, callback)
      const template = second;
      const callback = args[3] ?? args[2];
      templates.push({
        name,
        template,
        callback: callback as CapturedTemplate["callback"],
      });
    }

    // Call original so that the server is in a consistent state
    return originalResource.call(server, ...args as Parameters<typeof originalResource>);
  } as typeof server.resource;

  return { server, resources, templates };
}

function parseContents(result: ReadResourceResult): unknown {
  const text = result.contents[0]?.text;
  return text ? JSON.parse(text as string) : undefined;
}

// ─── MOIS-49 Resources ──────────────────────────────────────────────

describe("mois49 resources", () => {
  let resources: CapturedResource[];
  let templates: CapturedTemplate[];

  beforeAll(() => {
    const captured = createCapturingServer();
    registerMois49Resources(captured.server);
    resources = captured.resources;
    templates = captured.templates;
  });

  it("registers kfs://mois49/weaknesses static resource", () => {
    const res = resources.find((r) => r.uri === "kfs://mois49/weaknesses");
    expect(res).toBeDefined();
    expect(res!.name).toBe("mois49-weaknesses");
  });

  it("returns all 49 weakness index entries", async () => {
    const res = resources.find((r) => r.uri === "kfs://mois49/weaknesses")!;
    const result = await res.callback(new URL("kfs://mois49/weaknesses"), {});
    const data = parseContents(result) as unknown[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(49);
    const first = data[0] as { id: string; descriptionSummary: string; languages: string[] };
    expect(first.id).toBe("SR1-01");
    // Index entries have descriptionSummary and languages instead of full description/codeExamples
    expect(first.descriptionSummary).toBeDefined();
    expect(first.languages).toBeDefined();
    expect(Array.isArray(first.languages)).toBe(true);
  });

  it("registers kfs://mois49/weakness/{id} template resource", () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness");
    expect(tmpl).toBeDefined();
  });

  it("returns individual weakness by ID", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/SR1-01"),
      { id: "SR1-01" },
      {},
    );
    const data = parseContents(result) as { id: string; name: string };
    expect(data.id).toBe("SR1-01");
    expect(data.name).toBe("SQL 삽입");
  });

  it("returns error for unknown weakness ID", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/UNKNOWN-99"),
      { id: "UNKNOWN-99" },
      {},
    );
    const data = parseContents(result) as { error: string };
    expect(data.error).toContain("UNKNOWN-99");
  });

  it("registers kfs://mois49/weakness/{id}/examples template resource", () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-examples");
    expect(tmpl).toBeDefined();
  });

  it("returns code examples for a weakness", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-examples")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/SR1-01/examples"),
      { id: "SR1-01" },
      {},
    );
    const data = parseContents(result) as {
      id: string;
      name: string;
      codeExamples: { vulnerable: unknown[]; secure: unknown[] };
    };
    expect(data.id).toBe("SR1-01");
    expect(data.name).toBe("SQL 삽입");
    expect(data.codeExamples).toBeDefined();
    expect(data.codeExamples.vulnerable).toBeDefined();
    expect(data.codeExamples.secure).toBeDefined();
  });

  it("returns error for unknown ID in examples resource", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-examples")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/UNKNOWN-99/examples"),
      { id: "UNKNOWN-99" },
      {},
    );
    const data = parseContents(result) as { error: string };
    expect(data.error).toContain("UNKNOWN-99");
  });

  it("registers kfs://mois49/weakness/{id}/diagnosis template resource", () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-diagnosis");
    expect(tmpl).toBeDefined();
  });

  it("returns diagnosis info for a weakness", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-diagnosis")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/SR1-01/diagnosis"),
      { id: "SR1-01" },
      {},
    );
    const data = parseContents(result) as {
      id: string;
      name: string;
      diagnosisCriteria: string | string[];
    };
    expect(data.id).toBe("SR1-01");
    expect(data.name).toBe("SQL 삽입");
    expect(data.diagnosisCriteria).toBeDefined();
  });

  it("returns error for unknown ID in diagnosis resource", async () => {
    const tmpl = templates.find((t) => t.name === "mois49-weakness-diagnosis")!;
    const result = await tmpl.callback(
      new URL("kfs://mois49/weakness/UNKNOWN-99/diagnosis"),
      { id: "UNKNOWN-99" },
      {},
    );
    const data = parseContents(result) as { error: string };
    expect(data.error).toContain("UNKNOWN-99");
  });
});

// ─── ISMS-P Resources ───────────────────────────────────────────────

describe("ismsp resources", () => {
  let resources: CapturedResource[];
  let templates: CapturedTemplate[];

  beforeAll(() => {
    const captured = createCapturingServer();
    registerIsmspResources(captured.server);
    resources = captured.resources;
    templates = captured.templates;
  });

  it("registers kfs://ismsp/checklist static resource", () => {
    const res = resources.find((r) => r.uri === "kfs://ismsp/checklist");
    expect(res).toBeDefined();
    expect(res!.name).toBe("ismsp-checklist");
  });

  it("returns ISMS-P checklist items", async () => {
    const res = resources.find((r) => r.uri === "kfs://ismsp/checklist")!;
    const result = await res.callback(new URL("kfs://ismsp/checklist"), {});
    const data = parseContents(result) as unknown[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect((data[0] as { code: string }).code).toBeDefined();
  });

  it("registers kfs://ismsp/domain/{code} template resource", () => {
    const tmpl = templates.find((t) => t.name === "ismsp-domain");
    expect(tmpl).toBeDefined();
  });

  it("filters checklist items by domain code", async () => {
    const tmpl = templates.find((t) => t.name === "ismsp-domain")!;
    const result = await tmpl.callback(
      new URL("kfs://ismsp/domain/2"),
      { code: "2" },
      {},
    );
    const data = parseContents(result) as { domain: { code: string }; items: Array<{ domain: string }> };
    expect(data.domain.code).toBe("2");
    expect(data.items.length).toBeGreaterThan(0);
    expect(data.items.every((item) => item.domain === "2")).toBe(true);
  });

  it("returns error for unknown domain code", async () => {
    const tmpl = templates.find((t) => t.name === "ismsp-domain")!;
    const result = await tmpl.callback(
      new URL("kfs://ismsp/domain/999"),
      { code: "999" },
      {},
    );
    const data = parseContents(result) as { error: string };
    expect(data.error).toContain("999");
  });
});

// ─── Privacy Resources ──────────────────────────────────────────────

describe("privacy resources", () => {
  let resources: CapturedResource[];

  beforeAll(() => {
    const captured = createCapturingServer();
    registerPrivacyResources(captured.server);
    resources = captured.resources;
  });

  it("registers kfs://privacy/measures static resource", () => {
    const res = resources.find((r) => r.uri === "kfs://privacy/measures");
    expect(res).toBeDefined();
    expect(res!.name).toBe("privacy-measures");
  });

  it("returns all privacy measures", async () => {
    const res = resources.find((r) => r.uri === "kfs://privacy/measures")!;
    const result = await res.callback(new URL("kfs://privacy/measures"), {});
    const data = parseContents(result) as unknown[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(13);
    expect((data[0] as { id: string }).id).toBe("PM-01");
  });
});

// ─── eGovFrame Resources ────────────────────────────────────────────

describe("egovframe resources", () => {
  let resources: CapturedResource[];
  let templates: CapturedTemplate[];

  beforeAll(() => {
    const captured = createCapturingServer();
    registerEgovframeResources(captured.server);
    resources = captured.resources;
    templates = captured.templates;
  });

  it("registers kfs://egovframe/security static resource", () => {
    const res = resources.find((r) => r.uri === "kfs://egovframe/security");
    expect(res).toBeDefined();
    expect(res!.name).toBe("egovframe-security");
  });

  it("returns all eGovFrame security configs", async () => {
    const res = resources.find((r) => r.uri === "kfs://egovframe/security")!;
    const result = await res.callback(new URL("kfs://egovframe/security"), {});
    const data = parseContents(result) as unknown[];
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBe(6);
    expect((data[0] as { topic: string }).topic).toBe("authentication");
  });

  it("registers kfs://egovframe/security/{topic} template resource", () => {
    const tmpl = templates.find((t) => t.name === "egovframe-security-topic");
    expect(tmpl).toBeDefined();
  });

  it("filters security configs by topic", async () => {
    const tmpl = templates.find((t) => t.name === "egovframe-security-topic")!;
    const result = await tmpl.callback(
      new URL("kfs://egovframe/security/authentication"),
      { topic: "authentication" },
      {},
    );
    const data = parseContents(result) as Array<{ topic: string }>;
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data.every((c) => c.topic === "authentication")).toBe(true);
  });

  it("returns error for unknown topic", async () => {
    const tmpl = templates.find((t) => t.name === "egovframe-security-topic")!;
    const result = await tmpl.callback(
      new URL("kfs://egovframe/security/nonexistent"),
      { topic: "nonexistent" },
      {},
    );
    const data = parseContents(result) as { error: string };
    expect(data.error).toContain("nonexistent");
  });
});

// ─── Mappings Resources ─────────────────────────────────────────────

describe("mappings resources", () => {
  let resources: CapturedResource[];

  beforeAll(() => {
    const captured = createCapturingServer();
    registerMappingResources(captured.server);
    resources = captured.resources;
  });

  it("registers kfs://mappings/cross-reference static resource", () => {
    const res = resources.find((r) => r.uri === "kfs://mappings/cross-reference");
    expect(res).toBeDefined();
    expect(res!.name).toBe("cross-reference");
  });

  it("returns cross-reference data with CWE pivot", async () => {
    const res = resources.find((r) => r.uri === "kfs://mappings/cross-reference")!;
    const result = await res.callback(new URL("kfs://mappings/cross-reference"), {});
    const data = parseContents(result) as Array<{ cweId: string; mois49Ids: string[] }>;
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    const sqlInjection = data.find((r) => r.cweId === "CWE-89");
    expect(sqlInjection).toBeDefined();
    expect(sqlInjection!.mois49Ids).toContain("SR1-01");
  });
});
