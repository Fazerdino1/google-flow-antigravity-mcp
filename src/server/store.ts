import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  DEFAULT_SETTINGS,
  FlowError,
  IMAGE_MODELS,
  type AccountInfo,
  type AspectRatio,
  type CreditStats,
  type EditAction,
  type EditRegion,
  type FlowJob,
  type FlowPreset,
  type FlowProject,
  type FlowRule,
  type FlowSettings,
  type ImageResolution,
  type JobStatus,
  type ModelQuotaInfo,
  type ModelQuotaReport,
  type ModelQuotaState,
  type OutputFormat,
  type PersistedState,
  type RuleScope,
  type StoredAccount,
  type ThinkingLevel,
  sanitizeErrorMessage,
} from "./types.js";

const MAX_JOBS = 200;

function defaultDataDir(): string {
  return path.join(
    os.homedir(),
    ".gemini",
    "antigravity",
    "plugin_data",
    "google-flow-antigravity-mcp"
  );
}

export function isGenericProjectName(name: string | undefined): boolean {
  if (!name) return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  return /^Projet\s+[0-9a-f]{8}$/i.test(trimmed) || /^Untitled/i.test(trimmed);
}

export function slugifyPrompt(prompt: string, maxLen = 40): string {
  const slug = String(prompt || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
  return slug || "image";
}

export function buildReadableImageFilename(
  prompt: string,
  index: number,
  ext: string,
  date = new Date()
): string {
  const day = date.toISOString().slice(0, 10);
  const slug = slugifyPrompt(prompt, 36);
  const cleanExt = ext.startsWith(".") ? ext : `.${ext}`;
  return `${day}_${slug}_${index}${cleanExt}`;
}

export function getImageDimensions(
  buffer: Buffer
): { width: number; height: number } | undefined {
  if (!buffer || buffer.length < 24) return undefined;

  // PNG: signature + IHDR
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (width > 0 && height > 0) return { width, height };
    return undefined;
  }

  // GIF
  if (buffer.subarray(0, 3).toString("ascii") === "GIF") {
    const width = buffer.readUInt16LE(6);
    const height = buffer.readUInt16LE(8);
    if (width > 0 && height > 0) return { width, height };
    return undefined;
  }

  // WebP (VP8, VP8L, VP8X)
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    const chunk = buffer.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X" && buffer.length >= 30) {
      const width = 1 + buffer.readUIntLE(24, 3);
      const height = 1 + buffer.readUIntLE(27, 3);
      return { width, height };
    }
    if (chunk === "VP8L" && buffer.length >= 25) {
      const b0 = buffer[21];
      const b1 = buffer[22];
      const b2 = buffer[23];
      const b3 = buffer[24];
      const width = 1 + (((b1 & 0x3f) << 8) | b0);
      const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      return { width, height };
    }
    if (chunk === "VP8 " && buffer.length >= 30) {
      const width = buffer.readUInt16LE(26) & 0x3fff;
      const height = buffer.readUInt16LE(28) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    }
    return undefined;
  }

  // JPEG: scan SOF markers
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1];
      offset += 2;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (marker === 0xda) break; // Start of scan
      if (offset + 2 > buffer.length) break;
      const segLen = buffer.readUInt16BE(offset);
      if (segLen < 2 || offset + segLen > buffer.length) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        const height = buffer.readUInt16BE(offset + 3);
        const width = buffer.readUInt16BE(offset + 5);
        if (width > 0 && height > 0) return { width, height };
      }
      offset += segLen;
    }
  }

  return undefined;
}

