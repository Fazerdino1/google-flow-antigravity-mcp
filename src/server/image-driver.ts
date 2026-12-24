import fs from "node:fs";
import path from "node:path";
import type { Page, Response } from "playwright-core";
import {
  FLOW_APP_URL,
  FLOW_BASE_URL,
  FlowError,
  NB3_MODEL_ID,
  sanitizeErrorMessage,
  type AspectRatio,
  type DetectedObject,
  type EditAction,
  type EditRegion,
  type FlowJob,
  type ImageFileInfo,
  type ImageResolution,
  type OutputFormat,
  type ThinkingLevel,
} from "./types.js";
import type { FlowStore } from "./store.js";
import {
  buildReadableImageFilename,
  getImageDimensions,
  parseProjectIdFromUrl,
  validateReferenceImagePaths,
} from "./store.js";
import {
  extractCreditsFromNzlxg,
  extractImageUrls,
  isLikelyAvatarOrIconUrl,
  normalizeImageUrlKey,
  parseBatchExecuteResponse,
  upgradeToFullResolutionUrl,
  type FlowBrowserManager,
} from "./browser.js";
import {
  compareImagesLocal,
  convertImageFormatLocal,
  makeContactSheetLocal,
  makeGridOverlayLocal,
  makeZoomGridLocal,
} from "./local-image-ops.js";
import {
  assertNotAborted,
  classifyPublicErrors,
  clickLatestHistoryVersionIfPresent,
  clickOptionIfVisible,
  collectDomImageUrls,
  collectEditorHistoryImageUrls,
  dismissOverlays,
  ensureClassicComposer,
  extFromContentType,
  sleepAbortable,
} from "./flow-dom-controls.js";

const IMAGE_SUBMIT_RPCS = new Set(["ogiZ0b"]);
const AUXILIARY_RPCS = new Set(["nzlxg", "UpteDb", "HTrJv", "jwpduf", "as29s", "CK0Pk"]);

export function ratioPatterns(aspectRatio: AspectRatio): string[] {
  const spaced = aspectRatio.replace(":", " : ");
  const map: Record<string, string[]> = {
    "16:9": [
      "16:9",
      "16 : 9",
      "crop_16_9",
      "Landscape (16:9)",
      "Paysage (16:9)",
      "Landscape",
      "Paysage",
    ],
    "9:16": [
      "9:16",
      "9 : 16",
      "crop_9_16",
      "Portrait (9:16)",
      "Portrait",
    ],
    "1:1": [
      "1:1",
      "1 : 1",
      "crop_square",
      "Square (1:1)",
      "Carré (1:1)",
      "Square",
      "Carré",
      "Carre",
    ],
    "4:3": ["4:3", "4 : 3", "crop_4_3"],
    "3:4": ["3:4", "3 : 4", "crop_3_4"],
    "3:2": ["3:2", "3 : 2", "crop_3_2"],
    "2:3": ["2:3", "2 : 3", "crop_2_3"],
    "21:9": ["21:9", "21 : 9"],
  };
  return map[aspectRatio] ?? [aspectRatio, spaced];
}

export function expectedAspectValue(aspectRatio: AspectRatio): number | undefined {
  const [w, h] = String(aspectRatio || "").split(":").map(Number);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return undefined;
  return w / h;
}

export function checkAspectRatioMismatch(
  aspectRatio: AspectRatio,
  width?: number,
  height?: number,
  tolerance = 0.08
): { mismatch: boolean; actual?: number; expected?: number; warning?: string } {
  const expected = expectedAspectValue(aspectRatio);
  if (!expected || !width || !height || height <= 0) return { mismatch: false };
  const actual = width / height;
  if (Math.abs(actual - expected) > tolerance) {
    return {
      mismatch: true,
      actual: Math.round(actual * 100) / 100,
      expected: Math.round(expected * 100) / 100,
      warning: `Ratio réel ${width}×${height} (${(actual).toFixed(2)}) différent du ratio demandé ${aspectRatio} (${expected.toFixed(2)}).`,
    };
  }
  return { mismatch: false, actual: Math.round(actual * 100) / 100, expected: Math.round(expected * 100) / 100 };
}

export function thinkingLevelLabels(level: ThinkingLevel): string[] {
  switch (level) {
    case "low":
      return ["Low", "Faible"];
    case "high":
      return ["High", "Élevé", "Eleve"];
    case "medium":
    default:
      return ["Medium", "Moyen"];
  }
}

export function extractCreditCostFromText(text: string): number | undefined {
  const match = String(text || "").match(
    /(?:utilisera|uses?)\s+(\d+)\s*cr[eé]dits?|(\d+)\s*cr[eé]dits?/i
  );
  if (!match) return undefined;
  const val = Number(match[1] || match[2]);
  return Number.isFinite(val) && val >= 0 ? val : undefined;
}

async function selectThinkingLevelInPopover(
  page: Page,
  thinkingLevel: ThinkingLevel
): Promise<boolean> {
  const labels = thinkingLevelLabels(thinkingLevel);
  const section = page
    .locator(
      "div:has-text('Thinking level'), div:has-text('Niveau de réflexion'), [role='dialog'], [role='menu'], .mat-mdc-menu-panel"
    )
    .first();
  const root = (await section.isVisible({ timeout: 500 }).catch(() => false))
    ? section
    : page.locator("body");

  for (const label of labels) {
    const btn = root
      .locator(
        `button:has-text("${label}"), [role='option']:has-text("${label}"), [role='radio']:has-text("${label}"), [role='menuitemradio']:has-text("${label}")`
      )
      .first();
    if (await btn.isVisible({ timeout: 600 }).catch(() => false)) {
      await btn.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(200);
      return true;
    }
  }
  return false;
}

async function openEditorPopoverAndConfigure(
  page: Page,
  opts: {
    resolution: ImageResolution;
    thinkingLevel: ThinkingLevel;
    aspectRatio?: AspectRatio;
    keepOriginalAspect?: boolean;
    maxCredits?: number;
  }
): Promise<string[]> {
  const warnings: string[] = [];
  const nb3Pill = page
    .locator(
      "button:has-text('Nano Banana 3'), button:has-text('Nano Banana'), .settings-trigger-button"
    )
    .first();
  if (!(await nb3Pill.isVisible({ timeout: 2000 }).catch(() => false))) {
    warnings.push("Sélecteur Nano Banana 3 introuvable dans l'éditeur Flow.");
    return warnings;
  }

  await nb3Pill.click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(350);

  // Check displayed credit cost in popover before submitting
  if (opts.maxCredits !== undefined && opts.maxCredits >= 0) {
    const bodyText = await page
      .locator("[role='dialog'], [role='menu'], .mat-mdc-menu-panel, .cdk-overlay-pane")
      .first()
      .textContent()
      .catch(() => "");
    const cost = extractCreditCostFromText(bodyText || "");
    if (cost !== undefined && cost > opts.maxCredits) {
      await page.keyboard.press("Escape").catch(() => {});
      throw new FlowError(
        "CREDIT_CAP_EXCEEDED",
        `Coût affiché par NB3 (${cost} crédits) supérieur au plafond autorisé (${opts.maxCredits} crédits).`
      );
    }
  }

  // Force Nano Banana 3 model if a dropdown exists
  const modelBtn = page
    .locator(
      "[role='combobox']:has-text('Nano Banana'), .cdk-overlay-pane button:has-text('Nano Banana')"
    )
    .first();
  if (await modelBtn.isVisible({ timeout: 800 }).catch(() => false)) {
    const current = (await modelBtn.textContent().catch(() => "")) || "";
    if (!current.toLowerCase().includes("nano banana 3")) {
      await modelBtn.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(200);
      const ok = await clickOptionIfVisible(page, [NB3_MODEL_ID], 1200);
      if (!ok) {
        warnings.push("Impossible de forcer Nano Banana 3 dans l'éditeur Flow.");
      }
    }
  }

  // Aspect ratio or "Original" / "D'origine"
  if (opts.keepOriginalAspect) {
    await clickOptionIfVisible(page, ["Original", "D'origine"], 600);
  } else if (opts.aspectRatio) {
    const ok = await clickOptionIfVisible(page, ratioPatterns(opts.aspectRatio), 700);
    if (!ok) {
      warnings.push(`Ratio ${opts.aspectRatio} non confirmé dans l'éditeur NB3.`);
    }
  }

  // Resolution (1K / 2K)
  const resOk = await clickOptionIfVisible(
    page,
    [opts.resolution.toUpperCase(), opts.resolution.toLowerCase()],
    700
  );
  if (!resOk && opts.resolution === "2k") {
    warnings.push("Résolution 2K non confirmée dans l'éditeur NB3.");
  }

  // Thinking level (Low / Medium / High — Faible / Moyen / Élevé)
  const thinkOk = await selectThinkingLevelInPopover(page, opts.thinkingLevel);
  if (!thinkOk) {
    warnings.push(
      `Niveau de réflexion "${opts.thinkingLevel}" non confirmé dans l'interface Flow.`
    );
  }

  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(200);
  return warnings;
}

