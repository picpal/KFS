import * as cheerio from "cheerio";
import { MemoryCache } from "../cache/memory-cache.js";
import { loadConfig } from "../utils/config.js";

export interface KisaNotice {
  id: string;
  title: string;
  date: string;
  url: string;
  category?: string;
}

const KISA_BASE_URL =
  "https://www.boho.or.kr/kr/bbs/list.do?bbsId=B0000133&menuNo=205020";
const KISA_DETAIL_BASE = "https://www.boho.or.kr";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const listCache = new MemoryCache<KisaNotice[]>(CACHE_TTL_MS);

function parseNoticesFromHtml(html: string): KisaNotice[] {
  const $ = cheerio.load(html);
  const notices: KisaNotice[] = [];

  $("table tbody tr").each((_index, element) => {
    const $row = $(element);
    const cells = $row.find("td");

    if (cells.length < 3) return;

    const id = $(cells[0]).text().trim();
    if (!id) return;

    const $titleLink = $(cells[1]).find("a");
    const title = $titleLink.text().trim();
    const href = $titleLink.attr("href") || "";
    const url = href.startsWith("http") ? href : `${KISA_DETAIL_BASE}${href}`;
    const date = $(cells[cells.length - 1]).text().trim();

    const category =
      cells.length >= 4 ? $(cells[2]).text().trim() : undefined;

    if (id && title) {
      notices.push({ id, title, date, url, category });
    }
  });

  return notices;
}

export async function listNotices(page?: number): Promise<KisaNotice[]> {
  const config = loadConfig();
  const pageNum = page ?? 1;
  const cacheKey = `list:${pageNum}`;

  if (config.cacheEnabled) {
    const cached = listCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const url = `${KISA_BASE_URL}&pageIndex=${pageNum}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `KISA request failed with status ${response.status}: ${response.statusText}`
      );
    }

    const html = await response.text();
    const notices = parseNoticesFromHtml(html);

    if (config.cacheEnabled) {
      listCache.set(cacheKey, notices);
    }

    return notices;
  } catch (error) {
    console.warn(
      `[KFS] Failed to fetch KISA notices: ${error instanceof Error ? error.message : String(error)}`
    );
    return [];
  }
}

export async function searchNotices(keyword: string): Promise<KisaNotice[]> {
  const config = loadConfig();
  const cacheKey = `search:${keyword}`;

  if (config.cacheEnabled) {
    const cached = listCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  try {
    const url = `${KISA_BASE_URL}&searchCnd=1&searchWrd=${encodeURIComponent(keyword)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `KISA search request failed with status ${response.status}: ${response.statusText}`
      );
    }

    const html = await response.text();
    const notices = parseNoticesFromHtml(html);

    if (config.cacheEnabled) {
      listCache.set(cacheKey, notices);
    }

    return notices;
  } catch (error) {
    console.warn(
      `[KFS] Failed to search KISA notices: ${error instanceof Error ? error.message : String(error)}`
    );
    return [];
  }
}

export function clearCache(): void {
  listCache.clear();
}
