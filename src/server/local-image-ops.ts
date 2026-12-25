import fs from "node:fs";
import path from "node:path";
import type { OverlayOptions } from "sharp";

type SharpFn = typeof import("sharp").default;
let _sharp: SharpFn | undefined;
async function getSharp(): Promise<SharpFn> {
  if (!_sharp) {
    _sharp = (await import("sharp")).default;
  }
  return _sharp;
}
import type { EditRegion } from "./types.js";

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = String(hex || "#FF00FF").replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

function escapeXml(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function convertImageFormatLocal(
  buf: Buffer,
  targetFormat: "png" | "webp" | "jpg"
): Promise<{ buffer: Buffer; mime: string; ext: string }> {
  const sharp = await getSharp();
  const pipeline = sharp(buf);
  if (targetFormat === "png") {
    return {
      buffer: await pipeline.png({ compressionLevel: 9 }).toBuffer(),
      mime: "image/png",
      ext: ".png",
    };
  }
  if (targetFormat === "webp") {
    return {
      buffer: await pipeline.webp({ quality: 95 }).toBuffer(),
      mime: "image/webp",
      ext: ".webp",
    };
  }
  return {
    buffer: await pipeline.jpeg({ quality: 95 }).toBuffer(),
    mime: "image/jpeg",
    ext: ".jpg",
  };
}

export async function makeGridOverlayLocal(
  sourceImagePath: string,
  outDir: string,
  step = 0.1
): Promise<{ outputPath: string; step: number; width: number; height: number }> {
  const sharp = await getSharp();
  const safeStep = Math.max(0.05, Math.min(0.5, Number(step) || 0.1));
  const meta = await sharp(sourceImagePath).metadata();
  const w = meta.width || 1024;
  const h = meta.height || 1024;

  const fontSize = Math.max(18, Math.round(Math.min(w, h) * 0.024));
  const strokeW = Math.max(2, Math.round(Math.min(w, h) * 0.002));
  const svgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`,
  ];

  for (let v = safeStep; v < 0.999; v += safeStep) {
    const label = v.toFixed(safeStep < 0.1 ? 2 : 1);
    const x = Math.round(v * w);
    const y = Math.round(v * h);
    const tw = Math.round(label.length * fontSize * 0.65) + 10;
    const th = fontSize + 8;

    svgParts.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="rgba(0,255,255,0.55)" stroke-width="${strokeW}"/>`
    );
    svgParts.push(
      `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="rgba(0,255,255,0.55)" stroke-width="${strokeW}"/>`
    );
    svgParts.push(
      `<rect x="${Math.max(0, x - tw / 2)}" y="4" width="${tw}" height="${th}" fill="rgba(0,0,0,0.72)"/>`
    );
    svgParts.push(
      `<text x="${x}" y="${4 + fontSize}" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="${fontSize}" fill="#00FFFF">${escapeXml(label)}</text>`
    );
    svgParts.push(
      `<rect x="4" y="${Math.max(0, y - th / 2)}" width="${tw}" height="${th}" fill="rgba(0,0,0,0.72)"/>`
    );
    svgParts.push(
      `<text x="${4 + tw / 2}" y="${y + fontSize * 0.35}" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="${fontSize}" fill="#00FFFF">${escapeXml(label)}</text>`
    );
  }
  svgParts.push("</svg>");

  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const ext = path.extname(sourceImagePath);
  const outPath = path.join(outDir, `${path.basename(sourceImagePath, ext)}_grid.png`);
  await sharp(sourceImagePath)
    .composite([{ input: Buffer.from(svgParts.join("")), top: 0, left: 0 }])
    .png()
    .toFile(outPath);

  return { outputPath: outPath, step: safeStep, width: w, height: h };
}