async function tryClickSegmentBoxByName(
  page: Page,
  targetObject: string
): Promise<boolean> {
  const needle = String(targetObject || "").trim().toLowerCase();
  if (!needle) return false;
  return page.evaluate((q) => {
    const boxes = Array.from(
      document.querySelectorAll("button.segment-box")
    ) as HTMLElement[];
    const match = boxes.find((b) =>
      (b.getAttribute("aria-label") || "").toLowerCase().includes(q)
    );
    if (!match) return false;
    match.click();
    return true;
  }, needle);
}

async function readDetectedObjectsOnPage(page: Page): Promise<DetectedObject[]> {
  return page.evaluate(() => {
    const stageImg = Array.from(document.querySelectorAll("canvas, img"))
      .filter((el) => !el.closest("header, nav, [role='banner'], .thumbnail-button"))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    if (!stageImg || stageImg.r.width < 100 || stageImg.r.height < 80) return [];
    const sr = stageImg.r;
    const round3 = (n: number) => Math.max(0, Math.min(1, Math.round(n * 1000) / 1000));
    return Array.from(document.querySelectorAll("button.segment-box")).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        label: el.getAttribute("aria-label") || "object",
        region: {
          x: round3((r.x - sr.x) / sr.width),
          y: round3((r.y - sr.y) / sr.height),
          width: round3(r.width / sr.width),
          height: round3(r.height / sr.height),
        },
      };
    });
  });
}

async function tryClickSegmentBoxForRegion(
  page: Page,
  region: EditRegion
): Promise<boolean> {
  const cx = region.x + region.width / 2;
  const cy = region.y + region.height / 2;

  return page.evaluate(
    ({ targetX, targetY }) => {
      const stageImg = Array.from(
        document.querySelectorAll("canvas, img")
      )
        .filter((el) => !el.closest("header, nav, [role='banner'], .thumbnail-button"))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
      if (!stageImg || stageImg.r.width < 150) return false;

      const absX = stageImg.r.x + targetX * stageImg.r.width;
      const absY = stageImg.r.y + targetY * stageImg.r.height;

      const boxes = Array.from(
        document.querySelectorAll("button.segment-box")
      ) as HTMLElement[];
      if (boxes.length === 0) return false;

      let best: { el: HTMLElement; dist: number } | null = null;
      for (const box of boxes) {
        const r = box.getBoundingClientRect();
        const bx = r.x + r.width / 2;
        const by = r.y + r.height / 2;
        const dist = Math.hypot(bx - absX, by - absY);
        if (!best || dist < best.dist) {
          best = { el: box, dist };
        }
      }
      if (best) {
        best.el.click();
        return true;
      }
      return false;
    },
    { targetX: cx, targetY: cy }
  );
}

