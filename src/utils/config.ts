export interface KfsConfig {
  nvdApiKey?: string;
  cacheEnabled: boolean;
  debug: boolean;
}

export function loadConfig(): KfsConfig {
  return {
    nvdApiKey: process.env.NVD_API_KEY,
    cacheEnabled: process.env.KFS_CACHE_DISABLED !== "true",
    debug: process.env.KFS_DEBUG === "true",
  };
}
