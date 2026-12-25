import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import { z } from "zod";
import {
  SUPPORTED_LANGUAGES,
  applyDomTranslations,
  detectInitialLanguage,
  getCurrentLanguage,
  setLanguage,
  t,
} from "./i18n/index.js";

interface FlowProject {
  id: string;
  name: string;
  url: string;
}

interface ImageFileInfo {
  path: string;
  width?: number;
  height?: number;
  bytes: number;
}

interface FlowPreset {
  id: string;
  name: string;
  model: string;
  aspectRatio: string;
  resolution: string;
  thinkingLevel?: string;
  styleSuffix?: string;
}

interface FlowJob {
  id: string;
  sourceJobId?: string;
  prompt: string;
  model: string;
  aspectRatio: string;
  resolution: string;
  thinkingLevel?: string;
  editAction?: string;
  count: number;
  status: string;
  progress: number;
  stage: string;
  outputPaths: string[];
  outputFiles?: ImageFileInfo[];
  warnings?: string[];
  creditsUsed?: number;
  favorite?: boolean;
  errorCode?: string;
  errorMessage?: string;
}

interface FlowRule {
  id: string;
  name: string;
  text: string;
  enabled: boolean;
  scope: "all" | "generate" | "edit";
}

interface StoredAccount {
  id: string;
  label: string;
  status: string;
  email?: string;
  credits?: number;
  profileDirName: string;
}

interface FlowState {
  account: {
    status: string;
    email?: string;
    credits?: number;
    message?: string;
    loginWindowOpen?: boolean;
  };
  activeAccountId?: string;
  accounts?: StoredAccount[];
  activeProjectId?: string;
  projects: FlowProject[];
  jobs: FlowJob[];
  presets?: FlowPreset[];
  rules?: FlowRule[];
  settings: {
    maxCredits?: number;
    proxyServer?: string;
    defaultModel: string;
    defaultAspectRatio: string;
    defaultResolution: string;
    language?: string;
  };
}

interface UploadedRef {
  name: string;
  path: string;
}

interface ModelEstimatedLimits {
  pool: "dedicated" | "shared_nb2";
  poolLabel: string;
  freeDaily: string;
  plusDaily?: string;
  proDaily: string;
  ultraDaily: string;
  resetWindow: string;
}

interface ModelQuotaInfo {
  model: string;
  resolutions: string[];
  status: "available" | "quota_reached" | "unknown";
  jobsToday: number;
  imagesToday: number;
  creditsToday: number;
  jobsLast24h: number;
  imagesLast24h: number;
  totalJobs: number;
  totalImages: number;
  totalCreditsUsed: number;
  estimatedLimits?: ModelEstimatedLimits;
  lastSuccessAt?: string;
  quotaHitAt?: string;
  estimatedResetAt?: string;
}

interface ModelQuotaReport {
  currentCredits?: number;
  checkedAt: string;
  windowHours: number;
  note: string;
  models: ModelQuotaInfo[];
}

const previewCache = new Map<string, string>();
let currentState: FlowState | undefined;
let currentModelQuotas: ModelQuotaReport | undefined;
let currentAccountQuotas: Record<string, ModelQuotaReport> = {};
let uploadedRefs: UploadedRef[] = [];
let pollTimer: number | undefined;
let filterFavOnly = false;
let regionSourcePath = "";
let selectedRegion: { x: number; y: number; width: number; height: number } | undefined;
let dragStart: { x: number; y: number } | undefined;
let modelsList: Array<{ id: string; label: string }> = [
  { id: "Nano Banana 3", label: "Nano Banana 3" },
  { id: "Nano Banana 2.1", label: "Nano Banana 2.1" },
  { id: "Nano Banana 2 Lite", label: "Nano Banana 2 Lite" },
];
let ratiosList: string[] = ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "21:9"];

const app = new App({ name: "Google Flow MCP", version: "2.6.0" }, {});

let galleryGridMode = (() => {
  try {
    return window.localStorage.getItem("gfi_gallery_view") === "grid";
  } catch {
    return false;
  }
})();
let lightboxItems: Array<{ path: string; width?: number; height?: number; bytes?: number }> = [];
let lightboxIndex = 0;

function showToast(message: string, kind: "info" | "success" | "error" = "info"): void {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  container.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, kind === "error" ? 4500 : 2800);
}

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el;
}

function showNotice(message: string, isError = false): void {
  if (!message) {
    $("notice").classList.add("hidden");
    return;
  }
  showToast(message, isError ? "error" : "info");
}

function switchTab(name: string): void {
  document.querySelectorAll(".tab").forEach((btn) => {
    const active = btn.getAttribute("data-tab") === name;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${name}`);
  });
}

function syncPolling(state: FlowState): void {
  const hasActive = state.jobs.some(
    (j) => j.status === "running" || j.status === "queued"
  );
  if (hasActive && pollTimer === undefined) {
    pollTimer = window.setInterval(() => {
      void refreshState();
    }, 2000);
  } else if (!hasActive && pollTimer !== undefined) {
    window.clearInterval(pollTimer);
    pollTimer = undefined;
  }
}

function renderRefChips(): void {
  const container = $("ref-chips");
  container.innerHTML = "";
  for (let i = 0; i < uploadedRefs.length; i++) {
    const ref = uploadedRefs[i];
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = ref.name;
    const rm = document.createElement("button");
    rm.type = "button";
    rm.textContent = "×";
    rm.title = "Retirer";
    rm.onclick = () => {
      uploadedRefs.splice(i, 1);
      renderRefChips();
    };
    chip.appendChild(rm);
    container.appendChild(chip);
  }
}

async function handleRefFiles(files: FileList | null): Promise<void> {
  if (!files || files.length === 0) return;
  for (const file of Array.from(files)) {
    const reader = new FileReader();
    const base64 = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Lecture impossible"));
      reader.readAsDataURL(file);
    });
    const res = await app.callServerTool({
      name: "app_upload_reference",
      arguments: { filename: file.name, base64 },
    });
    const sc = res.structuredContent as
      | { path?: string; errorMessage?: string }
      | undefined;
    if (res.isError || !sc?.path) {
      showNotice(sc?.errorMessage || `Impossible d'importer ${file.name}.`, true);
      continue;
    }
    uploadedRefs.push({ name: file.name, path: sc.path });
  }
  renderRefChips();
}

function populateLanguageSelects(): void {
  const cur = getCurrentLanguage();
  for (const id of ["header-lang-select", "set-language"]) {
    const sel = document.getElementById(id) as HTMLSelectElement | null;
    if (!sel) continue;
    if (sel.options.length === 0) {
      for (const lang of SUPPORTED_LANGUAGES) {
        const opt = document.createElement("option");
        opt.value = lang.code;
        opt.textContent =
          id === "header-lang-select"
            ? lang.nativeName
            : `${lang.nativeName} (${lang.code})${lang.dir === "rtl" ? " · RTL" : ""}`;
        sel.appendChild(opt);
      }
    }
    sel.value = cur;
  }
}

async function applyLanguageChange(code: string, syncServer = true): Promise<void> {
  const meta = setLanguage(code, true);
  populateLanguageSelects();
  applyDomTranslations(document);
  if (currentState) render(currentState);
  showToast(t("toast.langChanged", { name: meta.nativeName }), "success");
  if (syncServer) {
    try {
      await app.callServerTool({
        name: "app_update_settings",
        arguments: { language: meta.code },
      });
    } catch {}
  }
}

