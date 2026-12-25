import {
  SUPPORTED_LANGUAGES,
  getLanguageMeta,
  resolveLanguageCode,
  type LanguageCode,
  type LanguageMeta,
} from "./languages.js";
import { fr, type TranslationDict, type TranslationKey } from "./locales/fr.js";
import { en } from "./locales/en.js";
import { es, pt, de, it, nl } from "./locales/eu-west.js";
import { sv, da, no, fi, el } from "./locales/eu-nordic.js";
import { pl, ru, uk, cs, sk, hu, ro, bg, hr } from "./locales/eu-east.js";
import { ar, he, fa, ur, tr } from "./locales/rtl.js";
import { hi, bn, pa, ta, te } from "./locales/south-asia.js";
import { th, vi, id, ms, tl, zhCN, zhTW, ja, ko } from "./locales/east-se-asia.js";

export {
  SUPPORTED_LANGUAGES,
  getLanguageMeta,
  resolveLanguageCode,
  type LanguageCode,
  type LanguageMeta,
  type TranslationKey,
  type TranslationDict,
};

export const LOCALES: Record<LanguageCode, TranslationDict> = {
  fr,
  en,
  es,
  pt,
  de,
  it,
  nl,
  pl,
  ru,
  uk,
  tr,
  ar,
  he,
  fa,
  ur,
  hi,
  bn,
  pa,
  ta,
  te,
  th,
  vi,
  id,
  ms,
  tl,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  ja,
  ko,
  sv,
  da,
  no,
  fi,
  cs,
  sk,
  hu,
  ro,
  bg,
  el,
  hr,
};

const STORAGE_KEY = "gfi_language";
let currentLang: LanguageCode = "fr";

export function detectInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return resolveLanguageCode(saved);
  } catch {}
  try {
    if (navigator.language) return resolveLanguageCode(navigator.language);
  } catch {}
  return "fr";
}

export function getCurrentLanguage(): LanguageCode {
  return currentLang;
}

export function setLanguage(code: string, persist = true): LanguageMeta {
  currentLang = resolveLanguageCode(code);
  const meta = getLanguageMeta(currentLang);
  if (typeof document !== "undefined") {
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
  }
  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, meta.code);
    } catch {}
  }
  return meta;
}

export function t(
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = LOCALES[currentLang] ?? en;
  let text = dict[key] ?? en[key] ?? fr[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function applyDomTranslations(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n") as TranslationKey | null;
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html") as TranslationKey | null;
    if (key) el.innerHTML = t(key);
  });
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder") as TranslationKey | null;
    if (key) el.placeholder = t(key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title") as TranslationKey | null;
    if (key) el.title = t(key);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => {
    const key = el.getAttribute("data-i18n-aria") as TranslationKey | null;
    if (key) el.setAttribute("aria-label", t(key));
  });
}
