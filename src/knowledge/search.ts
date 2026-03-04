import type { MOIS49Weakness } from "../types/mois49.js";
import type { ISMSPCheckItem } from "../types/ismsp.js";
import type { PrivacyMeasure } from "../types/privacy.js";
import type { EgovframeSecurity } from "../types/egovframe.js";
import {
  loadWeaknesses,
  loadISMSPChecklist,
  loadPrivacyMeasures,
  loadEgovframeSecurity,
} from "./loader.js";

function matchesQuery(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.toLowerCase());
}

export function searchWeaknesses(options: {
  query?: string;
  category?: string;
  severity?: "상" | "중" | "하";
  cweId?: string;
}): MOIS49Weakness[] {
  let results = loadWeaknesses();

  if (options.category) {
    results = results.filter((w) => w.category.code === options.category);
  }

  if (options.severity) {
    results = results.filter((w) => w.severity === options.severity);
  }

  if (options.cweId) {
    results = results.filter((w) => w.cweIds.includes(options.cweId!));
  }

  if (options.query) {
    const q = options.query;
    results = results.filter(
      (w) =>
        matchesQuery(w.name, q) ||
        matchesQuery(w.nameEn, q) ||
        matchesQuery(w.description, q) ||
        matchesQuery(w.id, q) ||
        w.cweIds.some((cwe) => matchesQuery(cwe, q)),
    );
  }

  return results;
}

export function searchISMSP(options: {
  query?: string;
  domain?: string;
  techOnly?: boolean;
}): ISMSPCheckItem[] {
  let results = loadISMSPChecklist();

  if (options.domain) {
    results = results.filter((item) => item.domain === options.domain);
  }

  if (options.techOnly) {
    results = results.filter(
      (item) => item.relatedMOIS.length > 0 || item.relatedCWE.length > 0,
    );
  }

  if (options.query) {
    const q = options.query;
    results = results.filter(
      (item) =>
        matchesQuery(item.name, q) ||
        matchesQuery(item.description, q) ||
        matchesQuery(item.code, q) ||
        item.detailedChecks.some((check) => matchesQuery(check, q)),
    );
  }

  return results;
}

export function searchPrivacyMeasures(query?: string): PrivacyMeasure[] {
  let results = loadPrivacyMeasures();

  if (query) {
    results = results.filter(
      (m) =>
        matchesQuery(m.name, query) ||
        matchesQuery(m.description, query) ||
        matchesQuery(m.techImplementation, query) ||
        matchesQuery(m.id, query),
    );
  }

  return results;
}

export function searchEgovframeSecurity(
  topic?: string,
): EgovframeSecurity[] {
  let results = loadEgovframeSecurity();

  if (topic) {
    results = results.filter(
      (item) =>
        matchesQuery(item.topic, topic) || matchesQuery(item.title, topic),
    );
  }

  return results;
}