function populateSelects(state: FlowState): void {
  populateLanguageSelects();
  const modelSel = $("gen-model") as HTMLSelectElement;
  if (modelSel.options.length === 0) {
    for (const m of modelsList) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      modelSel.appendChild(opt);
    }
    modelSel.value = state.settings.defaultModel;
  }

  const ratioSel = $("gen-ratio") as HTMLSelectElement;
  if (ratioSel.options.length === 0) {
    for (const r of ratiosList) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      ratioSel.appendChild(opt);
    }
    ratioSel.value = state.settings.defaultAspectRatio;
  }

  const presetModelSel = $("preset-model") as HTMLSelectElement;
  if (presetModelSel.options.length === 0) {
    for (const m of modelsList) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      presetModelSel.appendChild(opt);
    }
  }
  const presetRatioSel = $("preset-ratio") as HTMLSelectElement;
  if (presetRatioSel.options.length === 0) {
    for (const r of ratiosList) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      presetRatioSel.appendChild(opt);
    }
  }
  const filterModelSel = $("gallery-model-filter") as HTMLSelectElement;
  if (filterModelSel.options.length <= 1) {
    for (const m of modelsList) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      filterModelSel.appendChild(opt);
    }
  }

  const presetQuickSel = $("gen-preset-select") as HTMLSelectElement;
  const prevPreset = presetQuickSel.value;
  presetQuickSel.innerHTML = `<option value="">— Aucun —</option>`;
  for (const p of state.presets || []) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.model})`;
    presetQuickSel.appendChild(opt);
  }
  presetQuickSel.value = prevPreset;

  const projSel = $("project-select") as HTMLSelectElement;
  projSel.innerHTML = "";
  const defaultOpt = document.createElement("option");
  defaultOpt.value = "";
  defaultOpt.textContent =
    state.projects.length === 0 ? "Aucun projet" : "Sélectionner un projet";
  projSel.appendChild(defaultOpt);
  for (const p of state.projects) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    projSel.appendChild(opt);
  }
  if (state.activeProjectId) {
    projSel.value = state.activeProjectId;
  }

  const maxInput = $("set-max-credits") as HTMLInputElement;
  maxInput.value =
    state.settings.maxCredits !== undefined ? String(state.settings.maxCredits) : "";

  const proxyInput = $("set-proxy") as HTMLInputElement;
  proxyInput.value = state.settings.proxyServer || "";
}

async function loadPreview(imgPath: string, imgEl: HTMLImageElement, maxWidth = 480): Promise<void> {
  const cacheKey = `${imgPath}@${maxWidth}`;
  const cached = previewCache.get(cacheKey);
  if (cached) {
    imgEl.src = cached;
    return;
  }
  try {
    const res = await app.callServerTool({
      name: "app_get_image_preview",
      arguments: { path: imgPath, maxWidth },
    });
    const sc = res.structuredContent as { dataUrl?: string } | undefined;
    if (sc?.dataUrl) {
      previewCache.set(cacheKey, sc.dataUrl);
      imgEl.src = sc.dataUrl;
    } else {
      imgEl.alt = "Aperçu indisponible";
    }
  } catch {
    imgEl.alt = "Aperçu indisponible";
  }
}

async function openFileInPane(filePath: string): Promise<void> {
  const uri = filePath.startsWith("file://") ? filePath : `file://${filePath}`;
  try {
    await app.request(
      {
        method: "com.google.antigravity/toggle-aux-pane",
        params: { tabType: "fileView", uri },
      },
      z.object({ isError: z.boolean().optional() }).passthrough()
    );
  } catch {
    showNotice(`Chemin : ${filePath}`);
  }
}

function renderPresets(state: FlowState): void {
  const container = $("presets-list");
  container.innerHTML = "";
  const list = state.presets || [];
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = t("presets.empty");
    container.appendChild(empty);
    return;
  }
  for (const p of list) {
    const card = document.createElement("article");
    card.className = "job-card";
    const title = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = p.name;
    title.appendChild(strong);
    const meta = document.createElement("div");
    meta.className = "job-meta";
    meta.textContent = `${p.model} · ${p.aspectRatio} · ${p.resolution.toUpperCase()}${
      p.thinkingLevel ? ` · 🧠 ${p.thinkingLevel}` : ""
    }`;
    card.append(title, meta);
    if (p.styleSuffix) {
      const suf = document.createElement("p");
      suf.className = "small muted";
      suf.textContent = `+ ${p.styleSuffix}`;
      card.appendChild(suf);
    }
    const row = document.createElement("div");
    row.className = "btn-row";
    const applyBtn = document.createElement("button");
    applyBtn.className = "btn btn-primary";
    applyBtn.textContent = t("presets.apply");
    applyBtn.onclick = () => {
      ($("gen-model") as HTMLSelectElement).value = p.model;
      ($("gen-ratio") as HTMLSelectElement).value = p.aspectRatio;
      ($("gen-resolution") as HTMLSelectElement).value = p.resolution;
      if (p.thinkingLevel) ($("gen-thinking") as HTMLSelectElement).value = p.thinkingLevel;
      if (p.styleSuffix) {
        const ta = $("gen-prompt") as HTMLTextAreaElement;
        ta.value = ta.value ? `${ta.value}, ${p.styleSuffix}` : p.styleSuffix;
      }
      switchTab("generate");
    };
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger";
    delBtn.textContent = t("presets.delete");
    delBtn.onclick = async () => {
      await app.callServerTool({
        name: "flow_delete_preset",
        arguments: { idOrName: p.id },
      });
      await refreshState();
    };
    row.append(applyBtn, delBtn);
    card.appendChild(row);
    container.appendChild(card);
  }
}

async function openRegionModal(imgPath: string): Promise<void> {
  regionSourcePath = imgPath;
  selectedRegion = undefined;
  $("region-rect").classList.add("hidden");
  $("region-objects-chips").innerHTML = "";
  $("region-coords").textContent = "Zone : aucune";
  ($("region-prompt") as HTMLTextAreaElement).value = "";
  const imgEl = $("region-img") as HTMLImageElement;
  await loadPreview(imgPath, imgEl, 1400);
  $("region-modal").classList.remove("hidden");
}

function applyNormalizedRegionToRect(reg: { x: number; y: number; width: number; height: number }): void {
  selectedRegion = reg;
  const rectEl = $("region-rect");
  rectEl.style.left = `${(reg.x * 100).toFixed(2)}%`;
  rectEl.style.top = `${(reg.y * 100).toFixed(2)}%`;
  rectEl.style.width = `${(reg.width * 100).toFixed(2)}%`;
  rectEl.style.height = `${(reg.height * 100).toFixed(2)}%`;
  rectEl.classList.remove("hidden");
  $("region-coords").textContent = `Zone : x=${reg.x.toFixed(2)}, y=${reg.y.toFixed(2)}, w=${reg.width.toFixed(2)}, h=${reg.height.toFixed(2)}`;
}

async function renderLightbox(): Promise<void> {
  const item = lightboxItems[lightboxIndex];
  if (!item) return;
  const img = $("lightbox-img") as HTMLImageElement;
  const dims = item.width && item.height ? `${item.width}×${item.height}` : "";
  const kb = item.bytes ? `${Math.max(1, Math.round(item.bytes / 1024))} Ko` : "";
  $("lightbox-meta").textContent = [`${lightboxIndex + 1}/${lightboxItems.length}`, dims, kb]
    .filter(Boolean)
    .join(" · ");
  await loadPreview(item.path, img, 1400);
}

async function openLightbox(
  items: Array<{ path: string; width?: number; height?: number; bytes?: number }>,
  startIndex: number
): Promise<void> {
  lightboxItems = items;
  lightboxIndex = Math.max(0, Math.min(items.length - 1, startIndex));
  $("lightbox-modal").classList.remove("hidden");
  await renderLightbox();
}

async function openCompareModal(beforePath: string, afterPath: string): Promise<void> {
  const beforeImg = $("compare-before") as HTMLImageElement;
  const afterImg = $("compare-after") as HTMLImageElement;
  await Promise.all([
    loadPreview(beforePath, beforeImg),
    loadPreview(afterPath, afterImg),
  ]);
  const slider = $("compare-slider") as HTMLInputElement;
  slider.value = "50";
  $("compare-before-wrap").style.width = "50%";
  $("compare-modal").classList.remove("hidden");
}

