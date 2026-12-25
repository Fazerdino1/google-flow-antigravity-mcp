import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

test("security: UI app.ts contains zero interpolated innerHTML injections", () => {
  const appPath = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../src/ui/app.ts");
  const src = fs.readFileSync(appPath, "utf8");
  const dangerous = src.match(/\.innerHTML\s*=\s*`[^`]*\$\{[^}]+\}[^`]*`/g) || [];
  assert.deepEqual(dangerous, [], `Found unsafe interpolated innerHTML: ${dangerous.join(", ")}`);
});

test("security: validateOutputDir rejects system/outside paths and accepts allowed roots", async () => {
  const { FlowStore } = await import("../dist/server/store.js");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-sec-"));
  try {
    const store = new FlowStore(tmpDir);
    // Allowed: inside plugin_data and tmpdir
    const ok1 = store.validateOutputDir(path.join(tmpDir, "custom-export"));
    assert.ok(ok1.startsWith(tmpDir));

    // Rejected: outside allowed roots (e.g. /etc or /usr/local/bin)
    assert.throws(
      () => store.validateOutputDir("/etc/gfi-forbidden"),
      /outputDir refusé/
    );
    assert.throws(
      () =>
        store.createJob({
          prompt: "test",
          model: "Nano Banana 3",
          aspectRatio: "16:9",
          resolution: "1k",
          count: 1,
          referenceImagePaths: [],
          outputDir: "/etc/gfi-forbidden",
        }),
      /outputDir refusé/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("quality: lintPromptSpec avoids word-boundary false positives and flags unexpanded implicit refs", async () => {
  const { lintPromptSpec } = await import("../dist/server/prompt-builder.js");
  // "no text" must NOT collide with "texture" or "context"
  const cleanWarnings = lintPromptSpec({
    prompt: "Rich PBR stone texture in a sunlit mountain context with #0B4EDB cobalt highlights.",
    spec: {
      negativeConstraints: ["no text", "watermark"],
    },
  });
  assert.deepEqual(cleanWarnings, [], `Unexpected false positives: ${cleanWarnings.join(" | ")}`);

  // Implicit reference in a sentence WITHOUT concrete visual breakdown must still warn even if another sentence has a hex color
  const refWarnings = lintPromptSpec({
    prompt: "A character inspired by Sonic 06. Background color is #1B2433.",
    spec: {
      designRules: ["rule 1", "rule 2", "rule 3"],
    },
  });
  assert.ok(
    refWarnings.some((w) => w.includes("Référence implicite")),
    "Expected implicit reference warning even when another sentence has a hex color"
  );
});

test("quality: builtin arcane_spiderverse preset complies with zero-implicit-refs rule", async () => {
  const { createBuiltinStarterPresets } = await import("../dist/server/store.js");
  const { lintPromptSpec } = await import("../dist/server/prompt-builder.js");
  const presets = createBuiltinStarterPresets();
  const preset = presets.find((p) => p.id === "arcane_spiderverse");
  assert.ok(preset, "Expected arcane_spiderverse starter preset");
  assert.ok(!/\barcane\b/i.test(preset.styleSuffix || ""), "styleSuffix must not name Arcane");
  assert.ok(!/spider-?verse/i.test(preset.styleSuffix || ""), "styleSuffix must not name Spider-Verse");
  const warnings = lintPromptSpec({ prompt: preset.styleSuffix || "" });
  assert.deepEqual(warnings, []);
});

test("portability: getDefaultUserAgent adapts to macOS, Windows, and Linux", async () => {
  const { getDefaultUserAgent } = await import("../dist/server/browser.js");
  assert.ok(getDefaultUserAgent("darwin").includes("Macintosh"));
  assert.ok(getDefaultUserAgent("win32").includes("Windows NT"));
  assert.ok(getDefaultUserAgent("linux").includes("Linux"));
});

test("storage: MAX_JOBS rotation preserves favorites and purges evicted outputs/job_* directories", async () => {
  const { FlowStore } = await import("../dist/server/store.js");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-purge-"));
  try {
    const store = new FlowStore(tmpDir);
    const first = store.createJob({
      prompt: "oldest non-fav",
      model: "Nano Banana 3",
      aspectRatio: "1:1",
      resolution: "1k",
      count: 1,
      referenceImagePaths: [],
    });
    const firstDir = path.join(store.outputsDir, first.id);
    fs.mkdirSync(firstDir, { recursive: true });
    fs.writeFileSync(path.join(firstDir, "dummy.png"), "x");

    const fav = store.createJob({
      prompt: "old favorite",
      model: "Nano Banana 3",
      aspectRatio: "1:1",
      resolution: "1k",
      count: 1,
      referenceImagePaths: [],
    });
    store.setJobFavorite(fav.id, true);

    for (let i = 0; i < 205; i++) {
      store.createJob({
        prompt: `job ${i}`,
        model: "Nano Banana 3",
        aspectRatio: "1:1",
        resolution: "1k",
        count: 1,
        referenceImagePaths: [],
      });
    }

    assert.equal(fs.existsSync(firstDir), false, "Evicted non-favorite job directory should be purged from disk");
    assert.ok(store.getJob(fav.id), "Favorite job must be preserved across MAX_JOBS rotation");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
