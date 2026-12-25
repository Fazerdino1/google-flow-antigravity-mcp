export const FLOW_BASE_URL = "https://flow.google.com";
export const FLOW_APP_URL = "https://flow.google.com/?hl=en";

export interface ModelEstimatedLimits {
  pool: "dedicated" | "shared_nb2";
  poolLabel: string;
  freeDaily: string;
  plusDaily?: string;
  proDaily: string;
  ultraDaily: string;
  resetWindow: string;
}

export const IMAGE_MODELS = [
  {
    id: "Nano Banana 3",
    label: "Nano Banana 3",
    description: "Modèle d'image principal haute fidélité (édition chirurgicale & thinkingLevel).",
    resolutions: ["1k", "2k"] as const,
    estimatedCreditsPerImage: { "1k": 0, "2k": 0 },
    estimatedLimits: {
      pool: "dedicated",
      poolLabel: "Pool dédié Nano Banana 3",
      freeDaily: "~20 img/j (1K)",
      plusDaily: "~40–60 img/j (1K)",
      proDaily: "~150 img/j (1K) / ~75 img/j (2K)",
      ultraDaily: "~600+ img/j",
      resetWindow: "24h glissantes ou minuit PT (09:00 Paris hiver)",
    } satisfies ModelEstimatedLimits,
  },
  {
    id: "Nano Banana 2.1",
    label: "Nano Banana 2.1",
    description: "Génération équilibrée qualité / vitesse.",
    resolutions: ["1k", "2k"] as const,
    estimatedCreditsPerImage: { "1k": 0, "2k": 0 },
    estimatedLimits: {
      pool: "shared_nb2",
      poolLabel: "Pool partagé NB 2.1 + NB 2 Lite",
      freeDaily: "~400 img/j (partagé)",
      plusDaily: "~1 000 img/j (partagé)",
      proDaily: "~1 000 img/j (partagé)",
      ultraDaily: "~1 000+ img/j (partagé)",
      resetWindow: "24h glissantes après la 1re image du pool",
    } satisfies ModelEstimatedLimits,
  },
  {
    id: "Nano Banana 2 Lite",
    label: "Nano Banana 2 Lite",
    description: "Modèle rapide et léger.",
    resolutions: ["1k"] as const,
    estimatedCreditsPerImage: { "1k": 0, "2k": 0 },
    estimatedLimits: {
      pool: "shared_nb2",
      poolLabel: "Pool partagé NB 2.1 + NB 2 Lite",
      freeDaily: "~400 img/j (partagé)",
      plusDaily: "~1 000 img/j (partagé)",
      proDaily: "~1 000 img/j (partagé)",
      ultraDaily: "~1 000+ img/j (partagé)",
      resetWindow: "24h glissantes après la 1re image du pool",
    } satisfies ModelEstimatedLimits,
  },
] as const;

export type ImageModelId = (typeof IMAGE_MODELS)[number]["id"];

export const ASPECT_RATIOS = [
  "1:1",
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
  "21:9",
] as const;

export type AspectRatio = (typeof ASPECT_RATIOS)[number];
export type ImageResolution = "1k" | "2k";
export type OutputFormat = "auto" | "png" | "jpg" | "webp";
export type ThinkingLevel = "low" | "medium" | "high";
export type EditAction =
  | "prompt"
  | "remove_background"
  | "extract"
  | "delete_object"
  | "recolor"
  | "crop";

export interface EditRegion {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  width: number; // 0..1 normalized
  height: number; // 0..1 normalized
}

export interface DetectedObject {
  label: string;
  region: EditRegion;
}

export const THINKING_LEVELS: readonly ThinkingLevel[] = [
  "low",
  "medium",
  "high",
] as const;

export const NB3_MODEL_ID: ImageModelId = "Nano Banana 3";

export type AuthStatus =
  | "unknown"
  | "logged_in"
  | "logged_out"
  | "needs_attention";

export type JobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type FlowErrorCode =
  | "AUTH_REQUIRED"
  | "NEEDS_ATTENTION"
  | "CAPTCHA_OR_CHALLENGE"
  | "RECAPTCHA_UNAVAILABLE"
  | "INSUFFICIENT_CREDITS"
  | "CREDIT_CAP_EXCEEDED"
  | "QUOTA_REACHED"
  | "POLICY_BLOCKED"
  | "INVALID_INPUT"
  | "BROWSER_ERROR"
  | "TIMEOUT"
  | "CANCELLED"
  | "LOGIN_WINDOW_OPEN";