export function createBuiltinStarterPresets(now = new Date().toISOString()): FlowPreset[] {
  return [
    {
      id: "arcane_spiderverse",
      name: "Peinture 3D Stylisée / Comics",
      description: "Animation 3D picturale avec coups de pinceau visibles, néons et trame demi-teinte.",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      thinkingLevel: "high",
      count: 1,
      styleSuffix:
        "stylized 3D animated feature film frame with visible hand-painted oil brushwork on sculpted surfaces, subtle halftone dot texture in shadows, slight chromatic aberration on highlights, expressive sculpted edge rim highlights, dramatic volumetric rim lighting, rich warm-cool color contrast",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "photoreal_cinema",
      name: "Cinéma Photoréaliste",
      description: "Plan cinéma 35mm photoréaliste avec éclairage naturel et profondeur de champ.",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      thinkingLevel: "high",
      count: 1,
      styleSuffix:
        "ultra-realistic 35mm anamorphic feature film still, natural skin and material textures, subtle film grain, authentic lens bokeh, balanced cinematic color grading",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "anime_feature",
      name: "Anime Film",
      description: "Qualité long-métrage d'animation japonais avec lumière atmosphérique.",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      thinkingLevel: "medium",
      count: 1,
      styleSuffix:
        "theatrical Japanese anime feature film frame, crisp cel-shaded characters, lush painted sky and environmental lighting, atmospheric particles, expressive cinematography",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "game_keyart",
      name: "Key Art Jeu Vidéo",
      description: "Illustration promotionnelle dynamique style AAA.",
      model: "Nano Banana 3",
      aspectRatio: "16:9",
      resolution: "2k",
      thinkingLevel: "high",
      count: 1,
      styleSuffix:
        "AAA video game key art illustration, dynamic hero composition, dramatic rim lighting, crisp stylized textures, vivid focal contrast, uncluttered silhouette readability",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "product_studio",
      name: "Studio Produit",
      description: "Photographie e-commerce haut de gamme propre et minimaliste.",
      model: "Nano Banana 3",
      aspectRatio: "1:1",
      resolution: "2k",
      thinkingLevel: "medium",
      count: 1,
      styleSuffix:
        "luxury commercial product photography, soft diffused studio lighting, crisp surface reflections, clean minimal seamless backdrop, sharp focus, zero clutter",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "ui_icon_flat",
      name: "Icône Flat / UI",
      description: "Icône ou illustration vectorielle épurée pour interfaces.",
      model: "Nano Banana 3",
      aspectRatio: "1:1",
      resolution: "1k",
      thinkingLevel: "medium",
      count: 1,
      styleSuffix:
        "clean modern flat vector app icon illustration, bold geometric shapes, crisp smooth edges, balanced minimal palette, centered composition, solid neutral background",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function createBuiltinStarterRules(): FlowRule[] {
  const now = new Date().toISOString();
  return [
    {
      id: "rule_no_implicit_refs",
      name: "Zéro référence implicite",
      text: "Describe every subject, proportion, silhouette, color (hex), material, and lighting detail explicitly in visual terms. Never rely on unexpanded game/movie/artist names.",
      enabled: true,
      scope: "generate",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "rule_physical_grounding",
      name: "Cohérence physique & gravité",
      text: "Ensure physically grounded contacts, accurate contact shadows, consistent light direction, realistic reflections, and zero unintended floating objects.",
      enabled: true,
      scope: "all",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createDefaultState(): PersistedState {
  return {
    version: 1,
    account: {
      status: "unknown",
      message: "Non vérifié. Utilisez flow_status ou flow_login.",
    },
    projects: [],
    jobs: [],
    presets: createBuiltinStarterPresets(),
    rules: createBuiltinStarterRules(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export class FlowStore {
  readonly dataDir: string;
  readonly outputsDir: string;
  readonly uploadsDir: string;
  readonly statePath: string;
  private state: PersistedState;
  private sessionCreditsUsed = 0;

  constructor(dataDir?: string) {
    this.dataDir = path.resolve(dataDir || defaultDataDir());
    this.outputsDir = path.join(this.dataDir, "outputs");
    this.uploadsDir = path.join(this.dataDir, "uploads");
    this.statePath = path.join(this.dataDir, "state.json");
    fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.outputsDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.uploadsDir, { recursive: true, mode: 0o700 });
    this.state = this.load();
    this.ensureDirs();
  }

  get profileDir(): string {
    const active = this.getActiveStoredAccount();
    return path.resolve(this.dataDir, active.profileDirName);
  }

  private getActiveStoredAccount(): StoredAccount {
    if (!Array.isArray(this.state?.accounts) || this.state.accounts.length === 0) {
      return {
        id: "default",
        label: this.state?.account?.email || "Compte principal",
        profileDirName: "chrome-profile",
        createdAt: new Date().toISOString(),
        ...(this.state?.account ?? { status: "unknown" }),
      };
    }
    const found = this.state.accounts.find((a) => a.id === this.state.activeAccountId);
    return found ?? this.state.accounts[0];
  }

  private ensureDirs(): void {
    fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.outputsDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.uploadsDir, { recursive: true, mode: 0o700 });
    if (this.state) {
      fs.mkdirSync(this.profileDir, { recursive: true, mode: 0o700 });
    } else {
      fs.mkdirSync(path.join(this.dataDir, "chrome-profile"), { recursive: true, mode: 0o700 });
    }
  }

  private load(): PersistedState {
    try {
      const raw = fs.readFileSync(this.statePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const base = createDefaultState();
      const existingPresets = Array.isArray(parsed.presets) ? parsed.presets : [];
      const existingIds = new Set(existingPresets.map((p) => p.id));
      const seededPresets = [
        ...existingPresets,
        ...createBuiltinStarterPresets().filter((p) => !existingIds.has(p.id)),
      ];
      const mergedAccount: AccountInfo = {
        ...base.account,
        ...(parsed.account ?? {}),
        loginWindowOpen: false,
      };
      const rawAccounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
      const rawProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
      const rawActiveProjectId =
        typeof parsed.activeProjectId === "string"
          ? parsed.activeProjectId
          : undefined;
      const accounts: StoredAccount[] =
        rawAccounts.length > 0
          ? rawAccounts.map((a, idx) => ({
              ...a,
              loginWindowOpen: false,
              projects: Array.isArray(a.projects)
                ? a.projects
                : idx === 0 && a.id === "default"
                  ? rawProjects
                  : [],
              activeProjectId:
                typeof a.activeProjectId === "string"
                  ? a.activeProjectId
                  : idx === 0 && a.id === "default"
                    ? rawActiveProjectId
                    : undefined,
            }))
          : [
              {
                id: "default",
                label: mergedAccount.email || "Compte principal",
                profileDirName: "chrome-profile",
                activeProjectId: rawActiveProjectId,
                projects: rawProjects,
                createdAt: new Date().toISOString(),
                ...mergedAccount,
              },
            ];
      const activeAccountId =
        typeof parsed.activeAccountId === "string" &&
        accounts.some((a) => a.id === parsed.activeAccountId)
          ? parsed.activeAccountId
          : accounts[0].id;
      const activeStored = accounts.find((a) => a.id === activeAccountId) ?? accounts[0];
      return {
        version: 1,
        account: {
          status: activeStored.status,
          email: activeStored.email,
          credits: activeStored.credits,
          message: activeStored.message,
          lastCheckedAt: activeStored.lastCheckedAt,
          loginWindowOpen: false,
        },
        activeAccountId,
        accounts,
        activeProjectId: activeStored.activeProjectId,
        projects: Array.isArray(activeStored.projects) ? activeStored.projects : [],
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
        presets: seededPresets,
        rules:
          Array.isArray(parsed.rules) && parsed.rules.length > 0
            ? parsed.rules
            : createBuiltinStarterRules(),
        settings: {
          ...base.settings,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return createDefaultState();
    }
  }

  private save(): void {
    this.ensureDirs();
    const tmpPath = `${this.statePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
    fs.renameSync(tmpPath, this.statePath);
  }

  getState(): PersistedState {
    return structuredClone(this.state);
  }

  updateAccount(patch: Partial<AccountInfo>): AccountInfo {
    const lastCheckedAt = patch.lastCheckedAt ?? new Date().toISOString();
    this.state.account = {
      ...this.state.account,
      ...patch,
      lastCheckedAt,
    };
    if (!Array.isArray(this.state.accounts) || this.state.accounts.length === 0) {
      this.state.accounts = [
        {
          id: "default",
          label: this.state.account.email || "Compte principal",
          profileDirName: "chrome-profile",
          createdAt: new Date().toISOString(),
          ...this.state.account,
        },
      ];
      this.state.activeAccountId = "default";
    } else {
      const idx = this.state.accounts.findIndex((a) => a.id === this.state.activeAccountId);
      const targetIdx = idx >= 0 ? idx : 0;
      const cur = this.state.accounts[targetIdx];
      this.state.accounts[targetIdx] = {
        ...cur,
        ...patch,
        lastCheckedAt,
        label:
          cur.label === "Compte principal" && patch.email
            ? patch.email
            : cur.label,
      };
      this.state.activeAccountId = this.state.accounts[targetIdx].id;
    }
    this.save();
    return structuredClone(this.state.account);
  }

  listAccounts(): { activeAccountId: string; accounts: StoredAccount[] } {
    if (!Array.isArray(this.state.accounts) || this.state.accounts.length === 0) {
      const active = this.getActiveStoredAccount();
      return { activeAccountId: active.id, accounts: [structuredClone(active)] };
    }
    return {
      activeAccountId: this.state.activeAccountId || this.state.accounts[0].id,
      accounts: structuredClone(this.state.accounts),
    };
  }

  private syncActiveAccountProjects(): void {
    if (!Array.isArray(this.state.accounts) || this.state.accounts.length === 0) return;
    const idx = this.state.accounts.findIndex((a) => a.id === this.state.activeAccountId);
    const targetIdx = idx >= 0 ? idx : 0;
    this.state.accounts[targetIdx] = {
      ...this.state.accounts[targetIdx],
      activeProjectId: this.state.activeProjectId,
      projects: structuredClone(this.state.projects),
    };
  }

  addAccount(label?: string): StoredAccount {
    if (!Array.isArray(this.state.accounts) || this.state.accounts.length === 0) {
      this.state.accounts = [this.getActiveStoredAccount()];
      this.state.activeAccountId = this.state.accounts[0].id;
    } else {
      this.syncActiveAccountProjects();
    }
    const id = `acc_${crypto.randomBytes(4).toString("hex")}`;
    const cleanLabel = String(label || "").trim() || `Compte ${this.state.accounts.length + 1}`;
    const profileDirName = path.join("profiles", id, "chrome-profile");
    fs.mkdirSync(path.resolve(this.dataDir, profileDirName), { recursive: true, mode: 0o700 });
    const account: StoredAccount = {
      id,
      label: cleanLabel,
      profileDirName,
      activeProjectId: undefined,
      projects: [],
      status: "logged_out",
      message: "Non connecté. Lancez la connexion manuelle pour ce compte.",
      createdAt: new Date().toISOString(),
      loginWindowOpen: false,
    };
    this.state.accounts.push(account);
    this.state.activeAccountId = id;
    this.state.activeProjectId = undefined;
    this.state.projects = [];
    this.state.account = {
      status: account.status,
      message: account.message,
      loginWindowOpen: false,
    };
    this.save();
    return structuredClone(account);
  }

  switchAccount(accountId: string): StoredAccount {
    this.syncActiveAccountProjects();
    const { accounts } = this.listAccounts();
    const target = accounts.find(
      (a) =>
        a.id === accountId ||
        (a.email && a.email.toLowerCase() === accountId.trim().toLowerCase()) ||
        a.label.toLowerCase() === accountId.trim().toLowerCase()
    );
    if (!target) {
      throw new FlowError("INVALID_INPUT", `Compte introuvable : ${accountId}`);
    }
    this.state.activeAccountId = target.id;
    this.state.activeProjectId = target.activeProjectId;
    this.state.projects = Array.isArray(target.projects)
      ? structuredClone(target.projects)
      : [];
    this.state.account = {
      status: target.status,
      email: target.email,
      credits: target.credits,
      message: target.message,
      lastCheckedAt: target.lastCheckedAt,
      loginWindowOpen: false,
    };
    fs.mkdirSync(this.profileDir, { recursive: true, mode: 0o700 });
    this.save();
    return structuredClone(target);
  }

  removeAccount(accountId: string): boolean {
    const { accounts, activeAccountId } = this.listAccounts();
    if (accounts.length <= 1) {
      throw new FlowError("INVALID_INPUT", "Impossible de supprimer le dernier compte restant.");
    }
    const idx = accounts.findIndex((a) => a.id === accountId);
    if (idx < 0) return false;
    const removed = accounts[idx];
    if (removed.id === "default") {
      throw new FlowError("INVALID_INPUT", "Le compte principal (default) ne peut pas être supprimé.");
    }
    const next = accounts.filter((a) => a.id !== removed.id);
    this.state.accounts = next;
    if (activeAccountId === removed.id) {
      const fallback = next[0];
      this.state.activeAccountId = fallback.id;
      this.state.activeProjectId = fallback.activeProjectId;
      this.state.projects = Array.isArray(fallback.projects)
        ? structuredClone(fallback.projects)
        : [];
      this.state.account = {
        status: fallback.status,
        email: fallback.email,
        credits: fallback.credits,
        message: fallback.message,
        lastCheckedAt: fallback.lastCheckedAt,
        loginWindowOpen: false,
      };
    }
    // Remove only isolated non-default profile dir safely inside dataDir/profiles
    const resolvedProfile = path.resolve(this.dataDir, removed.profileDirName);
    const profilesRoot = path.resolve(this.dataDir, "profiles");
    if (resolvedProfile.startsWith(profilesRoot + path.sep)) {
      const accRoot = path.dirname(resolvedProfile);
      fs.rmSync(accRoot, { recursive: true, force: true });
    }
    this.save();
    return true;
  }

  updateSettings(patch: Partial<FlowSettings>): FlowSettings {
    const next: FlowSettings = {
      ...this.state.settings,
      ...patch,
    };
    if (patch.maxCredits === undefined && "maxCredits" in patch) {
      delete next.maxCredits;
    }
    if (patch.proxyServer === undefined && "proxyServer" in patch) {
      delete next.proxyServer;
    }
    this.state.settings = next;
    this.save();
    return structuredClone(this.state.settings);
  }

  upsertProjects(projects: FlowProject[]): FlowProject[] {
    const map = new Map<string, FlowProject>();
    for (const p of this.state.projects) {
      map.set(p.id, p);
    }
    for (const p of projects) {
      if (!p.id) continue;
      const existing = map.get(p.id);
      const keepExistingName =
        existing &&
        !isGenericProjectName(existing.name) &&
        isGenericProjectName(p.name);
      map.set(p.id, {
        ...existing,
        ...p,
        name: keepExistingName ? existing.name : p.name || existing?.name || `Projet ${p.id.slice(0, 8)}`,
        updatedAt: p.updatedAt || new Date().toISOString(),
      });
    }
    this.state.projects = [...map.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    if (!this.state.activeProjectId && this.state.projects.length > 0) {
      this.state.activeProjectId = this.state.projects[0].id;
    }
    this.syncActiveAccountProjects();
    this.save();
    return structuredClone(this.state.projects);
  }

  setActiveProject(projectId: string | undefined): FlowProject | undefined {
    if (!projectId) {
      this.state.activeProjectId = undefined;
      this.syncActiveAccountProjects();
      this.save();
      return undefined;
    }
    const found = this.state.projects.find((p) => p.id === projectId);
    this.state.activeProjectId = projectId;
    this.syncActiveAccountProjects();
    this.save();
    return found ? structuredClone(found) : undefined;
  }

  renameProject(projectId: string, newName: string): FlowProject {
    const cleanName = String(newName || "").trim();
    if (!cleanName) {
      throw new FlowError("INVALID_INPUT", "Le nom du projet ne peut pas être vide.");
    }
    const existing = this.state.projects.find((p) => p.id === projectId);
    if (!existing) {
      const created: FlowProject = {
        id: projectId,
        name: cleanName,
        url: `https://flow.google.com/project/${projectId}`,
        updatedAt: new Date().toISOString(),
      };
      this.state.projects.unshift(created);
      this.syncActiveAccountProjects();
      this.save();
      return structuredClone(created);
    }
    existing.name = cleanName;
    existing.updatedAt = new Date().toISOString();
    this.syncActiveAccountProjects();
    this.save();
    return structuredClone(existing);
  }

  recordSessionCredits(used: number): void {
    if (Number.isFinite(used) && used > 0) {
      this.sessionCreditsUsed += used;
    }
  }

  getCreditStats(): CreditStats {
    let totalCreditsUsed = 0;
    let totalImagesGenerated = 0;
    for (const job of this.state.jobs) {
      if (job.status === "completed") {
        totalImagesGenerated += job.outputPaths.length;
      }
      if (typeof job.creditsUsed === "number" && job.creditsUsed > 0) {
        totalCreditsUsed += job.creditsUsed;
      }
    }
    const averageCreditsPerImage =
      totalImagesGenerated > 0 && totalCreditsUsed > 0
        ? Math.round((totalCreditsUsed / totalImagesGenerated) * 100) / 100
        : undefined;
    return {
      currentCredits: this.state.account.credits,
      sessionCreditsUsed: this.sessionCreditsUsed,
      totalCreditsUsed,
      totalImagesGenerated,
      averageCreditsPerImage,
    };
  }

  getModelQuotas(options?: { windowHours?: number; accountId?: string }): ModelQuotaReport {
    const windowHours = Math.min(168, Math.max(1, Math.floor(options?.windowHours ?? 24)));
    const activeAccId = options?.accountId || this.state.activeAccountId || "default";
    const now = new Date();
    const nowMs = now.getTime();
    const windowCutoffMs = nowMs - windowHours * 3600 * 1000;
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const quotaErrorRe =
      /PER_MODEL_DAILY_QUOTA_REACHED|DAILY_QUOTA_REACHED|QUOTA_REACHED|quota\s+quotidien|daily\s+quota/i;

    const modelResMap = new Map<string, readonly string[]>();
    for (const m of IMAGE_MODELS) {
      modelResMap.set(m.id, [...m.resolutions]);
    }
    for (const job of this.state.jobs) {
      const mName = String(job.model || "").trim();
      if (mName && !modelResMap.has(mName)) {
        modelResMap.set(mName, ["1k", "2k"]);
      }
    }

    const models: ModelQuotaInfo[] = [];
    for (const [model, resolutions] of modelResMap.entries()) {
      let jobsToday = 0;
      let imagesToday = 0;
      let creditsToday = 0;
      let jobsLast24h = 0;
      let imagesLast24h = 0;
      let totalJobs = 0;
      let totalImages = 0;
      let totalCreditsUsed = 0;
      let lastSuccessMs: number | undefined;
      let lastSuccessAt: string | undefined;
      let lastQuotaHitMs: number | undefined;
      let lastQuotaHitAt: string | undefined;
      let lastErrorMessage: string | undefined;

      for (const job of this.state.jobs) {
        const jobAccId = job.accountId || "default";
        if (jobAccId !== activeAccId) continue;
        if ((job.model || "").trim().toLowerCase() !== model.toLowerCase()) continue;
        totalJobs += 1;
        const jobMs = Date.parse(job.createdAt || job.updatedAt || "");
        const credits = typeof job.creditsUsed === "number" && job.creditsUsed > 0 ? job.creditsUsed : 0;
        const imgCount = job.status === "completed" ? job.outputPaths.length : 0;

        totalImages += imgCount;
        totalCreditsUsed += credits;

        if (Number.isFinite(jobMs)) {
          if (jobMs >= todayStart) {
            jobsToday += 1;
            imagesToday += imgCount;
            creditsToday += credits;
          }
          if (jobMs >= windowCutoffMs) {
            jobsLast24h += 1;
            imagesLast24h += imgCount;
          }
          if (job.status === "completed" && (lastSuccessMs === undefined || jobMs > lastSuccessMs)) {
            lastSuccessMs = jobMs;
            lastSuccessAt = new Date(jobMs).toISOString();
          }
          if (
            job.status === "failed" &&
            quotaErrorRe.test(String(job.errorMessage || "")) &&
            (lastQuotaHitMs === undefined || jobMs > lastQuotaHitMs)
          ) {
            lastQuotaHitMs = jobMs;
            lastQuotaHitAt = new Date(jobMs).toISOString();
            lastErrorMessage = sanitizeErrorMessage(job.errorMessage);
          }
        }
      }

      let status: ModelQuotaState = "unknown";
      let quotaHitAt: string | undefined;
      let estimatedResetAt: string | undefined;
      let activeErrorMessage: string | undefined;

      const quotaHitActive =
        lastQuotaHitMs !== undefined &&
        lastQuotaHitMs >= windowCutoffMs &&
        (lastSuccessMs === undefined || lastSuccessMs <= lastQuotaHitMs);

      if (quotaHitActive && lastQuotaHitMs !== undefined) {
        status = "quota_reached";
        quotaHitAt = lastQuotaHitAt;
        estimatedResetAt = new Date(lastQuotaHitMs + 24 * 3600 * 1000).toISOString();
        activeErrorMessage = lastErrorMessage;
      } else if (lastSuccessMs !== undefined && lastSuccessMs >= windowCutoffMs) {
        status = "available";
      }

      const knownModel = IMAGE_MODELS.find(
        (m) => m.id.toLowerCase() === model.toLowerCase()
      );
      models.push({
        model,
        resolutions,
        status,
        jobsToday,
        imagesToday,
        creditsToday,
        jobsLast24h,
        imagesLast24h,
        totalJobs,
        totalImages,
        totalCreditsUsed,
        estimatedLimits: knownModel?.estimatedLimits,
        lastSuccessAt,
        quotaHitAt,
        estimatedResetAt,
        lastErrorMessage: activeErrorMessage,
      });
    }

    return {
      currentCredits: this.state.account.credits,
      checkedAt: now.toISOString(),
      windowHours,
      note: "Google Flow n'expose pas le plafond numérique quotidien exact par modèle. Le statut combine les erreurs de quota réelles interceptées et l'historique local de vos générations.",
      models,
    };
  }

  listPresets(): FlowPreset[] {
    return structuredClone(this.state.presets);
  }

  savePreset(input: {
    id?: string;
    name: string;
    description?: string;
    model?: string;
    aspectRatio?: AspectRatio;
    resolution?: ImageResolution;
    thinkingLevel?: ThinkingLevel;
    count?: number;
    styleSuffix?: string;
  }): FlowPreset {
    const cleanName = String(input.name || "").trim();
    if (!cleanName) {
      throw new FlowError("INVALID_INPUT", "Le nom du preset est requis.");
    }
    const now = new Date().toISOString();
    const existing = input.id
      ? this.state.presets.find((p) => p.id === input.id)
      : this.state.presets.find(
          (p) => p.name.toLowerCase() === cleanName.toLowerCase()
        );
    if (existing) {
      existing.name = cleanName;
      if (input.description !== undefined) existing.description = input.description;
      if (input.model) existing.model = input.model;
      if (input.aspectRatio) existing.aspectRatio = input.aspectRatio;
      if (input.resolution) existing.resolution = input.resolution;
      if (input.thinkingLevel) existing.thinkingLevel = input.thinkingLevel;
      if (input.count !== undefined) existing.count = input.count;
      if (input.styleSuffix !== undefined) existing.styleSuffix = input.styleSuffix;
      existing.updatedAt = now;
      this.save();
      return structuredClone(existing);
    }
    const preset: FlowPreset = {
      id: input.id || `preset_${crypto.randomBytes(4).toString("hex")}`,
      name: cleanName,
      description: input.description,
      model: input.model || this.state.settings.defaultModel,
      aspectRatio: input.aspectRatio || this.state.settings.defaultAspectRatio,
      resolution: input.resolution || this.state.settings.defaultResolution,
      thinkingLevel: input.thinkingLevel || this.state.settings.defaultThinkingLevel || "medium",
      count: input.count ?? 1,
      styleSuffix: input.styleSuffix,
      createdAt: now,
      updatedAt: now,
    };
    this.state.presets.push(preset);
    this.save();
    return structuredClone(preset);
  }

  deletePreset(idOrName: string): boolean {
    const needle = String(idOrName || "").trim().toLowerCase();
    const before = this.state.presets.length;
    this.state.presets = this.state.presets.filter(
      (p) => p.id.toLowerCase() !== needle && p.name.toLowerCase() !== needle
    );
    if (this.state.presets.length === before) return false;
    this.save();
    return true;
  }

  listRules(): FlowRule[] {
    if (!Array.isArray(this.state.rules)) {
      this.state.rules = createBuiltinStarterRules();
    }
    return structuredClone(this.state.rules);
  }

  saveRule(input: {
    id?: string;
    name: string;
    text: string;
    enabled?: boolean;
    scope?: RuleScope;
  }): FlowRule {
    const cleanName = String(input.name || "").trim();
    const cleanText = String(input.text || "").trim();
    if (!cleanName || !cleanText) {
      throw new FlowError("INVALID_INPUT", "Le nom et la consigne de la règle sont requis.");
    }
    if (!Array.isArray(this.state.rules)) {
      this.state.rules = createBuiltinStarterRules();
    }
    const now = new Date().toISOString();
    const scope: RuleScope =
      input.scope === "generate" || input.scope === "edit" ? input.scope : "all";
    const existing = input.id
      ? this.state.rules.find((r) => r.id === input.id)
      : this.state.rules.find(
          (r) => r.name.toLowerCase() === cleanName.toLowerCase()
        );
    if (existing) {
      existing.name = cleanName;
      existing.text = cleanText;
      existing.scope = scope;
      if (input.enabled !== undefined) existing.enabled = input.enabled;
      existing.updatedAt = now;
      this.save();
      return structuredClone(existing);
    }
    const rule: FlowRule = {
      id: input.id || `rule_${crypto.randomBytes(4).toString("hex")}`,
      name: cleanName,
      text: cleanText,
      enabled: input.enabled ?? true,
      scope,
      createdAt: now,
      updatedAt: now,
    };
    this.state.rules.push(rule);
    this.save();
    return structuredClone(rule);
  }

  toggleRule(id: string, enabled: boolean): FlowRule | undefined {
    if (!Array.isArray(this.state.rules)) return undefined;
    const rule = this.state.rules.find((r) => r.id === id);
    if (!rule) return undefined;
    rule.enabled = enabled;
    rule.updatedAt = new Date().toISOString();
    this.save();
    return structuredClone(rule);
  }

  deleteRule(idOrName: string): boolean {
    if (!Array.isArray(this.state.rules)) return false;
    const needle = String(idOrName || "").trim().toLowerCase();
    const before = this.state.rules.length;
    this.state.rules = this.state.rules.filter(
      (r) => r.id.toLowerCase() !== needle && r.name.toLowerCase() !== needle
    );
    if (this.state.rules.length === before) return false;
    this.save();
    return true;
  }

  getActiveRulesText(scope: "generate" | "edit"): string[] {
    return this.listRules()
      .filter((r) => r.enabled && (r.scope === "all" || r.scope === scope))
      .map((r) => r.text.trim())
      .filter(Boolean);
  }

  resolvePreset(idOrName: string): FlowPreset | undefined {
    const needle = String(idOrName || "").trim().toLowerCase();
    const found = this.state.presets.find(
      (p) => p.id.toLowerCase() === needle || p.name.toLowerCase() === needle
    );
    return found ? structuredClone(found) : undefined;
  }

  listJobs(filter?: {
    batchId?: string;
    status?: JobStatus;
    favorite?: boolean;
    limit?: number;
  }): FlowJob[] {
    let list = this.state.jobs;
    if (filter?.batchId) list = list.filter((j) => j.batchId === filter.batchId);
    if (filter?.status) list = list.filter((j) => j.status === filter.status);
    if (filter?.favorite !== undefined) {
      list = list.filter((j) => Boolean(j.favorite) === filter.favorite);
    }
    const max = Math.max(1, Math.min(200, filter?.limit ?? 50));
    return structuredClone(list.slice(0, max));
  }

  setJobFavorite(jobId: string, favorite: boolean, tags?: string[]): FlowJob | undefined {
    const idx = this.state.jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return undefined;
    this.state.jobs[idx] = {
      ...this.state.jobs[idx],
      favorite,
      ...(tags !== undefined ? { tags } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return structuredClone(this.state.jobs[idx]);
  }

  exportImages(jobIds: string[], targetDir: string): string[] {
    const dest = path.resolve(targetDir);
    fs.mkdirSync(dest, { recursive: true });
    const exported: string[] = [];
    for (const id of jobIds) {
      const job = this.state.jobs.find((j) => j.id === id);
      if (!job) continue;
      for (const src of job.outputPaths) {
        if (!fs.existsSync(src)) continue;
        const base = path.basename(src);
        let target = path.join(dest, base);
        let n = 2;
        while (fs.existsSync(target)) {
          const ext = path.extname(base);
          const stem = path.basename(base, ext);
          target = path.join(dest, `${stem}_${n}${ext}`);
          n++;
        }
        fs.copyFileSync(src, target);
        exported.push(target);
      }
    }
    return exported;
  }

  createJob(input: {
    batchId?: string;
    sourceJobId?: string;
    presetId?: string;
    prompt: string;
    model: string;
    aspectRatio: AspectRatio;
    resolution: ImageResolution;
    outputFormat?: OutputFormat;
    strictSettings?: boolean;
    thinkingLevel?: ThinkingLevel;
    editAction?: EditAction;
    editRegion?: EditRegion;
    targetObject?: string;
    colorHex?: string;
    keepOriginalAspect?: boolean;
    count: number;
    referenceImagePaths: string[];
    projectId?: string;
    outputDir?: string;
    maxCredits?: number;
  }): FlowJob {
    const now = new Date().toISOString();
    const job: FlowJob = {
      id: `job_${crypto.randomBytes(6).toString("hex")}`,
      batchId: input.batchId,
      sourceJobId: input.sourceJobId,
      presetId: input.presetId,
      accountId: this.state.activeAccountId || "default",
      prompt: input.prompt,
      model: input.model,
      aspectRatio: input.aspectRatio,
      resolution: input.resolution,
      outputFormat: input.outputFormat ?? "auto",
      strictSettings: input.strictSettings ?? false,
      thinkingLevel: input.thinkingLevel ?? this.state.settings.defaultThinkingLevel ?? "medium",
      editAction: input.editAction,
      editRegion: input.editRegion,
      targetObject: input.targetObject,
      colorHex: input.colorHex,
      keepOriginalAspect: input.keepOriginalAspect,
      count: input.count,
      referenceImagePaths: [...input.referenceImagePaths],
      projectId: input.projectId,
      outputDir: input.outputDir ? this.validateOutputDir(input.outputDir) : undefined,
      maxCredits: input.maxCredits,
      status: "queued",
      progress: 0,
      stage: "En attente",
      outputPaths: [],
      outputFiles: [],
      warnings: [],
      createdAt: now,
      updatedAt: now,
    };
    this.state.jobs.unshift(job);
    if (this.state.jobs.length > MAX_JOBS) {
      // Preserve favorites; evict oldest non-favorite jobs and purge their outputs/job_* folder
      const kept: FlowJob[] = [];
      const evicted: FlowJob[] = [];
      for (const j of this.state.jobs) {
        if (kept.length < MAX_JOBS || j.favorite) {
          kept.push(j);
        } else {
          evicted.push(j);
        }
      }
      this.state.jobs = kept;
      for (const oldJob of evicted) {
        const jobDir = path.join(this.outputsDir, oldJob.id);
        if (this.isPathInsideOutputs(jobDir) && fs.existsSync(jobDir)) {
          try {
            fs.rmSync(jobDir, { recursive: true, force: true });
          } catch {
            // ignore cleanup errors on locked files
          }
        }
      }
    }
    this.save();
    return structuredClone(job);
  }

  validateOutputDir(rawDir: string): string {
    const resolved = path.resolve(rawDir);
    const home = os.homedir();
    const envAllowed = (process.env.GOOGLE_FLOW_ALLOWED_DIRS || "")
      .split(path.delimiter)
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => path.resolve(d));
    const allowedRoots = [
      path.resolve(this.dataDir),
      path.resolve(process.cwd()),
      path.resolve(os.tmpdir()),
      path.resolve(home, "Downloads"),
      path.resolve(home, "Téléchargements"),
      ...envAllowed,
    ];
    const isAllowed = allowedRoots.some(
      (root) => resolved === root || resolved.startsWith(root + path.sep)
    );
    if (!isAllowed) {
      throw new FlowError(
        "INVALID_INPUT",
        `outputDir refusé hors périmètre autorisé : ${resolved}. Utilisez le dossier plugin_data, le workspace courant, Téléchargements/Downloads ou configurez GOOGLE_FLOW_ALLOWED_DIRS.`
      );
    }
    return resolved;
  }

  updateJob(jobId: string, patch: Partial<FlowJob>): FlowJob | undefined {
    const idx = this.state.jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return undefined;
    this.state.jobs[idx] = {
      ...this.state.jobs[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return structuredClone(this.state.jobs[idx]);
  }

  getJob(jobId: string): FlowJob | undefined {
    const job = this.state.jobs.find((j) => j.id === jobId);
    return job ? structuredClone(job) : undefined;
  }

  deleteJob(jobId: string): boolean {
    const before = this.state.jobs.length;
    this.state.jobs = this.state.jobs.filter((j) => j.id !== jobId);
    if (this.state.jobs.length === before) return false;
    this.save();
    return true;
  }

  getJobOutputDir(jobId: string, customOutputDir?: string): string {
    const safeId = jobId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const base = customOutputDir ? path.resolve(customOutputDir) : this.outputsDir;
    const dir = path.join(base, safeId);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    return dir;
  }

  saveUploadedReference(filename: string, base64Data: string): string {
    const rawExt = path.extname(filename || "").toLowerCase();
    const ext = ALLOWED_IMAGE_EXTENSIONS.has(rawExt) ? rawExt : ".png";
    const safeName = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}${ext}`;
    const target = path.join(this.uploadsDir, safeName);
    const cleaned = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    const buf = Buffer.from(cleaned, "base64");
    if (buf.length === 0) {
      throw new FlowError("INVALID_INPUT", "Image de référence vide ou invalide.");
    }
    if (buf.length > 15 * 1024 * 1024) {
      throw new FlowError("INVALID_INPUT", "Image de référence trop volumineuse (max 15 Mo).");
    }
    fs.writeFileSync(target, buf, { mode: 0o600 });
    return target;
  }

  isPathInsideOutputs(targetPath: string): boolean {
    const resolved = path.resolve(targetPath);
    const root = path.resolve(this.outputsDir) + path.sep;
    if (resolved.startsWith(root)) return true;
    // Also allow paths explicitly recorded as outputs of a job (for custom outputDir)
    return this.state.jobs.some((j) =>
      j.outputPaths.some((p) => path.resolve(p) === resolved)
    );
  }
}

export function validateReferenceImagePaths(paths: string[] = []): string[] {
  const validated: string[] = [];
  for (const rawPath of paths) {
    const trimmed = String(rawPath || "").trim();
    if (!trimmed) continue;
    const resolved = path.resolve(trimmed);
    if (!fs.existsSync(resolved)) {
      throw new FlowError(
        "INVALID_INPUT",
        `Image de référence introuvable : ${resolved}`
      );
    }
    const stat = fs.statSync(resolved);
    if (!stat.isFile()) {
      throw new FlowError(
        "INVALID_INPUT",
        `Le chemin de référence n'est pas un fichier : ${resolved}`
      );
    }
    const ext = path.extname(resolved).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      throw new FlowError(
        "INVALID_INPUT",
        `Extension d'image non prise en charge (${ext}) : ${resolved}`
      );
    }
    validated.push(resolved);
  }
  return validated;
}

export function parseProjectIdFromUrl(input: string): string | undefined {
  const match = String(input || "").match(
    /\/project\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
  );
  if (match) return match[1].toLowerCase();
  const bare = String(input || "").trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bare)) {
    return bare.toLowerCase();
  }
  return undefined;
}