export async function makeZoomGridLocal(
  sourceImagePath: string,
  region: EditRegion,
  outDir: string,
  step = 0.05
): Promise<{
  outputPath: string;
  region: EditRegion;
  step: number;
  width: number;
  height: number;
}> {
  const sharp = await getSharp();
  const safeStep = Math.max(0.01, Math.min(0.25, Number(step) || 0.05));
  const rx = Math.max(0, Math.min(0.95, region.x));
  const ry = Math.max(0, Math.min(0.95, region.y));
  const rw = Math.max(0.05, Math.min(1 - rx, region.width));
  const rh = Math.max(0.05, Math.min(1 - ry, region.height));
  const safeRegion = { x: rx, y: ry, width: rw, height: rh };

  const meta = await sharp(sourceImagePath).metadata();
  const imgW = meta.width || 1024;
  const imgH = meta.height || 1024;

  const left = Math.round(rx * imgW);
  const top = Math.round(ry * imgH);
  const cropW = Math.max(10, Math.min(imgW - left, Math.round(rw * imgW)));
  const cropH = Math.max(10, Math.min(imgH - top, Math.round(rh * imgH)));

  const scale = Math.min(3, Math.max(1, 1200 / Math.max(cropW, cropH)));
  const dw = Math.round(cropW * scale);
  const dh = Math.round(cropH * scale);

  const fontSize = Math.max(14, Math.round(Math.min(dw, dh) * 0.032));
  const strokeW = Math.max(1, Math.round(Math.min(dw, dh) * 0.002));
  const svgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${dw}" height="${dh}">`,
  ];

  const startX = Math.ceil(rx / safeStep) * safeStep;
  for (let gx = startX; gx < rx + rw - 0.001; gx += safeStep) {
    const localX = Math.round(((gx - rx) / rw) * dw);
    const label = gx.toFixed(2);
    const tw = Math.round(label.length * fontSize * 0.65) + 8;
    const th = fontSize + 6;
    svgParts.push(
      `<line x1="${localX}" y1="0" x2="${localX}" y2="${dh}" stroke="rgba(0,255,255,0.65)" stroke-width="${strokeW}"/>`
    );
    svgParts.push(
      `<rect x="${Math.max(0, localX - tw / 2)}" y="4" width="${tw}" height="${th}" fill="rgba(0,0,0,0.78)"/>`
    );
    svgParts.push(
      `<text x="${localX}" y="${4 + fontSize}" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="${fontSize}" fill="#00FFFF">${label}</text>`
    );
  }

  const startY = Math.ceil(ry / safeStep) * safeStep;
  for (let gy = startY; gy < ry + rh - 0.001; gy += safeStep) {
    const localY = Math.round(((gy - ry) / rh) * dh);
    const label = gy.toFixed(2);
    const tw = Math.round(label.length * fontSize * 0.65) + 8;
    const th = fontSize + 6;
    svgParts.push(
      `<line x1="0" y1="${localY}" x2="${dw}" y2="${localY}" stroke="rgba(0,255,255,0.65)" stroke-width="${strokeW}"/>`
    );
    svgParts.push(
      `<rect x="4" y="${Math.max(0, localY - th / 2)}" width="${tw}" height="${th}" fill="rgba(0,0,0,0.78)"/>`
    );
    svgParts.push(
      `<text x="${4 + tw / 2}" y="${localY + fontSize * 0.35}" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="${fontSize}" fill="#00FFFF">${label}</text>`
    );
  }
  svgParts.push("</svg>");

  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const ext = path.extname(sourceImagePath);
  const outPath = path.join(outDir, `${path.basename(sourceImagePath, ext)}_zoom_${Date.now()}.png`);
  await sharp(sourceImagePath)
    .extract({ left, top, width: cropW, height: cropH })
    .resize(dw, dh, { fit: "fill" })
    .composite([{ input: Buffer.from(svgParts.join("")), top: 0, left: 0 }])
    .png()
    .toFile(outPath);

  return { outputPath: outPath, region: safeRegion, step: safeStep, width: dw, height: dh };
}