function renderGallery(state: FlowState): void {
  const container = $("gallery-list");
  container.innerHTML = "";

  const query = (($("gallery-search") as HTMLInputElement)?.value || "").trim().toLowerCase();
  const modelFilter = (($("gallery-model-filter") as HTMLSelectElement)?.value || "").trim();

  container.classList.toggle("grid-view", galleryGridMode);
  $("btn-view-toggle").textContent = galleryGridMode ? "☰" : "⊞";
  const allVisibleFiles: Array<{ path: string; width?: number; height?: number; bytes?: number }> = [];

  const filtered = (state.jobs || []).filter((job) => {
    if (filterFavOnly && !job.favorite) return false;
    if (modelFilter && job.model !== modelFilter) return false;
    if (query && !job.prompt.toLowerCase().includes(query)) return false;
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = t("gallery.empty");
    container.appendChild(empty);
    return;
  }

  const caps = app.getHostCapabilities();
  const canMessage = Boolean(caps?.message);

  for (const job of filtered) {
    const card = document.createElement("article");
    card.className = "job-card";

    const header = document.createElement("div");
    header.className = "job-header";
    const status = document.createElement("span");
    status.className = "badge";
    status.textContent = `${job.status} · ${job.stage}`;

    const rightBtns = document.createElement("div");
    rightBtns.style.display = "flex";
    rightBtns.style.gap = "4px";

    if (job.status === "running" || job.status === "queued") {
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "btn btn-danger";
      cancelBtn.textContent = t("gallery.cancel");
      cancelBtn.onclick = async () => {
        await app.callServerTool({
          name: "flow_cancel_job",
          arguments: { jobId: job.id },
        });
        await refreshState();
      };
      rightBtns.appendChild(cancelBtn);
    } else {
      const favBtn = document.createElement("button");
      favBtn.className = "btn btn-ghost";
      favBtn.textContent = job.favorite ? "★" : "☆";
      favBtn.title = "Favori";
      favBtn.onclick = async () => {
        await app.callServerTool({
          name: "flow_favorite_job",
          arguments: { jobId: job.id, favorite: !job.favorite },
        });
        await refreshState();
      };
      rightBtns.appendChild(favBtn);

      const delBtn = document.createElement("button");
      delBtn.className = "btn btn-ghost btn-danger";
      delBtn.textContent = t("gallery.delete");
      delBtn.onclick = async () => {
        const res = await app.callServerTool({
          name: "app_delete_job",
          arguments: { jobId: job.id },
        });
        const sc = res.structuredContent as { state?: FlowState } | undefined;
        if (sc?.state) render(sc.state);
      };
      rightBtns.appendChild(delBtn);
    }

    header.append(status, rightBtns);
    card.appendChild(header);

    if (job.status === "running" || job.status === "queued") {
      const bar = document.createElement("div");
      bar.className = "progress-bar";
      const fill = document.createElement("div");
      fill.className = "progress-fill running";
      fill.style.width = `${Math.max(5, Math.min(100, job.progress || 10))}%`;
      bar.appendChild(fill);
      card.appendChild(bar);
    }

    const prompt = document.createElement("p");
    prompt.className = "job-prompt";
    prompt.textContent = job.prompt;

    const meta = document.createElement("div");
    meta.className = "job-meta";
    meta.textContent = `${job.model} · ${job.aspectRatio} · ${job.resolution.toUpperCase()}${
      job.thinkingLevel ? ` · 🧠 ${job.thinkingLevel}` : ""
    }${job.editAction ? ` · ${job.editAction}` : ""} · x${job.count}${
      job.creditsUsed !== undefined ? ` · ${job.creditsUsed} crédit(s)` : ""
    }`;

    card.append(prompt, meta);

    if (job.warnings && job.warnings.length > 0) {
      const warn = document.createElement("div");
      warn.className = "job-warnings";
      warn.textContent = job.warnings.join(" • ");
      card.appendChild(warn);
    }

    if (job.errorMessage) {
      const err = document.createElement("p");
      err.className = "small";
      err.style.color = "#fca5a5";
      err.textContent = `[${job.errorCode || "ERROR"}] ${job.errorMessage}`;
      card.appendChild(err);
    }

    const files =
      job.outputFiles && job.outputFiles.length > 0
        ? job.outputFiles
        : job.outputPaths.map((p) => ({ path: p, bytes: 0 }));

    if (files.length > 0) {
      const grid = document.createElement("div");
      grid.className = "job-images";
      for (const f of files) {
        const wrap = document.createElement("div");
        wrap.className = "job-image-item";
        const img = document.createElement("img");
        img.alt = job.prompt.slice(0, 60);
        img.style.cursor = "pointer";
        const lbIdx = allVisibleFiles.length;
        allVisibleFiles.push({ path: f.path, width: f.width, height: f.height, bytes: f.bytes });
        img.onclick = () => void openLightbox(allVisibleFiles, lbIdx);
        wrap.appendChild(img);
        if (f.width && f.height) {
          const cap = document.createElement("div");
          cap.className = "job-image-caption";
          cap.textContent = `${f.width}×${f.height} · ${Math.max(
            1,
            Math.round(f.bytes / 1024)
          )} Ko`;
          wrap.appendChild(cap);
        }
        grid.appendChild(wrap);
        void loadPreview(f.path, img);
      }
      card.appendChild(grid);
    }

    if (job.status !== "running" && job.status !== "queued") {
      const actions = document.createElement("div");
      actions.className = "btn-row";

      if (files.length > 0) {
        const openBtn = document.createElement("button");
        openBtn.className = "btn";
        openBtn.textContent = t("gallery.open");
        openBtn.onclick = () => void openFileInPane(files[0].path);
        actions.appendChild(openBtn);

        const zoneBtn = document.createElement("button");
        zoneBtn.className = "btn";
        zoneBtn.textContent = t("gallery.zoneNb3");
        zoneBtn.onclick = () => void openRegionModal(files[0].path);
        actions.appendChild(zoneBtn);

        if (job.sourceJobId) {
          const srcJob = state.jobs.find((j) => j.id === job.sourceJobId);
          if (srcJob && srcJob.outputPaths.length > 0) {
            const cmpBtn = document.createElement("button");
            cmpBtn.className = "btn";
            cmpBtn.textContent = t("gallery.compare");
            cmpBtn.onclick = () =>
              void openCompareModal(srcJob.outputPaths[0], files[0].path);
            actions.appendChild(cmpBtn);
          }
        }
      }

      const regenBtn = document.createElement("button");
      regenBtn.className = "btn";
      regenBtn.textContent = t("gallery.regenerate");
      regenBtn.onclick = () => {
        ($("gen-batch") as HTMLInputElement).checked = false;
        ($("gen-prompt-label") as HTMLElement).textContent = "Prompt";
        ($("gen-prompt") as HTMLTextAreaElement).value = job.prompt;
        ($("gen-model") as HTMLSelectElement).value = job.model;
        ($("gen-ratio") as HTMLSelectElement).value = job.aspectRatio;
        ($("gen-resolution") as HTMLSelectElement).value = job.resolution;
        ($("gen-count") as HTMLSelectElement).value = String(job.count);
        switchTab("generate");
      };
      actions.appendChild(regenBtn);

      const copyPromptBtn = document.createElement("button");
      copyPromptBtn.className = "btn";
      copyPromptBtn.textContent = t("gallery.copyPrompt");
      copyPromptBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(job.prompt);
          showToast(t("toast.copied"), "success");
        } catch {
          showToast(t("toast.copyFail"), "error");
        }
      };
      actions.appendChild(copyPromptBtn);

      if (canMessage && files.length > 0) {
        const sendBtn = document.createElement("button");
        sendBtn.className = "btn";
        sendBtn.textContent = t("gallery.sendToChat");
        sendBtn.onclick = () => {
          void app.sendMessage({
            role: "user",
            content: [
              {
                type: "text",
                text: `Voici l'image générée (${job.model}, ${job.aspectRatio}, ${job.resolution}) : ${files[0].path}`,
              },
            ],
          });
        };
        actions.appendChild(sendBtn);
      }

      card.appendChild(actions);
    }

    container.appendChild(card);
  }
}

