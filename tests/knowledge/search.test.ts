import { describe, it, expect } from "vitest";
import {
  searchWeaknesses,
  searchISMSP,
  searchPrivacyMeasures,
  searchEgovframeSecurity,
} from "../../src/knowledge/search.js";

describe("searchWeaknesses", () => {
  it("finds SQL Injection by Korean name", () => {
    const results = searchWeaknesses({ query: "SQL 삽입" });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe("SR1-01");
  });

  it("finds SQL Injection by English name", () => {
    const results = searchWeaknesses({ query: "SQL Injection" });
    expect(results.length).toBeGreaterThan(0);
  });

  it("filters by category", () => {
    const results = searchWeaknesses({ category: "SR1" });
    expect(results.length).toBe(15);
    results.forEach((w) => expect(w.category.code).toBe("SR1"));
  });

  it("filters by severity", () => {
    const results = searchWeaknesses({ severity: "상" });
    expect(results.length).toBeGreaterThan(0);
    results.forEach((w) => expect(w.severity).toBe("상"));
  });

  it("filters by CWE ID", () => {
    const results = searchWeaknesses({ cweId: "CWE-89" });
    expect(results.length).toBe(1);
    expect(results[0].id).toBe("SR1-01");
  });

  it("combines filters", () => {
    const results = searchWeaknesses({ category: "SR2", severity: "상" });
    expect(results.length).toBeGreaterThan(0);
    results.forEach((w) => {
      expect(w.category.code).toBe("SR2");
      expect(w.severity).toBe("상");
    });
  });

  it("returns all when no filters", () => {
    const results = searchWeaknesses({});
    expect(results.length).toBe(49);
  });
});

describe("searchISMSP", () => {
  it("filters by domain", () => {
    const results = searchISMSP({ domain: "2" });
    expect(results.length).toBeGreaterThan(0);
    results.forEach((item) => expect(item.domain).toBe("2"));
  });

  it("filters tech-only items", () => {
    const results = searchISMSP({ techOnly: true });
    results.forEach((item) => {
      const hasTech =
        item.relatedMOIS.length > 0 || item.relatedCWE.length > 0;
      expect(hasTech).toBe(true);
    });
  });

  it("searches by keyword", () => {
    const results = searchISMSP({ query: "시큐어 코딩" });
    expect(results.length).toBeGreaterThan(0);
  });
});

describe("searchPrivacyMeasures", () => {
  it("finds measures by keyword", () => {
    const results = searchPrivacyMeasures("암호화");
    expect(results.length).toBeGreaterThan(0);
  });

  it("returns all when no query", () => {
    const results = searchPrivacyMeasures();
    expect(results.length).toBe(13);
  });
});

describe("searchEgovframeSecurity", () => {
  it("finds by topic", () => {
    const results = searchEgovframeSecurity("authentication");
    expect(results.length).toBe(1);
    expect(results[0].topic).toBe("authentication");
  });

  it("returns all when no topic", () => {
    const results = searchEgovframeSecurity();
    expect(results.length).toBe(6);
  });
});