async function dragRegionOnMainImage(
  page: Page,
  region: EditRegion
): Promise<boolean> {
  // Prefer the large stage canvas/image inside the editor (not thumbnails)
  const targetBox = await page.evaluate(() => {
    const candidates = Array.from(
      document.querySelectorAll("canvas, img")
    ) as HTMLElement[];
    let best: { x: number; y: number; width: number; height: number } | null = null;
    let bestArea = 0;
    for (const el of candidates) {
      if (el.closest("header, nav, [role='banner'], .thumbnail-button")) continue;
      const r = el.getBoundingClientRect();
      const area = r.width * r.height;
      if (r.width >= 200 && r.height >= 150 && area > bestArea) {
        bestArea = area;
        best = { x: r.x, y: r.y, width: r.width, height: r.height };
      }
    }
    return best;
  });

  if (!targetBox) return false;

  const startX = targetBox.x + Math.max(0.02, Math.min(0.95, region.x)) * targetBox.width;
  const startY = targetBox.y + Math.max(0.02, Math.min(0.95, region.y)) * targetBox.height;
  const endX =
    targetBox.x +
    Math.max(0.05, Math.min(0.98, region.x + region.width)) * targetBox.width;
  const endY =
    targetBox.y +
    Math.max(0.05, Math.min(0.98, region.y + region.height)) * targetBox.height;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(endX, endY, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  return true;
}

async function openSourceImageInEditor(
  page: Page,
  targetMediaUrl?: string
): Promise<{ opened: boolean; reason?: string }> {
  if (await isInsideImageEditor(page)) {
    return { opened: true };
  }

  const targetKey = targetMediaUrl ? normalizeImageUrlKey(targetMediaUrl) : "";

  const found = await page.evaluate((key) => {
    const imgs = Array.from(document.querySelectorAll("img")).filter((img) => {
      if (img.closest("header, nav, [role='banner']")) return false;
      const rect = img.getBoundingClientRect();
      return rect.width >= 100 && rect.height >= 80 && Boolean(img.currentSrc || img.src);
    });
    if (imgs.length === 0) return -1;
    if (key) {
      const idx = imgs.findIndex((img) => {
        const src = (img.currentSrc || img.src || "").split("?")[0].replace(/=[swh]\d+[^/]*$/i, "");
        return src === key || src.includes(key) || key.includes(src);
      });
      if (idx !== -1) return idx;
    }
    return 0; // fallback: most recent image in the project grid
  }, targetKey);

  if (found < 0) {
    return { opened: false, reason: "Aucune image trouvée dans la galerie du projet Flow." };
  }

  const clicked = await page.evaluate((idx) => {
    const imgs = Array.from(document.querySelectorAll("img")).filter((img) => {
      if (img.closest("header, nav, [role='banner']")) return false;
      const rect = img.getBoundingClientRect();
      return rect.width >= 100 && rect.height >= 80 && Boolean(img.currentSrc || img.src);
    });
    const el = imgs[idx];
    if (!el) return false;
    el.scrollIntoView({ behavior: "instant", block: "center" });
    el.click();
    return true;
  }, found);

  if (!clicked) {
    return { opened: false, reason: "Impossible de cliquer sur la miniature de l'image." };
  }

  await page.waitForTimeout(2200);
  if (await isInsideImageEditor(page)) {
    return { opened: true };
  }

  // Some Flow layouts show an "Edit" button inside the lightbox
  const editBtn = page
    .locator("button:has-text('Edit'), button:has-text('Modifier'), button[aria-label*='Edit' i]")
    .first();
  if (await editBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
    await editBtn.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(1500);
    if (await isInsideImageEditor(page)) {
      return { opened: true };
    }
  }

  return {
    opened: false,
    reason: "L'éditeur d'image NB3 ne s'est pas ouvert après le clic sur l'image.",
  };
}

async function applyFlowEditorAction(
  page: Page,
  action: EditAction,
  opts: {
    prompt: string;
    region?: EditRegion;
    colorHex?: string;
    cropAspectRatio?: AspectRatio | "free";
  }
): Promise<{ applied: boolean; warnings: string[] }> {
  const warnings: string[] = [];

  if (action === "crop") {
    const cropBtn = page
      .locator(
        "button:has(mat-icon:text-is('crop')), button[aria-label*='Crop' i], button[aria-label*='Recadr' i]"
      )
      .first();
    if (!(await cropBtn.isVisible({ timeout: 2500 }).catch(() => false))) {
      return {
        applied: false,
        warnings: ["Bouton de recadrage introuvable dans l'éditeur Flow."],
      };
    }
    await cropBtn.click({ timeout: 3000 });
    await page.waitForTimeout(400);
    if (opts.cropAspectRatio && opts.cropAspectRatio !== "free") {
      await clickOptionIfVisible(page, ratioPatterns(opts.cropAspectRatio), 1000);
    } else if (opts.cropAspectRatio === "free") {
      await clickOptionIfVisible(page, ["Free", "Forme libre"], 1000);
    }
    const applyBtn = page
      .locator("button:has-text('Crop'), button:has-text('Recadrer'), button:has-text('Apply')")
      .last();
    if (await applyBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await applyBtn.click({ timeout: 3000 });
      return { applied: true, warnings };
    }
    warnings.push("Bouton de validation du recadrage introuvable.");
    return { applied: false, warnings };
  }

  // Activate magic selection / region mode if requested or needed
  if (
    opts.region ||
    action === "remove_background" ||
    action === "extract" ||
    action === "delete_object" ||
    action === "recolor"
  ) {
    const selectBtn = page
      .locator(
        "button:has(mat-icon:text-is('auto_fix_high')), button:has(mat-icon:text-is('select')), button[aria-label*='Select' i], button[aria-label*='Sélection' i]"
      )
      .first();
    if (await selectBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await selectBtn.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
    if (opts.region) {
      const dragged = await dragRegionOnMainImage(page, opts.region);
      if (!dragged) {
        warnings.push("Impossible de dessiner la zone de sélection sur l'image.");
      }
    }
  }

  if (action === "remove_background") {
    const btn = page
      .locator(
        "button:has-text('Remove background'), button:has-text(\"Supprimer l'arrière-plan\")"
      )
      .first();
    if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await btn.click({ timeout: 3000 });
      await clickOptionIfVisible(page, ["OK", "Apply", "Appliquer"], 1500);
      return { applied: true, warnings };
    }
    return { applied: false, warnings };
  }

  if (action === "extract") {
    const btn = page
      .locator("button:has-text('Extract'), button:has-text('Extraire')")
      .first();
    if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await btn.click({ timeout: 3000 });
      await clickOptionIfVisible(page, ["OK", "Apply", "Appliquer"], 1500);
      return { applied: true, warnings };
    }
    return { applied: false, warnings };
  }

  if (action === "delete_object") {
    const delBtn = page
      .locator(
        "button:has(mat-icon:text-is('delete')), button[aria-label*='Delete' i], button[aria-label*='Supprimer' i]"
      )
      .first();
    if (await delBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await delBtn.click({ timeout: 3000 });
      await page.waitForTimeout(300);
      await clickOptionIfVisible(
        page,
        ["Apply 1 edit", "Appliquer 1 modification", "Apply", "Appliquer"],
        2000
      );
      return { applied: true, warnings };
    }
    return { applied: false, warnings };
  }

  if (action === "recolor" && opts.colorHex) {
    const paletteBtn = page
      .locator(
        "button:has(mat-icon:text-is('palette')), button[aria-label*='Color' i], button[aria-label*='Couleur' i]"
      )
      .first();
    if (await paletteBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await paletteBtn.click({ timeout: 3000 });
      await page.waitForTimeout(300);
      const hexInput = page
        .locator("input[value^='#'], input[placeholder*='#']")
        .first();
      if (await hexInput.isVisible({ timeout: 1500 }).catch(() => false)) {
        await hexInput.fill(opts.colorHex);
        await clickOptionIfVisible(page, ["OK", "Apply", "Appliquer"], 1500);
        return { applied: true, warnings };
      }
    }
    return { applied: false, warnings };
  }

  return { applied: false, warnings };
}

