import type { CrossReference } from "../types/mappings.js";
import { loadCrossReferences } from "./loader.js";

export function findByCweId(cweId: string): CrossReference | undefined {
  const normalized = cweId.toUpperCase().startsWith("CWE-")
    ? cweId.toUpperCase()
    : `CWE-${cweId}`;
  const refs = loadCrossReferences();
  return refs.find((r) => r.cweId === normalized);
}

export function findByMoisId(moisId: string): CrossReference[] {
  const refs = loadCrossReferences();
  return refs.filter((r) => r.mois49Ids.includes(moisId));
}

export function findByIsmspCode(code: string): CrossReference[] {
  const refs = loadCrossReferences();
  return refs.filter((r) => r.ismspCodes.includes(code));
}

export function findByPrivacyMeasure(measureId: string): CrossReference[] {
  const refs = loadCrossReferences();
  return refs.filter((r) => r.privacyMeasures.includes(measureId));
}

export function findByCvePattern(keyword: string): CrossReference[] {
  const refs = loadCrossReferences();
  const q = keyword.toLowerCase();
  return refs.filter((r) =>
    r.commonCvePatterns.some((pattern) => pattern.toLowerCase().includes(q)),
  );
}

export function crossReference(
  id: string,
  type: "cwe" | "mois" | "ismsp" | "privacy" | "keyword",
): CrossReference[] {
  switch (type) {
    case "cwe": {
      const result = findByCweId(id);
      return result ? [result] : [];
    }
    case "mois":
      return findByMoisId(id);
    case "ismsp":
      return findByIsmspCode(id);
    case "privacy":
      return findByPrivacyMeasure(id);
    case "keyword":
      return findByCvePattern(id);
  }
}
