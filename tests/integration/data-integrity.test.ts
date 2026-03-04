import { describe, it, expect } from "vitest";
import {
  loadWeaknesses,
  loadCategories,
  loadISMSPChecklist,
  loadCrossReferences,
  loadPrivacyMeasures,
  loadMobileEgov,
} from "../../src/knowledge/loader.js";

describe("data integrity", () => {
  describe("MOIS-49 weaknesses", () => {
    it("all 49 weaknesses have required fields", () => {
      const weaknesses = loadWeaknesses();
      expect(weaknesses.length).toBe(49);

      for (const w of weaknesses) {
        expect(w.id).toBeTruthy();
        expect(w.name).toBeTruthy();
        expect(w.nameEn).toBeTruthy();
        expect(w.category.code).toBeTruthy();
        expect(w.category.name).toBeTruthy();
        expect(w.cweIds.length).toBeGreaterThan(0);
        expect(["상", "중", "하"]).toContain(w.severity);
        expect(w.description).toBeTruthy();
        expect(w.remediation).toBeTruthy();
      }
    });

    it("all weakness IDs match their category", () => {
      const weaknesses = loadWeaknesses();
      for (const w of weaknesses) {
        expect(w.id).toMatch(new RegExp(`^${w.category.code}-`));
      }
    });

    it("all categories referenced by weaknesses exist", () => {
      const weaknesses = loadWeaknesses();
      const categories = loadCategories();
      const categoryCodes = new Set(categories.map((c) => c.code));

      for (const w of weaknesses) {
        expect(categoryCodes.has(w.category.code)).toBe(true);
      }
    });

    it("category counts match actual weakness counts", () => {
      const weaknesses = loadWeaknesses();
      const categories = loadCategories();

      for (const cat of categories) {
        const count = weaknesses.filter(
          (w) => w.category.code === cat.code,
        ).length;
        expect(count).toBe(cat.count);
      }
    });
  });

  describe("cross-reference integrity", () => {
    it("all mois49Ids in cross-references exist", () => {
      const refs = loadCrossReferences();
      const weaknesses = loadWeaknesses();
      const weaknessIds = new Set(weaknesses.map((w) => w.id));

      for (const ref of refs) {
        for (const moisId of ref.mois49Ids) {
          expect(weaknessIds.has(moisId)).toBe(true);
        }
      }
    });

    it("all ismspCodes in cross-references exist", () => {
      const refs = loadCrossReferences();
      const checklist = loadISMSPChecklist();
      const codes = new Set(checklist.map((c) => c.code));

      for (const ref of refs) {
        for (const code of ref.ismspCodes) {
          expect(codes.has(code)).toBe(true);
        }
      }
    });

    it("all privacyMeasures in cross-references exist", () => {
      const refs = loadCrossReferences();
      const measures = loadPrivacyMeasures();
      const ids = new Set(measures.map((m) => m.id));

      for (const ref of refs) {
        for (const id of ref.privacyMeasures) {
          expect(ids.has(id)).toBe(true);
        }
      }
    });

    it("all mobileEgovIds in cross-references exist", () => {
      const refs = loadCrossReferences();
      const items = loadMobileEgov();
      const ids = new Set(items.map((i) => i.id));

      for (const ref of refs) {
        for (const id of ref.mobileEgovIds) {
          expect(ids.has(id)).toBe(true);
        }
      }
    });

    it("all weakness CWE IDs have cross-reference entries", () => {
      const weaknesses = loadWeaknesses();
      const refs = loadCrossReferences();
      const refCweIds = new Set(refs.map((r) => r.cweId));

      const allCweIds = new Set(weaknesses.flatMap((w) => w.cweIds));
      for (const cweId of allCweIds) {
        expect(refCweIds.has(cweId)).toBe(true);
      }
    });
  });

  describe("ISMS-P integrity", () => {
    it("all relatedMOIS IDs in checklist exist as weaknesses", () => {
      const checklist = loadISMSPChecklist();
      const weaknesses = loadWeaknesses();
      const weaknessIds = new Set(weaknesses.map((w) => w.id));

      for (const item of checklist) {
        for (const moisId of item.relatedMOIS) {
          expect(weaknessIds.has(moisId)).toBe(true);
        }
      }
    });
  });
});