function render(state: FlowState): void {
  currentState = state;
  const dot = $("status-dot");
  dot.className = `dot ${state.account.status}`;

  $("credits-badge").textContent =
    state.account.credits !== undefined
      ? t("header.credits", { n: state.account.credits })
      : t("header.creditsUnknown");

  $("account-status").textContent = t("acc.status", {
    status: `${state.account.status}${
      state.account.loginWindowOpen ? ` ${t("acc.windowOpen")}` : ""
    }`,
  });
  $("account-email").textContent = state.account.email
    ? t("acc.email", { email: state.account.email })
    : "";
  $("account-message").textContent = state.account.message || "";

  const totalImgs = state.jobs
    .filter((j) => j.status === "completed")
    .reduce((acc, j) => acc + (j.outputPaths?.length || 0), 0);
  const totalUsed = state.jobs.reduce((acc, j) => acc + (j.creditsUsed || 0), 0);
  const avg =
    totalImgs > 0 && totalUsed > 0
      ? t("stats.avg", { avg: (totalUsed / totalImgs).toFixed(2) })
      : "";
  $("credit-stats-summary").textContent = `${t("stats.summary", {
    credits: state.account.credits ?? "—",
    used: totalUsed,
    imgs: totalImgs,
  })}${avg}`;

  populateSelects(state);
  renderAccounts(state);
  renderModelQuotas(currentModelQuotas);
  renderGallery(state);
  renderPresets(state);
  renderRules(state);
  syncPolling(state);
}

function renderRules(state: FlowState): void {
  const container = $("rules-list");
  container.innerHTML = "";
  const query = (($("rules-search") as HTMLInputElement | null)?.value || "").trim().toLowerCase();
  const list = (state.rules || []).filter(
    (r) =>
      !query ||
      r.name.toLowerCase().includes(query) ||
      r.text.toLowerCase().includes(query)
  );
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Aucune règle enregistrée.";
    container.appendChild(empty);
    return;
  }
  const scopeLabel = (s: string) =>
    s === "generate"
      ? t("rules.scopeShortGenerate")
      : s === "edit"
        ? t("rules.scopeShortEdit")
        : t("rules.scopeShortAll");
  for (const r of list) {
    const card = document.createElement("article");
    card.className = `rule-card${r.enabled ? "" : " disabled"}`;

    const head = document.createElement("div");
    head.className = "rule-head";

    const titleWrap = document.createElement("label");
    titleWrap.className = "rule-title-wrap";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = r.enabled;
    toggle.setAttribute("aria-label", `Activer ${r.name}`);
    toggle.onchange = async () => {
      await app.callServerTool({
        name: "flow_save_rule",
        arguments: {
          id: r.id,
          name: r.name,
          text: r.text,
          scope: r.scope,
          enabled: toggle.checked,
        },
      });
      showToast(
        toggle.checked ? `Règle « ${r.name} » activée` : `Règle « ${r.name} » désactivée`,
        "info"
      );
      await refreshState();
    };
    const strong = document.createElement("strong");
    strong.textContent = r.name;
    titleWrap.append(toggle, strong);

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = scopeLabel(r.scope);
    head.append(titleWrap, badge);

    const text = document.createElement("p");
    text.className = "rule-text";
    text.textContent = r.text;

    const actions = document.createElement("div");
    actions.className = "btn-row";
    actions.style.marginTop = "2px";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn";
    editBtn.textContent = t("rules.edit");
    editBtn.onclick = () => {
      ($("rule-edit-id") as HTMLInputElement).value = r.id;
      ($("rule-name") as HTMLInputElement).value = r.name;
      ($("rule-text") as HTMLTextAreaElement).value = r.text;
      ($("rule-scope") as HTMLSelectElement).value = r.scope;
      $("btn-cancel-rule").classList.remove("hidden");
      ($("rule-name") as HTMLInputElement).focus();
    };
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = t("rules.delete");
    delBtn.onclick = async () => {
      await app.callServerTool({
        name: "flow_delete_rule",
        arguments: { idOrName: r.id },
      });
      showToast(`Règle « ${r.name} » supprimée`, "info");
      await refreshState();
    };
    actions.append(editBtn, delBtn);

    card.append(head, text, actions);
    container.appendChild(card);
  }
}

function renderAccounts(state: FlowState): void {
  const container = $("accounts-list");
  container.innerHTML = "";
  const list = state.accounts || [];
  const activeId = state.activeAccountId || "default";
  const activeAcc = list.find((a) => a.id === activeId);
  const hdrAccBtn = $("header-account-btn");
  if (activeAcc) {
    hdrAccBtn.textContent = activeAcc.label.length > 16 ? `${activeAcc.label.slice(0, 14)}…` : activeAcc.label;
    hdrAccBtn.classList.remove("hidden");
  } else if (state.account.email) {
    hdrAccBtn.textContent = state.account.email.split("@")[0];
    hdrAccBtn.classList.remove("hidden");
  }
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "small muted";
    p.textContent = "Compte principal actif.";
    container.appendChild(p);
    return;
  }
  for (const acc of list) {
    const isActive = acc.id === activeId;
    const item = document.createElement("div");
    item.className = `account-item${isActive ? " active" : ""}`;

    const info = document.createElement("div");
    info.className = "account-item-info";
    const dot = document.createElement("span");
    dot.className = `dot ${acc.status || "unknown"}`;
    const meta = document.createElement("div");
    meta.className = "account-item-meta";
    const label = document.createElement("div");
    label.className = "account-item-label";
    label.textContent = acc.label;
    const sub = document.createElement("div");
    sub.className = "account-item-sub";
    const parts = [
      acc.email || acc.status,
      acc.credits !== undefined ? `${acc.credits} cr.` : undefined,
    ].filter(Boolean);
    sub.textContent = parts.join(" · ");
    meta.append(label, sub);
    info.append(dot, meta);

    const actions = document.createElement("div");
    actions.className = "account-item-actions";
    const accReport = currentAccountQuotas[acc.id];
    const accNb3 = accReport?.models.find((m) => m.model === "Nano Banana 3");
    if (accNb3) {
      const qBadge = document.createElement("span");
      const isHit = accNb3.status === "quota_reached";
      const pct = isHit ? 0 : Math.max(0, Math.round((1 - accNb3.imagesLast24h / POOL_CAPS.nb3[selectedQuotaPlan]) * 100));
      qBadge.className = `badge${isHit ? " quota_reached" : ""}`;
      qBadge.textContent = isHit ? "NB3 0%" : `NB3 ${pct}%`;
      actions.appendChild(qBadge);
    }
    if (isActive) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = t("acc.active");
      actions.appendChild(badge);
    } else {
      const useBtn = document.createElement("button");
      useBtn.type = "button";
      useBtn.className = "btn";
      useBtn.textContent = t("acc.use");
      useBtn.onclick = async () => {
        const res = await app.callServerTool({
          name: "flow_switch_account",
          arguments: { accountId: acc.id },
        });
        if (res.isError) {
          showToast("Impossible de changer de compte.", "error");
        } else {
          showToast(`Compte actif : ${acc.label}`, "success");
          await refreshState();
        }
      };
      actions.appendChild(useBtn);
    }
    if (acc.id !== "default") {
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn btn-ghost btn-danger";
      rmBtn.textContent = "✕";
      rmBtn.title = "Supprimer ce compte";
      rmBtn.setAttribute("aria-label", `Supprimer ${acc.label}`);
      rmBtn.onclick = async () => {
        const res = await app.callServerTool({
          name: "flow_remove_account",
          arguments: { accountId: acc.id },
        });
        if (res.isError) {
          showToast("Suppression impossible.", "error");
        } else {
          showToast(`Compte ${acc.label} supprimé`, "info");
          await refreshState();
        }
      };
      actions.appendChild(rmBtn);
    }
    item.append(info, actions);
    container.appendChild(item);
  }
}

type QuotaPlanKey = "free" | "plus" | "pro" | "ultra";

const PLAN_LABELS: Record<QuotaPlanKey, string> = {
  free: "Google AI Free",
  plus: "Google AI Plus",
  pro: "Google AI Pro",
  ultra: "Google AI Ultra",
};