export async function compareImagesLocal(
  beforePath: string,
  afterPath: string,
  outDir: string,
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
  const sharp = await getSharp();
  const bMeta = await sharp(beforePath).metadata();
  const aMeta = await sharp(afterPath).metadata();
  const srcW = Math.min(bMeta.width || 720, aMeta.width || 720);
  const srcH = bMeta.height || 405;
  const panelW = Math.min(720, Math.max(320, srcW));
  const panelH = Math.max(120, Math.round((srcH / (bMeta.width || 720)) * panelW));

  const [bRaw, aRaw] = await Promise.all([
    sharp(beforePath).resize(panelW, panelH, { fit: "fill" }).ensureAlpha().raw().toBuffer(),
    sharp(afterPath).resize(panelW, panelH, { fit: "fill" }).ensureAlpha().raw().toBuffer(),
  ]);

  const dRaw = Buffer.alloc(panelW * panelH * 4);
  const safeThresh = Math.max(1, Math.min(200, Math.round(threshold || 24)));
  let totalChanged = 0;
  let insideTotal = 0;
  let insideChanged = 0;
  let outsideTotal = 0;
  let outsideChanged = 0;

  for (let y = 0; y < panelH; y++) {
    const ny = y / panelH;
    for (let x = 0; x < panelW; x++) {
      const nx = x / panelW;
      const idx = (y * panelW + x) * 4;
      const dr = Math.abs(bRaw[idx] - aRaw[idx]);
      const dg = Math.abs(bRaw[idx + 1] - aRaw[idx + 1]);
      const db = Math.abs(bRaw[idx + 2] - aRaw[idx + 2]);
      const delta = (dr + dg + db) / 3;
      const changed = delta >= safeThresh;
      if (changed) totalChanged++;

      if (region) {
        const inside =
          nx >= region.x &&
          nx <= region.x + region.width &&
          ny >= region.y &&
          ny <= region.y + region.height;
        if (inside) {
          insideTotal++;
          if (changed) insideChanged++;
        } else {
          outsideTotal++;
          if (changed) outsideChanged++;
        }
      }

      if (changed) {
        const alpha = Math.min(1, delta / 80);
        dRaw[idx] = 255;
        dRaw[idx + 1] = Math.round(aRaw[idx + 1] * (1 - alpha) * 0.4);
        dRaw[idx + 2] = Math.round(aRaw[idx + 2] * (1 - alpha) * 0.4);
        dRaw[idx + 3] = 255;
      } else {
        dRaw[idx] = Math.round(aRaw[idx] * 0.45);
        dRaw[idx + 1] = Math.round(aRaw[idx + 1] * 0.45);
        dRaw[idx + 2] = Math.round(aRaw[idx + 2] * 0.45);
        dRaw[idx + 3] = 255;
      }
    }
  }

  let diffBuf = await sharp(dRaw, { raw: { width: panelW, height: panelH, channels: 4 } })
    .png()
    .toBuffer();

  if (region) {
    const rectSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${panelW}" height="${panelH}"><rect x="${Math.round(region.x * panelW)}" y="${Math.round(region.y * panelH)}" width="${Math.round(region.width * panelW)}" height="${Math.round(region.height * panelH)}" fill="none" stroke="#00FFFF" stroke-width="3"/></svg>`;
    diffBuf = await sharp(diffBuf)
      .composite([{ input: Buffer.from(rectSvg), top: 0, left: 0 }])
      .png()
      .toBuffer();
  }

  const gap = 8;
  const headerH = 28;
  const sheetW = panelW * 3 + gap * 2;
  const sheetH = panelH + headerH;
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}" height="${headerH}">
    <rect width="${sheetW}" height="${headerH}" fill="#0f1115"/>
    <text x="10" y="19" font-family="sans-serif" font-weight="bold" font-size="14" fill="#e2e8f0">AVANT</text>
    <text x="${panelW + gap + 10}" y="19" font-family="sans-serif" font-weight="bold" font-size="14" fill="#e2e8f0">APRÈS</text>
    <text x="${(panelW + gap) * 2 + 10}" y="19" font-family="sans-serif" font-weight="bold" font-size="14" fill="#e2e8f0">DIFFÉRENCES (ROUGE)</text>
  </svg>`;

  const [bPng, aPng] = await Promise.all([
    sharp(bRaw, { raw: { width: panelW, height: panelH, channels: 4 } }).png().toBuffer(),
    sharp(aRaw, { raw: { width: panelW, height: panelH, channels: 4 } }).png().toBuffer(),
  ]);

  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const outPath = path.join(outDir, `compare_${Date.now()}.png`);
  await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 15, g: 17, b: 21, alpha: 1 } },
  })
    .composite([
      { input: Buffer.from(labelSvg), top: 0, left: 0 },
      { input: bPng, top: headerH, left: 0 },
      { input: aPng, top: headerH, left: panelW + gap },
      { input: diffBuf, top: headerH, left: (panelW + gap) * 2 },
    ])
    .png()
    .toFile(outPath);

  const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 10000) / 100 : undefined);
  return {
    outputPath: outPath,
    totalChangedPct: pct(totalChanged, panelW * panelH) ?? 0,
    insideRegionChangedPct: region ? pct(insideChanged, insideTotal) : undefined,
    outsideRegionChangedPct: region ? pct(outsideChanged, outsideTotal) : undefined,
    width: sheetW,
    height: sheetH,
  };
}

export async function makeContactSheetLocal(
  imagePaths: string[],
  outDir: string,
  fileName = "contact_sheet.png"
): Promise<string | undefined> {
  const sharp = await getSharp();
  const valid = imagePaths.filter((p) => fs.existsSync(p)).slice(0, 16);
  if (valid.length < 2) return undefined;

  const firstMeta = await sharp(valid[0]).metadata();
  const cols = valid.length <= 4 ? 2 : Math.min(4, Math.ceil(Math.sqrt(valid.length)));
  const rows = Math.ceil(valid.length / cols);
  const cellW = cols <= 2 ? 720 : 256;
  const aspect = (firstMeta.height || 1) / (firstMeta.width || 1);
  const cellH = Math.max(64, Math.round(cellW * aspect));
  const gap = 8;

  const sheetW = cols * cellW + (cols + 1) * gap;
  const sheetH = rows * cellH + (rows + 1) * gap;

  const composites: OverlayOptions[] = [];
  for (let i = 0; i < valid.length; i++) {
    const p = valid[i];
    const meta = await sharp(p).metadata();
    const kb = Math.max(1, Math.round(fs.statSync(p).size / 1024));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = gap + col * (cellW + gap);
    const top = gap + row * (cellH + gap);

    const tile = await sharp(p)
      .resize(cellW, cellH, {
        fit: "contain",
        background: { r: 24, g: 24, b: 32, alpha: 1 },
        kernel: (meta.width || 0) <= 64 ? sharp.kernel.nearest : sharp.kernel.lanczos3,
      })
      .png()
      .toBuffer();
    composites.push({ input: tile, top, left });

    const label = `#${i + 1} (${meta.width ?? "?"}×${meta.height ?? "?"}, ${kb}K)`;
    const tw = Math.min(cellW - 8, label.length * 8 + 14);
    const badgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="24">
      <rect width="${tw}" height="24" rx="4" fill="rgba(0,0,0,0.75)"/>
      <text x="7" y="16" font-family="sans-serif" font-weight="bold" font-size="12" fill="#38bdf8">${escapeXml(label)}</text>
    </svg>`;
    composites.push({ input: Buffer.from(badgeSvg), top: top + 6, left: left + 6 });
  }

  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const outPath = path.join(outDir, fileName);
  await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 15, g: 17, b: 21, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toFile(outPath);

  return outPath;
}

export async function sliceSpriteSheetLocal(opts: {
  sourceImagePath: string;
  outDir: string;
  rows: number;
  cols: number;
  targetSize?: number;
  chromaKey?: string;
  tolerance?: number;
  protectInnerColor?: boolean;
  removeInnerPureHoles?: boolean;
  autoTrim?: boolean;
  paddingPx?: number;
  prefix?: string;
}): Promise<{
  tilePaths: string[];
  contactSheetPath?: string;
  rows: number;
  cols: number;
  targetSize?: number;
}> {
  const sharp = await getSharp();
  const rows = Math.max(1, Math.min(16, Math.round(opts.rows)));
  const cols = Math.max(1, Math.min(16, Math.round(opts.cols)));
  const tol = Math.max(0, Math.min(180, opts.tolerance ?? 55));
  const key = opts.chromaKey ? parseHexRgb(opts.chromaKey) : undefined;
  const protectInner = opts.protectInnerColor !== false;
  const removeInnerPureHoles = opts.removeInnerPureHoles !== false;
  const autoTrim = opts.autoTrim !== undefined ? opts.autoTrim : Boolean(key);
  const paddingPx = Math.max(0, Math.min(64, Math.round(opts.paddingPx ?? 2)));
  const prefix = (opts.prefix || "tile").replace(/[^a-zA-Z0-9_-]/g, "_");

  const meta = await sharp(opts.sourceImagePath).metadata();
  const imgW = meta.width || 0;
  const imgH = meta.height || 0;
  if (imgW < cols || imgH < rows) {
    throw new Error("Image trop petite pour la grille rows×cols demandée.");
  }

  const cellW = Math.floor(imgW / cols);
  const cellH = Math.floor(imgH / rows);
  fs.mkdirSync(opts.outDir, { recursive: true, mode: 0o700 });

  const tilePaths: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c + 1;
      const extracted = await sharp(opts.sourceImagePath)
        .extract({ left: c * cellW, top: r * cellH, width: cellW, height: cellH })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const data = Buffer.from(extracted.data);
      const w = extracted.info.width;
      const h = extracted.info.height;

      if (key) {
        const distAt = (pIdx: number) => {
          const dr = data[pIdx] - key.r;
          const dg = data[pIdx + 1] - key.g;
          const db = data[pIdx + 2] - key.b;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };
        const isMatch = (pIdx: number) => distAt(pIdx) <= tol;

        if (protectInner) {
          // 1. Edge flood-fill: removes background touching borders while protecting interior colors
          const visited = new Uint8Array(w * h);
          const queue: number[] = [];
          const push = (x: number, y: number) => {
            if (x < 0 || x >= w || y < 0 || y >= h) return;
            const pos = y * w + x;
            if (visited[pos]) return;
            if (!isMatch(pos * 4)) return;
            visited[pos] = 1;
            queue.push(pos);
          };
          for (let x = 0; x < w; x++) {
            push(x, 0);
            push(x, h - 1);
          }
          for (let y = 0; y < h; y++) {
            push(0, y);
            push(w - 1, y);
          }
          while (queue.length > 0) {
            const pos = queue.pop()!;
            data[pos * 4 + 3] = 0;
            const x = pos % w;
            const y = Math.floor(pos / w);
            push(x + 1, y);
            push(x - 1, y);
            push(x, y + 1);
            push(x, y - 1);
          }

          // 2. Optional removal of interior chroma-key holes (robust to anti-aliased inner rim)
          if (removeInnerPureHoles) {
            const pureDist = 24;
            const minHolePx = Math.min(120, Math.max(4, Math.floor(w * h * 0.0005)));
            const seen = new Uint8Array(w * h);
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const start = y * w + x;
                if (seen[start] || data[start * 4 + 3] === 0) continue;
                if (distAt(start * 4) > pureDist) continue;
                const comp: number[] = [];
                const stack = [start];
                seen[start] = 1;
                let pureCount = 1;
                while (stack.length > 0) {
                  const pos = stack.pop()!;
                  comp.push(pos);
                  const px = pos % w;
                  const py = Math.floor(pos / w);
                  const neigh = [
                    px > 0 ? pos - 1 : -1,
                    px < w - 1 ? pos + 1 : -1,
                    py > 0 ? pos - w : -1,
                    py < h - 1 ? pos + w : -1,
                  ];
                  for (const n of neigh) {
                    if (n < 0 || seen[n] || data[n * 4 + 3] === 0) continue;
                    const nd = distAt(n * 4);
                    if (nd <= tol) {
                      if (nd <= pureDist) pureCount++;
                      seen[n] = 1;
                      stack.push(n);
                    }
                  }
                }
                // A true chroma hole has a predominantly pure core; purple/magenta artwork does not
                if (pureCount >= minHolePx && pureCount / comp.length >= 0.4) {
                  for (const pos of comp) data[pos * 4 + 3] = 0;
                }
              }
            }
          }
        } else {
          for (let i = 0; i < w * h; i++) {
            if (isMatch(i * 4)) data[i * 4 + 3] = 0;
          }
        }

        // 3. Two defringe passes on opaque pixels directly bordering transparency with strong chroma tint
        const fringingTol = tol * 1.15;
        for (let pass = 0; pass < 2; pass++) {
          const toClear: number[] = [];
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const pos = y * w + x;
              if (data[pos * 4 + 3] === 0) continue;
              const touchesEmpty =
                (x > 0 && data[(pos - 1) * 4 + 3] === 0) ||
                (x < w - 1 && data[(pos + 1) * 4 + 3] === 0) ||
                (y > 0 && data[(pos - w) * 4 + 3] === 0) ||
                (y < h - 1 && data[(pos + w) * 4 + 3] === 0);
              if (touchesEmpty && distAt(pos * 4) <= fringingTol) {
                toClear.push(pos);
              }
            }
          }
          if (toClear.length === 0) break;
          for (const pos of toClear) data[pos * 4 + 3] = 0;
        }

        // 4. Desaturate subtle magenta/chroma fringe on surviving border pixels
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const pos = y * w + x;
            const pIdx = pos * 4;
            if (data[pIdx + 3] === 0) continue;
            const touchesEmpty =
              (x > 0 && data[(pos - 1) * 4 + 3] === 0) ||
              (x < w - 1 && data[(pos + 1) * 4 + 3] === 0) ||
              (y > 0 && data[(pos - w) * 4 + 3] === 0) ||
              (y < h - 1 && data[(pos + w) * 4 + 3] === 0);
            if (touchesEmpty && distAt(pIdx) <= tol * 1.55) {
              const gray = Math.round(data[pIdx] * 0.299 + data[pIdx + 1] * 0.587 + data[pIdx + 2] * 0.114);
              data[pIdx] = Math.round(data[pIdx] * 0.35 + gray * 0.65);
              data[pIdx + 1] = Math.round(data[pIdx + 1] * 0.35 + gray * 0.65);
              data[pIdx + 2] = Math.round(data[pIdx + 2] * 0.35 + gray * 0.65);
            }
          }
        }

        // 5. Remove tiny isolated opaque dust components (JPEG noise) before autoTrim
        const minDustPx = Math.max(8, Math.floor(w * h * 0.0005));
        const dustSeen = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const start = y * w + x;
            if (dustSeen[start] || data[start * 4 + 3] === 0) continue;
            const comp: number[] = [];
            const stack = [start];
            dustSeen[start] = 1;
            while (stack.length > 0) {
              const pos = stack.pop()!;
              comp.push(pos);
              const px = pos % w;
              const py = Math.floor(pos / w);
              const neigh = [
                px > 0 ? pos - 1 : -1,
                px < w - 1 ? pos + 1 : -1,
                py > 0 ? pos - w : -1,
                py < h - 1 ? pos + w : -1,
              ];
              for (const n of neigh) {
                if (n < 0 || dustSeen[n] || data[n * 4 + 3] === 0) continue;
                dustSeen[n] = 1;
                stack.push(n);
              }
            }
            if (comp.length < minDustPx) {
              for (const pos of comp) data[pos * 4 + 3] = 0;
            }
          }
        }
      }

      // Compute tight opaque bounding box when autoTrim is enabled
      let cropLeft = 0;
      let cropTop = 0;
      let cropW = w;
      let cropH = h;
      if (autoTrim) {
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 0) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX >= minX && maxY >= minY) {
          cropLeft = minX;
          cropTop = minY;
          cropW = maxX - minX + 1;
          cropH = maxY - minY + 1;
        }
      }

      let pipeline = sharp(data, { raw: { width: w, height: h, channels: 4 } });
      if (cropW !== w || cropH !== h) {
        pipeline = pipeline.extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH });
      }

      let finalPngBuffer: Buffer;
      if (opts.targetSize && opts.targetSize > 0) {
        const innerSize = Math.max(4, opts.targetSize - 2 * paddingPx);
        const downscaleRatio = Math.max(cropW, cropH) / innerSize;
        const kernel = downscaleRatio >= 3 ? sharp.kernel.lanczos3 : sharp.kernel.nearest;

        const resizedRaw = await pipeline
          .resize(innerSize, innerSize, {
            fit: "contain",
            background: { r: 0, g: 0, b: 0, alpha: 0 },
            kernel,
          })
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });

        // Crisp binary alpha threshold after lanczos downscale so outlines stay razor-sharp
        if (downscaleRatio >= 3) {
          const rBuf = Buffer.from(resizedRaw.data);
          for (let i = 0; i < resizedRaw.info.width * resizedRaw.info.height; i++) {
            rBuf[i * 4 + 3] = rBuf[i * 4 + 3] >= 120 ? 255 : 0;
          }
          const innerPng = await sharp(rBuf, {
            raw: { width: resizedRaw.info.width, height: resizedRaw.info.height, channels: 4 },
          })
            .png()
            .toBuffer();

          finalPngBuffer = await sharp({
            create: {
              width: opts.targetSize,
              height: opts.targetSize,
              channels: 4,
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            },
          })
            .composite([{ input: innerPng, gravity: "center" }])
            .png({ compressionLevel: 9 })
            .toBuffer();
        } else {
          const innerPng = await sharp(resizedRaw.data, {
            raw: { width: resizedRaw.info.width, height: resizedRaw.info.height, channels: 4 },
          })
            .png()
            .toBuffer();

          finalPngBuffer = await sharp({
            create: {
              width: opts.targetSize,
              height: opts.targetSize,
              channels: 4,
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            },
          })
            .composite([{ input: innerPng, gravity: "center" }])
            .png({ compressionLevel: 9 })
            .toBuffer();
        }
      } else {
        finalPngBuffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
      }

      const outPath = path.join(opts.outDir, `${prefix}_${r + 1}_${c + 1}_${idx}.png`);
      fs.writeFileSync(outPath, finalPngBuffer, { mode: 0o600 });
      tilePaths.push(outPath);
    }
  }

  const contactSheetPath = await makeContactSheetLocal(
    tilePaths,
    opts.outDir,
    "sliced_contact_sheet.png"
  );
  return { tilePaths, contactSheetPath, rows, cols, targetSize: opts.targetSize };
}
