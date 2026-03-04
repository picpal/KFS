import { MemoryCache } from "../cache/memory-cache.js";
import { loadConfig } from "../utils/config.js";

export interface OsvVulnerability {
  id: string;
  summary: string;
  details: string;
  aliases: string[];
  severity: { type: string; score: string }[];
  affected: {
    package: { name: string; ecosystem: string };
    ranges: {
      type: string;
      events: { introduced?: string; fixed?: string }[];
    }[];
  }[];
  references: { type: string; url: string }[];
}

export interface OsvResponse {
  vulns: OsvVulnerability[];
}

const OSV_BASE_URL = "https://api.osv.dev/v1";
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const queryCache = new MemoryCache<OsvResponse>(CACHE_TTL_MS);
const vulnCache = new MemoryCache<OsvVulnerability>(CACHE_TTL_MS);

export async function queryPackage(
  name: string,
  version: string,
  ecosystem: string
): Promise<OsvResponse> {
  const config = loadConfig();
  const cacheKey = `query:${ecosystem}:${name}:${version}`;

  if (config.cacheEnabled) {
    const cached = queryCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const response = await fetch(`${OSV_BASE_URL}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      package: { name, ecosystem },
      version,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `OSV API request failed with status ${response.status}: ${response.statusText}`
    );
  }

  const data = (await response.json()) as OsvResponse;

  // OSV returns empty object {} when no vulns found; normalize to { vulns: [] }
  if (!data.vulns) {
    data.vulns = [];
  }

  if (config.cacheEnabled) {
    queryCache.set(cacheKey, data);
  }

  return data;
}

export async function getVulnerability(
  vulnId: string
): Promise<OsvVulnerability> {
  const config = loadConfig();
  const cacheKey = `vuln:${vulnId}`;

  if (config.cacheEnabled) {
    const cached = vulnCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const response = await fetch(`${OSV_BASE_URL}/vulns/${vulnId}`);

  if (!response.ok) {
    throw new Error(
      `OSV API request failed with status ${response.status}: ${response.statusText}`
    );
  }

  const data = (await response.json()) as OsvVulnerability;

  if (config.cacheEnabled) {
    vulnCache.set(cacheKey, data);
  }

  return data;
}

export function clearCache(): void {
  queryCache.clear();
  vulnCache.clear();
}
