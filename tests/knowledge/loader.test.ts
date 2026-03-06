import { describe, it, expect, beforeEach } from "vitest";
import {
  loadWeaknesses,
  loadWeaknessIndex,
  loadWeaknessDetail,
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

describe("loadWeaknessIndex", () => {
  it("returns 49 index items", () => {
    const items = loadWeaknessIndex();
    expect(items.length).toBe(49);
  });

  it("index items have correct structure", () => {
    const items = loadWeaknessIndex();
    const first = items[0];
    expect(first.id).toBe("SR1-01");
    expect(first.name).toBeTruthy();
    expect(first.nameEn).toBeTruthy();
    expect(first.category.code).toBeTruthy();
    expect(first.cweIds.length).toBeGreaterThan(0);
    expect(["상", "중", "하"]).toContain(first.severity);
  });

  it("index items have descriptionSummary and languages", () => {
    const items = loadWeaknessIndex();
    for (const item of items) {
      expect(item.descriptionSummary).toBeTruthy();
      expect(Array.isArray(item.languages)).toBe(true);
      expect(item.languages.length).toBeGreaterThan(0);
    }
  });

  it("caches index on subsequent calls", () => {
    const first = loadWeaknessIndex();
    const second = loadWeaknessIndex();
    expect(first).toBe(second);
  });
});

describe("loadWeaknessDetail", () => {
  it("loads SR1-01 with correct data", () => {
    const weakness = loadWeaknessDetail("SR1-01");
    expect(weakness).toBeDefined();
    expect(weakness!.id).toBe("SR1-01");
    expect(weakness!.name).toBe("SQL 삽입");
    expect(weakness!.nameEn).toBe("SQL Injection");
    expect(weakness!.cweIds).toContain("CWE-89");
  });

  it("returns undefined for nonexistent ID", () => {
    const weakness = loadWeaknessDetail("NONEXISTENT");
    expect(weakness).toBeUndefined();
  });

  it("caches detail on subsequent calls", () => {
    const first = loadWeaknessDetail("SR1-01");
    const second = loadWeaknessDetail("SR1-01");
    expect(first).toBe(second);
  });

  it("clearCache also clears weakness index and detail caches", () => {
    const firstIndex = loadWeaknessIndex();
    const firstDetail = loadWeaknessDetail("SR1-01");
    clearCache();
    const secondIndex = loadWeaknessIndex();
    const secondDetail = loadWeaknessDetail("SR1-01");
    expect(firstIndex).not.toBe(secondIndex);
    expect(firstDetail).not.toBe(secondDetail);
    expect(firstIndex).toEqual(secondIndex);
    expect(firstDetail).toEqual(secondDetail);
  });
});
