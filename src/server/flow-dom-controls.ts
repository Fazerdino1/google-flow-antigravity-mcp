import type { Page } from "playwright-core";
import { FlowError } from "./types.js";
import { isLikelyAvatarOrIconUrl } from "./browser.js";

export function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new FlowError("CANCELLED", "Tâche annulée par l'utilisateur.");
  }
}

export async function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  assertNotAborted(signal);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new FlowError("CANCELLED", "Tâche annulée par l'utilisateur."));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function extFromContentType(contentType = ""): string {
  const ct = contentType.toLowerCase();
  if (ct.includes("jpeg") || ct.includes("jpg")) return ".jpg";
  if (ct.includes("webp")) return ".webp";
  if (ct.includes("gif")) return ".gif";
  return ".png";
}

export function classifyPublicErrors(errors: string[]): FlowError | undefined {
  if (errors.length === 0) return undefined;
  const joined = errors.join(", ");
  if (/UNUSUAL_ACTIVITY/i.test(joined)) {
    return new FlowError(
      "CAPTCHA_OR_CHALLENGE",
      "Google Flow a déclenché une vérification d'activité inhabituelle (PUBLIC_ERROR_UNUSUAL_ACTIVITY). Génération mise en pause ; validez manuellement via flow_login."
    );
  }
  if (/INSUFFICIENT/i.test(joined)) {
    return new FlowError(
      "INSUFFICIENT_CREDITS",
      `Crédits insuffisants sur Google Flow (${joined}).`
    );
  }
  if (/PER_MODEL_DAILY_QUOTA_REACHED|DAILY_QUOTA_REACHED|QUOTA_REACHED/i.test(joined)) {
    return new FlowError(
      "QUOTA_REACHED",
      `Quota quotidien du modèle atteint sur Google Flow (${joined}). Vérifiez flow_model_quotas, basculez vers Nano Banana 2.1 (pool partagé distinct) ou changez de compte via flow_switch_account.`
    );
  }
  return new FlowError(
    "POLICY_BLOCKED",
    `Requête refusée par Google Flow (${joined}).`
  );
}