async function configureImageSettings(
  page: Page,
  model: string,
  aspectRatio: AspectRatio,
  resolution: ImageResolution,
  count: number,
  thinkingLevel?: ThinkingLevel,
  keepOriginalAspect?: boolean,
  maxCredits?: number
): Promise<string[]> {
  const warnings: string[] = [];
  const settingsBtn = page.locator(".settings-trigger-button").first();
  if (!(await settingsBtn.isVisible({ timeout: 2500 }).catch(() => false))) {
    warnings.push(
      "Bouton de réglages introuvable : modèle, ratio et résolution laissés par défaut."
    );
    return warnings;
  }

  const triggerText = ((await settingsBtn.textContent().catch(() => "")) || "").toLowerCase();

  await settingsBtn.click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(350);

  // Force Image mode if a toggle is visible
  await clickOptionIfVisible(page, ["Image"], 800);

  // Aspect ratio (also open ratio sub-menu/combobox if Flow nests it)
  if (keepOriginalAspect) {
    await clickOptionIfVisible(page, ["Original", "D'origine"], 600);
  } else {
    const ratioLabels = ratioPatterns(aspectRatio);
    const ratioAlreadyActive = ratioLabels.some((lbl) =>
      triggerText.includes(lbl.toLowerCase())
    );
    let ratioOk = await clickOptionIfVisible(page, ratioLabels, 800);
    if (!ratioOk) {
      const ratioTrigger = page
        .locator(
          ".cdk-overlay-container [role='combobox']:has-text('16:9'), .cdk-overlay-container [role='combobox']:has-text('9:16'), .cdk-overlay-container [role='combobox']:has-text('1:1'), .cdk-overlay-container button[aria-label*='ratio' i], .cdk-overlay-container button[aria-label*='aspect' i], .cdk-overlay-container button[aria-label*='format' i], .cdk-overlay-container button:has(mat-icon:text-is('crop_16_9')), .cdk-overlay-container button:has(mat-icon:text-is('crop_9_16')), .cdk-overlay-container button:has(mat-icon:text-is('crop_square'))"
        )
        .first();
      if (await ratioTrigger.isVisible({ timeout: 800 }).catch(() => false)) {
        await ratioTrigger.click({ timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(250);
        ratioOk = await clickOptionIfVisible(page, ratioLabels, 1000);
      }
    }
    if (!ratioOk && !ratioAlreadyActive) {
      warnings.push(`Ratio ${aspectRatio} non confirmé dans l'interface Flow.`);
    }
  }

  // Count (x1..x4)
  const countOk =
    (await clickOptionIfVisible(page, [`x${count}`, `${count} image`], 800)) ||
    triggerText.includes(`x${count}`);
  if (!countOk && count > 1) {
    warnings.push(`Nombre x${count} non confirmé dans l'interface Flow.`);
  }

  // Resolution (1k / 2k) with small settle delay
  await page.waitForTimeout(150);
  const resOk =
    (await clickOptionIfVisible(
      page,
      [resolution.toUpperCase(), resolution.toLowerCase()],
      1200
    )) || triggerText.includes(resolution.toLowerCase());
  if (!resOk && resolution === "2k") {
    warnings.push("Résolution 2K non confirmée dans l'interface Flow.");
  }

  // Model selection
  const modelTrigger = page
    .locator(
      "button:has-text('Nano Banana'), [role='combobox']:has-text('Nano Banana')"
    )
    .first();
  if (await modelTrigger.isVisible({ timeout: 800 }).catch(() => false)) {
    const current = (await modelTrigger.textContent().catch(() => "")) || "";
    if (!current.toLowerCase().includes(model.toLowerCase())) {
      await modelTrigger.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(250);
      const modelOk = await clickOptionIfVisible(page, [model], 1200);
      if (!modelOk) {
        warnings.push(`Modèle "${model}" non confirmé dans l'interface Flow.`);
      }
    }
  } else if (!triggerText.includes(model.toLowerCase())) {
    warnings.push(`Sélecteur de modèle non détecté pour "${model}".`);
  }

  if (thinkingLevel) {
    await page.waitForTimeout(150);
    const thinkOk = await selectThinkingLevelInPopover(page, thinkingLevel);
    if (!thinkOk && model.toLowerCase().includes("nano banana 3")) {
      warnings.push(
        `Niveau de réflexion "${thinkingLevel}" non confirmé dans l'interface Flow.`
      );
    }
  }

  // Real maxCredits guard based on displayed cost inside the active popover
  if (maxCredits !== undefined && maxCredits >= 0) {
    const popoverText = await page
      .locator(".cdk-overlay-container, [role='dialog'], [role='menu'], .mat-mdc-menu-panel")
      .first()
      .textContent()
      .catch(() => "");
    const estCost = extractCreditCostFromText(popoverText || "");
    if (estCost !== undefined && estCost > maxCredits) {
      await page.keyboard.press("Escape").catch(() => {});
      throw new FlowError(
        "CREDIT_CAP_EXCEEDED",
        `Coût estimé (${estCost} crédits) supérieur au plafond autorisé (${maxCredits} crédits).`
      );
    }
  }

  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(200);
  return warnings;
}

async function countAttachedImagesInComposer(page: Page): Promise<number> {
  return page
    .evaluate(() => {
      const container =
        document.querySelector("flow-prompt-box") ||
        document.querySelector("form") ||
        document.body;
      const imgs = Array.from(container.querySelectorAll("img"));
      return imgs.filter((img) => {
        if (img.closest("header, nav, [role='banner']")) return false;
        return Boolean(img.currentSrc || img.src);
      }).length;
    })
    .catch(() => 0);
}

async function isInsideImageEditor(page: Page): Promise<boolean> {
  if (/\/edit\//i.test(page.url())) return true;
  const marker = page
    .locator(
      "button[aria-label='Done editing'], button.stage-action-pill:has-text('Edit'), button[aria-label='Select'], button[aria-label='Crop'], textarea[placeholder*='modifier' i], textarea[placeholder*='edit' i]"
    )
    .first();
  return marker.isVisible({ timeout: 1000 }).catch(() => false);
}

async function uploadReferenceImages(
  page: Page,
  refPaths: string[]
): Promise<{ attached: boolean; confirmedCount: number }> {
  if (refPaths.length === 0) return { attached: true, confirmedCount: 0 };

  const beforeCount = await countAttachedImagesInComposer(page);

  const waitForAttachment = async (): Promise<number> => {
    const deadline = Date.now() + 6000;
    while (Date.now() < deadline) {
      const nowCount = await countAttachedImagesInComposer(page);
      if (nowCount > beforeCount) return nowCount;
      await page.waitForTimeout(400);
    }
    return beforeCount;
  };

  const tryInput = async (selector: string): Promise<boolean> => {
    const input = page.locator(selector).last();
    if ((await input.count()) > 0) {
      await input.setInputFiles(refPaths, { timeout: 15000 });
      const after = await waitForAttachment();
      if (after > beforeCount) return true;
    }
    return false;
  };

  // Prefer file input scoped inside flow-prompt-box
  if (await tryInput("flow-prompt-box input[type='file']")) {
    return { attached: true, confirmedCount: await countAttachedImagesInComposer(page) };
  }

  // Click Flow's "+" / add button inside the prompt box or toolbar
  const addBtn = page
    .locator(
      "flow-prompt-box button:has(mat-icon:text-is('add')), button[aria-label*='reference' i], button[aria-label*='upload' i], button[aria-label*='add' i], button:has(mat-icon:text-is('add_photo_alternate')), button:has(mat-icon:text-is('add'))"
    )
    .first();

  if (await addBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    const chooserPromise = page
      .waitForEvent("filechooser", { timeout: 2500 })
      .catch(() => null);
    await addBtn.click({ timeout: 3000 }).catch(() => {});

    const immediateChooser = await chooserPromise;
    if (immediateChooser) {
      await immediateChooser.setFiles(refPaths);
      const after = await waitForAttachment();
      if (after > beforeCount) {
        return { attached: true, confirmedCount: after };
      }
    }

    await page.waitForTimeout(400);
    if (await tryInput("input[type='file']")) {
      return { attached: true, confirmedCount: await countAttachedImagesInComposer(page) };
    }

    // If a menu opened, click the Upload / Import option
    const uploadMenuItem = page
      .locator(
        "[role='menuitem']:has-text('Upload'), [role='menuitem']:has-text('Importer'), [role='menuitem']:has-text('From device'), button:has-text('Upload'), button:has-text('Importer'), button:has-text('Add image')"
      )
      .first();
    if (await uploadMenuItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      const menuChooserPromise = page
        .waitForEvent("filechooser", { timeout: 4000 })
        .catch(() => null);
      await uploadMenuItem.click({ timeout: 3000 }).catch(() => {});
      const menuChooser = await menuChooserPromise;
      if (menuChooser) {
        await menuChooser.setFiles(refPaths);
        const after = await waitForAttachment();
        if (after > beforeCount) {
          return { attached: true, confirmedCount: after };
        }
      }
      await page.waitForTimeout(400);
      if (await tryInput("input[type='file']")) {
        return { attached: true, confirmedCount: await countAttachedImagesInComposer(page) };
      }
    }
  }

  // Last resort: any file input on the page
  if (await tryInput("input[type='file']")) {
    return { attached: true, confirmedCount: await countAttachedImagesInComposer(page) };
  }

  return { attached: false, confirmedCount: beforeCount };
}

export function normalizePromptForInput(prompt: string): string {
  return String(prompt || "")
    .replace(/\r?\n+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function convertImageBuffer(
  _page: Page,
  buf: Buffer,
  _srcMime: string,
  targetFormat: "png" | "webp" | "jpg"
): Promise<{ buffer: Buffer; mime: string; ext: string }> {
  return convertImageFormatLocal(buf, targetFormat);
}

async function downloadImages(
  page: Page,
  urls: string[],
  outDir: string,
  prompt: string,
  signal?: AbortSignal,
  outputFormat: OutputFormat = "auto"
): Promise<{ files: ImageFileInfo[]; warnings: string[] }> {
  const files: ImageFileInfo[] = [];
  const warnings: string[] = [];
  const context = page.context();

  for (let i = 0; i < urls.length; i++) {
    assertNotAborted(signal);
    const originalUrl = urls[i];
    const fullResUrl = upgradeToFullResolutionUrl(originalUrl);
    const candidates =
      fullResUrl !== originalUrl ? [fullResUrl, originalUrl] : [originalUrl];

    let bestBuffer: Buffer | undefined;
    let bestContentType = "image/png";
    let bestDims: { width: number; height: number } | undefined;

    for (const candidateUrl of candidates) {
      try {
        const resp = await context.request.get(candidateUrl, { timeout: 30000 });
        if (!resp.ok()) continue;
        const buf = await resp.body();
        const ct = resp.headers()["content-type"] || "image/png";
        const dims = getImageDimensions(buf);
        if (!bestBuffer || buf.length > bestBuffer.length) {
          bestBuffer = buf;
          bestContentType = ct;
          bestDims = dims;
        }
        // If we already got a high-res image (>= 800px wide), stop trying fallbacks
        if (dims && (dims.width >= 800 || dims.height >= 800)) {
          break;
        }
      } catch {
        // try next candidate
      }
    }

    if (!bestBuffer) {
      throw new FlowError(
        "BROWSER_ERROR",
        `Échec du téléchargement de l'image ${i + 1}.`
      );
    }

    let finalBuffer = bestBuffer;
    let ext = extFromContentType(bestContentType);
    if (outputFormat !== "auto") {
      const targetExt = outputFormat === "jpg" ? ".jpg" : `.${outputFormat}`;
      if (ext !== targetExt) {
        try {
          const converted = await convertImageBuffer(
            page,
            bestBuffer,
            bestContentType,
            outputFormat
          );
          finalBuffer = converted.buffer;
          ext = converted.ext;
        } catch {
          warnings.push(`Conversion vers ${outputFormat.toUpperCase()} échouée ; format d'origine conservé (${ext}).`);
        }
      }
    }

    const fileName = buildReadableImageFilename(prompt, i + 1, ext);
    const target = path.join(outDir, fileName);
    fs.writeFileSync(target, finalBuffer, { mode: 0o600 });

    if (bestDims && bestDims.width <= 512 && bestDims.height <= 512) {
      warnings.push(
        `Image ${i + 1} téléchargée en résolution réduite (${bestDims.width}×${bestDims.height}).`
      );
    }

    files.push({
      path: target,
      width: bestDims?.width,
      height: bestDims?.height,
      bytes: finalBuffer.length,
    });
  }
  return { files, warnings };
}

export class FlowImageDriver {
  private readonly store: FlowStore;
  private readonly browser: FlowBrowserManager;
  private readonly abortControllers = new Map<string, AbortController>();
  private readonly pendingQueue: FlowJob[] = [];
  private readonly completionPromises = new Map<string, Promise<FlowJob>>();
  private processingQueue = false;

  constructor(store: FlowStore, browser: FlowBrowserManager) {
    this.store = store;
    this.browser = browser;
  }

  enqueueJob(job: FlowJob): Promise<FlowJob> {
    const existing = this.completionPromises.get(job.id);
    if (existing) return existing;

    let resolveFn!: (job: FlowJob) => void;
    const promise = new Promise<FlowJob>((resolve) => {
      resolveFn = resolve;
    });
    this.completionPromises.set(job.id, promise);
    this.pendingQueue.push(job);
    (job as unknown as { __resolve?: (j: FlowJob) => void }).__resolve = resolveFn;
    void this.drainQueue();
    return promise;
  }

  private async drainQueue(): Promise<void> {
    if (this.processingQueue) return;
    this.processingQueue = true;
    try {
      while (this.pendingQueue.length > 0) {
        const nextJob = this.pendingQueue.shift()!;
        const resolveFn = (nextJob as unknown as { __resolve?: (j: FlowJob) => void }).__resolve;
        const fresh = this.store.getJob(nextJob.id);
        let result: FlowJob;
        if (!fresh || fresh.status === "cancelled") {
          result = fresh ?? nextJob;
        } else {
          result = await this.executeJob(fresh);
        }
        resolveFn?.(result);
        this.completionPromises.delete(nextJob.id);

        // Stop remaining jobs of the same batch on critical auth/credit/challenge errors
        if (
          result.batchId &&
          (result.errorCode === "AUTH_REQUIRED" ||
            result.errorCode === "CAPTCHA_OR_CHALLENGE" ||
            result.errorCode === "NEEDS_ATTENTION" ||
            result.errorCode === "INSUFFICIENT_CREDITS")
        ) {
          this.cancelPendingBatch(result.batchId, result.errorMessage || "Batch interrompu.");
        }
      }
    } finally {
      this.processingQueue = false;
    }
  }

  private cancelPendingBatch(batchId: string, reason: string): void {
    for (const queued of this.pendingQueue) {
      if (queued.batchId === batchId) {
        this.store.updateJob(queued.id, {
          status: "cancelled",
          stage: "Annulée (arrêt du batch)",
          errorCode: "CANCELLED",
          errorMessage: reason,
        });
      }
    }
  }

  async waitForJobs(
    jobIds: string[],
    timeoutMs: number
  ): Promise<{ timedOut: boolean; jobs: FlowJob[] }> {
    const allPromises = jobIds
      .map((id) => this.completionPromises.get(id))
      .filter((p): p is Promise<FlowJob> => Boolean(p));

    if (allPromises.length === 0) {
      const jobs = jobIds
        .map((id) => this.store.getJob(id))
        .filter((j): j is FlowJob => Boolean(j));
      return { timedOut: false, jobs };
    }

    const donePromise = Promise.all(allPromises).then(() => false);
    const timeoutPromise = new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(true), Math.max(500, Math.min(600_000, timeoutMs)));
      t.unref?.();
    });
    const timedOut = await Promise.race([donePromise, timeoutPromise]);
    const jobs = jobIds
      .map((id) => this.store.getJob(id))
      .filter((j): j is FlowJob => Boolean(j));
    return { timedOut, jobs };
  }

  async listObjects(
    sourceImagePath: string
  ): Promise<{ sourceImagePath: string; objects: DetectedObject[]; projectId?: string }> {
    const resolvedPath = validateReferenceImagePaths([sourceImagePath])[0];
    const matchedJob = this.store
      .listJobs({ limit: 150 })
      .find((j) => j.outputPaths.some((p) => path.resolve(p) === resolvedPath));
    const projectId = matchedJob?.projectId || this.store.getState().activeProjectId;
    const targetMediaUrl = matchedJob?.outputMediaUrls?.[0];

    return this.browser.withLock(async () => {
      const page = await this.browser.ensureHeadlessPage();
      const targetUrl = projectId
        ? `${FLOW_BASE_URL}/project/${projectId}?hl=en`
        : FLOW_APP_URL;
      await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 35000 });
      await page.waitForTimeout(3000);
      if (/accounts\.google\.com|ServiceLogin/i.test(page.url())) {
        throw new FlowError(
          "AUTH_REQUIRED",
          "Connexion requise. Appelez flow_login pour vous connecter à Google Flow."
        );
      }
      await dismissOverlays(page);
      const opened = await openSourceImageInEditor(page, targetMediaUrl);
      if (!opened.opened) {
        throw new FlowError(
          "BROWSER_ERROR",
          opened.reason || "Impossible d'ouvrir l'image dans l'éditeur Flow."
        );
      }
      await page.waitForTimeout(1000);
      let objects = await readDetectedObjectsOnPage(page);
      // Retry briefly because Flow computes segment boxes asynchronously after opening /edit/
      if (objects.length === 0) {
        const deadline = Date.now() + 3500;
        while (Date.now() < deadline && objects.length === 0) {
          await page.waitForTimeout(700);
          objects = await readDetectedObjectsOnPage(page);
        }
      }
      return { sourceImagePath: resolvedPath, objects, projectId };
    });
  }

  async makeGridOverlay(
    sourceImagePath: string,
    step = 0.1
  ): Promise<{ outputPath: string; step: number; width: number; height: number }> {
    const resolvedPath = validateReferenceImagePaths([sourceImagePath])[0];
    const gridDir = this.store.getJobOutputDir("_grids");
    // Runs purely in Node/sharp with zero Playwright lock!
    return makeGridOverlayLocal(resolvedPath, gridDir, step);
  }

  async makeZoomGrid(
    sourceImagePath: string,
    region: EditRegion,
    step = 0.05
  ): Promise<{
    outputPath: string;
    region: EditRegion;
    step: number;
    width: number;
    height: number;
  }> {
    const resolvedPath = validateReferenceImagePaths([sourceImagePath])[0];
    const gridDir = this.store.getJobOutputDir("_grids");
    return makeZoomGridLocal(resolvedPath, region, gridDir, step);
  }

  async compareImages(
    beforePath: string,
    afterPath: string,
    region?: EditRegion,
    threshold = 24
  ): Promise<{
    outputPath: string;
    totalChangedPct: number;
    insideRegionChangedPct?: number;
    outsideRegionChangedPct?: number;
    width: number;
    height: number;
  }> {
    const resolvedBefore = validateReferenceImagePaths([beforePath])[0];
    const resolvedAfter = validateReferenceImagePaths([afterPath])[0];
    const cmpDir = this.store.getJobOutputDir("_compare");
    return compareImagesLocal(resolvedBefore, resolvedAfter, cmpDir, region, threshold);
  }

  async makeContactSheet(
    imagePaths: string[],
    outDir: string
  ): Promise<string | undefined> {
    return makeContactSheetLocal(imagePaths, outDir);
  }

  cancelJob(jobId: string): boolean {
    const ctrl = this.abortControllers.get(jobId);
    if (ctrl) {
      ctrl.abort();
      this.store.updateJob(jobId, {
        status: "cancelled",
        stage: "Annulée",
        errorCode: "CANCELLED",
        errorMessage: "Tâche annulée par l'utilisateur.",
      });
      return true;
    }
    const job = this.store.getJob(jobId);
    if (job && job.status === "queued") {
      this.store.updateJob(jobId, {
        status: "cancelled",
        stage: "Annulée",
        errorCode: "CANCELLED",
        errorMessage: "Tâche annulée avant démarrage.",
      });
      return true;
    }
    return false;
  }

  async executeJob(job: FlowJob): Promise<FlowJob> {
    const controller = new AbortController();
    this.abortControllers.set(job.id, controller);
    const signal = controller.signal;

    try {
      // Credit guard before launching browser
      const state = this.store.getState();
      const effectiveCap = job.maxCredits ?? state.settings.maxCredits;
      if (
        effectiveCap !== undefined &&
        effectiveCap >= 0 &&
        state.account.credits !== undefined &&
        effectiveCap === 0
      ) {
        // Explicit 0 cap means refuse only if cost > 0; actual cost is checked post-load if detected
      }

      const refPaths = validateReferenceImagePaths(job.referenceImagePaths);

      this.store.updateJob(job.id, {
        status: "running",
        progress: 10,
        stage: "Ouverture de Google Flow",
      });

      const result = await this.browser.withLock(async () => {
        assertNotAborted(signal);
        const page = await this.browser.ensureHeadlessPage();

        let creditsBefore: number | undefined = state.account.credits;
        let creditsAfter: number | undefined;
        let capturedUrls: string[] = [];
        let capturedError: FlowError | undefined;
        let submitted = false;
        const baselineKeys = new Set<string>();
        const capturedKeys = new Set<string>();

        // Pre-seed baselineKeys with every URL already produced by earlier jobs (prevents batch N capturing job N-1)
        for (const existingJob of this.store.listJobs({ limit: 200 })) {
          for (const prevUrl of existingJob.outputMediaUrls ?? []) {
            if (prevUrl) baselineKeys.add(normalizeImageUrlKey(prevUrl));
          }
        }

        const addCandidateUrl = (url: string) => {
          if (!url || isLikelyAvatarOrIconUrl(url)) return;
          const key = normalizeImageUrlKey(url);
          if (baselineKeys.has(key) || capturedKeys.has(key)) return;
          capturedKeys.add(key);
          capturedUrls.push(url);
        };

        const onResponse = async (resp: Response) => {
          const url = resp.url();
          if (!url.includes("batchexecute")) return;
          try {
            const text = await resp.text();
            const parsed = parseBatchExecuteResponse(text);
            const pubErr = classifyPublicErrors(parsed.errors);
            if (pubErr) {
              capturedError = pubErr;
              return;
            }
            for (const frame of parsed.frames) {
              if (frame.rpcId === "nzlxg") {
                const c = extractCreditsFromNzlxg(frame.data);
                if (c !== undefined) {
                  if (creditsBefore === undefined) creditsBefore = c;
                  else creditsAfter = c;
                }
                continue;
              }
              if (!frame.data) continue;
              // Before submit, feed all gallery/history URLs into baselineKeys so they can never be mistaken for the new job
              if (!submitted) {
                for (const u of extractImageUrls(frame.data)) {
                  baselineKeys.add(normalizeImageUrlKey(u));
                }
                continue;
              }
              if (frame.rpcId && IMAGE_SUBMIT_RPCS.has(frame.rpcId)) {
                for (const u of extractImageUrls(frame.data)) {
                  addCandidateUrl(u);
                }
                continue;
              }
              if (frame.rpcId && !AUXILIARY_RPCS.has(frame.rpcId)) {
                for (const u of extractImageUrls(frame.data)) {
                  addCandidateUrl(u);
                }
              }
            }
          } catch {
            // ignore aborted or non-text responses
          }
        };

        page.on("response", onResponse);
        try {
          const targetProjectId = job.projectId || state.activeProjectId;
          const targetUrl = targetProjectId
            ? `${FLOW_BASE_URL}/project/${targetProjectId}?hl=en`
            : FLOW_APP_URL;

          // Reuse already-open project tab in batch mode to save 4-6s per image
          const currentProjectId = parseProjectIdFromUrl(page.url());
          const isOnEditorSubpage = /\/edit\//i.test(page.url());
          const alreadyOnTargetProject =
            Boolean(targetProjectId) &&
            currentProjectId === targetProjectId &&
            !isOnEditorSubpage &&
            (await page
              .locator(".settings-trigger-button")
              .first()
              .isVisible({ timeout: 800 })
              .catch(() => false));

          if (!alreadyOnTargetProject) {
            await page.goto(targetUrl, {
              waitUntil: "domcontentloaded",
              timeout: 35000,
            });
            await page.waitForTimeout(2500);
          } else {
            await page.waitForTimeout(400);
          }
          assertNotAborted(signal);

          if (/accounts\.google\.com|ServiceLogin/i.test(page.url())) {
            this.store.updateAccount({
              status: "logged_out",
              message:
                "Connexion requise. Appelez flow_login pour vous connecter manuellement.",
            });
            throw new FlowError(
              "AUTH_REQUIRED",
              "Session expirée ou non connectée. Appelez flow_login pour vous connecter à Google Flow."
            );
          }

          await dismissOverlays(page);

          // Ensure we are inside a project page
          if (!/\/project\/[0-9a-f-]{36}/i.test(page.url())) {
            const openProjectBtn = page
              .locator(
                "button:has-text('New project'), a[href*='/project/']"
              )
              .first();
            if (
              await openProjectBtn.isVisible({ timeout: 4000 }).catch(() => false)
            ) {
              await openProjectBtn.click({ timeout: 10000 });
              await page
                .waitForURL(/\/project\/[0-9a-f-]{36}/i, { timeout: 20000 })
                .catch(() => {});
              await page.waitForTimeout(2000);
            }
          }

          const activeProjectId = parseProjectIdFromUrl(page.url());
          if (activeProjectId) {
            this.store.upsertProjects([
              {
                id: activeProjectId,
                name: `Projet ${activeProjectId.slice(0, 8)}`,
                url: `${FLOW_BASE_URL}/project/${activeProjectId}`,
                updatedAt: new Date().toISOString(),
              },
            ]);
            if (!job.projectId) {
              this.store.setActiveProject(activeProjectId);
            }
          }

          // (Real maxCredits check runs inside configureImageSettings/openEditorPopoverAndConfigure)

          // Check reCAPTCHA Enterprise script availability
          const recaptchaReady = await page
            .evaluate(() => Boolean((window as { grecaptcha?: { enterprise?: unknown } }).grecaptcha?.enterprise))
            .catch(() => true);
          if (!recaptchaReady) {
            await page.waitForTimeout(2000);
          }

          this.store.updateJob(job.id, {
            progress: 30,
            stage: "Configuration du compositeur Flow",
            projectId: activeProjectId ?? job.projectId,
          });

          await ensureClassicComposer(page);
          const isEditJob = Boolean(job.editAction);
          const effectiveModel = isEditJob ? NB3_MODEL_ID : job.model;
          const settingWarnings = isEditJob
            ? await openEditorPopoverAndConfigure(page, {
                resolution: job.resolution,
                thinkingLevel: job.thinkingLevel ?? "medium",
                aspectRatio: job.aspectRatio,
                keepOriginalAspect: job.keepOriginalAspect,
                maxCredits: effectiveCap,
              })
            : await configureImageSettings(
                page,
                effectiveModel,
                job.aspectRatio,
                job.resolution,
                job.count,
                job.thinkingLevel ?? "medium",
                job.keepOriginalAspect,
                effectiveCap
              );

          if (job.strictSettings && settingWarnings.length > 0) {
            throw new FlowError(
              "INVALID_INPUT",
              `strictSettings activé — paramètres non confirmés dans Google Flow : ${settingWarnings.join(" | ")}`
            );
          }

  if (isEditJob) {
            this.store.updateJob(job.id, {
              progress: 40,
              stage: "Ouverture de l'image dans l'éditeur NB3",
            });
            // Look up original media URL if this edit targets a previously generated job output
            const matchedSourceJob = this.store
              .listJobs({ limit: 100 })
              .find((j) =>
                j.outputPaths.some((p) => refPaths.includes(path.resolve(p)))
              );
            const targetMediaUrl =
              matchedSourceJob?.outputMediaUrls?.[0] ?? undefined;

            const opened = await openSourceImageInEditor(page, targetMediaUrl);
            if (!opened.opened) {
              throw new FlowError(
                "BROWSER_ERROR",
                opened.reason ||
                  "Impossible d'ouvrir l'image source dans l'éditeur Nano Banana 3 de Google Flow."
              );
            }

            // Dismiss cookie banner if it overlaps the bottom "Edit" pill
            await dismissOverlays(page);
            // Click the "Edit" stage pill first so the full NB3 editing bar is mounted
            const editPill = page.locator("button.stage-action-pill:has-text('Edit')").first();
            if (await editPill.isVisible({ timeout: 1800 }).catch(() => false)) {
              await editPill.click({ timeout: 2500 }).catch(() => {});
              await page.waitForTimeout(800);
            }
          } else if (refPaths.length > 0) {
            this.store.updateJob(job.id, {
              progress: 45,
              stage: "Upload et vérification de l'image de référence",
            });
            const uploaded = await uploadReferenceImages(page, refPaths);
            if (!uploaded.attached) {
              settingWarnings.push(
                "Impossible de confirmer la miniature de l'image de référence dans le compositeur Flow."
              );
            }
          }

          baselineUrls: {
            for (const u of await collectDomImageUrls(page)) {
              baselineKeys.add(normalizeImageUrlKey(u));
            }
            for (const u of await collectEditorHistoryImageUrls(page)) {
              baselineKeys.add(normalizeImageUrlKey(u));
            }
            break baselineUrls;
          }

          // Try native NB3 editor action first if requested (remove_bg, extract, delete_object, recolor, crop, region or targetObject)
          if (job.editAction && (job.editAction !== "prompt" || job.editRegion || job.targetObject)) {
            this.store.updateJob(job.id, {
              progress: 55,
              stage: job.targetObject
                ? `Ciblage de l'objet "${job.targetObject}"`
                : job.editRegion
                  ? `Sélection de la zone (${job.editAction})`
                  : `Application de l'action NB3 (${job.editAction})`,
            });
            if (job.targetObject) {
              const clickedObj = await tryClickSegmentBoxByName(page, job.targetObject);
              if (clickedObj) {
                await page.waitForTimeout(550);
              } else if (!job.editRegion) {
                settingWarnings.push(
                  `Objet segmenté "${job.targetObject}" introuvable dans Flow.`
                );
              }
            }
            if (job.editRegion) {
              const selectBtn = page
                .locator(
                  "button[aria-label='Select'], button:has(mat-icon:text-is('web_traffic')), button:has(mat-icon:text-is('auto_fix_high')), button[aria-label*='Sélection' i]"
                )
                .first();
              if (await selectBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                await selectBtn.click({ timeout: 2500 }).catch(() => {});
                await page.waitForTimeout(450);
              }
              const dragged = await dragRegionOnMainImage(page, job.editRegion);
              if (!dragged) {
                throw new FlowError(
                  "BROWSER_ERROR",
                  "Impossible de sélectionner la zone demandée sur l'image dans l'éditeur Flow."
                );
              }
              // For region prompt edit, fill the floating region edit bubble ("Describe edits..." / "Décrivez les modifications...")
              if (job.editAction === "prompt") {
                const regionInputSelector =
                  "textarea[placeholder*='selected' i], textarea[placeholder*='zone' i], textarea[placeholder*='Describe' i], textarea[placeholder*='Décrivez' i], textarea[placeholder*='object' i], textarea[placeholder*='objet' i], textarea[placeholder*='edit' i], textarea[placeholder*='modifier' i], [contenteditable='true'], textarea";
                let regionInput = page.locator(regionInputSelector).first();
                let visible = await regionInput.isVisible({ timeout: 2000 }).catch(() => false);

                if (!visible) {
                  // Fallback: click the closest auto-segmented object box inside Flow
                  const clickedSeg = await tryClickSegmentBoxForRegion(page, job.editRegion);
                  if (clickedSeg) {
                    await page.waitForTimeout(600);
                    regionInput = page.locator(regionInputSelector).first();
                    visible = await regionInput.isVisible({ timeout: 2500 }).catch(() => false);
                  }
                }

                if (visible) {
                  await regionInput.click({ timeout: 2000 });
                  const cleanPrompt = normalizePromptForInput(job.prompt);
                  const tag = await regionInput.evaluate((el) => el.tagName.toLowerCase()).catch(() => "textarea");
                  if (tag === "textarea" || tag === "input") {
                    await regionInput.fill(cleanPrompt);
                  } else {
                    await page.keyboard.press("Control+A").catch(() => {});
                    await page.keyboard.insertText(cleanPrompt);
                  }
                  submitted = true;
                  const regionSubmit = page
                    .locator("button:has(mat-icon:text-is('arrow_forward'))")
                    .first();
                  if (await regionSubmit.isVisible({ timeout: 1500 }).catch(() => false)) {
                    await regionSubmit.click({ timeout: 3000 });
                  } else {
                    await page.keyboard.press("Enter");
                  }
                }
              }
            }
            if (!submitted && job.editAction !== "prompt") {
              submitted = true;
              const editorAttempt = await applyFlowEditorAction(page, job.editAction, {
                prompt: job.prompt,
                region: job.editRegion,
                colorHex: job.colorHex,
                cropAspectRatio: job.editAction === "crop" ? job.aspectRatio : undefined,
              });
              settingWarnings.push(...editorAttempt.warnings);
              if (!editorAttempt.applied) {
                submitted = false;
              }
            }
          }

          if (!submitted) {
            // Fill prompt
            this.store.updateJob(job.id, {
              progress: 55,
              stage: "Envoi du prompt à Google Flow",
            });

            const promptBox = page
              .locator(
                "textarea[placeholder*='modifier' i], textarea[placeholder*='edit' i], flow-prompt-box textarea, flow-prompt-box [contenteditable='true'], textarea, [contenteditable='true']"
              )
              .first();
            if (!(await promptBox.isVisible({ timeout: 5000 }).catch(() => false))) {
              throw new FlowError(
                "BROWSER_ERROR",
                "Zone de prompt introuvable sur la page projet Google Flow."
              );
            }

            await promptBox.click({ timeout: 3000 });
            const cleanPrompt = normalizePromptForInput(job.prompt);
            const tagName = await promptBox
              .evaluate((el) => el.tagName.toLowerCase())
              .catch(() => "textarea");
            if (tagName === "textarea" || tagName === "input") {
              await promptBox.fill(cleanPrompt);
            } else {
              await page.keyboard.press("Control+A").catch(() => {});
              await page.keyboard.insertText(cleanPrompt);
            }

            // Check credit estimate on button if shown
            const submitBtn = page
              .locator(
                "flow-prompt-box button[type='submit'], flow-prompt-box button:has(mat-icon:text-is('arrow_forward')), button:has(mat-icon:text-is('arrow_forward')), button[aria-label*='Generate' i], button:has-text('Create'), button:has-text('Generate')"
              )
              .first();

            if (effectiveCap !== undefined && effectiveCap >= 0) {
              const btnText = (await submitBtn.textContent().catch(() => "")) || "";
              const estCost = extractCreditCostFromText(btnText);
              if (estCost !== undefined && estCost > effectiveCap) {
                throw new FlowError(
                  "CREDIT_CAP_EXCEEDED",
                  `Coût estimé (${estCost} crédits) supérieur au plafond autorisé (${effectiveCap} crédits).`
                );
              }
            }

            submitted = true;
            if (await submitBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
              await submitBtn.click({ timeout: 5000 });
            } else {
              await page.keyboard.press("Enter");
            }
          }

          this.store.updateJob(job.id, {
            progress: 70,
            stage: "Génération d'images en cours",
          });

          // Wait up to 90s for generated images (RPC or DOM fallback)
          const deadline = Date.now() + 90_000;
          while (Date.now() < deadline) {
            assertNotAborted(signal);
            if (capturedError) throw capturedError;

            if (capturedUrls.length >= job.count) {
              break;
            }

            // Check DOM for newly added images (including NB3 Editor V2/History stack thumbnails)
            for (const url of await collectDomImageUrls(page)) {
              addCandidateUrl(url);
            }
            if (capturedUrls.length < job.count) {
              const histUrls = await collectEditorHistoryImageUrls(page);
              const beforeLen = capturedUrls.length;
              for (const url of histUrls) {
                addCandidateUrl(url);
              }
              if (capturedUrls.length > beforeLen) {
                await clickLatestHistoryVersionIfPresent(page);
              }
            }
            if (capturedUrls.length >= job.count) break;

            // Check for visible challenge/auth redirect
            if (/accounts\.google\.com/i.test(page.url())) {
              throw new FlowError(
                "AUTH_REQUIRED",
                "Redirection vers la page de connexion Google pendant la génération."
              );
            }
            await sleepAbortable(2500, signal);
          }

          if (capturedError) throw capturedError;
          const finalUrls = [...new Set(capturedUrls)].slice(0, job.count);
          if (finalUrls.length === 0) {
            throw new FlowError(
              "TIMEOUT",
              "Aucune nouvelle image détectée avant le délai d'expiration (90s). Vérifiez la session via flow_status ou le projet dans Google Flow."
            );
          }

          this.store.updateJob(job.id, {
            progress: 90,
            stage: "Téléchargement des images",
          });

          const outDir = this.store.getJobOutputDir(job.id, job.outputDir);
          const downloaded = await downloadImages(
            page,
            finalUrls,
            outDir,
            job.prompt,
            signal,
            job.outputFormat ?? "auto"
          );
          const outputPaths = downloaded.files.map((f) => f.path);
          const ratioWarnings: string[] = [];
          if (!job.keepOriginalAspect) {
            for (const f of downloaded.files) {
              const check = checkAspectRatioMismatch(job.aspectRatio, f.width, f.height);
              if (check.mismatch && check.warning) {
                ratioWarnings.push(check.warning);
              }
            }
          }
          const warnings = [...settingWarnings, ...downloaded.warnings, ...ratioWarnings];

          const creditsUsed =
            creditsBefore !== undefined && creditsAfter !== undefined
              ? Math.max(0, creditsBefore - creditsAfter)
              : undefined;
          if (creditsAfter !== undefined) {
            this.store.updateAccount({ credits: creditsAfter });
          }
          if (creditsUsed !== undefined && creditsUsed > 0) {
            this.store.recordSessionCredits(creditsUsed);
          }

          return {
            outputPaths,
            outputFiles: downloaded.files,
            outputMediaUrls: finalUrls,
            warnings,
            creditsUsed,
            activeProjectId,
          };
        } finally {
          page.off("response", onResponse);
        }
      });

      let contactSheetPath: string | undefined;
      if (result.outputPaths.length >= 2) {
        try {
          contactSheetPath = await this.makeContactSheet(
            result.outputPaths,
            this.store.getJobOutputDir(job.id, job.outputDir)
          );
        } catch {
          // non-fatal
        }
      }

      const finished = this.store.updateJob(job.id, {
        status: "completed",
        progress: 100,
        stage: "Terminée",
        outputPaths: result.outputPaths,
        outputFiles: result.outputFiles,
        outputMediaUrls: result.outputMediaUrls,
        contactSheetPath,
        warnings: result.warnings,
        creditsUsed: result.creditsUsed,
        projectId: result.activeProjectId ?? job.projectId,
      });
      return finished!;
    } catch (err) {
      const flowErr =
        err instanceof FlowError
          ? err
          : new FlowError("BROWSER_ERROR", sanitizeErrorMessage(err));
      const status = flowErr.code === "CANCELLED" ? "cancelled" : "failed";
      const updated = this.store.updateJob(job.id, {
        status,
        stage: status === "cancelled" ? "Annulée" : "Échec",
        errorCode: flowErr.code,
        errorMessage: flowErr.message,
      });
      return updated!;
    } finally {
      this.abortControllers.delete(job.id);
    }
  }
}
