import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import type { BrowserContext, Page } from "playwright-core";
import {
  FLOW_APP_URL,
  FLOW_BASE_URL,
  FlowError,
  sanitizeErrorMessage,
  type AccountInfo,
  type FlowProject,
} from "./types.js";
import type { FlowStore } from "./store.js";
import { parseProjectIdFromUrl } from "./store.js";

const DEFAULT_IDLE_TIMEOUT_MS = 5 * 60 * 1000;

export function getDefaultUserAgent(platform: NodeJS.Platform = process.platform): string {
  if (platform === "darwin") {
    return "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36";
  }
  if (platform === "win32") {
    return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36";
  }
  return "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36";
}

const FALLBACK_USER_AGENT = getDefaultUserAgent();

async function getChromium() {
  const pw = await import("playwright-core");
  return pw.chromium;
}

function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException)?.code !== "ESRCH";
  }
}

export function cleanupStaleSingletonLock(profileDir: string): boolean {
  const lockPath = path.join(profileDir, "SingletonLock");
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(lockPath);
  } catch {
    return false;
  }
  try {
    let raw = "";
    if (stat.isSymbolicLink()) {
      raw = fs.readlinkSync(lockPath);
    } else if (stat.isFile()) {
      raw = fs.readFileSync(lockPath, "utf8").trim();
    }
    const match = raw.match(/-(\d+)$/) || raw.match(/^(\d+)$/);
    const pid = match ? Number(match[1]) : 0;
    if (pid > 0 && isPidAlive(pid)) {
      return false;
    }
    fs.unlinkSync(lockPath);
    for (const extra of ["SingletonSocket", "SingletonCookie"]) {
      try {
        fs.unlinkSync(path.join(profileDir, extra));
      } catch {
        // ignore missing sidecar lock file
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function findChromiumExecutable(): string | undefined {
  const envPath = process.env.CHROME_PATH || process.env.CHROMIUM_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const platform = process.platform;
  const systemCandidates: string[] = [];

  if (platform === "darwin") {
    systemCandidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
      path.join(os.homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    );
  } else if (platform === "win32") {
    const programFiles = process.env["ProgramFiles"] || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    const localAppData = process.env["LOCALAPPDATA"] || path.join(os.homedir(), "AppData", "Local");
    systemCandidates.push(
      path.join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
      path.join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe")
    );
  } else {
    systemCandidates.push(
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/snap/bin/chromium"
    );
  }

  for (const candidate of systemCandidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const pwCache =
    platform === "darwin"
      ? path.join(os.homedir(), "Library", "Caches", "ms-playwright")
      : platform === "win32"
        ? path.join(process.env["LOCALAPPDATA"] || path.join(os.homedir(), "AppData", "Local"), "ms-playwright")
        : path.join(os.homedir(), ".cache", "ms-playwright");

  if (fs.existsSync(pwCache)) {
    const entries = fs
      .readdirSync(pwCache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort()
      .reverse();
    for (const dir of entries) {
      const candidates =
        platform === "darwin"
          ? [
              path.join(pwCache, dir, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
              path.join(pwCache, dir, "chrome-mac-x64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
              path.join(pwCache, dir, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
            ]
          : platform === "win32"
            ? [
                path.join(pwCache, dir, "chrome-win64", "chrome.exe"),
                path.join(pwCache, dir, "chrome-win", "chrome.exe"),
              ]
            : [
                path.join(pwCache, dir, "chrome-linux64", "chrome"),
                path.join(pwCache, dir, "chrome-linux", "chrome"),
              ];
      for (const bin of candidates) {
        if (fs.existsSync(bin)) return bin;
      }
    }
  }
  return undefined;
}

export function resolveProxyServer(settingsProxy?: string): string | undefined {
  const candidates = [
    settingsProxy,
    process.env.GOOGLE_FLOW_PROXY,
    process.env.HTTPS_PROXY,
    process.env.https_proxy,
    process.env.HTTP_PROXY,
    process.env.http_proxy,
    process.env.ALL_PROXY,
    process.env.all_proxy,
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return undefined;
}

export interface BatchExecuteFrame {
  rpcId: string;
  data: unknown;
}

export interface ParsedBatchExecute {
  frames: BatchExecuteFrame[];
  errors: string[];
}

export function parseBatchExecuteResponse(rawText: string): ParsedBatchExecute {
  const frames: BatchExecuteFrame[] = [];
  const errors: string[] = [];
  const text = String(rawText || "");
  if (!text) return { frames, errors };

  const publicErrors = text.match(/PUBLIC_ERROR_[A-Z0-9_]+/g);
  if (publicErrors) {
    for (const err of publicErrors) {
      if (!errors.includes(err)) errors.push(err);
    }
  }

  const cleaned = text.replace(/^\)\]\}'\s*/, "");
  for (const line of cleaned.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("[")) continue;
    try {
      const outer = JSON.parse(trimmed) as unknown[];
      if (!Array.isArray(outer)) continue;
      for (const item of outer) {
        if (!Array.isArray(item) || item[0] !== "wrb.fr") continue;
        const rpcId = typeof item[1] === "string" ? item[1] : "";
        let data: unknown = undefined;
        if (typeof item[2] === "string") {
          try {
            data = JSON.parse(item[2]);
          } catch {
            data = item[2];
          }
        } else {
          data = item[2];
        }
        frames.push({ rpcId, data });
      }
    } catch {
      // ignore non-JSON chunk length lines
    }
  }
  return { frames, errors };
}

export function extractCreditsFromNzlxg(data: unknown): number | undefined {
  const walk = (node: unknown): number | undefined => {
    if (typeof node === "number" && Number.isFinite(node) && node >= 0) {
      return Math.floor(node);
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = walk(item);
        if (found !== undefined) return found;
      }
    }
    return undefined;
  };
  return walk(data);
}

export function extractProjectsFromUpteDb(data: unknown): FlowProject[] {
  const found = new Map<string, FlowProject>();
  const uuidRe =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const walk = (node: unknown): void => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === "string" && uuidRe.test(node[0])) {
      const id = node[0].toLowerCase();
      let name = `Projet ${id.slice(0, 8)}`;
      for (const candidate of node.slice(1, 6)) {
        if (
          typeof candidate === "string" &&
          candidate.trim().length > 0 &&
          candidate.length < 120 &&
          !uuidRe.test(candidate) &&
          !candidate.startsWith("http") &&
          !/^\d{4}-\d{2}-\d{2}/.test(candidate) &&
          !/^\d+$/.test(candidate.trim())
        ) {
          name = candidate.trim();
          break;
        }
      }
      if (!found.has(id)) {
        found.set(id, {
          id,
          name,
          url: `${FLOW_BASE_URL}/project/${id}`,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    for (const child of node) {
      walk(child);
    }
  };
  walk(data);
  return [...found.values()];
}

export function normalizeImageUrlKey(rawUrl: string): string {
  const clean = String(rawUrl || "").trim();
  const qIdx = clean.indexOf("?");
  const noQuery = qIdx !== -1 ? clean.slice(0, qIdx) : clean;
  // Strip Google image sizing suffix like =s64-c, =w512-h512
  return noQuery.replace(/=[swh]\d+[^/]*$/i, "");
}

export function upgradeToFullResolutionUrl(rawUrl: string): string {
  const clean = String(rawUrl || "").trim();
  if (!clean) return clean;
  // Google lh3 / googleusercontent resize suffix -> =s0 (original full resolution)
  if (/googleusercontent\.com/i.test(clean) && !/[?&]/.test(clean)) {
    if (/=[swh]\d+[^/]*$/i.test(clean)) {
      return clean.replace(/=[swh]\d+[^/]*$/i, "=s0");
    }
    return `${clean}=s0`;
  }
  return clean;
}

export function isLikelyAvatarOrIconUrl(url: string): boolean {
  const lower = String(url || "").toLowerCase();
  if (!lower.startsWith("https://")) return true;
  if (lower.includes("googleusercontent.com/a/")) return true;
  if (lower.includes("googleusercontent.com/a-/")) return true;
  if (lower.includes("googleusercontent.com/ogw/")) return true;
  if (lower.includes("googleusercontent.com/proxy/")) return true;
  if (/=s(?:16|24|32|40|48|64|72|80|96|128)-c/i.test(lower)) return true;
  if (lower.includes("/video/")) return true;
  return false;
}

export function extractImageUrls(data: unknown): string[] {
  const urls = new Set<string>();
  const urlRe =
    /https:\/\/(?:[a-z0-9-]+\.)*(?:googleusercontent\.com|flow-content\.google|storage\.googleapis\.com)\/[^\s"'<>\\]+/gi;

  const walk = (node: unknown): void => {
    if (typeof node === "string") {
      const matches = node.match(urlRe);
      if (matches) {
        for (const raw of matches) {
          const clean = raw.replace(/[),.;]+$/, "");
          if (!isLikelyAvatarOrIconUrl(clean)) {
            urls.add(clean);
          }
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else if (node && typeof node === "object") {
      for (const val of Object.values(node)) walk(val);
    }
  };
  walk(data);
  return [...urls];
}

export class FlowBrowserManager {
  private readonly store: FlowStore;
  private headlessContext?: BrowserContext;
  private loginContext?: BrowserContext;
  private idleTimer?: NodeJS.Timeout;
  private mutex: Promise<void> = Promise.resolve();

  constructor(store: FlowStore) {
    this.store = store;
  }

  async withLock<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const prev = this.mutex;
    this.mutex = next;
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  private resetIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      void this.closeHeadless();
    }, DEFAULT_IDLE_TIMEOUT_MS);
    this.idleTimer.unref?.();
  }

  async closeHeadless(): Promise<void> {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = undefined;
    }
    const ctx = this.headlessContext;
    this.headlessContext = undefined;
    if (ctx) {
      await ctx.close().catch(() => {});
    }
  }

  async closeLoginWindow(): Promise<void> {
    const ctx = this.loginContext;
    this.loginContext = undefined;
    if (ctx) {
      await ctx.close().catch(() => {});
    }
    this.store.updateAccount({ loginWindowOpen: false });
  }

  async closeAll(): Promise<void> {
    await this.closeHeadless();
    await this.closeLoginWindow();
  }

  isLoginWindowOpen(): boolean {
    return Boolean(this.loginContext);
  }

  async openManualLoginWindow(): Promise<AccountInfo> {
    if (this.loginContext) {
      const page = this.loginContext.pages()[0];
      if (page) {
        await page.bringToFront().catch(() => {});
      }
      return this.store.updateAccount({
        loginWindowOpen: true,
        message:
          "Une fenêtre de connexion Google Flow est déjà ouverte. Connectez-vous puis fermez-la avant d'appeler flow_status.",
      });
    }

    await this.closeHeadless();
    cleanupStaleSingletonLock(this.store.profileDir);

    const executablePath = findChromiumExecutable();
    const proxyServer = resolveProxyServer(this.store.getState().settings.proxyServer);

    try {
      const chromium = await getChromium();
      const ctx = await chromium.launchPersistentContext(this.store.profileDir, {
        headless: false,
        executablePath,
        viewport: { width: 1280, height: 860 },
        proxy: proxyServer ? { server: proxyServer } : undefined,
        args: [
          "--disable-blink-features=AutomationControlled",
          "--no-first-run",
          "--no-default-browser-check",
        ],
      });
      this.loginContext = ctx;
      ctx.on("close", () => {
        if (this.loginContext === ctx) {
          this.loginContext = undefined;
          this.store.updateAccount({
            loginWindowOpen: false,
            message:
              "Fenêtre de connexion fermée. Appelez flow_status pour vérifier la session.",
          });
        }
      });

      const page = ctx.pages()[0] ?? (await ctx.newPage());
      await page.goto(FLOW_APP_URL, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => {});

      return this.store.updateAccount({
        loginWindowOpen: true,
        message:
          "Fenêtre Chromium ouverte sur Google Flow. Connectez-vous manuellement (2FA / CAPTCHA si demandé), puis fermez la fenêtre et lancez flow_status.",
      });
    } catch (err) {
      throw new FlowError(
        "BROWSER_ERROR",
        `Impossible d'ouvrir la fenêtre de connexion : ${sanitizeErrorMessage(err)}`
      );
    }
  }

  async ensureHeadlessPage(): Promise<Page> {
    if (this.loginContext) {
      throw new FlowError(
        "LOGIN_WINDOW_OPEN",
        "La fenêtre de connexion manuelle est encore ouverte. Connectez-vous puis fermez-la avant d'exécuter une action headless."
      );
    }

    if (!this.headlessContext) {
      cleanupStaleSingletonLock(this.store.profileDir);
      const executablePath = findChromiumExecutable();
      const proxyServer = resolveProxyServer(this.store.getState().settings.proxyServer);

      try {
        const chromium = await getChromium();
        this.headlessContext = await chromium.launchPersistentContext(
          this.store.profileDir,
          {
            headless: true,
            executablePath,
            userAgent: FALLBACK_USER_AGENT,
            viewport: { width: 1280, height: 800 },
            proxy: proxyServer ? { server: proxyServer } : undefined,
            args: [
              "--headless=new",
              "--disable-blink-features=AutomationControlled",
              "--no-first-run",
              "--no-default-browser-check",
              "--disable-dev-shm-usage",
            ],
          }
        );
      } catch (err) {
        throw new FlowError(
          "BROWSER_ERROR",
          `Impossible de démarrer Chromium headless : ${sanitizeErrorMessage(err)}`
        );
      }
    }

    this.resetIdleTimer();
    const pages = this.headlessContext.pages();
    const page = pages[0] ?? (await this.headlessContext.newPage());
    page.setDefaultTimeout(20000);
    return page;
  }

  async checkStatus(refresh = true): Promise<{
    account: AccountInfo;
    projects: FlowProject[];
  }> {
    if (!refresh) {
      const state = this.store.getState();
      return { account: state.account, projects: state.projects };
    }

    if (this.loginContext) {
      const account = this.store.updateAccount({
        loginWindowOpen: true,
        message:
          "Fenêtre de connexion ouverte. Terminez votre connexion puis fermez la fenêtre pour vérifier la session.",
      });
      return { account, projects: this.store.getState().projects };
    }

    return this.withLock(async () => {
      const page = await this.ensureHeadlessPage();
      let detectedCredits: number | undefined;
      const detectedProjects: FlowProject[] = [];

      const onResponse = async (resp: import("playwright-core").Response) => {
        const url = resp.url();
        if (!url.includes("batchexecute")) return;
        try {
          const text = await resp.text();
          const parsed = parseBatchExecuteResponse(text);
          for (const frame of parsed.frames) {
            if (frame.rpcId === "nzlxg") {
              const credits = extractCreditsFromNzlxg(frame.data);
              if (credits !== undefined) detectedCredits = credits;
            } else if (frame.rpcId === "UpteDb") {
              detectedProjects.push(...extractProjectsFromUpteDb(frame.data));
            }
          }
        } catch {
          // ignore streaming or aborted responses
        }
      };

      page.on("response", onResponse);
      try {
        await page.goto(FLOW_APP_URL, {
          waitUntil: "domcontentloaded",
          timeout: 35000,
        });
        await page.waitForTimeout(3500);

        const currentUrl = page.url();
        const isGoogleLogin =
          /accounts\.google\.com/i.test(currentUrl) ||
          /ServiceLogin/i.test(currentUrl);
        const bodyText = await page
          .evaluate(() => document.body?.innerText || "")
          .catch(() => "");

        if (isGoogleLogin) {
          const account = this.store.updateAccount({
            status: "logged_out",
            email: undefined,
            loginWindowOpen: false,
            message:
              "Non connecté à Google Flow. Appelez flow_login pour ouvrir la fenêtre de connexion manuelle.",
          });
          return { account, projects: this.store.getState().projects };
        }

        if (/verify it.?s you|2-step verification|captcha/i.test(bodyText)) {
          const account = this.store.updateAccount({
            status: "needs_attention",
            loginWindowOpen: false,
            message:
              "Vérification humaine (2FA / CAPTCHA) requise. Appelez flow_login pour valider manuellement.",
          });
          return { account, projects: this.store.getState().projects };
        }

        const emailMatch = bodyText.match(
          /[A-Za-z0-9._%+-]+@gmail\.com|[A-Za-z0-9._%+-]+@google\.com/i
        );
        const emailFromAria = await page
          .evaluate(() => {
            const el = document.querySelector(
              '[aria-label*="@"], [title*="@"]'
            );
            const raw =
              el?.getAttribute("aria-label") || el?.getAttribute("title") || "";
            const m = raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
            return m ? m[0] : "";
          })
          .catch(() => "");

        const domProjects = await page
          .evaluate(() => {
            const links = Array.from(
              document.querySelectorAll('a[href*="/project/"]')
            );
            return links.map((a) => {
              const card = a.closest("article, [role='listitem'], .project-card, div");
              const heading = card?.querySelector("h1, h2, h3, h4, .title, [class*='title']");
              const label =
                a.getAttribute("aria-label") ||
                heading?.textContent ||
                a.textContent ||
                "";
              return {
                href: (a as HTMLAnchorElement).href,
                text: label.replace(/\s+/g, " ").trim().slice(0, 80),
              };
            });
          })
          .catch(() => [] as { href: string; text: string }[]);

        for (const link of domProjects) {
          const id = parseProjectIdFromUrl(link.href);
          if (!id) continue;
          detectedProjects.push({
            id,
            name: link.text || `Projet ${id.slice(0, 8)}`,
            url: `${FLOW_BASE_URL}/project/${id}`,
            updatedAt: new Date().toISOString(),
          });
        }

        const hasSignInButton = await page
          .locator("button:has-text('Sign in'), a:has-text('Sign in')")
          .first()
          .isVisible({ timeout: 1000 })
          .catch(() => false);

        if (hasSignInButton && !emailMatch && !emailFromAria) {
          const account = this.store.updateAccount({
            status: "logged_out",
            email: undefined,
            loginWindowOpen: false,
            message:
              "Session déconnectée sur Google Flow. Appelez flow_login pour vous connecter manuellement.",
          });
          return { account, projects: this.store.getState().projects };
        }

        const savedProjects =
          detectedProjects.length > 0
            ? this.store.upsertProjects(detectedProjects)
            : this.store.getState().projects;

        const account = this.store.updateAccount({
          status: "logged_in",
          email: emailFromAria || emailMatch?.[0] || this.store.getState().account.email,
          credits:
            detectedCredits !== undefined
              ? detectedCredits
              : this.store.getState().account.credits,
          loginWindowOpen: false,
          message: "Connecté à Google Flow.",
        });
        return { account, projects: savedProjects };
      } catch (err) {
        if (err instanceof FlowError) throw err;
        throw new FlowError(
          "BROWSER_ERROR",
          `Échec de vérification du statut Google Flow : ${sanitizeErrorMessage(err)}`
        );
      } finally {
        page.off("response", onResponse);
      }
    });
  }

  async createProject(name?: string): Promise<FlowProject> {
    return this.withLock(async () => {
      const page = await this.ensureHeadlessPage();
      await page.goto(FLOW_APP_URL, {
        waitUntil: "domcontentloaded",
        timeout: 35000,
      });
      await page.waitForTimeout(2500);

      if (/accounts\.google\.com/i.test(page.url())) {
        throw new FlowError(
          "AUTH_REQUIRED",
          "Connexion requise. Appelez flow_login pour vous connecter à Google Flow."
        );
      }

      const newProjectBtn = page
        .locator(
          "button:has-text('New project'), button:has-text('Create'), a:has-text('New project')"
        )
        .first();
      const visible = await newProjectBtn
        .isVisible({ timeout: 4000 })
        .catch(() => false);
      if (!visible) {
        throw new FlowError(
          "BROWSER_ERROR",
          "Bouton de création de projet introuvable sur la page d'accueil Google Flow."
        );
      }

      await newProjectBtn.click({ timeout: 10000 });
      await page
        .waitForURL(/\/project\/[0-9a-f-]{36}/i, { timeout: 20000 })
        .catch(() => {});
      const projectId = parseProjectIdFromUrl(page.url());
      if (!projectId) {
        throw new FlowError(
          "BROWSER_ERROR",
          "La création du projet n'a pas redirigé vers une URL /project/<id>."
        );
      }

      const project: FlowProject = {
        id: projectId,
        name: name?.trim() || `Projet ${projectId.slice(0, 8)}`,
        url: `${FLOW_BASE_URL}/project/${projectId}`,
        updatedAt: new Date().toISOString(),
      };
      this.store.upsertProjects([project]);
      this.store.setActiveProject(projectId);
      return project;
    });
  }

  async syncProjectGallery(
    projectId: string,
    limit = 12
  ): Promise<{ projectId: string; importedPaths: string[]; count: number }> {
    return this.withLock(async () => {
      const page = await this.ensureHeadlessPage();
      const targetUrl = `${FLOW_BASE_URL}/project/${projectId}?hl=en`;
      const discovered: string[] = [];
      const seenKeys = new Set<string>();

      const addUrl = (url: string) => {
        if (isLikelyAvatarOrIconUrl(url)) return;
        const key = normalizeImageUrlKey(url);
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        discovered.push(url);
      };

      const onResponse = async (resp: import("playwright-core").Response) => {
        if (!resp.url().includes("batchexecute")) return;
        try {
          const text = await resp.text();
          const parsed = parseBatchExecuteResponse(text);
          for (const frame of parsed.frames) {
            if (frame.data) {
              for (const u of extractImageUrls(frame.data)) addUrl(u);
            }
          }
        } catch {
          // ignore
        }
      };

      page.on("response", onResponse);
      try {
        await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 35000 });
        await page.waitForTimeout(3500);
        if (/accounts\.google\.com/i.test(page.url())) {
          throw new FlowError(
            "AUTH_REQUIRED",
            "Connexion requise. Appelez flow_login pour vous connecter à Google Flow."
          );
        }

        const domUrls = await page
          .evaluate(() =>
            Array.from(document.querySelectorAll("img"))
              .filter((img) => !img.closest("header, nav, [role='banner']"))
              .map((img) => img.currentSrc || img.src || "")
              .filter(
                (src) =>
                  src.startsWith("https://") &&
                  (src.includes("googleusercontent.com") ||
                    src.includes("flow-content.google") ||
                    src.includes("storage.googleapis.com"))
              )
          )
          .catch(() => [] as string[]);
        for (const u of domUrls) addUrl(u);

        const max = Math.max(1, Math.min(40, limit));
        const selected = discovered.slice(0, max);
        const importedPaths: string[] = [];
        const syncDir = this.store.getJobOutputDir(`sync_${projectId.slice(0, 8)}`);

        for (let i = 0; i < selected.length; i++) {
          const orig = selected[i];
          const full = upgradeToFullResolutionUrl(orig);
          const candidates = full !== orig ? [full, orig] : [orig];
          let saved = false;
          for (const cand of candidates) {
            try {
              const resp = await page.context().request.get(cand, { timeout: 25000 });
              if (!resp.ok()) continue;
              const ct = (resp.headers()["content-type"] || "image/jpeg").toLowerCase();
              const ext = ct.includes("png") ? ".png" : ct.includes("webp") ? ".webp" : ".jpg";
              const out = path.join(syncDir, `flow_${i + 1}${ext}`);
              const buf = await resp.body();
              fs.writeFileSync(out, buf, { mode: 0o600 });
              importedPaths.push(out);
              saved = true;
              break;
            } catch {
              // try fallback
            }
          }
          if (!saved) continue;
        }

        return { projectId, importedPaths, count: importedPaths.length };
      } finally {
        page.off("response", onResponse);
      }
    });
  }

  async debugSnapshot(opts?: {
    projectId?: string;
    clickFirstImage?: boolean;
  }): Promise<{
    url: string;
    screenshotPath: string;
    domSummary: Record<string, unknown>;
  }> {
    return this.withLock(async () => {
      const page = await this.ensureHeadlessPage();
      const targetProjectId = opts?.projectId || this.store.getState().activeProjectId;
      const targetUrl = targetProjectId
        ? `${FLOW_BASE_URL}/project/${targetProjectId}?hl=en`
        : FLOW_APP_URL;

      await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 35000 });
      await page.waitForTimeout(3500);

      if (opts?.clickFirstImage) {
        await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll("img")).filter((img) => {
            if (img.closest("header, nav, [role='banner']")) return false;
            const r = img.getBoundingClientRect();
            return r.width >= 100 && r.height >= 80 && Boolean(img.currentSrc || img.src);
          });
          const el = imgs[0];
          if (el) {
            el.scrollIntoView({ behavior: "instant", block: "center" });
            el.click();
          }
        });
        await page.waitForTimeout(2500);
      }

      const debugDir = this.store.getJobOutputDir("_debug");
      const screenshotPath = path.join(
        debugDir,
        `snapshot_${opts?.clickFirstImage ? "after_click" : "grid"}_${Date.now()}.png`
      );
      await page.screenshot({ path: screenshotPath, fullPage: false });

      const domSummary = await page.evaluate(() => {
        const text = (el: Element) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
        const buttons = Array.from(document.querySelectorAll("button"))
          .filter((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          })
          .slice(0, 50)
          .map((b) => ({
            text: text(b),
            aria: b.getAttribute("aria-label") || "",
            icon: b.querySelector("mat-icon")?.textContent?.trim() || "",
            cls: (b.className || "").toString().slice(0, 60),
          }));
        const inputs = Array.from(
          document.querySelectorAll("textarea, input, [contenteditable='true']")
        )
          .slice(0, 20)
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            type: el.getAttribute("type") || "",
            placeholder: el.getAttribute("placeholder") || "",
            aria: el.getAttribute("aria-label") || "",
          }));
        const imgs = Array.from(document.querySelectorAll("img"))
          .filter((i) => !i.closest("header, nav, [role='banner']"))
          .slice(0, 10)
          .map((i) => {
            const r = i.getBoundingClientRect();
            return {
              w: Math.round(r.width),
              h: Math.round(r.height),
              nw: i.naturalWidth,
              nh: i.naturalHeight,
              parent: i.parentElement?.tagName.toLowerCase(),
              alt: (i.alt || "").slice(0, 40),
            };
          });
        return { buttons, inputs, imgs };
      });

      return { url: page.url(), screenshotPath, domSummary };
    });
  }
}