export async function dismissOverlays(page: Page): Promise<void> {
  const selectors = [
    "button.glue-cookie-notification-bar__accept",
    "button:has-text('Understood')",
    "flow-g1-promo-dialog button.close-button",
    "flow-g1-promo-dialog button[aria-label='Close']",
    "flow-change-log-modal button:has-text('Get started')",
    "flow-change-log-modal button.close-button",
    "flow-change-log-modal button[aria-label='Close']",
    "[role='region'] button:has-text('Decline')",
    "button:has-text('Reject all')",
  ];
  for (const sel of selectors) {
    try {
      const loc = page.locator(sel).first();
      if (await loc.isVisible({ timeout: 400 }).catch(() => false)) {
        await loc.click({ timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(150);
      }
    } catch {
      // ignore absent overlay
    }
  }
}

export async function ensureClassicComposer(page: Page): Promise<void> {
  const settingsBtn = page.locator(".settings-trigger-button").first();
  if (await settingsBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
    return;
  }

  const closeAgentSelectors = [
    "flow-agent-panel button[aria-label='Close']",
    "flow-agent-panel button:has(mat-icon:text-is('right_panel_close'))",
    "button[aria-label='Close agent']",
  ];
  for (const sel of closeAgentSelectors) {
    const loc = page.locator(sel).first();
    if (await loc.isVisible({ timeout: 800 }).catch(() => false)) {
      await loc.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
  }

  const agentSwitch = page
    .locator("flow-agent-mode-switch button, button[aria-label*='Agent mode' i]")
    .first();
  if (await agentSwitch.isVisible({ timeout: 800 }).catch(() => false)) {
    const pressed = await agentSwitch.getAttribute("aria-pressed");
    if (pressed === "true") {
      await agentSwitch.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
  }
}

export async function collectDomImageUrls(page: Page): Promise<string[]> {
  const urls = await page
    .evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs
        .filter((img) => {
          if (img.closest("header, nav, [role='banner']")) return false;
          const alt = (img.getAttribute("alt") || "").toLowerCase();
          if (alt.includes("avatar") || alt.includes("profile") || alt.includes("account")) {
            return false;
          }
          const rect = img.getBoundingClientRect();
          const w = Math.max(img.naturalWidth || 0, rect.width || 0);
          const h = Math.max(img.naturalHeight || 0, rect.height || 0);
          if (w > 0 && h > 0 && (w < 200 || h < 200)) return false;
          return true;
        })
        .map((img) => img.currentSrc || img.src || "")
        .filter(
          (src) =>
            src.startsWith("https://") &&
            (src.includes("googleusercontent.com") ||
              src.includes("flow-content.google") ||
              src.includes("storage.googleapis.com"))
        );
    })
    .catch(() => [] as string[]);
  return urls.filter((u) => !isLikelyAvatarOrIconUrl(u));
}

export async function collectEditorHistoryImageUrls(page: Page): Promise<string[]> {
  if (!/\/edit\//i.test(page.url())) return [];
  const urls = await page
    .evaluate(() => {
      const results: string[] = [];
      const imgs = Array.from(
        document.querySelectorAll<HTMLImageElement>(
          "[class*='history' i] img, [aria-label*='history' i] img, [data-testid*='history' i] img, aside img, [role='listbox'] img, [class*='version' i] img"
        )
      );
      for (const img of imgs) {
        if (img.closest("header, nav, [role='banner']")) continue;
        const alt = (img.getAttribute("alt") || "").toLowerCase();
        if (alt.includes("avatar") || alt.includes("profile") || alt.includes("account")) {
          continue;
        }
        const rect = img.getBoundingClientRect();
        const w = Math.max(img.naturalWidth || 0, rect.width || 0);
        const h = Math.max(img.naturalHeight || 0, rect.height || 0);
        if (w > 0 && h > 0 && (w < 36 || h < 36)) continue;
        const src = img.currentSrc || img.src || "";
        if (
          src.startsWith("https://") &&
          (src.includes("googleusercontent.com") ||
            src.includes("flow-content.google") ||
            src.includes("storage.googleapis.com"))
        ) {
          results.push(src);
        }
      }
      return results;
    })
    .catch(() => [] as string[]);
  return urls.filter((u) => !isLikelyAvatarOrIconUrl(u));
}

export async function clickLatestHistoryVersionIfPresent(page: Page): Promise<boolean> {
  if (!/\/edit\//i.test(page.url())) return false;
  try {
    const thumbs = page.locator(
      "[class*='history' i] button, [aria-label*='history' i] button, [role='listbox'] [role='option'], [class*='version' i] button"
    );
    const count = await thumbs.count().catch(() => 0);
    if (count >= 2) {
      await thumbs.last().click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(300);
      return true;
    }
  } catch {
    // ignore absent history strip
  }
  return false;
}

export async function clickOptionIfVisible(
  page: Page,
  patterns: string[],
  timeout = 1500
): Promise<boolean> {
  const overlayRoot = page.locator(".cdk-overlay-container, [role='dialog'], [role='menu']").first();
  const hasOverlay = await overlayRoot.isVisible({ timeout: 250 }).catch(() => false);
  const scope = hasOverlay ? overlayRoot : page.locator("body");

  for (const text of patterns) {
    const loc = scope
      .locator(
        `[role='option']:has-text("${text}"), [role='menuitem']:has-text("${text}"), [role='menuitemradio']:has-text("${text}"), [role='radio']:has-text("${text}"), [role='tab']:has-text("${text}"), mat-option:has-text("${text}"), mat-button-toggle:has-text("${text}"), button:has-text("${text}"), button[aria-label*="${text}" i], [role='option'][aria-label*="${text}" i], [role='menuitem'][aria-label*="${text}" i]`
      )
      .first();
    if (await loc.isVisible({ timeout }).catch(() => false)) {
      await loc.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(220);
      return true;
    }
  }
  return false;
}
