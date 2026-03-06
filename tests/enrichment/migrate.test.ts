import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { migrateWeaknesses } from "../../src/enrichment/migrate.js";
import { validateAll, validateWeakness, validateIndex } from "../../src/enrichment/validators.js";
import fs from "fs";
import path from "path";
import os from "os";

describe("migrateWeaknesses", () => {
  let tempDir: string;
  let sourcePath: string;

  beforeEach(() => {
    // Create a temp directory to avoid polluting the real data directory
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "kfs-migrate-"));

    // Copy the real weaknesses.json to the temp directory
    const realData = fs.readFileSync("data/mois-49/weaknesses.json", "utf-8");
    fs.writeFileSync(path.join(tempDir, "weaknesses.json"), realData);
    sourcePath = tempDir;
  });

  afterEach(() => {
    // Clean up temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("should create index.json with 49 entries", async () => {
    const report = await migrateWeaknesses(sourcePath);

    const indexPath = path.join(sourcePath, "index.json");
    expect(fs.existsSync(indexPath)).toBe(true);

    const index = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
    expect(index.totalCount).toBe(49);
    expect(index.items).toHaveLength(49);
    expect(report.fileCount).toBe(49);
  });

  it("should create 49 individual weakness files in weaknesses/ subdirectory", async () => {
    await migrateWeaknesses(sourcePath);

    const weaknessesDir = path.join(sourcePath, "weaknesses");
    expect(fs.existsSync(weaknessesDir)).toBe(true);

    const files = fs.readdirSync(weaknessesDir).filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(49);
  });

  it("should create files with correct naming pattern", async () => {
    await migrateWeaknesses(sourcePath);

    const weaknessesDir = path.join(sourcePath, "weaknesses");
    const expectedFiles = [
      "SR1-01.json",
      "SR1-15.json",
      "SR2-01.json",
      "SR7-03.json",
    ];

    for (const file of expectedFiles) {
      expect(fs.existsSync(path.join(weaknessesDir, file))).toBe(true);
    }
  });

  it("should preserve the original weaknesses.json", async () => {
    const originalContent = fs.readFileSync(
      path.join(sourcePath, "weaknesses.json"),
      "utf-8",
    );

    await migrateWeaknesses(sourcePath);

    const afterContent = fs.readFileSync(
      path.join(sourcePath, "weaknesses.json"),
      "utf-8",
    );
    expect(afterContent).toBe(originalContent);
  });

  it("should generate valid index.json that passes schema validation", async () => {
    await migrateWeaknesses(sourcePath);

    const indexPath = path.join(sourcePath, "index.json");
    const index = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
    const result = validateIndex(index);
    expect(result.success).toBe(true);
  });

  it("should generate individual files that pass schema validation", async () => {
    await migrateWeaknesses(sourcePath);

    const weaknessesDir = path.join(sourcePath, "weaknesses");
    const files = fs.readdirSync(weaknessesDir).filter((f) => f.endsWith(".json"));

    for (const file of files) {
      const content = JSON.parse(
        fs.readFileSync(path.join(weaknessesDir, file), "utf-8"),
      );
      const result = validateWeakness(content);
      expect(result.success, `Validation failed for ${file}: ${JSON.stringify(result.success ? [] : result.errors)}`).toBe(true);
    }
  });

  it("should generate index entries with correct descriptionSummary", async () => {
    await migrateWeaknesses(sourcePath);

    const indexPath = path.join(sourcePath, "index.json");
    const index = JSON.parse(fs.readFileSync(indexPath, "utf-8"));

    const firstItem = index.items[0];
    expect(firstItem.id).toBe("SR1-01");
    expect(firstItem.descriptionSummary).toBeTruthy();
    // descriptionSummary should be a truncated version of the description
    expect(firstItem.descriptionSummary.length).toBeGreaterThan(0);
    expect(firstItem.descriptionSummary.length).toBeLessThanOrEqual(200);
  });

  it("should extract correct languages from code examples", async () => {
    await migrateWeaknesses(sourcePath);

    const indexPath = path.join(sourcePath, "index.json");
    const index = JSON.parse(fs.readFileSync(indexPath, "utf-8"));

    // SR1-01 uses Java
    const sr101 = index.items.find((i: { id: string }) => i.id === "SR1-01");
    expect(sr101.languages).toContain("java");

    // SR1-13 uses C
    const sr113 = index.items.find((i: { id: string }) => i.id === "SR1-13");
    expect(sr113.languages).toContain("c");
  });

  it("should be idempotent - running twice produces the same result", async () => {
    await migrateWeaknesses(sourcePath);

    const indexContent1 = fs.readFileSync(
      path.join(sourcePath, "index.json"),
      "utf-8",
    );
    const weaknessFiles1 = fs
      .readdirSync(path.join(sourcePath, "weaknesses"))
      .sort();

    await migrateWeaknesses(sourcePath);

    const indexContent2 = fs.readFileSync(
      path.join(sourcePath, "index.json"),
      "utf-8",
    );
    const weaknessFiles2 = fs
      .readdirSync(path.join(sourcePath, "weaknesses"))
      .sort();

    expect(indexContent2).toBe(indexContent1);
    expect(weaknessFiles2).toEqual(weaknessFiles1);
  });

  it("should return a migration report with file count and total size", async () => {
    const report = await migrateWeaknesses(sourcePath);

    expect(report.fileCount).toBe(49);
    expect(report.totalSize).toBeGreaterThan(0);
    expect(report.indexSize).toBeGreaterThan(0);
  });

  it("should validate all generated files with validateAll", async () => {
    await migrateWeaknesses(sourcePath);

    const report = await validateAll(sourcePath);
    expect(report.indexValid).toBe(true);
    expect(report.totalFiles).toBe(49);
    expect(report.validFiles).toBe(49);
    expect(report.invalidFiles).toBe(0);
    expect(report.errors).toHaveLength(0);
  });
});
