import { describe, it, expect, beforeEach } from "vitest";
import {
  loadWeaknesses,
  loadCategories,
  loadISMSPChecklist,
  loadISMSPDomains,
  loadPrivacyMeasures,
  loadEgovframeSecurity,
  loadMobileEgov,
  loadCrossReferences,
  clearCache,
} from "../../src/knowledge/loader.js";

beforeEach(() => {
  clearCache();
});

describe("loader", () => {
  it("loads 49 MOIS weaknesses", () => {
    const items = loadWeaknesses();
    expect(items.length).toBe(49);
    expect(items[0].id).toBe("SR1-01");
    expect(items[0].name).toBe("SQL 삽입");
  });

  it("loads 7 MOIS categories", () => {
    const categories = loadCategories();
    expect(categories.length).toBe(7);
    expect(categories[0].code).toBe("SR1");
  });

  it("loads ISMS-P checklist items", () => {
    const items = loadISMSPChecklist();
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].code).toBeDefined();
    expect(items[0].domain).toBeDefined();
  });

  it("loads ISMS-P domains", () => {
    const domains = loadISMSPDomains();
    expect(domains.length).toBe(3);
  });

  it("loads privacy measures", () => {
    const items = loadPrivacyMeasures();
    expect(items.length).toBe(13);
    expect(items[0].id).toBe("PM-01");
  });

  it("loads eGovFrame security configs", () => {
    const items = loadEgovframeSecurity();
    expect(items.length).toBe(6);
    expect(items[0].topic).toBe("authentication");
  });

  it("loads mobile eGov verification items", () => {
    const items = loadMobileEgov();
    expect(items.length).toBe(8);
    expect(items[0].id).toBe("ME-01");
  });

  it("loads cross-references with CWE pivot", () => {
    const items = loadCrossReferences();
    expect(items.length).toBeGreaterThan(0);
    const sqlInjection = items.find((r) => r.cweId === "CWE-89");
    expect(sqlInjection).toBeDefined();
    expect(sqlInjection!.mois49Ids).toContain("SR1-01");
  });

  it("caches data on subsequent calls", () => {
    const first = loadWeaknesses();
    const second = loadWeaknesses();
    expect(first).toBe(second);
  });

  it("clears cache", () => {
    const first = loadWeaknesses();
    clearCache();
    const second = loadWeaknesses();
    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });
});
