import { describe, it, expect, vi } from "vitest";
import { MemoryCache } from "../../src/cache/memory-cache.js";

describe("MemoryCache", () => {
  it("stores and retrieves values", () => {
    const cache = new MemoryCache<string>(60000);
    cache.set("key", "value");
    expect(cache.get("key")).toBe("value");
  });

  it("returns undefined for missing keys", () => {
    const cache = new MemoryCache<string>(60000);
    expect(cache.get("missing")).toBeUndefined();
  });

  it("expires entries after TTL", () => {
    vi.useFakeTimers();
    const cache = new MemoryCache<string>(1000);
    cache.set("key", "value");

    expect(cache.get("key")).toBe("value");

    vi.advanceTimersByTime(1001);
    expect(cache.get("key")).toBeUndefined();

    vi.useRealTimers();
  });

  it("supports custom TTL per entry", () => {
    vi.useFakeTimers();
    const cache = new MemoryCache<string>(60000);
    cache.set("short", "value", 500);
    cache.set("long", "value", 5000);

    vi.advanceTimersByTime(600);
    expect(cache.get("short")).toBeUndefined();
    expect(cache.get("long")).toBe("value");

    vi.useRealTimers();
  });

  it("reports has correctly", () => {
    const cache = new MemoryCache<string>(60000);
    expect(cache.has("key")).toBe(false);
    cache.set("key", "value");
    expect(cache.has("key")).toBe(true);
  });

  it("clears all entries", () => {
    const cache = new MemoryCache<string>(60000);
    cache.set("a", "1");
    cache.set("b", "2");
    expect(cache.size).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});
