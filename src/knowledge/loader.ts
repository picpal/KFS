import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { MOIS49Weakness, MOIS49Category } from "../types/mois49.js";
import type { ISMSPCheckItem, ISMSPDomain } from "../types/ismsp.js";
import type { PrivacyMeasure } from "../types/privacy.js";
import type { EgovframeSecurity } from "../types/egovframe.js";
import type { MobileEgovVerification } from "../types/mobile-egov.js";
import type { CrossReference } from "../types/mappings.js";
import { logger } from "../utils/logger.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, "../../data");

interface JsonData<T> {
  standard: string;
  version: string;
  items?: T[];
  categories?: T[];
  domains?: T[];
}

function loadJsonFile<T>(relativePath: string): JsonData<T> {
  const filePath = resolve(DATA_DIR, relativePath);
  const content = readFileSync(filePath, "utf-8");
  return JSON.parse(content) as JsonData<T>;
}

let weaknessesCache: MOIS49Weakness[] | null = null;
let categoriesCache: MOIS49Category[] | null = null;
let ismspChecklistCache: ISMSPCheckItem[] | null = null;
let ismspDomainsCache: ISMSPDomain[] | null = null;
let privacyMeasuresCache: PrivacyMeasure[] | null = null;
let egovframeCache: EgovframeSecurity[] | null = null;
let mobileEgovCache: MobileEgovVerification[] | null = null;
let crossReferenceCache: CrossReference[] | null = null;

export function loadWeaknesses(): MOIS49Weakness[] {
  if (!weaknessesCache) {
    const data = loadJsonFile<MOIS49Weakness>("mois-49/weaknesses.json");
    weaknessesCache = data.items ?? [];
    logger.info(`Loaded ${weaknessesCache.length} MOIS-49 weaknesses`);
  }
  return weaknessesCache;
}

export function loadCategories(): MOIS49Category[] {
  if (!categoriesCache) {
    const data = loadJsonFile<MOIS49Category>("mois-49/categories.json");
    categoriesCache = data.categories ?? [];
    logger.info(`Loaded ${categoriesCache.length} MOIS-49 categories`);
  }
  return categoriesCache;
}

export function loadISMSPChecklist(): ISMSPCheckItem[] {
  if (!ismspChecklistCache) {
    const data = loadJsonFile<ISMSPCheckItem>("isms-p/checklist.json");
    ismspChecklistCache = data.items ?? [];
    logger.info(`Loaded ${ismspChecklistCache.length} ISMS-P checklist items`);
  }
  return ismspChecklistCache;
}

export function loadISMSPDomains(): ISMSPDomain[] {
  if (!ismspDomainsCache) {
    const data = loadJsonFile<ISMSPDomain>("isms-p/domains.json");
    ismspDomainsCache = data.domains ?? [];
    logger.info(`Loaded ${ismspDomainsCache.length} ISMS-P domains`);
  }
  return ismspDomainsCache;
}

export function loadPrivacyMeasures(): PrivacyMeasure[] {
  if (!privacyMeasuresCache) {
    const data = loadJsonFile<PrivacyMeasure>("privacy/measures.json");
    privacyMeasuresCache = data.items ?? [];
    logger.info(`Loaded ${privacyMeasuresCache.length} privacy measures`);
  }
  return privacyMeasuresCache;
}

export function loadEgovframeSecurity(): EgovframeSecurity[] {
  if (!egovframeCache) {
    const data = loadJsonFile<EgovframeSecurity>(
      "egovframe/security-configs.json",
    );
    egovframeCache = data.items ?? [];
    logger.info(`Loaded ${egovframeCache.length} eGovFrame security configs`);
  }
  return egovframeCache;
}

export function loadMobileEgov(): MobileEgovVerification[] {
  if (!mobileEgovCache) {
    const data = loadJsonFile<MobileEgovVerification>(
      "mobile-egov/verification-guide.json",
    );
    mobileEgovCache = data.items ?? [];
    logger.info(`Loaded ${mobileEgovCache.length} mobile eGov items`);
  }
  return mobileEgovCache;
}

export function loadCrossReferences(): CrossReference[] {
  if (!crossReferenceCache) {
    const data = loadJsonFile<CrossReference>(
      "mappings/cross-reference.json",
    );
    crossReferenceCache = data.items ?? [];
    logger.info(`Loaded ${crossReferenceCache.length} cross-reference entries`);
  }
  return crossReferenceCache;
}

export function clearCache(): void {
  weaknessesCache = null;
  categoriesCache = null;
  ismspChecklistCache = null;
  ismspDomainsCache = null;
  privacyMeasuresCache = null;
  egovframeCache = null;
  mobileEgovCache = null;
  crossReferenceCache = null;
}