export class FlowError extends Error {
  readonly code: FlowErrorCode;

  constructor(code: FlowErrorCode, message: string) {
    super(message);
    this.name = "FlowError";
    this.code = code;
  }
}

export interface FlowProject {
  id: string;
  name: string;
  url: string;
  updatedAt: string;
}

export interface ImageFileInfo {
  path: string;
  width?: number;
  height?: number;
  bytes: number;
}

export interface FlowPreset {
  id: string;
  name: string;
  description?: string;
  model: string;
  aspectRatio: AspectRatio;
  resolution: ImageResolution;
  outputFormat?: OutputFormat;
  strictSettings?: boolean;
  thinkingLevel?: ThinkingLevel;
  count?: number;
  styleSuffix?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreditStats {
  currentCredits?: number;
  sessionCreditsUsed: number;
  totalCreditsUsed: number;
  totalImagesGenerated: number;
  averageCreditsPerImage?: number;
}

export type ModelQuotaState = "available" | "quota_reached" | "unknown";

export interface ModelQuotaInfo {
  model: string;
  resolutions: readonly string[];
  status: ModelQuotaState;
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
  lastErrorMessage?: string;
}

export interface ModelQuotaReport {
  currentCredits?: number;
  checkedAt: string;
  windowHours: number;
  note: string;
  models: ModelQuotaInfo[];
}

export interface FlowJob {
  id: string;
  batchId?: string;
  sourceJobId?: string;
  presetId?: string;
  accountId?: string;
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
  creditsUsed?: number;
  favorite?: boolean;
  tags?: string[];
  status: JobStatus;
  progress: number;
  stage: string;
  outputPaths: string[];
  outputFiles?: ImageFileInfo[];
  outputMediaUrls?: string[];
  contactSheetPath?: string;
  warnings?: string[];
  errorCode?: FlowErrorCode;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlowSettings {
  maxCredits?: number;
  proxyServer?: string;
  defaultModel: string;
  defaultAspectRatio: AspectRatio;
  defaultResolution: ImageResolution;
  defaultThinkingLevel: ThinkingLevel;
  language?: string;
}

export interface AccountInfo {
  status: AuthStatus;
  email?: string;
  credits?: number;
  message?: string;
  lastCheckedAt?: string;
  loginWindowOpen?: boolean;
}

export interface StoredAccount extends AccountInfo {
  id: string;
  label: string;
  profileDirName: string; // e.g. "chrome-profile" for default, "profiles/<id>/chrome-profile" for others
  activeProjectId?: string;
  projects?: FlowProject[];
  createdAt: string;
}

export type RuleScope = "all" | "generate" | "edit";

export interface FlowRule {
  id: string;
  name: string;
  text: string;
  enabled: boolean;
  scope: RuleScope;
  createdAt: string;
  updatedAt: string;
}

export interface PersistedState {
  version: 1;
  account: AccountInfo;
  activeAccountId?: string;
  accounts?: StoredAccount[];
  activeProjectId?: string;
  projects: FlowProject[];
  jobs: FlowJob[];
  presets: FlowPreset[];
  rules?: FlowRule[];
  settings: FlowSettings;
}

export const DEFAULT_SETTINGS: FlowSettings = {
  maxCredits: undefined,
  proxyServer: undefined,
  defaultModel: "Nano Banana 3",
  defaultAspectRatio: "16:9",
  defaultResolution: "1k",
  defaultThinkingLevel: "medium",
};

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
]);

export function sanitizeErrorMessage(raw: unknown): string {
  let text = String(raw instanceof Error ? raw.message : raw ?? "");
  const callLogIdx = text.indexOf("Call log:");
  if (callLogIdx !== -1) {
    text = text.slice(0, callLogIdx).trim();
  }
  text = text
    .replace(
      /(cookie|authorization|x-goog-api-key)\s*:\s*[^\r\n]+/gi,
      "$1: [REDACTED]"
    )
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(__Host-[A-Z0-9_-]+|__Secure-[A-Z0-9_-]+|OSID|SID|HSID|SSID|APISID|SAPISID|SIDCC|NID|1PSID|3PSID)=[^;\s]+/gi,
      "$1=[REDACTED]"
    )
    .replace(/([?&](?:at|key|token|access_token)=)[^&\s]+/gi, "$1[REDACTED]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]");
  return text.slice(0, 600).trim() || "Erreur inconnue";
}