const POOL_CAPS: Record<string, Record<QuotaPlanKey, number>> = {
  nb3: { free: 20, plus: 50, pro: 75, ultra: 600 },
  nb2: { free: 400, plus: 1000, pro: 1000, ultra: 1000 },
};

let selectedQuotaPlan: QuotaPlanKey = (() => {
  try {
    const saved = window.localStorage.getItem("gfi_quota_plan");
    if (saved === "free" || saved === "plus" || saved === "pro" || saved === "ultra") {
      return saved;
    }
  } catch {}
  return "pro";
})();

function formatResetCountdown(iso?: string): string | undefined {
  if (!iso) return undefined;
  const target = Date.parse(iso);
  if (!Number.isFinite(target)) return undefined;
  const diffMs = target - Date.now();
  if (diffMs <= 0) return t("usage.resetSoon");
  const totalMin = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return t("usage.resetDays", { d: days, h: hours });
  if (hours > 0) return t("usage.resetHours", { h: hours, m: mins });
  return t("usage.resetMins", { m: mins });
}

function createRingSvg(pct: number, tone: "healthy" | "low" | "empty" | "ok"): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("class", "usage-ring");
  const r = 7.5;
  const c = 2 * Math.PI * r;

  const bg = document.createElementNS(ns, "circle");
  bg.setAttribute("cx", "10");
  bg.setAttribute("cy", "10");
  bg.setAttribute("r", String(r));
  bg.setAttribute("class", "usage-ring-bg");
  svg.appendChild(bg);

  if (pct > 0 && tone !== "ok") {
    const fg = document.createElementNS(ns, "circle");
    fg.setAttribute("cx", "10");
    fg.setAttribute("cy", "10");
    fg.setAttribute("r", String(r));
    fg.setAttribute("class", `usage-ring-fg ${tone}`);
    fg.setAttribute("stroke-dasharray", `${c}`);
    fg.setAttribute("stroke-dashoffset", `${c * (1 - Math.max(0, Math.min(100, pct)) / 100)}`);
    svg.appendChild(fg);
  }
  return svg;
}

function buildUsageRow(
  label: string,
  sub: string | undefined,
  pct: number,
  tone: "healthy" | "low" | "empty" | "ok",
  showRing: boolean
): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "usage-row";

  const left = document.createElement("div");
  left.className = "usage-row-left";
  const l = document.createElement("div");
  l.className = "usage-row-label";
  l.textContent = label;
  left.appendChild(l);
  if (sub) {
    const s = document.createElement("div");
    s.className = "usage-row-sub";
    s.textContent = sub;
    left.appendChild(s);
  }

  const right = document.createElement("div");
  right.className = "usage-row-right";
  const p = document.createElement("span");
  p.className = `usage-pct ${tone}`;
  p.textContent = t("usage.remaining", { pct });
  right.appendChild(p);
  if (showRing) {
    right.appendChild(createRingSvg(pct, tone));
  }

  row.appendChild(left);
  row.appendChild(right);
  return row;
}

function renderModelQuotas(report?: ModelQuotaReport): void {
  const container = $("model-quotas-list");
  const planSel = $("quota-plan-select") as HTMLSelectElement | null;
  if (planSel && planSel.value !== selectedQuotaPlan) {
    planSel.value = selectedQuotaPlan;
  }
  $("usage-footer-plan").textContent = PLAN_LABELS[selectedQuotaPlan];
  $("usage-footer-credits").textContent =
    report?.currentCredits !== undefined ? `${report.currentCredits} cr.` : "— cr.";

  container.innerHTML = "";
  if (!report || !report.models.length) {
    const empty = document.createElement("p");
    empty.className = "small muted";
    empty.textContent = "Aucune donnée de quota disponible.";
    container.appendChild(empty);
    return;
  }

  const nb3 = report.models.find((m) => m.model === "Nano Banana 3");
  const nb21 = report.models.find((m) => m.model === "Nano Banana 2.1");
  const nb2l = report.models.find((m) => m.model === "Nano Banana 2 Lite");

  if (nb3) {
    const group = document.createElement("div");
    const title = document.createElement("div");
    title.className = "usage-group-title";
    title.textContent = "Nano Banana 3";
    group.appendChild(title);

    const cap = POOL_CAPS.nb3[selectedQuotaPlan];
    const used = nb3.imagesLast24h;
    const isHit = nb3.status === "quota_reached";
    const pct = isHit ? 0 : Math.max(0, Math.round((1 - used / cap) * 100));
    const tone: "healthy" | "low" | "empty" | "ok" = isHit
      ? "empty"
      : pct <= 20
        ? "low"
        : used === 0
          ? "ok"
          : "healthy";
    const resetSub = isHit
      ? formatResetCountdown(nb3.estimatedResetAt) || "Quota quotidien atteint"
      : `${used} / ~${cap} img (24h, est.)`;
    group.appendChild(buildUsageRow("Limite 24h", resetSub, pct, tone, true));

    const hdrBtn = $("header-quota-btn");
    const hdrRing = $("header-quota-ring");
    hdrRing.innerHTML = "";
    hdrRing.appendChild(createRingSvg(pct, tone));
    $("header-quota-text").textContent = `NB3 ${pct}%`;
    hdrBtn.classList.toggle("quota_reached", isHit);
    hdrBtn.classList.remove("hidden");
    $("nb3-quota-banner").classList.toggle("hidden", !isHit);

    const totalSub = nb3.totalImages > 0 ? `${nb3.totalImages} img cumulées` : undefined;
    const sessionPct = isHit ? 0 : 100;
    group.appendChild(
      buildUsageRow(
        "Session / crédits",
        totalSub,
        sessionPct,
        isHit ? "low" : "ok",
        isHit
      )
    );
    container.appendChild(group);
  }

  const nb2Models = [nb21, nb2l].filter((x): x is ModelQuotaInfo => Boolean(x));
  if (nb2Models.length > 0) {
    const group = document.createElement("div");
    const title = document.createElement("div");
    title.className = "usage-group-title";
    title.textContent = "Nano Banana 2.1 & 2 Lite";
    group.appendChild(title);

    const cap = POOL_CAPS.nb2[selectedQuotaPlan];
    const used = nb2Models.reduce((acc, m) => acc + m.imagesLast24h, 0);
    const hitModel = nb2Models.find((m) => m.status === "quota_reached");
    const isHit = Boolean(hitModel);
    const pct = isHit ? 0 : Math.max(0, Math.round((1 - used / cap) * 100));
    const tone: "healthy" | "low" | "empty" | "ok" = isHit
      ? "empty"
      : pct <= 20
        ? "low"
        : used === 0
          ? "ok"
          : "healthy";
    const sub = isHit
      ? formatResetCountdown(hitModel?.estimatedResetAt) || "Pool partagé épuisé"
      : `Pool partagé · ${used} / ~${cap} img (24h)`;
    group.appendChild(buildUsageRow("Limite 24h partagée", sub, pct, tone, true));

    for (const m of nb2Models) {
      const mLabel = m.model.replace("Nano Banana ", "NB ");
      const mSub = m.imagesToday > 0 ? `${m.imagesToday} img aujourd'hui` : undefined;
      group.appendChild(
        buildUsageRow(mLabel, mSub, m.status === "quota_reached" ? 0 : 100, "ok", false)
      );
    }
    container.appendChild(group);
  }
}

async function refreshState(): Promise<void> {
  try {
    const res = await app.callServerTool({
      name: "app_get_state",
      arguments: {},
    });
    const sc = res.structuredContent as
      | {
          state?: FlowState;
          models?: Array<{ id: string; label: string }>;
          aspectRatios?: string[];
          modelQuotas?: ModelQuotaReport;
          accountQuotas?: Record<string, ModelQuotaReport>;
        }
      | undefined;
    if (sc?.models) modelsList = sc.models;
    if (sc?.aspectRatios) ratiosList = sc.aspectRatios;
    if (sc?.modelQuotas) currentModelQuotas = sc.modelQuotas;
    if (sc?.accountQuotas) currentAccountQuotas = sc.accountQuotas;
    if (sc?.state) render(sc.state);
  } catch (err) {
    showNotice(`Erreur de chargement : ${String(err)}`, true);
  }
}

