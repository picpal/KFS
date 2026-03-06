import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadWeaknesses,
  loadWeaknessIndex,
  loadWeaknessDetail,
  loadCategories,
  loadISMSPChecklist,
  loadCrossReferences,
  loadPrivacyMeasures,
  loadMobileEgov,
} from "../../src/knowledge/loader.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, "../../data");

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

  describe("split data file integrity", () => {
    it("all 49 individual weakness files exist", () => {
      const weaknesses = loadWeaknesses();
      expect(weaknesses.length).toBe(49);

      for (const w of weaknesses) {
        const filePath = resolve(
          DATA_DIR,
          `mois-49/weaknesses/${w.id}.json`,
        );
        expect(existsSync(filePath)).toBe(true);
      }
    });

    it("each individual weakness file has required fields", () => {
      const weaknesses = loadWeaknesses();

      for (const w of weaknesses) {
        const detail = loadWeaknessDetail(w.id);
        expect(detail).toBeDefined();
        expect(detail!.id).toBe(w.id);
        expect(detail!.name).toBeTruthy();
        expect(detail!.nameEn).toBeTruthy();
        expect(detail!.category.code).toBeTruthy();
        expect(detail!.cweIds.length).toBeGreaterThan(0);
        expect(detail!.description).toBeTruthy();
      }
    });

    it("index.json totalCount matches actual file count", () => {
      const indexItems = loadWeaknessIndex();
      const weaknesses = loadWeaknesses();
      expect(indexItems.length).toBe(weaknesses.length);
      expect(indexItems.length).toBe(49);
    });

    it("each index entry has a corresponding detail file", () => {
      const indexItems = loadWeaknessIndex();

      for (const entry of indexItems) {
        const filePath = resolve(
          DATA_DIR,
          `mois-49/weaknesses/${entry.id}.json`,
        );
        expect(existsSync(filePath)).toBe(true);

        const detail = loadWeaknessDetail(entry.id);
        expect(detail).toBeDefined();
        expect(detail!.id).toBe(entry.id);
        expect(detail!.name).toBe(entry.name);
      }
    });
  });
});
