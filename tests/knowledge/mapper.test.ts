import { describe, it, expect } from "vitest";
import {
  findByCweId,
  findByMoisId,
  findByIsmspCode,
  findByPrivacyMeasure,
  findByCvePattern,
  crossReference,
} from "../../src/knowledge/mapper.js";

describe("mapper", () => {
  describe("findByCweId", () => {
    it("finds cross-reference by CWE-89", () => {
      const result = findByCweId("CWE-89");
      expect(result).toBeDefined();
      expect(result!.cweName).toBe("SQL Injection");
      expect(result!.mois49Ids).toContain("SR1-01");
    });

    it("normalizes CWE ID without prefix", () => {
      const result = findByCweId("89");
      expect(result).toBeDefined();
      expect(result!.cweId).toBe("CWE-89");
    });

    it("returns undefined for unknown CWE", () => {
      const result = findByCweId("CWE-99999");
      expect(result).toBeUndefined();
    });
  });

  describe("findByMoisId", () => {
    it("finds all CWEs for SR1-01", () => {
      const results = findByMoisId("SR1-01");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].cweId).toBe("CWE-89");
    });
  });

  describe("findByIsmspCode", () => {
    it("finds cross-references for ISMS-P code 2.7.2", () => {
      const results = findByIsmspCode("2.7.2");
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe("findByPrivacyMeasure", () => {
    it("finds cross-references for PM-03", () => {
      const results = findByPrivacyMeasure("PM-03");
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe("findByCvePattern", () => {
    it("finds by pattern keyword", () => {
      const results = findByCvePattern("SQL");
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe("crossReference", () => {
    it("handles cwe type", () => {
      const results = crossReference("CWE-79", "cwe");
      expect(results.length).toBe(1);
      expect(results[0].cweName).toContain("XSS");
    });

    it("handles mois type", () => {
      const results = crossReference("SR1-04", "mois");
      expect(results.length).toBeGreaterThan(0);
    });

    it("handles keyword type", () => {
      const results = crossReference("buffer overflow", "keyword");
      expect(results.length).toBeGreaterThan(0);
    });
  });
});