// Register handlers BEFORE app.connect()
app.ontoolresult = (result) => {
  const sc = result.structuredContent as
    | { state?: FlowState; notice?: string }
    | undefined;
  if (sc?.notice) showNotice(sc.notice);
  if (sc?.state) render(sc.state);
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

// UI bindings
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-tab");
    if (target) switchTab(target);
  });
});

$("btn-refresh").addEventListener("click", () => {
  showNotice("");
  void refreshState();
});

// Filters & search
$("gallery-search").addEventListener("input", () => {
  if (currentState) renderGallery(currentState);
});
$("gallery-model-filter").addEventListener("change", () => {
  if (currentState) renderGallery(currentState);
});
$("btn-filter-fav").addEventListener("click", () => {
  filterFavOnly = !filterFavOnly;
  $("btn-filter-fav").textContent = filterFavOnly ? "★" : "☆";
  if (currentState) renderGallery(currentState);
});

// Presets form
$("preset-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await app.callServerTool({
    name: "flow_save_preset",
    arguments: {
      name: ($("preset-name") as HTMLInputElement).value.trim(),
      model: ($("preset-model") as HTMLSelectElement).value,
      aspectRatio: ($("preset-ratio") as HTMLSelectElement).value,
      resolution: ($("preset-resolution") as HTMLSelectElement).value,
      thinkingLevel: ($("preset-thinking") as HTMLSelectElement).value,
      styleSuffix: ($("preset-suffix") as HTMLTextAreaElement).value.trim() || undefined,
    },
  });
  ($("preset-name") as HTMLInputElement).value = "";
  ($("preset-suffix") as HTMLTextAreaElement).value = "";
  showNotice("Preset enregistré.");
  await refreshState();
});

// Region selection modal (mouse drag)
const regionStage = $("region-stage");
const regionRect = $("region-rect");
$("btn-close-region").addEventListener("click", () => {
  $("region-modal").classList.add("hidden");
});
regionStage.addEventListener("mousedown", (e) => {
  const r = regionStage.getBoundingClientRect();
  dragStart = {
    x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
    y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
  };
  regionRect.classList.remove("hidden");
});
regionStage.addEventListener("mousemove", (e) => {
  if (!dragStart) return;
  const r = regionStage.getBoundingClientRect();
  const cx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const cy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  const x = Math.min(dragStart.x, cx);
  const y = Math.min(dragStart.y, cy);
  const w = Math.abs(cx - dragStart.x);
  const h = Math.abs(cy - dragStart.y);
  regionRect.style.left = `${x * 100}%`;
  regionRect.style.top = `${y * 100}%`;
  regionRect.style.width = `${w * 100}%`;
  regionRect.style.height = `${h * 100}%`;
  selectedRegion = {
    x: Math.round(x * 1000) / 1000,
    y: Math.round(y * 1000) / 1000,
    width: Math.round(w * 1000) / 1000,
    height: Math.round(h * 1000) / 1000,
  };
  $("region-coords").textContent = `Zone : x=${selectedRegion.x}, y=${selectedRegion.y}, w=${selectedRegion.width}, h=${selectedRegion.height}`;
});
window.addEventListener("mouseup", () => {
  dragStart = undefined;
});
$("region-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!regionSourcePath) return;
  $("region-modal").classList.add("hidden");
  switchTab("gallery");
  showNotice("Retouche par zone NB3 en cours...");
  const res = await app.callServerTool({
    name: "flow_edit_image",
    arguments: {
      sourceImagePath: regionSourcePath,
      prompt: ($("region-prompt") as HTMLTextAreaElement).value.trim(),
      region: selectedRegion,
      thinkingLevel: ($("region-thinking") as HTMLSelectElement).value,
      resolution: "2k",
      keepOriginalAspect: true,
    },
  });
  showNotice(res.isError ? "Échec de la retouche par zone." : "Retouche par zone terminée !", Boolean(res.isError));
  await refreshState();
});

// Before/After compare modal
$("btn-close-compare").addEventListener("click", () => {
  $("compare-modal").classList.add("hidden");
});
$("compare-slider").addEventListener("input", (e) => {
  const pct = (e.target as HTMLInputElement).value;
  $("compare-before-wrap").style.width = `${pct}%`;
});

$("gen-batch").addEventListener("change", (e) => {
  const checked = (e.target as HTMLInputElement).checked;
  $("gen-prompt-label").textContent = checked
    ? "Prompts (un par ligne, max 10)"
    : "Prompt";
  ($("gen-prompt") as HTMLTextAreaElement).placeholder = checked
    ? "Un paysage montagneux au lever du soleil\nUn café parisien sous la pluie..."
    : "Décrivez l'image à générer...";
});

// Reference upload / drag & drop
const dropzone = $("ref-dropzone");
const fileInput = $("ref-file-input") as HTMLInputElement;
$("btn-pick-refs").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  void handleRefFiles(fileInput.files);
  fileInput.value = "";
});
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  void handleRefFiles(e.dataTransfer?.files || null);
});

$("btn-login").addEventListener("click", async () => {
  const btn = $("btn-login") as HTMLButtonElement;
  btn.disabled = true;
  try {
    const res = await app.callServerTool({ name: "flow_login", arguments: {} });
    const sc = res.structuredContent as { state?: FlowState; errorMessage?: string } | undefined;
    if (res.isError) showNotice(sc?.errorMessage || "Impossible d'ouvrir Chromium.", true);
    else showNotice("Fenêtre de connexion ouverte. Connectez-vous puis fermez-la.");
    if (sc?.state) render(sc.state);
  } finally {
    btn.disabled = false;
  }
});

$("btn-check-auth").addEventListener("click", async () => {
  const btn = $("btn-check-auth") as HTMLButtonElement;
  btn.disabled = true;
  showNotice("Vérification de la session Google Flow...");
  try {
    const res = await app.callServerTool({
      name: "flow_status",
      arguments: { refresh: true },
    });
    const sc = res.structuredContent as { state?: FlowState; errorMessage?: string } | undefined;
    if (res.isError) showNotice(sc?.errorMessage || "Échec de vérification.", true);
    else showNotice("Statut mis à jour.");
    if (sc?.state) render(sc.state);
  } finally {
    btn.disabled = false;
  }
});

$("btn-create-project").addEventListener("click", async () => {
  const btn = $("btn-create-project") as HTMLButtonElement;
  btn.disabled = true;
  try {
    const res = await app.callServerTool({
      name: "flow_create_project",
      arguments: {},
    });
    const sc = res.structuredContent as { state?: FlowState; errorMessage?: string } | undefined;
    if (res.isError) showNotice(sc?.errorMessage || "Erreur de création de projet.", true);
    else showNotice("Nouveau projet Flow créé et activé.");
    if (sc?.state) render(sc.state);
  } finally {
    btn.disabled = false;
  }
});

$("project-select").addEventListener("change", async (e) => {
  const val = (e.target as HTMLSelectElement).value;
  if (!val) return;
  await app.callServerTool({
    name: "flow_select_project",
    arguments: { projectIdOrUrl: val },
  });
  await refreshState();
});

$("settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const maxRaw = ($("set-max-credits") as HTMLInputElement).value.trim();
  const proxyRaw = ($("set-proxy") as HTMLInputElement).value.trim();
  const language = ($("set-language") as HTMLSelectElement).value;
  setLanguage(language, true);
  populateLanguageSelects();
  applyDomTranslations(document);
  const res = await app.callServerTool({
    name: "app_update_settings",
    arguments: {
      maxCredits: maxRaw === "" ? null : Number(maxRaw),
      proxyServer: proxyRaw === "" ? null : proxyRaw,
      language,
    },
  });
  const sc = res.structuredContent as { state?: FlowState } | undefined;
  if (sc?.state) render(sc.state);
  showNotice(t("toast.settingsSaved"));
});

