import { MemoryCache } from "../cache/memory-cache.js";
import { loadConfig } from "../utils/config.js";

export interface NvdCveItem {
  id: string;
  descriptions: { lang: string; value: string }[];
  metrics?: {
    cvssMetricV31?: {
      cvssData: { baseScore: number; baseSeverity: string };
    }[];
  };
  weaknesses?: { description: { lang: string; value: string }[] }[];
  references?: { url: string; source: string }[];
  published: string;
  lastModified: string;
}

export interface NvdCveResponse {
  totalResults: number;
  vulnerabilities: { cve: NvdCveItem }[];
}

const NVD_BASE_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const cache = new MemoryCache<NvdCveResponse>(CACHE_TTL_MS);

async function nvdFetch(params: URLSearchParams): Promise<NvdCveResponse> {
  const cacheKey = params.toString();
  const config = loadConfig();

  if (config.cacheEnabled) {
    const cached = cache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const url = `${NVD_BASE_URL}?${params.toString()}`;
  const headers: Record<string, string> = {};

  if (config.nvdApiKey) {
    headers["apiKey"] = config.nvdApiKey;
  }

  const response = await fetch(url, { headers });

  if (response.status === 403 || response.status === 429) {
    throw new Error(
      `NVD API rate limit exceeded (HTTP ${response.status}). ` +
        "Please wait before retrying or provide an NVD_API_KEY for higher rate limits."
    );
  }

  if (!response.ok) {
    throw new Error(
      `NVD API request failed with status ${response.status}: ${response.statusText}`
    );
  }

  const data = (await response.json()) as NvdCveResponse;

  if (config.cacheEnabled) {
    cache.set(cacheKey, data);
  }

  return data;
}

export async function searchByCveId(cveId: string): Promise<NvdCveResponse> {
  const params = new URLSearchParams({ cveId });
  return nvdFetch(params);
}

export async function searchByKeyword(
  keyword: string
): Promise<NvdCveResponse> {
  const params = new URLSearchParams({ keywordSearch: keyword });
  return nvdFetch(params);
}

export async function searchByCwe(cweId: string): Promise<NvdCveResponse> {
  const params = new URLSearchParams({ cweId });
  return nvdFetch(params);
}

export function clearCache(): void {
  cache.clear();
}
