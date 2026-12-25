import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import {
  FlowStore,
  buildReadableImageFilename,
  getImageDimensions,
  parseProjectIdFromUrl,
  slugifyPrompt,
  validateReferenceImagePaths,
} from "../dist/server/store.js";
import {
  extractCreditsFromNzlxg,
  extractImageUrls,
  extractProjectsFromUpteDb,
  findChromiumExecutable,
  isLikelyAvatarOrIconUrl,
  normalizeImageUrlKey,
  parseBatchExecuteResponse,
  upgradeToFullResolutionUrl,
} from "../dist/server/browser.js";
import {
  checkAspectRatioMismatch,
  extractCreditCostFromText,
  normalizePromptForInput,
  ratioPatterns,
  thinkingLevelLabels,
} from "../dist/server/image-driver.js";
import {
  compileEditInstruction,
  compilePromptSpec,
  lintPromptSpec,
} from "../dist/server/prompt-builder.js";
import {
  compareImagesLocal,
  makeContactSheetLocal,
  makeGridOverlayLocal,
  sliceSpriteSheetLocal,
} from "../dist/server/local-image-ops.js";
import sharp from "sharp";
import { sanitizeErrorMessage } from "../dist/server/types.js";

test("FlowStore persists state, projects, jobs, and settings atomically", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-store-"));
  try {
    const store = new FlowStore(tmpDir);
    store.updateAccount({ status: "logged_in", email: "user@example.com", credits: 120 });
    store.updateSettings({ maxCredits: 5, proxyServer: "http://127.0.0.1:7890" });
    store.upsertProjects([
      {
        id: "11111111-2222-3333-4444-555555555555",
        name: "Mon projet",
        url: "https://flow.google.com/project/11111111-2222-3333-4444-555555555555",
        updatedAt: new Date().toISOString(),
      },
    ]);
    const job = store.createJob({
      prompt: "Un chat cyberpunk",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      count: 2,
      referenceImagePaths: [],
      projectId: "11111111-2222-3333-4444-555555555555",
    });

    const reloaded = new FlowStore(tmpDir);
    const state = reloaded.getState();
    assert.equal(state.account.status, "logged_in");
    assert.equal(state.account.credits, 120);
    assert.equal(state.settings.maxCredits, 5);
    assert.equal(state.projects.length, 1);
    assert.equal(state.activeProjectId, "11111111-2222-3333-4444-555555555555");
    assert.equal(state.jobs.length, 1);
    assert.equal(state.jobs[0].id, job.id);
    assert.equal(reloaded.isPathInsideOutputs(path.join(tmpDir, "outputs", job.id, "image_1.png")), true);
    assert.equal(reloaded.isPathInsideOutputs("/etc/passwd"), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("parseProjectIdFromUrl parses UUID and full URL", () => {
  const id = "12345678-1234-1234-1234-123456789abc";
  assert.equal(parseProjectIdFromUrl(id), id);
  assert.equal(parseProjectIdFromUrl(`https://flow.google.com/project/${id}?hl=en`), id);
  assert.equal(parseProjectIdFromUrl("invalid"), undefined);
});

test("validateReferenceImagePaths rejects missing files and bad extensions", () => {
  assert.throws(() => validateReferenceImagePaths(["/does/not/exist.png"]));
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-ref-"));
  try {
    const txt = path.join(tmpDir, "note.txt");
    const png = path.join(tmpDir, "ref.png");
    fs.writeFileSync(txt, "hello");
    fs.writeFileSync(png, Buffer.from([137, 80, 78, 71]));
    assert.throws(() => validateReferenceImagePaths([txt]));
    assert.deepEqual(validateReferenceImagePaths([png]), [png]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("batchexecute parsers extract credits, projects, image URLs, and public errors", () => {
  const payload = `)]}'
123
[["wrb.fr","nzlxg","[420]",null,null,null,"generic"],["wrb.fr","UpteDb","[[\\"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee\\",\\"Projet Test\\"]]",null,null,null,"generic"],["wrb.fr","ogiZ0b","[\\"https://lh3.googleusercontent.com/test-image.png\\"]",null,null,null,"generic"]]
`;
  const parsed = parseBatchExecuteResponse(payload);
  assert.equal(parsed.frames.length, 3);
  assert.equal(extractCreditsFromNzlxg(parsed.frames[0].data), 420);
  const projects = extractProjectsFromUpteDb(parsed.frames[1].data);
  assert.equal(projects.length, 1);
  assert.equal(projects[0].name, "Projet Test");
  const urls = extractImageUrls(parsed.frames[2].data);
  assert.deepEqual(urls, ["https://lh3.googleusercontent.com/test-image.png"]);

  const errParsed = parseBatchExecuteResponse("PUBLIC_ERROR_UNUSUAL_ACTIVITY");
  assert.deepEqual(errParsed.errors, ["PUBLIC_ERROR_UNUSUAL_ACTIVITY"]);
});

test("sanitizeErrorMessage redacts sensitive tokens and emails", () => {
  const clean = sanitizeErrorMessage("cookie: SID=secret123; user@gmail.com Authorization: Bearer abcdef");
  assert.equal(clean.includes("secret123"), false);
  assert.equal(clean.includes("abcdef"), false);
  assert.equal(clean.includes("user@gmail.com"), false);
});

test("findChromiumExecutable finds Playwright Chromium binary", () => {
  const bin = findChromiumExecutable();
  assert.ok(bin && fs.existsSync(bin), `Expected Chromium binary, got: ${bin}`);
});

test("avatar filtering and full-res URL upgrade work properly", () => {
  assert.equal(isLikelyAvatarOrIconUrl("https://lh3.googleusercontent.com/a/ACg8ocI=s96-c"), true);
  assert.equal(isLikelyAvatarOrIconUrl("https://lh3.googleusercontent.com/ogw/AF2bZy=s64-c"), true);
  assert.equal(isLikelyAvatarOrIconUrl("https://lh3.googleusercontent.com/some-generated-img=w512"), false);

  assert.equal(
    normalizeImageUrlKey("https://lh3.googleusercontent.com/abc123=w512-h288"),
    "https://lh3.googleusercontent.com/abc123"
  );
  assert.equal(
    upgradeToFullResolutionUrl("https://lh3.googleusercontent.com/abc123=w512"),
    "https://lh3.googleusercontent.com/abc123=s0"
  );
  assert.equal(
    upgradeToFullResolutionUrl("https://lh3.googleusercontent.com/abc123"),
    "https://lh3.googleusercontent.com/abc123=s0"
  );
});

test("readable filename slugging and PNG/JPEG dimension parsing", () => {
  assert.equal(slugifyPrompt("Éléphant bleu sous la pluie!"), "elephant-bleu-sous-la-pluie");
  const name = buildReadableImageFilename("Mountain lake", 1, ".jpg", new Date("2026-12-24T12:00:00Z"));
  assert.equal(name, "2026-12-24_mountain-lake_1.jpg");

  // Minimal PNG header 1376x768
  const png = Buffer.alloc(24);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  png.writeUInt32BE(1376, 16);
  png.writeUInt32BE(768, 20);
  assert.deepEqual(getImageDimensions(png), { width: 1376, height: 768 });
});

test("upsertProjects preserves real project names over generic fallback", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-proj-"));
  try {
    const store = new FlowStore(tmpDir);
    const id = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    store.upsertProjects([{ id, name: "Mon Vrai Projet", url: `https://flow.google.com/project/${id}`, updatedAt: new Date().toISOString() }]);
    store.upsertProjects([{ id, name: "Projet aaaaaaaa", url: `https://flow.google.com/project/${id}`, updatedAt: new Date().toISOString() }]);
    assert.equal(store.getState().projects[0].name, "Mon Vrai Projet");

    const renamed = store.renameProject(id, "Projet Renommé");
    assert.equal(renamed.name, "Projet Renommé");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("presets, favorites, creditStats, and exportImages work end-to-end", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-v12-"));
  const exportDir = path.join(tmpDir, "exported");
  try {
    const store = new FlowStore(tmpDir);
    const preset = store.savePreset({
      name: "Cinema",
      model: "Nano Banana 3",
      aspectRatio: "21:9",
      resolution: "2k",
      styleSuffix: "anamorphic lens flare",
    });
    assert.equal(store.resolvePreset("cinema")?.id, preset.id);
    assert.ok(store.listPresets().length >= 7); // 6 starter presets + Cinema
    assert.ok(store.resolvePreset("arcane_spiderverse"));
    assert.ok(store.resolvePreset("photoreal_cinema"));

    const job = store.createJob({
      prompt: "Street at night",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "1k",
      count: 1,
      referenceImagePaths: [],
      presetId: preset.id,
    });
    const outDir = store.getJobOutputDir(job.id);
    const fakeImg = path.join(outDir, "sample.jpg");
    fs.writeFileSync(fakeImg, Buffer.from("fake-jpeg"));
    store.updateJob(job.id, { status: "completed", outputPaths: [fakeImg], creditsUsed: 4 });
    store.recordSessionCredits(4);
    store.updateAccount({ credits: 100 });
    store.setJobFavorite(job.id, true, ["night"]);

    assert.equal(store.listJobs({ favorite: true }).length, 1);
    const stats = store.getCreditStats();
    assert.equal(stats.currentCredits, 100);
    assert.equal(stats.sessionCreditsUsed, 4);
    assert.equal(stats.totalCreditsUsed, 4);
    assert.equal(stats.totalImagesGenerated, 1);
    assert.equal(stats.averageCreditsPerImage, 4);

    const exported = store.exportImages([job.id], exportDir);
    assert.equal(exported.length, 1);
    assert.equal(fs.existsSync(exported[0]), true);

    const afterDeleteCount = store.listPresets().length;
    assert.equal(store.deletePreset("Cinema"), true);
    assert.equal(store.listPresets().length, afterDeleteCount - 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("NB3 thinkingLevel labels and credit cost parser", () => {
  assert.deepEqual(thinkingLevelLabels("low"), ["Low", "Faible"]);
  assert.deepEqual(thinkingLevelLabels("medium"), ["Medium", "Moyen"]);
  assert.deepEqual(thinkingLevelLabels("high"), ["High", "Élevé", "Eleve"]);
  assert.equal(extractCreditCostFromText("La génération utilisera 0 crédits"), 0);
  assert.equal(extractCreditCostFromText("This generation uses 12 credits"), 12);
  assert.equal(extractCreditCostFromText("no cost shown"), undefined);
  assert.equal(
    normalizePromptForInput("Line 1\nLine 2\r\n   Line 3  "),
    "Line 1 Line 2 Line 3"
  );
  assert.ok(ratioPatterns("1:1").includes("Carré"));
  assert.ok(ratioPatterns("1:1").includes("Square"));
  assert.ok(ratioPatterns("16:9").includes("Paysage"));
  assert.equal(checkAspectRatioMismatch("1:1", 2720, 1530).mismatch, true);
  assert.equal(checkAspectRatioMismatch("16:9", 2720, 1530).mismatch, false);
  assert.equal(checkAspectRatioMismatch("1:1", 2048, 2048).mismatch, false);
});

test("compilePromptSpec and compileEditInstruction build structured prompts", () => {
  const prompt = compilePromptSpec({
    spec: {
      subject: "Modern game Sonic",
      poseOrAction: "mid-air sprint",
      designRules: ["connected eyes", "smooth tan arms"],
      negativeConstraints: ["movie realistic fur"],
      textOverlay: "SONIC",
    },
    shotType: "low_angle",
    focalLength: "35mm",
    depthOfField: "shallow",
    lightingPreset: "volumetric_neon",
    references: [{ path: "/tmp/ref.png", role: "character", notes: "exact proportions" }],
  });
  assert.ok(prompt.includes("Subject: Modern game Sonic"));
  assert.ok(prompt.includes("Design rules: connected eyes; smooth tan arms"));
  assert.ok(prompt.includes("35mm cinema lens"));
  assert.ok(prompt.includes("ref #1 for character identity and exact design (exact proportions)"));
  assert.ok(prompt.includes("STRICTLY AVOID: movie realistic fur"));
  assert.ok(prompt.includes('Exact visible text: "SONIC"'));

  const edit = compileEditInstruction({
    prompt: "Add red neon sign",
    changeOnly: "right window",
    preserveList: ["Sonic pose", "gold rings"],
    targetObject: "window",
  });
  assert.ok(edit.includes("CHANGE ONLY: right window"));
  assert.ok(edit.includes('Target object: "window"'));
  assert.ok(edit.includes("PRESERVE EXACTLY (do not alter): Sonic pose, gold rings"));

  const lints = lintPromptSpec({
    spec: {
      poseOrAction: "running with floating golden rings",
      negativeConstraints: ["floating golden rings"],
    },
  });
  assert.equal(lints.length, 1);
  assert.ok(lints[0].includes("floating golden rings"));
});

test("sharp local image ops: grid, compare, contact sheet, and flood-fill slice", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-sharp-"));
  try {
    // Build a 64x32 2-tile sheet on #FF00FF background:
    // Left tile: black border box containing a #FF00FF interior pixel (must survive flood-fill!)
    const w = 64;
    const h = 32;
    const buf = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        buf[i] = 255;
        buf[i + 1] = 0;
        buf[i + 2] = 255;
        buf[i + 3] = 255;
      }
    }
    // Draw solid black frame on tile 1 (x=8..24, y=8..24) leaving (16,16) magenta inside
    for (let y = 8; y <= 24; y++) {
      for (let x = 8; x <= 24; x++) {
        if (x === 16 && y === 16) continue;
        const i = (y * w + x) * 4;
        buf[i] = 20;
        buf[i + 1] = 20;
        buf[i + 2] = 20;
        buf[i + 3] = 255;
      }
    }
    const sheetPath = path.join(tmpDir, "sheet.png");
    await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toFile(sheetPath);

    const sliced = await sliceSpriteSheetLocal({
      sourceImagePath: sheetPath,
      outDir: path.join(tmpDir, "sliced"),
      rows: 1,
      cols: 2,
      targetSize: 32,
      chromaKey: "#FF00FF",
      protectInnerColor: true,
      removeInnerPureHoles: false,
      autoTrim: false,
      paddingPx: 0,
    });
    assert.equal(sliced.tilePaths.length, 2);
    assert.ok(sliced.contactSheetPath && fs.existsSync(sliced.contactSheetPath));

    const tile1Raw = await sharp(sliced.tilePaths[0]).ensureAlpha().raw().toBuffer();
    // Corner pixel (0,0) must be transparent (alpha=0)
    assert.equal(tile1Raw[3], 0);
    // Protected inner magenta pixel (16,16) must stay opaque (alpha=255)
    assert.equal(tile1Raw[(16 * 32 + 16) * 4 + 3], 255);

    // Now verify autoTrim + removeInnerPureHoles=true on a larger closed pure #FF00FF ring hole
    const rW = 64;
    const rH = 64;
    const ringBuf = Buffer.alloc(rW * rH * 4);
    for (let y = 0; y < rH; y++) {
      for (let x = 0; x < rW; x++) {
        const i = (y * rW + x) * 4;
        ringBuf[i] = 255;
        ringBuf[i + 1] = 0;
        ringBuf[i + 2] = 255;
        ringBuf[i + 3] = 255;
      }
    }
    // Solid dark square border (x=16..48, y=16..48) surrounding an anti-aliased #FF00FF interior hole (x=24..40, y=24..40)
    // Plus 1 isolated dust pixel at (2, 2) that must be ignored by autoTrim
    for (let y = 16; y <= 48; y++) {
      for (let x = 16; x <= 48; x++) {
        const insideHole = x >= 24 && x <= 40 && y >= 24 && y <= 40;
        if (insideHole) {
          // Simulate anti-aliased rim inside hole (dist ~30 from #FF00FF)
          if (x === 24 || x === 40 || y === 24 || y === 40) {
            const i = (y * rW + x) * 4;
            ringBuf[i] = 225;
            ringBuf[i + 1] = 0;
            ringBuf[i + 2] = 225;
            ringBuf[i + 3] = 255;
          }
          continue;
        }
        const i = (y * rW + x) * 4;
        ringBuf[i] = 30;
        ringBuf[i + 1] = 30;
        ringBuf[i + 2] = 30;
        ringBuf[i + 3] = 255;
      }
    }
    const dustIdx = (2 * rW + 2) * 4;
    ringBuf[dustIdx] = 20;
    ringBuf[dustIdx + 1] = 20;
    ringBuf[dustIdx + 2] = 20;
    ringBuf[dustIdx + 3] = 255;
    const ringPath = path.join(tmpDir, "ring.png");
    await sharp(ringBuf, { raw: { width: rW, height: rH, channels: 4 } }).png().toFile(ringPath);
    const slicedRing = await sliceSpriteSheetLocal({
      sourceImagePath: ringPath,
      outDir: path.join(tmpDir, "sliced_ring"),
      rows: 1,
      cols: 1,
      targetSize: 32,
      chromaKey: "#FF00FF",
      protectInnerColor: true,
      removeInnerPureHoles: true,
      autoTrim: true,
      paddingPx: 2,
    });
    const ringRaw = await sharp(slicedRing.tilePaths[0]).ensureAlpha().raw().toBuffer();
    // Center hole (16,16) must now be punched transparent (alpha=0)
    assert.equal(ringRaw[(16 * 32 + 16) * 4 + 3], 0);
    // Border at (2, 16) should exist thanks to autoTrim + paddingPx=2
    assert.equal(ringRaw[(16 * 32 + 3) * 4 + 3], 255);

    const grid = await makeGridOverlayLocal(sheetPath, path.join(tmpDir, "grid"), 0.25);
    assert.ok(fs.existsSync(grid.outputPath));

    const cmp = await compareImagesLocal(sheetPath, grid.outputPath, path.join(tmpDir, "cmp"));
    assert.ok(fs.existsSync(cmp.outputPath));
    assert.ok(cmp.totalChangedPct > 0);

    const contact = await makeContactSheetLocal([sheetPath, grid.outputPath], path.join(tmpDir, "cs"));
    assert.ok(contact && fs.existsSync(contact));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("MCP stdio server responds to initialize and tools/list", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-mcp-"));
  const serverPath = path.resolve("dist/server/index.js");
  const child = spawn("node", [serverPath, `--data-dir=${tmpDir}`], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const send = (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`);
  let buffer = "";
  const responses = [];

  const waitForId = (id) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for id ${id}`)), 5000);
      const check = () => {
        const hit = responses.find((r) => r.id === id);
        if (hit) {
          clearTimeout(timer);
          resolve(hit);
          return true;
        }
        return false;
      };
      if (check()) return;
      child.stdout.on("data", () => check());
    });

  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        responses.push(JSON.parse(line));
      } catch {
        // ignore
      }
    }
  });

  try {
    send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "test-client", version: "1.0.0" },
      },
    });
    const init = await waitForId(1);
    assert.equal(init.result.serverInfo.name, "google-flow-antigravity-mcp");

    send({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
    send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    const list = await waitForId(2);
    const toolNames = list.result.tools.map((t) => t.name);
    for (const expected of [
      "open_studio",
      "flow_status",
      "flow_login",
      "flow_list_models",
      "flow_list_projects",
      "flow_create_project",
      "flow_select_project",
      "flow_validate_prompt",
      "flow_generate_image",
      "flow_batch_generate",
      "flow_edit_image",
      "flow_list_objects",
      "flow_audit_pack",
      "flow_slice_sheet",
      "flow_make_grid",
      "flow_zoom_grid",
      "flow_compare_images",
      "flow_multi_edit",
      "flow_remove_bg",
      "flow_extract_object",
      "flow_delete_object",
      "flow_recolor",
      "flow_crop_image",
      "flow_generate_variations",
      "flow_list_jobs",
      "flow_get_job",
      "flow_retry_job",
      "flow_cancel_job",
      "flow_delete_job",
      "flow_favorite_job",
      "flow_export_images",
      "flow_get_settings",
      "flow_update_settings",
      "flow_credit_stats",
      "flow_model_quotas",
      "flow_list_accounts",
      "flow_add_account",
      "flow_switch_account",
      "flow_remove_account",
      "flow_refresh_all_accounts",
      "flow_list_rules",
      "flow_save_rule",
      "flow_delete_rule",
      "flow_list_presets",
      "flow_save_preset",
      "flow_delete_preset",
      "flow_rename_project",
      "flow_sync_project_gallery",
      "app_get_state",
    ]) {
      assert.ok(toolNames.includes(expected), `Missing tool: ${expected}`);
    }
  } finally {
    if (child.exitCode === null) {
      await new Promise((resolve) => {
        const t = setTimeout(() => {
          child.kill("SIGKILL");
          resolve();
        }, 2000);
        child.once("close", () => {
          clearTimeout(t);
          resolve();
        });
        child.kill("SIGTERM");
      });
    }
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test("FlowStore.getModelQuotas tracks per-model usage and detects quota_reached", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-quotas-"));
  try {
    const store = new FlowStore(tmpDir);
    store.updateAccount({ status: "logged_in", credits: 1050 });

    const j1 = store.createJob({
      prompt: "ok nb3",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      count: 2,
      referenceImagePaths: [],
    });
    store.updateJob(j1.id, { status: "completed", outputPaths: ["/a.png", "/b.png"], creditsUsed: 0 });

    const j2 = store.createJob({
      prompt: "fail nb3 quota",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      count: 1,
      referenceImagePaths: [],
    });
    store.updateJob(j2.id, {
      status: "failed",
      errorCode: "POLICY_BLOCKED",
      errorMessage: "Requête refusée par Google Flow (PUBLIC_ERROR_PER_MODEL_DAILY_QUOTA_REACHED_UPGRADEABLE)",
    });

    const j3 = store.createJob({
      prompt: "ok nb2.1",
      model: "Nano Banana 2.1",
      aspectRatio: "16:9",
      resolution: "1k",
      count: 1,
      referenceImagePaths: [],
    });
    store.updateJob(j3.id, { status: "completed", outputPaths: ["/c.png"], creditsUsed: 0 });

    const report = store.getModelQuotas({ windowHours: 24 });
    assert.equal(report.currentCredits, 1050);

    const nb3 = report.models.find((m) => m.model === "Nano Banana 3");
    assert.ok(nb3);
    assert.equal(nb3.status, "quota_reached");
    assert.equal(nb3.imagesToday, 2);
    assert.equal(nb3.jobsToday, 2);
    assert.ok(nb3.estimatedResetAt);

    const nb21 = report.models.find((m) => m.model === "Nano Banana 2.1");
    assert.ok(nb21);
    assert.equal(nb21.status, "available");
    assert.equal(nb21.imagesToday, 1);

    const nbLite = report.models.find((m) => m.model === "Nano Banana 2 Lite");
    assert.ok(nbLite);
    assert.equal(nbLite.status, "unknown");
    assert.equal(nbLite.imagesToday, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test("FlowStore multi-account isolates profileDir and daily model quotas", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-multiacc-"));
  try {
    const store = new FlowStore(tmpDir);
    store.updateAccount({ status: "logged_in", email: "main@example.com", credits: 1000 });
    const mainProfile = store.profileDir;
    assert.ok(mainProfile.endsWith("chrome-profile"));

    const jMain = store.createJob({
      prompt: "main quota fail",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      count: 1,
      referenceImagePaths: [],
    });
    store.updateJob(jMain.id, {
      status: "failed",
      errorCode: "POLICY_BLOCKED",
      errorMessage: "PUBLIC_ERROR_PER_MODEL_DAILY_QUOTA_REACHED_UPGRADEABLE",
    });

    const acc2 = store.addAccount("Secondaire");
    assert.notEqual(store.profileDir, mainProfile);
    assert.ok(store.profileDir.includes(acc2.id));
    assert.equal(store.listAccounts().activeAccountId, acc2.id);
    assert.equal(store.getState().activeProjectId, undefined);
    assert.equal(store.getState().projects.length, 0);

    // Assign isolated projects per account
    store.upsertProjects([
      { id: "proj-acc2", name: "Projet Acc2", url: "https://flow.google.com/project/proj-acc2", updatedAt: new Date().toISOString() },
    ]);
    assert.equal(store.getState().activeProjectId, "proj-acc2");

    const q2 = store.getModelQuotas({ windowHours: 24 });
    assert.equal(q2.models.find((m) => m.model === "Nano Banana 3").status, "unknown");

    store.switchAccount("default");
    assert.equal(store.profileDir, mainProfile);
    assert.notEqual(store.getState().activeProjectId, "proj-acc2");
    assert.equal(store.getState().projects.length, 0);
    const q1 = store.getModelQuotas({ windowHours: 24 });
    assert.equal(q1.models.find((m) => m.model === "Nano Banana 3").status, "quota_reached");

    store.switchAccount(acc2.id);
    assert.equal(store.getState().activeProjectId, "proj-acc2");
    assert.equal(store.getState().projects.length, 1);

    assert.throws(() => store.removeAccount("default"));
    assert.equal(store.removeAccount(acc2.id), true);
    assert.equal(store.listAccounts().accounts.length, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test("lintPromptSpec warns on implicit cultural references without visual details", async () => {
  const { lintPromptSpec } = await import("../dist/server/prompt-builder.js");
  const w1 = lintPromptSpec({ prompt: "A cool blue hedgehog inspired by Sonic '06" });
  assert.ok(w1.length >= 1, "Expected warning for implicit reference");
  const w2 = lintPromptSpec({
    prompt: "A sleek bipedal blue hedgehog inspired by Sonic '06",
    spec: {
      designRules: [
        "3.9 heads tall elongated proportions",
        "six long tapered cobalt-blue quills (#0B4EDB)",
        "smooth hairless peach-tan arms (#E8BE96)",
      ],
    },
  });
  assert.equal(w2.length, 0, "Expected no warning when explicit visual details are provided");
});

test("FlowStore rules CRUD and scope filtering work properly", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gfi-rules-"));
  try {
    const store = new FlowStore(tmpDir);
    const initial = store.listRules();
    assert.ok(initial.length >= 2, "Expected starter rules to be seeded");

    const added = store.saveRule({
      name: "No floating rings",
      text: "Strictly zero floating golden rings anywhere.",
      scope: "generate",
      enabled: true,
    });
    assert.ok(store.getActiveRulesText("generate").includes(added.text));
    assert.ok(!store.getActiveRulesText("edit").includes(added.text));

    store.toggleRule(added.id, false);
    assert.ok(!store.getActiveRulesText("generate").includes(added.text));

    assert.equal(store.deleteRule(added.id), true);
    assert.equal(store.deleteRule(added.id), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 3 });
  }
});

test("classifyPublicErrors maps quota, captcha, credits, and policy errors cleanly", async () => {
  const { classifyPublicErrors } = await import("../dist/server/flow-dom-controls.js");
  assert.equal(classifyPublicErrors([]), undefined);

  const q = classifyPublicErrors(["PUBLIC_ERROR_PER_MODEL_DAILY_QUOTA_REACHED_UPGRADEABLE"]);
  assert.equal(q?.code, "QUOTA_REACHED");

  const c = classifyPublicErrors(["PUBLIC_ERROR_UNUSUAL_ACTIVITY"]);
  assert.equal(c?.code, "CAPTCHA_OR_CHALLENGE");

  const cr = classifyPublicErrors(["PUBLIC_ERROR_INSUFFICIENT_CREDITS"]);
  assert.equal(cr?.code, "INSUFFICIENT_CREDITS");

  const p = classifyPublicErrors(["PUBLIC_ERROR_SAFETY_BLOCK"]);
  assert.equal(p?.code, "POLICY_BLOCKED");
});

test("i18n supports exactly 40 languages with full key parity, placeholders, and RTL flags", async () => {
  const { build } = await import("esbuild");
  const entry = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../src/ui/i18n/index.ts");
  const out = await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "node",
    target: ["node22"],
    write: false,
  });
  const tmpFile = path.join(os.tmpdir(), `gfi-i18n-test-${process.pid}.mjs`);
  fs.writeFileSync(tmpFile, out.outputFiles[0].text, "utf8");
  try {
    const mod = await import(`${tmpFile}?t=${Date.now()}`);
    const { SUPPORTED_LANGUAGES, LOCALES, resolveLanguageCode } = mod;
    assert.equal(SUPPORTED_LANGUAGES.length, 40, "Must support exactly 40 languages");

    const codes = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
    assert.equal(codes.size, 40, "All 40 language codes must be unique");

    const rtlCodes = SUPPORTED_LANGUAGES.filter((l) => l.dir === "rtl").map((l) => l.code).sort();
    assert.deepEqual(rtlCodes, ["ar", "fa", "he", "ur"], "RTL languages must match exactly");

    const extractVars = (str) =>
      [...String(str).matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();

    const refDict = LOCALES.fr;
    const refKeys = Object.keys(refDict);
    assert.ok(refKeys.length >= 150, `Expected >=150 keys, got ${refKeys.length}`);

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = LOCALES[lang.code];
      assert.ok(dict, `Missing locale dictionary for ${lang.code}`);
      for (const key of refKeys) {
        assert.ok(
          typeof dict[key] === "string" && dict[key].trim().length > 0,
          `Missing or empty key "${key}" in locale "${lang.code}"`
        );
        const refVars = extractVars(refDict[key]);
        const locVars = extractVars(dict[key]);
        assert.deepEqual(
          locVars,
          refVars,
          `Placeholder mismatch for "${key}" in locale "${lang.code}"`
        );
      }
    }

    assert.equal(resolveLanguageCode("en-US"), "en");
    assert.equal(resolveLanguageCode("zh-Hant-HK"), "zh-TW");
    assert.equal(resolveLanguageCode("zh-Hans"), "zh-CN");
    assert.equal(resolveLanguageCode("nb-NO"), "no");
    assert.equal(resolveLanguageCode("fil-PH"), "tl");
    assert.equal(resolveLanguageCode("xx-ZZ"), "fr");
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});

test("Web Studio local server serves UI HTML and dispatches /api/tool calls", async () => {
  const { startWebStudioServer } = await import("../dist/server/web-studio.js");
  const handlers = new Map([
    [
      "ping_test",
      async (args) => ({
        content: [{ type: "text", text: "pong" }],
        structuredContent: { echo: args.msg },
      }),
    ],
  ]);
  const handle = await startWebStudioServer({
    getHtml: () => "<!doctype html><title>Google Flow MCP</title>",
    handlers,
    preferredPort: 0,
  });
  try {
    const htmlRes = await fetch(`${handle.url}/`);
    assert.equal(htmlRes.status, 200);
    assert.ok((await htmlRes.text()).includes("Google Flow MCP"));

    const healthRes = await fetch(`${handle.url}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.tools, 1);

    const apiRes = await fetch(`${handle.url}/api/tool`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "ping_test", arguments: { msg: "hello" } }),
    });
    assert.equal(apiRes.status, 200);
    const payload = await apiRes.json();
    assert.equal(payload.structuredContent.echo, "hello");
  } finally {
    await handle.close();
  }
});