$("gen-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("btn-generate") as HTMLButtonElement;
  const isBatch = ($("gen-batch") as HTMLInputElement).checked;
  const rawPrompt = ($("gen-prompt") as HTMLTextAreaElement).value;
  const model = ($("gen-model") as HTMLSelectElement).value;
  const aspectRatio = ($("gen-ratio") as HTMLSelectElement).value;
  const resolution = ($("gen-resolution") as HTMLSelectElement).value;
  const thinkingLevel = ($("gen-thinking") as HTMLSelectElement).value;
  const outputFormat = ($("gen-output-format") as HTMLSelectElement).value;
  const strictSettings = ($("gen-strict") as HTMLInputElement).checked;
  const shotType = ($("gen-shot-type") as HTMLSelectElement).value || undefined;
  const focalLength = ($("gen-focal") as HTMLSelectElement).value || undefined;
  const lightingPreset = ($("gen-lighting") as HTMLSelectElement).value || undefined;
  const count = Number(($("gen-count") as HTMLSelectElement).value);
  const referenceImagePaths = uploadedRefs.map((r) => r.path);

  btn.disabled = true;
  switchTab("gallery");
  showNotice(isBatch ? "Génération batch en cours..." : "Génération en cours sur Google Flow...");
  if (pollTimer === undefined) {
    pollTimer = window.setInterval(() => void refreshState(), 2000);
  }

  try {
    if (isBatch) {
      const prompts = rawPrompt
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 10);
      if (prompts.length === 0) {
        showNotice("Entrez au moins un prompt.", true);
        return;
      }
      const res = await app.callServerTool({
        name: "flow_batch_generate",
        arguments: {
          items: prompts.map((p) => ({
            prompt: p,
            count,
            referenceImagePaths: referenceImagePaths.length > 0 ? referenceImagePaths : undefined,
          })),
          model,
          aspectRatio,
          resolution,
          thinkingLevel,
          outputFormat,
          strictSettings,
        },
      });
      const sc = res.structuredContent as { state?: FlowState } | undefined;
      if (sc?.state) render(sc.state);
      showToast(res.isError ? "Batch terminé avec des erreurs." : "Batch terminé !", res.isError ? "error" : "success");
    } else {
      const res = await app.callServerTool({
        name: "flow_generate_image",
        arguments: {
          prompt: rawPrompt,
          model,
          aspectRatio,
          resolution,
          thinkingLevel,
          outputFormat,
          strictSettings,
          shotType,
          focalLength,
          lightingPreset,
          count,
          referenceImagePaths: referenceImagePaths.length > 0 ? referenceImagePaths : undefined,
        },
      });
      const sc = res.structuredContent as { state?: FlowState; job?: FlowJob } | undefined;
      if (sc?.state) render(sc.state);
      if (res.isError || sc?.job?.status === "failed") {
        showToast(sc?.job?.errorMessage || "Échec de la génération.", "error");
      } else {
        showToast("Image(s) générée(s) !", "success");
      }
    }
  } finally {
    btn.disabled = false;
    await refreshState();
  }
});

$("quota-plan-select").addEventListener("change", (ev) => {
  const val = (ev.target as HTMLSelectElement).value;
  if (val === "free" || val === "plus" || val === "pro" || val === "ultra") {
    selectedQuotaPlan = val;
    try {
      window.localStorage.setItem("gfi_quota_plan", val);
    } catch {}
    renderModelQuotas(currentModelQuotas);
  }
});

$("header-quota-btn").addEventListener("click", () => switchTab("settings"));
$("header-account-btn").addEventListener("click", () => switchTab("settings"));

$("btn-refresh-all-accounts").addEventListener("click", async () => {
  const btn = $("btn-refresh-all-accounts") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Vérification...";
  try {
    const res = await app.callServerTool({
      name: "flow_refresh_all_accounts",
      arguments: {},
    });
    if (res.isError) {
      showToast("Erreur lors de la vérification globale.", "error");
    } else {
      showToast("Tous les comptes ont été vérifiés.", "success");
      await refreshState();
    }
  } finally {
    btn.disabled = false;
    btn.textContent = "Vérifier tous les comptes";
  }
});

$("btn-switch-nb21").addEventListener("click", () => {
  ($("gen-model") as HTMLSelectElement).value = "Nano Banana 2.1";
  showToast("Modèle basculé sur Nano Banana 2.1", "info");
});

$("btn-view-toggle").addEventListener("click", () => {
  galleryGridMode = !galleryGridMode;
  try {
    window.localStorage.setItem("gfi_gallery_view", galleryGridMode ? "grid" : "list");
  } catch {}
  if (currentState) renderGallery(currentState);
});

$("gen-preset-select").addEventListener("change", (ev) => {
  const id = (ev.target as HTMLSelectElement).value;
  const p = currentState?.presets?.find((x) => x.id === id);
  if (!p) return;
  ($("gen-model") as HTMLSelectElement).value = p.model;
  ($("gen-ratio") as HTMLSelectElement).value = p.aspectRatio;
  ($("gen-resolution") as HTMLSelectElement).value = p.resolution;
  if (p.thinkingLevel) ($("gen-thinking") as HTMLSelectElement).value = p.thinkingLevel;
  if (p.styleSuffix) {
    const ta = $("gen-prompt") as HTMLTextAreaElement;
    if (!ta.value.includes(p.styleSuffix)) {
      ta.value = ta.value ? `${ta.value}, ${p.styleSuffix}` : p.styleSuffix;
    }
  }
  showToast(`Preset « ${p.name} » appliqué`, "success");
});

$("btn-toggle-grid").addEventListener("click", () => {
  $("region-grid-overlay").classList.toggle("hidden");
});

$("btn-reset-region").addEventListener("click", () => {
  selectedRegion = undefined;
  $("region-rect").classList.add("hidden");
  $("region-coords").textContent = "Zone : aucune";
});

$("btn-detect-objects").addEventListener("click", async () => {
  if (!regionSourcePath) return;
  const btn = $("btn-detect-objects") as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = "Analyse...";
  try {
    const res = await app.callServerTool({
      name: "flow_list_objects",
      arguments: { sourceImagePath: regionSourcePath },
    });
    const sc = res.structuredContent as
      | { objects?: Array<{ label: string; region: { x: number; y: number; width: number; height: number } }> }
      | undefined;
    const chips = $("region-objects-chips");
    chips.innerHTML = "";
    const objs = sc?.objects || [];
    if (objs.length === 0) {
      showToast("Aucun objet segmenté détecté.", "info");
      return;
    }
    for (const o of objs) {
      const c = document.createElement("button");
      c.type = "button";
      c.className = "chip chip-btn";
      c.textContent = o.label;
      c.onclick = () => applyNormalizedRegionToRect(o.region);
      chips.appendChild(c);
    }
    showToast(`${objs.length} objet(s) NB3 détecté(s)`, "success");
  } catch (err) {
    showToast(`Erreur détection : ${String(err)}`, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Objets NB3";
  }
});

$("btn-close-lightbox").addEventListener("click", () => $("lightbox-modal").classList.add("hidden"));
$("btn-lb-prev").addEventListener("click", () => {
  if (lightboxItems.length === 0) return;
  lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
  void renderLightbox();
});
$("btn-lb-next").addEventListener("click", () => {
  if (lightboxItems.length === 0) return;
  lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
  void renderLightbox();
});
$("btn-lb-copy").addEventListener("click", async () => {
  const item = lightboxItems[lightboxIndex];
  if (!item) return;
  try {
    await navigator.clipboard.writeText(item.path);
    showToast("Chemin copié !", "success");
  } catch {
    showToast(item.path, "info");
  }
});
$("btn-lb-open").addEventListener("click", () => {
  const item = lightboxItems[lightboxIndex];
  if (item) void openFileInPane(item.path);
});
$("btn-lb-region").addEventListener("click", () => {
  const item = lightboxItems[lightboxIndex];
  $("lightbox-modal").classList.add("hidden");
  if (item) void openRegionModal(item.path);
});

window.addEventListener("keydown", (ev) => {
  const target = ev.target as HTMLElement | null;
  const typing =
    target?.tagName === "INPUT" ||
    target?.tagName === "TEXTAREA" ||
    target?.tagName === "SELECT";

  if (ev.key === "Escape") {
    $("lightbox-modal").classList.add("hidden");
    $("region-modal").classList.add("hidden");
    $("compare-modal").classList.add("hidden");
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter" && $("tab-generate").classList.contains("active")) {
    ev.preventDefault();
    ($("gen-form") as HTMLFormElement).requestSubmit();
    return;
  }
  if (!$("lightbox-modal").classList.contains("hidden")) {
    if (ev.key === "ArrowLeft") $("btn-lb-prev").click();
    if (ev.key === "ArrowRight") $("btn-lb-next").click();
    return;
  }
  if (typing) return;
  if (ev.key === "1") switchTab("gallery");
  else if (ev.key === "2") switchTab("generate");
  else if (ev.key === "3") switchTab("presets");
  else if (ev.key === "4") switchTab("rules");
  else if (ev.key === "5") switchTab("settings");
  else if (ev.key === "6") switchTab("terms");
  else if (ev.key.toLowerCase() === "r") void refreshState();
});

$("btn-cancel-rule").addEventListener("click", () => {
  ($("rule-edit-id") as HTMLInputElement).value = "";
  ($("rule-form") as HTMLFormElement).reset();
  $("btn-cancel-rule").classList.add("hidden");
});

$("rules-search").addEventListener("input", () => {
  if (currentState) renderRules(currentState);
});

$("btn-export-rules").addEventListener("click", () => {
  const rules = currentState?.rules || [];
  const blob = new Blob([JSON.stringify(rules, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "google-flow-rules.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast(`${rules.length} règle(s) exportée(s)`, "success");
});

$("btn-import-rules").addEventListener("click", () => {
  ($("rules-import-input") as HTMLInputElement).click();
});

$("rules-import-input").addEventListener("change", async (ev) => {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text()) as Array<{
      name?: string;
      text?: string;
      scope?: "all" | "generate" | "edit";
      enabled?: boolean;
    }>;
    if (!Array.isArray(raw)) throw new Error("Format JSON invalide (tableau attendu).");
    let imported = 0;
    for (const r of raw) {
      if (!r?.name || !r?.text) continue;
      await app.callServerTool({
        name: "flow_save_rule",
        arguments: {
          name: String(r.name),
          text: String(r.text),
          scope: r.scope === "generate" || r.scope === "edit" ? r.scope : "all",
          enabled: r.enabled !== false,
        },
      });
      imported += 1;
    }
    showToast(`${imported} règle(s) importée(s)`, "success");
    await refreshState();
  } catch (err) {
    showToast(`Erreur import : ${String(err)}`, "error");
  } finally {
    input.value = "";
  }
});

$("rule-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const id = ($("rule-edit-id") as HTMLInputElement).value.trim() || undefined;
  const name = ($("rule-name") as HTMLInputElement).value.trim();
  const text = ($("rule-text") as HTMLTextAreaElement).value.trim();
  const scope = ($("rule-scope") as HTMLSelectElement).value as "all" | "generate" | "edit";
  if (!name || !text) return;
  const res = await app.callServerTool({
    name: "flow_save_rule",
    arguments: { id, name, text, scope, enabled: true },
  });
  if (res.isError) {
    showToast("Erreur lors de l'enregistrement de la règle.", "error");
    return;
  }
  ($("rule-edit-id") as HTMLInputElement).value = "";
  ($("rule-form") as HTMLFormElement).reset();
  $("btn-cancel-rule").classList.add("hidden");
  showToast(`Règle « ${name} » enregistrée !`, "success");
  await refreshState();
});

$("add-account-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const input = $("new-account-label") as HTMLInputElement;
  const label = input.value.trim() || undefined;
  showToast("Création du profil isolé et ouverture de Chrome...", "info");
  const res = await app.callServerTool({
    name: "flow_add_account",
    arguments: { label, openLogin: true },
  });
  if (res.isError) {
    showToast("Erreur lors de l'ajout du compte.", "error");
  } else {
    input.value = "";
    showToast("Nouveau compte créé ! Connectez-vous dans la fenêtre Chrome.", "success");
    await refreshState();
  }
});

// --- Terms & Report tab ---
const SUPPORT_EMAIL = "fazerdinotheck@outlook.fr";

function buildSupportReport(): { subject: string; body: string; mailtoUrl: string } {
  const type = ($("report-type") as HTMLSelectElement).value || "Bug / Erreur";
  const message = ($("report-message") as HTMLTextAreaElement).value.trim();
  const includeDiag = ($("report-include-diag") as HTMLInputElement).checked;
  const subject = `[Google Flow MCP v2.6.0] ${type}`;
  const lines = [
    "Bonjour,",
    "",
    `Type de rapport : ${type}`,
    "",
    message || "(Décrivez votre problème ou suggestion ici)",
  ];
  if (includeDiag) {
    const nb3 = currentModelQuotas?.models?.find((m) => m.model === "Nano Banana 3");
    lines.push(
      "",
      "--- Diagnostic (sans e-mail ni secret) ---",
      "Version : 2.6.0",
      `Statut session : ${currentState?.account?.status ?? "inconnu"}`,
      `Nombre de comptes : ${currentState?.accounts?.length ?? 1}`,
      `Nombre de tâches en mémoire : ${currentState?.jobs?.length ?? 0}`,
      `Règles actives : ${(currentState?.rules || []).filter((r) => r.enabled).length}`,
      `Statut NB3 : ${nb3?.status ?? "inconnu"} (${nb3?.imagesToday ?? 0} img aujourd'hui)`
    );
  }
  const body = lines.join("\n");
  const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailtoUrl };
}

$("btn-copy-support-email").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(SUPPORT_EMAIL);
    showToast(t("toast.emailCopied", { email: SUPPORT_EMAIL }), "success");
  } catch {
    showToast(SUPPORT_EMAIL, "info");
  }
});

$("btn-copy-report").addEventListener("click", async () => {
  const { subject, body } = buildSupportReport();
  const fullText = `À : ${SUPPORT_EMAIL}\nObjet : ${subject}\n\n${body}`;
  try {
    await navigator.clipboard.writeText(fullText);
    showToast(t("toast.reportCopied"), "success");
  } catch {
    showToast(t("toast.copyFail"), "error");
  }
});

$("report-form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const message = ($("report-message") as HTMLTextAreaElement).value.trim();
  if (!message) {
    showToast(t("toast.reportEmpty"), "error");
    return;
  }
  const { mailtoUrl } = buildSupportReport();
  const link = $("link-support-mailto") as HTMLAnchorElement;
  link.href = mailtoUrl;
  window.open(mailtoUrl, "_blank", "noopener,noreferrer");
  showToast(t("toast.reportOpening"), "success");
});

$("header-lang-select").addEventListener("change", (ev) => {
  const code = (ev.target as HTMLSelectElement).value;
  void applyLanguageChange(code, true);
});

$("set-language").addEventListener("change", (ev) => {
  const code = (ev.target as HTMLSelectElement).value;
  void applyLanguageChange(code, true);
});

// Initialize language BEFORE connecting
setLanguage(detectInitialLanguage(), false);
populateLanguageSelects();
applyDomTranslations(document);

// Connect to host (MCP App iframe or standalone local Web Studio)
const isStandaloneWeb = window.parent === window;
if (isStandaloneWeb) {
  (app as unknown as {
    callServerTool: (req: { name: string; arguments?: Record<string, unknown> }) => Promise<unknown>;
    getHostCapabilities: () => Record<string, unknown>;
  }).callServerTool = async ({ name, arguments: args }) => {
    const resp = await fetch("/api/tool", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, arguments: args || {} }),
    });
    return resp.json();
  };
  (app as unknown as { getHostCapabilities: () => Record<string, unknown> }).getHostCapabilities = () => ({});
  await refreshState();
} else {
  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (!currentState) {
    await refreshState();
  }
}
