import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  ASPECT_RATIOS,
  FlowError,
  IMAGE_MODELS,
  NB3_MODEL_ID,
  THINKING_LEVELS,
  sanitizeErrorMessage,
  type AspectRatio,
  type EditAction,
  type EditRegion,
  type FlowJob,
  type ImageResolution,
  type OutputFormat,
  type ThinkingLevel,
} from "./types.js";
import { FlowStore, parseProjectIdFromUrl, validateReferenceImagePaths } from "./store.js";
import { FlowBrowserManager } from "./browser.js";
import { FlowImageDriver } from "./image-driver.js";
import { sliceSpriteSheetLocal } from "./local-image-ops.js";
import {
  openUrlInBrowser,
  startWebStudioServer,
  type ToolHandler,
  type WebStudioHandle,
} from "./web-studio.js";
import {
  compileEditInstruction,
  compilePromptSpec,
  lintPromptSpec,
  type DepthOfField,
  type FocalLength,
  type LightingPreset,
  type PromptSpec,
  type ShotType,
  type TypedReference,
} from "./prompt-builder.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = "ui://google-flow-antigravity-mcp/app.html";

function parseDataDirArg(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--data-dir=")) {
      return arg.slice("--data-dir=".length).trim();
    }
    if (arg === "--data-dir" && argv[i + 1]) {
      return argv[i + 1].trim();
    }
  }
  return process.env.GOOGLE_FLOW_IMAGES_DATA_DIR || undefined;
}

function loadAppHtml(): string {
  const customPath = process.env.GOOGLE_FLOW_IMAGES_APP_HTML;
  const candidatePaths = [
    customPath,
    path.resolve(__dirname, "../ui/app.html"),
    path.resolve(__dirname, "../../dist/ui/app.html"),
  ].filter((p): p is string => Boolean(p));

  for (const filePath of candidatePaths) {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, "utf8");
    }
  }
  return `<!doctype html><html><body style="font-family:sans-serif;padding:16px"><h2>Google Flow MCP</h2><p>Bundle UI introuvable. Lancez <code>npm run build:ui</code>.</p></body></html>`;
}

function textResult(text: string, structuredContent?: Record<string, unknown>, isError = false) {
  return {
    content: [{ type: "text" as const, text }],
    ...(structuredContent ? { structuredContent } : {}),
    ...(isError ? { isError: true } : {}),
  };
}

function formatJobSummary(job: FlowJob): string {
  const think = job.thinkingLevel ? ` | Réflexion : ${job.thinkingLevel}` : "";
  const action = job.editAction ? ` | Action : ${job.editAction}` : "";
  const lines = [
    `Tâche ${job.id} — ${job.status} (${job.stage})`,
    `Modèle : ${job.model} | Ratio : ${job.aspectRatio} | Qualité : ${job.resolution}${think}${action} | Nombre : ${job.count}`,
  ];
  if (job.projectId) lines.push(`Projet : ${job.projectId}`);
  if (job.creditsUsed !== undefined) lines.push(`Crédits utilisés : ${job.creditsUsed}`);
  if (job.outputFiles && job.outputFiles.length > 0) {
    lines.push("Images :");
    for (const f of job.outputFiles) {
      const dims = f.width && f.height ? ` (${f.width}×${f.height}, ` : " (";
      const kb = `${Math.max(1, Math.round(f.bytes / 1024))} Ko)`;
      lines.push(`- ${f.path}${dims}${kb}`);
    }
  } else if (job.outputPaths.length > 0) {
    lines.push("Images :");
    for (const p of job.outputPaths) lines.push(`- ${p}`);
  }
  if (job.contactSheetPath) {
    lines.push(`Planche contact : ${job.contactSheetPath}`);
  }
  if (job.warnings && job.warnings.length > 0) {
    lines.push("Avertissements :");
    for (const w of job.warnings) lines.push(`- ${w}`);
  }
  if (job.status === "completed" && job.outputPaths.length > 0 && !job.editAction) {
    lines.push(
      `Next step : inspecter visuellement${job.contactSheetPath ? " contact_sheet.png" : " l'image"} puis appeler flow_audit_pack({ sourceImagePath }) si une retouche ciblée est utile.`
    );
  }
  if (job.errorCode || job.errorMessage) {
    lines.push(`Erreur [${job.errorCode ?? "ERROR"}] : ${job.errorMessage ?? ""}`);
  }
  return lines.join("\n");
}

function mimeFromExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

import {
  depthOfFieldSchema,
  focalLengthSchema,
  lightingPresetSchema,
  promptSpecSchema,
  regionSchema as baseRegionSchema,
  shotTypeSchema,
  typedReferencesSchema,
} from "./flow-schemas.js";

const dataDir = parseDataDirArg(process.argv.slice(2));
const store = new FlowStore(dataDir);
const browser = new FlowBrowserManager(store);
const driver = new FlowImageDriver(store, browser);

const server = new McpServer({
  name: "google-flow-antigravity-mcp",
  version: "2.6.0",
});

const regionSchema = baseRegionSchema.optional();

async function runNb3EditTool(opts: {
  sourceImagePath: string;
  action: EditAction;
  prompt: string;
  resolution?: ImageResolution;
  outputFormat?: OutputFormat;
  strictSettings?: boolean;
  thinkingLevel?: ThinkingLevel;
  aspectRatio?: AspectRatio;
  keepOriginalAspect?: boolean;
  region?: EditRegion;
  targetObject?: string;
  colorHex?: string;
  outputDir?: string;
  maxCredits?: number;
  wait?: boolean;
  waitTimeoutMs?: number;
}) {
  try {
    const settings = store.getState().settings;
    const refPaths = validateReferenceImagePaths([opts.sourceImagePath]);
    const matchedSource = store
      .listJobs({ limit: 150 })
      .find((j) => j.outputPaths.some((p) => path.resolve(p) === refPaths[0]));

    const activeEditRules = store.getActiveRulesText("edit");
    const finalEditPrompt =
      activeEditRules.length > 0
        ? `${opts.prompt}. Mandatory rules: ${activeEditRules.join("; ")}`
        : opts.prompt;
    const job = store.createJob({
      sourceJobId: matchedSource?.id,
      prompt: finalEditPrompt,
      model: NB3_MODEL_ID,
      aspectRatio: opts.aspectRatio ?? settings.defaultAspectRatio,
      resolution: opts.resolution ?? settings.defaultResolution,
      outputFormat: opts.outputFormat ?? "auto",
      strictSettings: opts.strictSettings ?? false,
      thinkingLevel: opts.thinkingLevel ?? settings.defaultThinkingLevel ?? "medium",
      editAction: opts.action,
      editRegion: opts.region,
      targetObject: opts.targetObject,
      colorHex: opts.colorHex,
      keepOriginalAspect: opts.keepOriginalAspect ?? true,
      count: 1,
      referenceImagePaths: refPaths,
      projectId: matchedSource?.projectId || store.getState().activeProjectId,
      outputDir: opts.outputDir,
      maxCredits: opts.maxCredits ?? settings.maxCredits,
    });
    void driver.enqueueJob(job);
    if (opts.wait === false) {
      return textResult(`Action NB3 (${opts.action}) ${job.id} ajoutée à la file.`, {
        job,
        queuedAsync: true,
        state: store.getState(),
      });
    }
    const waited = await driver.waitForJobs([job.id], opts.waitTimeoutMs ?? 50000);
    const current = waited.jobs[0] ?? job;
    if (waited.timedOut) {
      return textResult(`Action NB3 (${opts.action}) ${current.id} toujours en cours.`, {
        timedOutWhileWaiting: true,
        job: current,
        state: store.getState(),
      });
    }
    return textResult(
      formatJobSummary(current),
      { job: current, state: store.getState() },
      current.status === "failed"
    );
  } catch (err) {
    const msg = sanitizeErrorMessage(err);
    const code = err instanceof FlowError ? err.code : "INVALID_INPUT";
    return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
  }
}

const toolHandlers = new Map<string, ToolHandler>();
const rawRegisterTool = server.registerTool.bind(server);
(server as unknown as { registerTool: typeof server.registerTool }).registerTool = ((
  name: string,
  config: unknown,
  handler: ToolHandler
) => {
  toolHandlers.set(name, handler);
  return (rawRegisterTool as unknown as (n: string, c: unknown, h: ToolHandler) => unknown)(
    name,
    config,
    handler
  );
}) as typeof server.registerTool;

let webStudio: WebStudioHandle | undefined;
async function ensureWebStudio(openBrowser = false): Promise<WebStudioHandle> {
  if (!webStudio) {
    const portArg = process.argv.find((a) => a.startsWith("--port="));
    const preferredPort = portArg
      ? Number(portArg.slice("--port=".length)) || 48910
      : Number(process.env.GOOGLE_FLOW_STUDIO_PORT) || 48910;
    webStudio = await startWebStudioServer({
      getHtml: loadAppHtml,
      handlers: toolHandlers,
      preferredPort,
    });
  }
  if (openBrowser) {
    openUrlInBrowser(webStudio.url);
  }
  return webStudio;
}

// UI Resource (MCP App)
server.registerResource(
  "google-flow-antigravity-mcp-app",
  APP_URI,
  {
    title: "Google Flow MCP",
    description: "Panneau latéral Google Flow MCP (galerie, compte, crédits, paramètres).",
    mimeType: "text/html;profile=mcp-app",
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: "text/html;profile=mcp-app",
        text: loadAppHtml(),
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "flow_debug_snapshot",
  {
    title: "Snapshot diagnostic DOM Flow",
    description: "Prend une capture d'écran de la page projet Flow (optionnellement après clic sur la première image) et liste les boutons/champs visibles pour calibrer l'éditeur NB3.",
    inputSchema: {
      projectId: z.string().optional(),
      clickFirstImage: z.boolean().optional().default(false),
    },
  },
  async ({ projectId, clickFirstImage }) => {
    try {
      const res = await browser.debugSnapshot({
        projectId: projectId ? parseProjectIdFromUrl(projectId) ?? projectId : undefined,
        clickFirstImage: clickFirstImage ?? false,
      });
      return textResult(
        `URL : ${res.url}\nCapture : ${res.screenshotPath}\nDOM :\n${JSON.stringify(res.domSummary, null, 2)}`,
        res
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

// --- Open Studio (pane + global entrypoint) ---
server.registerTool(
  "open_studio",
  {
    title: "Google Flow MCP",
    description: "Ouvre ou rafraîchit le panneau latéral Google Flow MCP.",
    inputSchema: {
      focusJobId: z.string().optional().describe("ID d'une tâche à mettre en avant dans la galerie."),
      notice: z.string().optional().describe("Message court à afficher en haut du panneau."),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      "com.google.antigravity/ui": {
        entrypoints: [
          { type: "aux_pane", title: "Google Flow MCP" },
          { type: "global", title: "Google Flow MCP" },
        ],
      },
    },
  },
  async ({ focusJobId, notice }) => {
    const state = store.getState();
    const studio = await ensureWebStudio(true);
    return textResult(
      notice
        ? `${notice}\nWeb Studio : ${studio.url}`
        : `Google Flow MCP Studio prêt sur ${studio.url} (${state.jobs.length} tâche(s), compte : ${state.account.status}).`,
      {
        state,
        focusJobId,
        notice,
        studioUrl: studio.url,
      }
    );
  }
);

// --- Account & Auth ---
server.registerTool(
  "flow_status",
  {
    title: "Statut Google Flow",
    description: "Vérifie l'état de connexion à Google Flow, l'email détecté, les crédits et les projets.",
    inputSchema: {
      refresh: z.boolean().optional().default(true).describe("Interroger Google Flow en direct (true) ou lire le cache local (false)."),
    },
  },
  async ({ refresh }) => {
    try {
      const result = await browser.checkStatus(refresh ?? true);
      const summary = [
        `Statut : ${result.account.status}`,
        result.account.email ? `Compte : ${result.account.email}` : undefined,
        result.account.credits !== undefined ? `Crédits : ${result.account.credits}` : undefined,
        `Projets mémorisés : ${result.projects.length}`,
        result.account.message ? `Info : ${result.account.message}` : undefined,
      ]
        .filter(Boolean)
        .join("\n");
      return textResult(summary, {
        account: result.account,
        projects: result.projects,
        state: store.getState(),
      });
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_login",
  {
    title: "Connexion manuelle Google Flow",
    description: "Ouvre une fenêtre Chromium interactive avec le profil persistant dédié pour se connecter manuellement à Google Flow (2FA/CAPTCHA gérés par l'utilisateur).",
    inputSchema: {},
  },
  async () => {
    try {
      const account = await browser.openManualLoginWindow();
      return textResult(
        account.message || "Fenêtre Chromium ouverte sur Google Flow.",
        { account, state: store.getState() }
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

// --- Models ---
server.registerTool(
  "flow_list_models",
  {
    title: "Modèles d'images Google Flow",
    description: "Liste les modèles d'images, ratios d'aspect et résolutions supportés.",
    inputSchema: {},
  },
  async () => {
    const modelsText = IMAGE_MODELS.map(
      (m) =>
        `- ${m.id} (${m.resolutions.join("/")}) : ${m.description}\n  ↳ ${m.estimatedLimits.poolLabel} — Free : ${m.estimatedLimits.freeDaily} | Pro : ${m.estimatedLimits.proDaily} | Ultra : ${m.estimatedLimits.ultraDaily}`
    ).join("\n");
    return textResult(
      `Modèles :\n${modelsText}\n\nRatios : ${ASPECT_RATIOS.join(", ")}\nRésolutions : 1k, 2k`,
      { models: IMAGE_MODELS, aspectRatios: ASPECT_RATIOS, resolutions: ["1k", "2k"] }
    );
  }
);

// --- Projects ---
server.registerTool(
  "flow_list_projects",
  {
    title: "Lister les projets Flow",
    description: "Liste les projets Google Flow mémorisés et le projet actif.",
    inputSchema: {},
  },
  async () => {
    const state = store.getState();
    const lines =
      state.projects.length === 0
        ? ["Aucun projet mémorisé. Utilisez flow_status ou flow_create_project."]
        : state.projects.map(
            (p) => `${p.id === state.activeProjectId ? "*" : "-"} ${p.name} (${p.id})`
          );
    return textResult(lines.join("\n"), {
      activeProjectId: state.activeProjectId,
      projects: state.projects,
    });
  }
);

server.registerTool(
  "flow_create_project",
  {
    title: "Créer un projet Flow",
    description: "Crée un nouveau projet dans Google Flow et le définit comme projet actif.",
    inputSchema: {
      name: z.string().optional().describe("Nom indicatif mémorisé localement."),
    },
  },
  async ({ name }) => {
    try {
      const project = await browser.createProject(name);
      return textResult(`Projet créé et actif : ${project.name} (${project.id})\n${project.url}`, {
        project,
        state: store.getState(),
      });
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_select_project",
  {
    title: "Sélectionner un projet Flow",
    description: "Définit le projet Flow actif à partir de son ID ou de son URL /project/<id>.",
    inputSchema: {
      projectIdOrUrl: z.string().describe("UUID du projet ou URL complète Google Flow."),
    },
  },
  async ({ projectIdOrUrl }) => {
    const id = parseProjectIdFromUrl(projectIdOrUrl);
    if (!id) {
      return textResult(
        "ID ou URL de projet invalide (format attendu : UUID ou https://flow.google.com/project/<uuid>).",
        { errorCode: "INVALID_INPUT" },
        true
      );
    }
    const existing = store.getState().projects.find((p) => p.id === id);
    if (!existing) {
      store.upsertProjects([
        {
          id,
          name: `Projet ${id.slice(0, 8)}`,
          url: `https://flow.google.com/project/${id}`,
          updatedAt: new Date().toISOString(),
        },
      ]);
    }
    const active = store.setActiveProject(id);
    return textResult(`Projet actif : ${active?.name ?? id} (${id})`, {
      activeProjectId: id,
      project: active,
    });
  }
);

function applyPreset(
  presetNameOrId: string | undefined,
  prompt: string,
  opts: {
    model?: string;
    aspectRatio?: AspectRatio;
    resolution?: ImageResolution;
    thinkingLevel?: ThinkingLevel;
    count?: number;
  }
) {
  const settings = store.getState().settings;
  const preset = presetNameOrId ? store.resolvePreset(presetNameOrId) : undefined;
  const finalPrompt =
    preset?.styleSuffix && !prompt.includes(preset.styleSuffix)
      ? `${prompt.trim()}, ${preset.styleSuffix.trim()}`
      : prompt.trim();
  return {
    presetId: preset?.id,
    prompt: finalPrompt,
    model: opts.model || preset?.model || settings.defaultModel,
    aspectRatio: (opts.aspectRatio || preset?.aspectRatio || settings.defaultAspectRatio) as AspectRatio,
    resolution: (opts.resolution || preset?.resolution || settings.defaultResolution) as ImageResolution,
    thinkingLevel: (opts.thinkingLevel || preset?.thinkingLevel || settings.defaultThinkingLevel || "medium") as ThinkingLevel,
    count: opts.count ?? preset?.count ?? 1,
  };
}

// --- Prompt Validation (Dry-run) ---
server.registerTool(
  "flow_validate_prompt",
  {
    title: "Valider et compiler un prompt (dry-run)",
    description: "Compile un promptSpec, détecte les contradictions et références implicites (lintPromptSpec) et prévisualise les règles actives sans consommer de quota ni de crédits.",
    inputSchema: {
      prompt: z.string().optional(),
      promptSpec: promptSpecSchema,
      references: typedReferencesSchema,
      shotType: shotTypeSchema,
      focalLength: focalLengthSchema,
      depthOfField: depthOfFieldSchema,
      lightingPreset: lightingPresetSchema,
      scope: z.enum(["generate", "edit"]).optional().default("generate"),
    },
  },
  async (args) => {
    const compiled = compilePromptSpec({
      prompt: args.prompt,
      spec: args.promptSpec as PromptSpec | undefined,
      shotType: args.shotType as ShotType | undefined,
      focalLength: args.focalLength as FocalLength | undefined,
      depthOfField: args.depthOfField as DepthOfField | undefined,
      lightingPreset: args.lightingPreset as LightingPreset | undefined,
      references: args.references as TypedReference[] | undefined,
    });
    const warnings = lintPromptSpec({
      prompt: args.prompt,
      spec: args.promptSpec as PromptSpec | undefined,
    });
    const activeRules = store.getActiveRulesText(args.scope ?? "generate");
    const finalPrompt =
      activeRules.length > 0 && compiled
        ? `${compiled}. Mandatory rules: ${activeRules.join("; ")}`
        : compiled;
    const lines = [
      `Longueur finale : ${finalPrompt.length} caractères`,
      `Règles actives (${args.scope ?? "generate"}) : ${activeRules.length}`,
      warnings.length > 0
        ? `Alertes (${warnings.length}) :\n- ${warnings.join("\n- ")}`
        : "Alertes : aucune (brief propre).",
      "",
      finalPrompt || "(prompt vide)",
    ];
    return textResult(lines.join("\n"), {
      valid: Boolean(compiled) && warnings.length === 0,
      compiledPrompt: compiled,
      finalPrompt,
      activeRulesCount: activeRules.length,
      warnings,
    });
  }
);

// --- Image Generation ---
server.registerTool(
  "flow_generate_image",
  {
    title: "Générer une image Google Flow",
    description: "Génère 1 à 4 images à partir d'un prompt sur Google Flow, avec support des presets, images de référence, ratio, résolution 1k/2k, projet, dossier de sortie optionnel, plafond de crédits et mode asynchrone.",
    inputSchema: {
      prompt: z.string().optional().describe("Description libre (optionnelle si promptSpec est fourni)."),
      promptSpec: promptSpecSchema,
      references: typedReferencesSchema,
      shotType: shotTypeSchema,
      focalLength: focalLengthSchema,
      depthOfField: depthOfFieldSchema,
      lightingPreset: lightingPresetSchema,
      preset: z.string().optional().describe("ID ou nom d'un preset sauvegardé (applique modèle, ratio, résolution et styleSuffix)."),
      model: z.string().optional().describe("Modèle (ex. Nano Banana 3, Nano Banana 2.1, Nano Banana 2 Lite)."),
      aspectRatio: z.enum(ASPECT_RATIOS).optional().describe("Format / ratio d'aspect."),
      resolution: z.enum(["1k", "2k"]).optional().describe("Qualité / résolution de sortie."),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto").describe("Format de sortie local (pour 'png'/'webp', conversion locale depuis le flux Flow évitant la recompression ultérieure)."),
      strictSettings: z.boolean().optional().default(false).describe("Échouer immédiatement avant soumission si aspectRatio/resolution/model/thinkingLevel n'est pas confirmé dans Flow."),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().describe("Niveau de réflexion Nano Banana 3 (low, medium, high)."),
      count: z.number().int().min(1).max(4).optional().describe("Nombre d'images (1 à 4)."),
      referenceImagePaths: z.array(z.string()).optional().describe("Chemins absolus d'images locales de référence."),
      projectId: z.string().optional().describe("ID ou URL d'un projet Flow cible."),
      outputDir: z.string().optional().describe("Dossier de sortie personnalisé (un sous-dossier par tâche y sera créé)."),
      maxCredits: z.number().int().min(0).optional().describe("Plafond de crédits autorisé pour cette tâche."),
      autoSwitchAccountOnQuota: z.boolean().optional().default(false).describe("Basculer automatiquement vers un autre compte Google disponible en cas de QUOTA_REACHED."),
      autoFallbackModel: z.string().optional().describe("Modèle de secours (ex. Nano Banana 2.1) utilisé automatiquement en cas de QUOTA_REACHED."),
      includePreview: z.boolean().optional().default(false).describe("Inclure un aperçu image base64 dans la réponse MCP."),
      wait: z.boolean().optional().default(true).describe("Attendre la fin (true) ou retourner immédiatement le jobId (false)."),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000).describe("Délai max d'attente en ms avant de retourner en arrière-plan."),
    },
  },
  async (args) => {
    try {
      const compiledPrompt = compilePromptSpec({
        prompt: args.prompt,
        spec: args.promptSpec as PromptSpec | undefined,
        shotType: args.shotType as ShotType | undefined,
        focalLength: args.focalLength as FocalLength | undefined,
        depthOfField: args.depthOfField as DepthOfField | undefined,
        lightingPreset: args.lightingPreset as LightingPreset | undefined,
        references: args.references as TypedReference[] | undefined,
      });
      const specWarnings = lintPromptSpec({
        prompt: args.prompt,
        spec: args.promptSpec as PromptSpec | undefined,
      });
      if (!compiledPrompt) {
        return textResult(
          "Fournissez un prompt ou un promptSpec non vide.",
          { errorCode: "INVALID_INPUT" },
          true
        );
      }
      const settings = store.getState().settings;
      const mergedRefPaths = [
        ...(args.referenceImagePaths ?? []),
        ...(args.references?.map((r) => r.path) ?? []),
      ];
      const refPaths = validateReferenceImagePaths(mergedRefPaths);
      const resolvedProjectId = args.projectId
        ? parseProjectIdFromUrl(args.projectId) ?? args.projectId
        : store.getState().activeProjectId;

      const resolved = applyPreset(args.preset, compiledPrompt, args);
      const activeRules = store.getActiveRulesText("generate");
      const finalPrompt =
        activeRules.length > 0
          ? `${resolved.prompt}. Mandatory rules: ${activeRules.join("; ")}`
          : resolved.prompt;
      const job = store.createJob({
        presetId: resolved.presetId,
        prompt: finalPrompt,
        model: resolved.model,
        aspectRatio: resolved.aspectRatio,
        resolution: resolved.resolution,
        outputFormat: args.outputFormat ?? "auto",
        strictSettings: args.strictSettings ?? false,
        thinkingLevel: resolved.thinkingLevel,
        count: resolved.count,
        referenceImagePaths: refPaths,
        projectId: resolvedProjectId,
        outputDir: args.outputDir,
        maxCredits: args.maxCredits ?? settings.maxCredits,
      });

      void driver.enqueueJob(job);

      if (args.wait === false) {
        return textResult(
          `Tâche ${job.id} ajoutée à la file d'attente (arrière-plan). Utilisez flow_get_job({ jobId: "${job.id}" }) pour suivre sa progression.`,
          { job, queuedAsync: true, state: store.getState() }
        );
      }

      const waited = await driver.waitForJobs([job.id], args.waitTimeoutMs ?? 50000);
      let current = waited.jobs[0] ?? job;
      if (waited.timedOut) {
        return textResult(
          `Tâche ${current.id} toujours en cours (${current.stage}). Continue en arrière-plan ; interrogez flow_get_job({ jobId: "${current.id}" }).`,
          { timedOutWhileWaiting: true, job: current, state: store.getState() }
        );
      }

      // Optional automatic fallback on QUOTA_REACHED (multi-account or fallback model)
      const fallbackNotes: string[] = [];
      if (current.status === "failed" && current.errorCode === "QUOTA_REACHED") {
        if (args.autoSwitchAccountOnQuota) {
          const { activeAccountId, accounts } = store.listAccounts();
          const alt = accounts.find((a) => {
            if (a.id === activeAccountId || a.status !== "logged_in") return false;
            const q = store.getModelQuotas({ windowHours: 24, accountId: a.id });
            const mInfo = q.models.find((m) => m.model.toLowerCase() === current.model.toLowerCase());
            return mInfo?.status !== "quota_reached";
          });
          if (alt) {
            await browser.closeAll();
            store.switchAccount(alt.id);
            fallbackNotes.push(`Quota atteint : bascule automatique vers le compte "${alt.label}" (${alt.id}).`);
            const retryJob = store.createJob({
              presetId: resolved.presetId,
              prompt: resolved.prompt,
              model: resolved.model,
              aspectRatio: resolved.aspectRatio,
              resolution: resolved.resolution,
              outputFormat: args.outputFormat ?? "auto",
              strictSettings: args.strictSettings ?? false,
              thinkingLevel: resolved.thinkingLevel,
              count: resolved.count,
              referenceImagePaths: refPaths,
              projectId: store.getState().activeProjectId,
              outputDir: args.outputDir,
              maxCredits: args.maxCredits ?? settings.maxCredits,
            });
            void driver.enqueueJob(retryJob);
            const retryWaited = await driver.waitForJobs([retryJob.id], args.waitTimeoutMs ?? 50000);
            current = retryWaited.jobs[0] ?? retryJob;
          }
        }
        if (
          current.status === "failed" &&
          current.errorCode === "QUOTA_REACHED" &&
          args.autoFallbackModel &&
          args.autoFallbackModel.trim().toLowerCase() !== current.model.toLowerCase()
        ) {
          const fbModel = args.autoFallbackModel.trim();
          fallbackNotes.push(`Quota atteint : bascule automatique vers le modèle "${fbModel}".`);
          const fbJob = store.createJob({
            presetId: resolved.presetId,
            prompt: resolved.prompt,
            model: fbModel,
            aspectRatio: resolved.aspectRatio,
            resolution: resolved.resolution,
            outputFormat: args.outputFormat ?? "auto",
            strictSettings: args.strictSettings ?? false,
            thinkingLevel: resolved.thinkingLevel,
            count: resolved.count,
            referenceImagePaths: refPaths,
            projectId: store.getState().activeProjectId,
            outputDir: args.outputDir,
            maxCredits: args.maxCredits ?? settings.maxCredits,
          });
          void driver.enqueueJob(fbJob);
          const fbWaited = await driver.waitForJobs([fbJob.id], args.waitTimeoutMs ?? 50000);
          current = fbWaited.jobs[0] ?? fbJob;
        }
      }

      const summaryParts = [formatJobSummary(current)];
      if (fallbackNotes.length > 0) summaryParts.push(...fallbackNotes);
      if (specWarnings.length > 0) {
        summaryParts.push(`Alertes brief :\n- ${specWarnings.join("\n- ")}`);
      }
      const content: Array<
        | { type: "text"; text: string }
        | { type: "image"; data: string; mimeType: string }
      > = [{ type: "text", text: summaryParts.join("\n") }];

      if (args.includePreview && current.outputPaths.length > 0) {
        const first = current.outputPaths[0];
        if (fs.existsSync(first)) {
          content.push({
            type: "image",
            data: fs.readFileSync(first).toString("base64"),
            mimeType: mimeFromExt(first),
          });
        }
      }

      return {
        content,
        structuredContent: { job: current, state: store.getState() },
        ...(current.status === "failed" ? { isError: true } : {}),
      };
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "INVALID_INPUT";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_batch_generate",
  {
    title: "Générer des images en batch",
    description: "Génère plusieurs prompts d'images en file d'attente sur Google Flow, avec support asynchrone (wait/waitTimeoutMs), presets, promptSpec, references, outputFormat, thinkingLevel et strictSettings.",
    inputSchema: {
      items: z
        .array(
          z.object({
            prompt: z.string().optional(),
            promptSpec: promptSpecSchema,
            references: typedReferencesSchema,
            aspectRatio: z.enum(ASPECT_RATIOS).optional(),
            resolution: z.enum(["1k", "2k"]).optional(),
            thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional(),
            outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional(),
            count: z.number().int().min(1).max(4).optional(),
            referenceImagePaths: z.array(z.string()).optional(),
          })
        )
        .min(1)
        .max(10)
        .describe("Liste de 1 à 10 éléments à générer."),
      preset: z.string().optional().describe("ID ou nom d'un preset appliqué à tout le batch."),
      model: z.string().optional().describe("Modèle par défaut pour le batch."),
      aspectRatio: z.enum(ASPECT_RATIOS).optional().describe("Ratio par défaut pour le batch."),
      resolution: z.enum(["1k", "2k"]).optional().describe("Résolution par défaut pour le batch."),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().describe("Niveau de réflexion par défaut pour le batch."),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto").describe("Format de sortie local par défaut (conversion locale depuis le flux Flow)."),
      strictSettings: z.boolean().optional().default(false).describe("Échouer immédiatement avant soumission si un réglage Flow n'est pas confirmé."),
      projectId: z.string().optional().describe("Projet Flow cible."),
      outputDir: z.string().optional().describe("Dossier de sortie personnalisé."),
      maxCredits: z.number().int().min(0).optional().describe("Plafond de crédits par tâche."),
      wait: z.boolean().optional().default(true).describe("Attendre la fin du batch ou retourner immédiatement batchId."),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000).describe("Délai max d'attente en ms."),
    },
  },
  async (args) => {
    try {
      const batchId = `batch_${Date.now()}`;
      const settings = store.getState().settings;
      const resolvedProjectId = args.projectId
        ? parseProjectIdFromUrl(args.projectId) ?? args.projectId
        : store.getState().activeProjectId;

      const created: FlowJob[] = [];
      for (const item of args.items) {
        const compiledPrompt = compilePromptSpec({
          prompt: item.prompt,
          spec: item.promptSpec as PromptSpec | undefined,
          references: item.references as TypedReference[] | undefined,
        });
        if (!compiledPrompt) {
          return textResult(
            "Chaque élément du batch doit fournir un prompt ou un promptSpec non vide.",
            { errorCode: "INVALID_INPUT" },
            true
          );
        }
        const mergedRefs = [
          ...(item.referenceImagePaths ?? []),
          ...(item.references?.map((r) => r.path) ?? []),
        ];
        const refPaths = validateReferenceImagePaths(mergedRefs);
        const resolved = applyPreset(args.preset, compiledPrompt, {
          model: args.model,
          aspectRatio: item.aspectRatio || args.aspectRatio,
          resolution: item.resolution || args.resolution,
          thinkingLevel: item.thinkingLevel || args.thinkingLevel,
          count: item.count,
        });
        const activeBatchRules = store.getActiveRulesText("generate");
        const finalBatchPrompt =
          activeBatchRules.length > 0
            ? `${resolved.prompt}. Mandatory rules: ${activeBatchRules.join("; ")}`
            : resolved.prompt;
        const job = store.createJob({
          batchId,
          presetId: resolved.presetId,
          prompt: finalBatchPrompt,
          model: resolved.model,
          aspectRatio: resolved.aspectRatio,
          resolution: resolved.resolution,
          outputFormat: item.outputFormat || args.outputFormat || "auto",
          strictSettings: args.strictSettings ?? false,
          thinkingLevel: resolved.thinkingLevel,
          count: resolved.count,
          referenceImagePaths: refPaths,
          projectId: resolvedProjectId,
          outputDir: args.outputDir,
          maxCredits: args.maxCredits ?? settings.maxCredits,
        });
        created.push(job);
        void driver.enqueueJob(job);
      }

      if (args.wait === false) {
        return textResult(
          `Batch ${batchId} lancé en arrière-plan (${created.length} tâche(s)). Suivez-le avec flow_list_jobs({ batchId: "${batchId}" }).`,
          { batchId, queuedAsync: true, jobs: created, state: store.getState() }
        );
      }

      const waited = await driver.waitForJobs(
        created.map((j) => j.id),
        args.waitTimeoutMs ?? 50000
      );
      if (waited.timedOut) {
        const doneCount = waited.jobs.filter((r) => r.status === "completed").length;
        return textResult(
          `Batch ${batchId} toujours en cours (${doneCount}/${created.length} terminée(s)). Continue en arrière-plan ; suivez-le avec flow_list_jobs({ batchId: "${batchId}" }).`,
          { batchId, timedOutWhileWaiting: true, jobs: waited.jobs, state: store.getState() }
        );
      }

      const okCount = waited.jobs.filter((r) => r.status === "completed").length;
      const summary = [
        `Batch ${batchId} terminé : ${okCount}/${args.items.length} réussie(s).`,
        ...waited.jobs.map((r) => `\n${formatJobSummary(r)}`),
      ].join("\n");

      return textResult(
        summary,
        { batchId, jobs: waited.jobs, state: store.getState() },
        okCount === 0
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "INVALID_INPUT";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

// --- Edit & Variations (Nano Banana 3 Editor) ---
server.registerTool(
  "flow_edit_image",
  {
    title: "Éditer une image (Nano Banana 3)",
    description: "Modifie une image locale via le nouvel éditeur Google Flow en forçant Nano Banana 3, avec niveau de réflexion (low/medium/high), format D'origine et zone optionnelle.",
    inputSchema: {
      sourceImagePath: z.string().describe("Chemin absolu de l'image source à modifier."),
      prompt: z.string().min(1).describe("Instruction de modification."),
      changeOnly: z.string().optional().describe("Ce qui doit changer UNIQUEMENT dans la zone."),
      preserveList: z.array(z.string()).optional().describe("Éléments à préserver strictement intacts."),
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      keepOriginalAspect: z.boolean().optional().default(true),
      aspectRatio: z.enum(ASPECT_RATIOS).optional(),
      region: regionSchema,
      targetObject: z.string().optional().describe("Nom d'un objet auto-segmenté par Flow (via flow_list_objects)."),
      autoCompare: z.boolean().optional().default(true).describe("Générer automatiquement la planche Avant | Après | Différence rouge après une retouche ciblée."),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) => {
    const res = await runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "prompt",
      prompt: compileEditInstruction({
        prompt: args.prompt,
        changeOnly: args.changeOnly,
        preserveList: args.preserveList,
        targetObject: args.targetObject,
        region: args.region,
      }),
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      aspectRatio: args.aspectRatio,
      keepOriginalAspect: args.keepOriginalAspect,
      region: args.region,
      targetObject: args.targetObject,
      outputDir: args.outputDir,
      maxCredits: args.maxCredits,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    });
    const sc = res.structuredContent as { job?: FlowJob } | undefined;
    const shouldCompare =
      args.autoCompare !== false &&
      Boolean(args.region || args.targetObject) &&
      !res.isError &&
      Boolean(sc?.job?.outputPaths?.length);
    if (shouldCompare && sc?.job?.outputPaths?.length) {
      try {
        const cmp = await driver.compareImages(
          args.sourceImagePath,
          sc.job.outputPaths[0],
          args.region
        );
        const extra = `\nAuto-compare : ${cmp.outputPath}\nPixels modifiés — global: ${cmp.totalChangedPct}%${
          cmp.insideRegionChangedPct !== undefined ? `, zone: ${cmp.insideRegionChangedPct}%` : ""
        }${cmp.outsideRegionChangedPct !== undefined ? `, hors zone: ${cmp.outsideRegionChangedPct}%` : ""}`;
        const prevText = res.content[0]?.type === "text" ? res.content[0].text : "";
        return textResult(`${prevText}${extra}`, { ...sc, compare: cmp });
      } catch {
        // return original edit result if compare fails
      }
    }
    return res;
  }
);

server.registerTool(
  "flow_zoom_grid",
  {
    title: "Zoom quadrillé (coordonnées globales)",
    description: "Découpe et agrandit une petite zone d'une image avec une grille de coordonnées GLOBALES pour retoucher un détail fin (œil, main, boucle, texte) au pixel près.",
    inputSchema: {
      sourceImagePath: z.string(),
      region: z.object({
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        width: z.number().min(0.05).max(1),
        height: z.number().min(0.05).max(1),
      }),
      step: z.number().min(0.01).max(0.25).optional().default(0.05),
    },
  },
  async ({ sourceImagePath, region, step }) => {
    try {
      const res = await driver.makeZoomGrid(sourceImagePath, region, step ?? 0.05);
      return textResult(
        `Zoom quadrillé généré (${res.width}×${res.height}, pas ${res.step}) : ${res.outputPath}`,
        res
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_compare_images",
  {
    title: "Comparer Avant / Après (diff rouge)",
    description: "Génère une image triple Avant | Après | Carte de différence rouge et calcule le % de pixels modifiés global, DANS la zone et HORS de la zone.",
    inputSchema: {
      beforePath: z.string(),
      afterPath: z.string(),
      region: regionSchema,
      threshold: z.number().int().min(1).max(200).optional().default(24),
    },
  },
  async ({ beforePath, afterPath, region, threshold }) => {
    try {
      const res = await driver.compareImages(beforePath, afterPath, region, threshold ?? 24);
      const lines = [
        `Comparatif généré (${res.width}×${res.height}) : ${res.outputPath}`,
        `Pixels modifiés (global) : ${res.totalChangedPct}%`,
      ];
      if (res.insideRegionChangedPct !== undefined) {
        lines.push(`Dans la zone : ${res.insideRegionChangedPct}%`);
      }
      if (res.outsideRegionChangedPct !== undefined) {
        lines.push(`Hors de la zone : ${res.outsideRegionChangedPct}%`);
      }
      return textResult(lines.join("\n"), res);
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_list_objects",
  {
    title: "Lister les objets détectés (NB3)",
    description: "Ouvre l'image dans l'éditeur Flow et retourne tous les objets auto-segmentés (button.segment-box) avec leur nom et leur boîte {x, y, width, height} normalisée.",
    inputSchema: {
      sourceImagePath: z.string().describe("Chemin absolu de l'image à inspecter."),
    },
  },
  async ({ sourceImagePath }) => {
    try {
      const res = await driver.listObjects(sourceImagePath);
      const lines =
        res.objects.length === 0
          ? ["Aucun objet auto-segmenté détecté sur cette image."]
          : res.objects.map(
              (o) =>
                `- ${o.label} : { x: ${o.region.x}, y: ${o.region.y}, width: ${o.region.width}, height: ${o.region.height} }`
            );
      return textResult(lines.join("\n"), res);
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_audit_pack",
  {
    title: "Audit complet d'une image (1 appel)",
    description: "Prépare tout pour l'auto-critique IA en 1 appel : grille 10×10, objets auto-segmentés NB3, dimensions/poids, checklist qualité et nextStep.",
    inputSchema: {
      sourceImagePath: z.string().describe("Chemin absolu de l'image à auditer."),
      step: z.number().min(0.05).max(0.5).optional().default(0.1),
    },
  },
  async ({ sourceImagePath, step }) => {
    try {
      const grid = await driver.makeGridOverlay(sourceImagePath, step ?? 0.1);
      let objects: Array<{ label: string; region: EditRegion }> = [];
      let objectsWarning: string | undefined;
      try {
        const objRes = await driver.listObjects(sourceImagePath);
        objects = objRes.objects;
      } catch (err) {
        objectsWarning = `Objets non récupérés : ${sanitizeErrorMessage(err)}`;
      }
      const kb = Math.max(1, Math.round(fs.statSync(sourceImagePath).size / 1024));
      const qaChecklist = [
        "Physique & gravité : aucun objet flottant illogique, contacts au sol, ombres et reflets cohérents.",
        "Anatomie & détails : mains/doigts, yeux, visage, boucles et proportions corrects.",
        "Fidélité au brief : design exact demandé (ex. jeu vidéo vs film), palette et style.",
        "Composition & artefacts : perspective propre, texte lisible sans faute, zéro glitch.",
      ];
      const objLines =
        objects.length === 0
          ? ["- Aucun objet auto-segmenté (utilisez les coordonnées de la grille 10×10)."]
          : objects.map(
              (o) =>
                `- ${o.label} : { x: ${o.region.x}, y: ${o.region.y}, width: ${o.region.width}, height: ${o.region.height} }`
            );
      const nextStep =
        "Lire la grille via read_file. Si un défaut est détecté, appeler flow_edit_image({ sourceImagePath, region/targetObject, changeOnly, preserveList, thinkingLevel: 'high', autoCompare: true, wait: true }).";
      const summary = [
        `Audit prêt : ${grid.width}×${grid.height} (${kb} Ko)`,
        `Grille : ${grid.outputPath}`,
        `Objets détectés (${objects.length}) :`,
        ...objLines,
        ...(objectsWarning ? [`Note : ${objectsWarning}`] : []),
        `Checklist :\n- ${qaChecklist.join("\n- ")}`,
        `Next step : ${nextStep}`,
      ].join("\n");
      return textResult(summary, {
        sourceImagePath,
        width: grid.width,
        height: grid.height,
        kb,
        gridPath: grid.outputPath,
        objects,
        qaChecklist,
        nextStep,
      });
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_slice_sheet",
  {
    title: "Découper & détourer une spritesheet (sharp)",
    description: "Découpe une grille rows×cols en tuiles PNG transparentes : flood-fill chroma-key, perçage des trous fermés strictement purs, défrangeage bordure, auto-trim + paddingPx centré et smart downscale préservant les contours 1px. Tourne en Node pur (< 100 ms, sans verrou Playwright).",
    inputSchema: {
      sourceImagePath: z.string().describe("Chemin absolu de la spritesheet."),
      rows: z.number().int().min(1).max(16),
      cols: z.number().int().min(1).max(16),
      targetSize: z.number().int().min(8).max(512).optional().describe("Taille carrée de sortie en pixels (ex. 16, 32, 64)."),
      chromaKey: z.string().optional().default("#FF00FF").describe("Couleur de fond à supprimer (ex. #FF00FF)."),
      tolerance: z.number().min(0).max(180).optional().default(55),
      protectInnerColor: z.boolean().optional().default(true).describe("Flood-fill depuis les bords uniquement pour protéger les couleurs internes."),
      removeInnerPureHoles: z.boolean().optional().default(true).describe("Percer les trous fermés composés uniquement de chroma strictement pur (ex. anneau de câble, trou d'engrenage)."),
      autoTrim: z.boolean().optional().describe("Recadrer sur la boîte englobante non-transparente avant resize (défaut true si chromaKey)."),
      paddingPx: z.number().int().min(0).max(64).optional().default(2).describe("Marge de respiration en pixels autour du sprite centré."),
      prefix: z.string().optional().default("tile"),
      outputDir: z.string().optional(),
    },
  },
  async (args) => {
    try {
      const resolved = validateReferenceImagePaths([args.sourceImagePath])[0];
      const outDir = args.outputDir
        ? path.resolve(args.outputDir)
        : store.getJobOutputDir(`slice_${Date.now()}`);
      const res = await sliceSpriteSheetLocal({
        sourceImagePath: resolved,
        outDir,
        rows: args.rows,
        cols: args.cols,
        targetSize: args.targetSize,
        chromaKey: args.chromaKey,
        tolerance: args.tolerance,
        protectInnerColor: args.protectInnerColor,
        removeInnerPureHoles: args.removeInnerPureHoles,
        autoTrim: args.autoTrim,
        paddingPx: args.paddingPx,
        prefix: args.prefix,
      });
      const lines = [
        `Spritesheet découpée : ${res.tilePaths.length} tuile(s) (${res.rows}×${res.cols})${
          res.targetSize ? ` en ${res.targetSize}×${res.targetSize}` : ""
        }`,
        `Dossier : ${outDir}`,
        ...(res.contactSheetPath ? [`Planche contact : ${res.contactSheetPath}`] : []),
      ];
      return textResult(lines.join("\n"), res);
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_make_grid",
  {
    title: "Générer une grille de coordonnées",
    description: "Superpose une grille de coordonnées normalisées (par défaut 10×10, pas 0.1) sur une image pour aider l'IA à viser une zone précise avant flow_edit_image.",
    inputSchema: {
      sourceImagePath: z.string(),
      step: z.number().min(0.05).max(0.5).optional().default(0.1),
    },
  },
  async ({ sourceImagePath, step }) => {
    try {
      const res = await driver.makeGridOverlay(sourceImagePath, step ?? 0.1);
      return textResult(
        `Grille générée (${res.width}×${res.height}, pas ${res.step}) : ${res.outputPath}`,
        res
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_multi_edit",
  {
    title: "Édition multi-zones chaînée (NB3)",
    description: "Applique plusieurs modifications ciblées NB3 à la suite sur une même image en chaînant chaque résultat vers l'étape suivante.",
    inputSchema: {
      sourceImagePath: z.string(),
      edits: z
        .array(
          z.object({
            action: z
              .enum(["prompt", "remove_background", "extract", "delete_object", "recolor", "crop"])
              .optional()
              .default("prompt"),
            prompt: z.string().min(1),
            region: regionSchema,
            targetObject: z.string().optional(),
            colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
          })
        )
        .min(1)
        .max(6),
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
    },
  },
  async (args) => {
    let currentSource = args.sourceImagePath;
    const steps: FlowJob[] = [];
    for (let i = 0; i < args.edits.length; i++) {
      const e = args.edits[i];
      const res = await runNb3EditTool({
        sourceImagePath: currentSource,
        action: e.action ?? "prompt",
        prompt: e.prompt,
        region: e.region,
        targetObject: e.targetObject,
        colorHex: e.colorHex,
        resolution: args.resolution,
        thinkingLevel: args.thinkingLevel,
        outputDir: args.outputDir,
        maxCredits: args.maxCredits,
        wait: true,
        waitTimeoutMs: 120000,
      });
      const sc = res.structuredContent as { job?: FlowJob } | undefined;
      if (sc?.job) steps.push(sc.job);
      if (res.isError || !sc?.job?.outputPaths?.length) {
        return textResult(
          `Édition multi-zones interrompue à l'étape ${i + 1}/${args.edits.length}.\n${steps.map(formatJobSummary).join("\n\n")}`,
          { completedSteps: steps.length - 1, jobs: steps, state: store.getState() },
          true
        );
      }
      currentSource = sc.job.outputPaths[0];
    }
    return textResult(
      `Édition multi-zones terminée (${steps.length}/${args.edits.length}).\nImage finale : ${currentSource}\n\n${steps.map(formatJobSummary).join("\n\n")}`,
      { finalImagePath: currentSource, jobs: steps, state: store.getState() }
    );
  }
);

server.registerTool(
  "flow_remove_bg",
  {
    title: "Supprimer l'arrière-plan (NB3)",
    description: "Supprime l'arrière-plan d'une image via l'outil NB3 de Google Flow.",
    inputSchema: {
      sourceImagePath: z.string(),
      target: z.string().optional().describe("Objet principal à conserver si pertinent."),
      region: regionSchema,
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) =>
    runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "remove_background",
      prompt: args.target
        ? `Remove background and keep only ${args.target}`
        : "Remove the background cleanly",
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      region: args.region,
      outputDir: args.outputDir,
      maxCredits: args.maxCredits,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    })
);

server.registerTool(
  "flow_extract_object",
  {
    title: "Extraire un objet (NB3)",
    description: "Extrait un objet précis d'une image via l'outil Extraire NB3 de Google Flow.",
    inputSchema: {
      sourceImagePath: z.string(),
      target: z.string().min(1).describe("Description de l'objet à extraire."),
      region: regionSchema,
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) =>
    runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "extract",
      prompt: `Extract ${args.target} cleanly on a transparent or isolated background`,
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      region: args.region,
      outputDir: args.outputDir,
      maxCredits: args.maxCredits,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    })
);

server.registerTool(
  "flow_delete_object",
  {
    title: "Supprimer un objet (NB3)",
    description: "Supprime un objet ou texte ciblé d'une image via l'outil NB3 de Google Flow.",
    inputSchema: {
      sourceImagePath: z.string(),
      target: z.string().min(1).describe("Nom ou description de l'objet à supprimer (ex. \"logo text\")."),
      region: regionSchema,
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) =>
    runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "delete_object",
      prompt: `Remove "${args.target}" completely and fill naturally`,
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      region: args.region,
      outputDir: args.outputDir,
      maxCredits: args.maxCredits,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    })
);

server.registerTool(
  "flow_recolor",
  {
    title: "Recolorer un objet / zone (NB3)",
    description: "Change la couleur d'un objet ou d'une zone via le sélecteur hex NB3 de Google Flow.",
    inputSchema: {
      sourceImagePath: z.string(),
      target: z.string().min(1).describe("Objet ou zone à recolorer."),
      colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).describe("Couleur hexadécimale (ex. #10B981)."),
      region: regionSchema,
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      maxCredits: z.number().int().min(0).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) =>
    runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "recolor",
      prompt: `Recolor ${args.target} to ${args.colorHex}`,
      colorHex: args.colorHex,
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      region: args.region,
      outputDir: args.outputDir,
      maxCredits: args.maxCredits,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    })
);

server.registerTool(
  "flow_crop_image",
  {
    title: "Recadrer une image (Flow)",
    description: "Recadre une image via l'outil de recadrage natif Google Flow (16:9, 9:16, 1:1 ou libre).",
    inputSchema: {
      sourceImagePath: z.string(),
      aspectRatio: z.enum(["16:9", "9:16", "1:1", "4:3", "3:4"]).default("16:9"),
      resolution: z.enum(["1k", "2k"]).optional().default("2k"),
      outputFormat: z.enum(["auto", "png", "jpg", "webp"]).optional().default("auto"),
      strictSettings: z.boolean().optional().default(false),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional().default("medium"),
      outputDir: z.string().optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) =>
    runNb3EditTool({
      sourceImagePath: args.sourceImagePath,
      action: "crop",
      prompt: `Crop image to ${args.aspectRatio}`,
      aspectRatio: args.aspectRatio,
      keepOriginalAspect: false,
      resolution: args.resolution,
      outputFormat: args.outputFormat,
      strictSettings: args.strictSettings,
      thinkingLevel: args.thinkingLevel,
      outputDir: args.outputDir,
      wait: args.wait,
      waitTimeoutMs: args.waitTimeoutMs,
    })
);

server.registerTool(
  "flow_generate_variations",
  {
    title: "Générer des variations",
    description: "Crée plusieurs variations d'une tâche existante (en réutilisant son prompt et optionnellement son image comme référence).",
    inputSchema: {
      jobId: z.string().describe("ID de la tâche source."),
      count: z.number().int().min(1).max(4).optional().default(2),
      useOutputAsReference: z.boolean().optional().default(false),
      promptSuffix: z.string().optional(),
      resolution: z.enum(["1k", "2k"]).optional(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async (args) => {
    const source = store.getJob(args.jobId);
    if (!source) {
      return textResult(`Tâche source introuvable : ${args.jobId}`, { errorCode: "INVALID_INPUT" }, true);
    }
    const refs =
      args.useOutputAsReference && source.outputPaths.length > 0
        ? [source.outputPaths[0]]
        : source.referenceImagePaths;
    const prompt = args.promptSuffix
      ? `${source.prompt}, ${args.promptSuffix.trim()}`
      : source.prompt;
    const job = store.createJob({
      sourceJobId: source.id,
      prompt,
      model: source.model,
      aspectRatio: source.aspectRatio,
      resolution: args.resolution || source.resolution,
      count: args.count ?? 2,
      referenceImagePaths: refs,
      projectId: source.projectId,
      maxCredits: source.maxCredits,
    });
    void driver.enqueueJob(job);
    if (args.wait === false) {
      return textResult(`Variations ${job.id} ajoutées à la file.`, { job, queuedAsync: true });
    }
    const waited = await driver.waitForJobs([job.id], args.waitTimeoutMs ?? 50000);
    const current = waited.jobs[0] ?? job;
    if (waited.timedOut) {
      return textResult(`Variations ${current.id} toujours en cours.`, { timedOutWhileWaiting: true, job: current });
    }
    return textResult(formatJobSummary(current), { job: current, state: store.getState() }, current.status === "failed");
  }
);

// --- Job Queue & History ---
server.registerTool(
  "flow_list_jobs",
  {
    title: "Lister les tâches Flow",
    description: "Liste les tâches et batchs (filtrable par batchId, statut ou favoris).",
    inputSchema: {
      batchId: z.string().optional(),
      status: z.enum(["queued", "running", "completed", "failed", "cancelled"]).optional(),
      favorite: z.boolean().optional(),
      limit: z.number().int().min(1).max(200).optional().default(20),
    },
  },
  async (args) => {
    const jobs = store.listJobs(args);
    const lines =
      jobs.length === 0
        ? ["Aucune tâche trouvée."]
        : jobs.map(
            (j) =>
              `- ${j.id}${j.favorite ? " ★" : ""} [${j.status}] ${j.prompt.slice(0, 60)}${
                j.batchId ? ` (batch: ${j.batchId})` : ""
              }`
          );
    return textResult(lines.join("\n"), { jobs, count: jobs.length });
  }
);

server.registerTool(
  "flow_retry_job",
  {
    title: "Relancer une tâche",
    description: "Relance une tâche échouée ou annulée en créant une nouvelle exécution identique.",
    inputSchema: {
      jobId: z.string(),
      wait: z.boolean().optional().default(true),
      waitTimeoutMs: z.number().int().min(1000).max(600000).optional().default(50000),
    },
  },
  async ({ jobId, wait, waitTimeoutMs }) => {
    const src = store.getJob(jobId);
    if (!src) {
      return textResult(`Tâche introuvable : ${jobId}`, { errorCode: "INVALID_INPUT" }, true);
    }
    const job = store.createJob({
      sourceJobId: src.id,
      presetId: src.presetId,
      prompt: src.prompt,
      model: src.model,
      aspectRatio: src.aspectRatio,
      resolution: src.resolution,
      count: src.count,
      referenceImagePaths: src.referenceImagePaths,
      projectId: src.projectId,
      outputDir: src.outputDir,
      maxCredits: src.maxCredits,
    });
    void driver.enqueueJob(job);
    if (wait === false) {
      return textResult(`Tâche relancée en arrière-plan : ${job.id}`, { job, queuedAsync: true });
    }
    const waited = await driver.waitForJobs([job.id], waitTimeoutMs ?? 50000);
    const current = waited.jobs[0] ?? job;
    if (waited.timedOut) {
      return textResult(`Tâche ${current.id} toujours en cours.`, { timedOutWhileWaiting: true, job: current });
    }
    return textResult(formatJobSummary(current), { job: current, state: store.getState() }, current.status === "failed");
  }
);

server.registerTool(
  "flow_delete_job",
  {
    title: "Supprimer une tâche",
    description: "Supprime une tâche de l'historique et de la galerie locale.",
    inputSchema: { jobId: z.string() },
  },
  async ({ jobId }) => {
    const deleted = store.deleteJob(jobId);
    return textResult(
      deleted ? `Tâche ${jobId} supprimée.` : `Tâche introuvable : ${jobId}`,
      { jobId, deleted, state: store.getState() },
      !deleted
    );
  }
);

server.registerTool(
  "flow_favorite_job",
  {
    title: "Marquer un favori / tags",
    description: "Ajoute ou retire une tâche des favoris et optionnellement met à jour ses tags.",
    inputSchema: {
      jobId: z.string(),
      favorite: z.boolean(),
      tags: z.array(z.string()).optional(),
    },
  },
  async ({ jobId, favorite, tags }) => {
    const updated = store.setJobFavorite(jobId, favorite, tags);
    if (!updated) {
      return textResult(`Tâche introuvable : ${jobId}`, { errorCode: "INVALID_INPUT" }, true);
    }
    return textResult(
      `${jobId} : ${favorite ? "ajouté aux favoris ★" : "retiré des favoris"}.`,
      { job: updated, state: store.getState() }
    );
  }
);

server.registerTool(
  "flow_export_images",
  {
    title: "Exporter des images",
    description: "Copie les images d'une ou plusieurs tâches vers un dossier cible.",
    inputSchema: {
      jobIds: z.array(z.string()).min(1),
      targetDir: z.string().min(1),
    },
  },
  async ({ jobIds, targetDir }) => {
    try {
      const exportedPaths = store.exportImages(jobIds, targetDir);
      return textResult(
        `${exportedPaths.length} image(s) exportée(s) vers ${path.resolve(targetDir)}.`,
        { targetDir: path.resolve(targetDir), exportedPaths }
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur d'export : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

// --- Settings & Credit Stats ---
server.registerTool(
  "flow_get_settings",
  {
    title: "Lire les paramètres Flow",
    description: "Retourne les paramètres actifs (modèle, ratio, résolution par défaut, maxCredits, proxy).",
    inputSchema: {},
  },
  async () => {
    const settings = store.getState().settings;
    return textResult(JSON.stringify(settings, null, 2), { settings });
  }
);

server.registerTool(
  "flow_update_settings",
  {
    title: "Modifier les paramètres Flow",
    description: "Met à jour les paramètres par défaut, le plafond maxCredits ou le proxy.",
    inputSchema: {
      maxCredits: z.number().int().min(0).nullable().optional(),
      proxyServer: z.string().nullable().optional(),
      defaultModel: z.string().optional(),
      defaultAspectRatio: z.enum(ASPECT_RATIOS).optional(),
      defaultResolution: z.enum(["1k", "2k"]).optional(),
      defaultThinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional(),
    },
  },
  async (args) => {
    const patch: Record<string, unknown> = {};
    if (args.maxCredits !== undefined) patch.maxCredits = args.maxCredits === null ? undefined : args.maxCredits;
    if (args.proxyServer !== undefined) patch.proxyServer = args.proxyServer?.trim() || undefined;
    if (args.defaultModel) patch.defaultModel = args.defaultModel;
    if (args.defaultAspectRatio) patch.defaultAspectRatio = args.defaultAspectRatio;
    if (args.defaultResolution) patch.defaultResolution = args.defaultResolution;
    if (args.defaultThinkingLevel) patch.defaultThinkingLevel = args.defaultThinkingLevel;
    const settings = store.updateSettings(patch);
    return textResult("Paramètres mis à jour.", { settings, state: store.getState() });
  }
);

server.registerTool(
  "flow_credit_stats",
  {
    title: "Statistiques de crédits",
    description: "Affiche le solde actuel, les crédits consommés (session & global), le nombre d'images générées et la moyenne par image.",
    inputSchema: {},
  },
  async () => {
    const stats = store.getCreditStats();
    const lines = [
      `Solde actuel : ${stats.currentCredits ?? "inconnu"}`,
      `Consommé (session) : ${stats.sessionCreditsUsed}`,
      `Consommé (global) : ${stats.totalCreditsUsed}`,
      `Images générées : ${stats.totalImagesGenerated}`,
      stats.averageCreditsPerImage !== undefined
        ? `Moyenne / image : ${stats.averageCreditsPerImage}`
        : "Moyenne / image : —",
    ];
    return textResult(lines.join("\n"), { stats });
  }
);

server.registerTool(
  "flow_model_quotas",
  {
    title: "Quotas par modèle",
    description: "Affiche l'état du quota quotidien et l'usage (aujourd'hui, 24h et global) pour tous les modèles Google Flow (Nano Banana 3, 2.1, 2 Lite et modèles personnalisés).",
    inputSchema: {
      windowHours: z.number().int().min(1).max(168).default(24).optional(),
      accountId: z.string().optional().describe("ID de compte optionnel (défaut : compte actif)."),
    },
  },
  async ({ windowHours, accountId }) => {
    const report = store.getModelQuotas({ windowHours, accountId });
    const statusLabel = (s: string) =>
      s === "quota_reached"
        ? "🔴 Quota atteint"
        : s === "available"
          ? "🟢 Disponible"
          : "⚪ Non testé";
    const lines = [
      `Solde de crédits : ${report.currentCredits ?? "inconnu"} | Fenêtre : ${report.windowHours}h`,
      "",
      ...report.models.map((m) => {
        const linesForModel = [
          `- ${m.model} (${m.resolutions.join("/")}) : ${statusLabel(m.status)} | Aujourd'hui : ${m.imagesToday} img (${m.jobsToday} job(s), ${m.creditsToday} cr.) | ${report.windowHours}h : ${m.imagesLast24h} img | Total : ${m.totalImages} img`,
        ];
        if (m.estimatedLimits) {
          linesForModel.push(
            `  ↳ Limites indicatives (${m.estimatedLimits.poolLabel}) — Free : ${m.estimatedLimits.freeDaily} | Pro : ${m.estimatedLimits.proDaily} | Ultra : ${m.estimatedLimits.ultraDaily} | Reset : ${m.estimatedLimits.resetWindow}`
          );
        }
        if (m.status === "quota_reached" && m.estimatedResetAt) {
          linesForModel.push(
            `  ↳ Quota touché le ${m.quotaHitAt} | Reset estimé (24h glissantes) : ${m.estimatedResetAt}`
          );
        }
        return linesForModel.join("\n");
      }),
      "",
      `Note : ${report.note}`,
    ];
    return textResult(lines.join("\n"), { report });
  }
);

// --- Style Presets ---
server.registerTool(
  "flow_list_presets",
  {
    title: "Lister les presets",
    description: "Liste tous les presets de style sauvegardés.",
    inputSchema: {},
  },
  async () => {
    const presets = store.listPresets();
    const lines =
      presets.length === 0
        ? ["Aucun preset enregistré. Utilisez flow_save_preset."]
        : presets.map(
            (p) =>
              `- ${p.name} (${p.id}) : ${p.model}, ${p.aspectRatio}, ${p.resolution}${
                p.styleSuffix ? ` | + "${p.styleSuffix}"` : ""
              }`
          );
    return textResult(lines.join("\n"), { presets });
  }
);

server.registerTool(
  "flow_save_preset",
  {
    title: "Enregistrer un preset",
    description: "Crée ou met à jour un preset réutilisable (modèle, ratio, résolution, thinkingLevel, count, styleSuffix).",
    inputSchema: {
      id: z.string().optional(),
      name: z.string().min(1),
      description: z.string().optional(),
      model: z.string().optional(),
      aspectRatio: z.enum(ASPECT_RATIOS).optional(),
      resolution: z.enum(["1k", "2k"]).optional(),
      thinkingLevel: z.enum(THINKING_LEVELS as [ThinkingLevel, ...ThinkingLevel[]]).optional(),
      count: z.number().int().min(1).max(4).optional(),
      styleSuffix: z.string().optional(),
    },
  },
  async (args) => {
    const preset = store.savePreset(args);
    return textResult(`Preset enregistré : ${preset.name} (${preset.id})`, {
      preset,
      presets: store.listPresets(),
    });
  }
);

server.registerTool(
  "flow_delete_preset",
  {
    title: "Supprimer un preset",
    description: "Supprime un preset par ID ou nom.",
    inputSchema: { idOrName: z.string().min(1) },
  },
  async ({ idOrName }) => {
    const deleted = store.deletePreset(idOrName);
    return textResult(
      deleted ? `Preset supprimé : ${idOrName}` : `Preset introuvable : ${idOrName}`,
      { deleted, presets: store.listPresets() },
      !deleted
    );
  }
);

// --- User Rules ---
server.registerTool(
  "flow_list_rules",
  {
    title: "Lister les règles personnalisées",
    description: "Liste toutes les règles utilisateur actives et inactives (génération / édition) appliquées automatiquement aux prompts.",
    inputSchema: {},
  },
  async () => {
    const rules = store.listRules();
    const lines =
      rules.length === 0
        ? ["Aucune règle enregistrée. Utilisez flow_save_rule."]
        : rules.map(
            (r) =>
              `- [${r.enabled ? "ON" : "OFF"}] ${r.name} (${r.id}, portée: ${r.scope}) : ${r.text}`
          );
    return textResult(lines.join("\n"), { rules, state: store.getState() });
  }
);

server.registerTool(
  "flow_save_rule",
  {
    title: "Enregistrer une règle personnalisée",
    description: "Crée ou met à jour une règle personnalisée injectée automatiquement dans les générations/éditions et lisible par les agents.",
    inputSchema: {
      id: z.string().optional(),
      name: z.string().min(1),
      text: z.string().min(1),
      scope: z.enum(["all", "generate", "edit"]).optional().default("all"),
      enabled: z.boolean().optional().default(true),
    },
  },
  async (args) => {
    const rule = store.saveRule(args);
    return textResult(
      `Règle enregistrée : ${rule.name} (${rule.id}) [${rule.enabled ? "ON" : "OFF"}]`,
      { rule, rules: store.listRules(), state: store.getState() }
    );
  }
);

server.registerTool(
  "flow_delete_rule",
  {
    title: "Supprimer une règle personnalisée",
    description: "Supprime une règle utilisateur par ID ou nom.",
    inputSchema: { idOrName: z.string().min(1) },
  },
  async ({ idOrName }) => {
    const deleted = store.deleteRule(idOrName);
    return textResult(
      deleted ? `Règle supprimée : ${idOrName}` : `Règle introuvable : ${idOrName}`,
      { deleted, rules: store.listRules(), state: store.getState() },
      !deleted
    );
  }
);

// --- Advanced Projects ---
server.registerTool(
  "flow_rename_project",
  {
    title: "Renommer un projet (local)",
    description: "Assigne un nom lisible mémorisé localement à un projet Flow.",
    inputSchema: {
      projectIdOrUrl: z.string(),
      name: z.string().min(1),
    },
  },
  async ({ projectIdOrUrl, name }) => {
    const id = parseProjectIdFromUrl(projectIdOrUrl);
    if (!id) {
      return textResult("ID ou URL de projet invalide.", { errorCode: "INVALID_INPUT" }, true);
    }
    const project = store.renameProject(id, name);
    return textResult(`Projet renommé : ${project.name} (${project.id})`, {
      project,
      state: store.getState(),
    });
  }
);

server.registerTool(
  "flow_sync_project_gallery",
  {
    title: "Synchroniser la galerie d'un projet Flow",
    description: "Télécharge localement (en pleine résolution si disponible) les images existantes d'un projet Flow.",
    inputSchema: {
      projectIdOrUrl: z.string().optional().describe("ID/URL du projet (défaut : projet actif)."),
      limit: z.number().int().min(1).max(40).optional().default(12),
    },
  },
  async ({ projectIdOrUrl, limit }) => {
    try {
      const id = projectIdOrUrl
        ? parseProjectIdFromUrl(projectIdOrUrl)
        : store.getState().activeProjectId;
      if (!id) {
        return textResult("Aucun projet sélectionné.", { errorCode: "INVALID_INPUT" }, true);
      }
      const res = await browser.syncProjectGallery(id, limit ?? 12);
      return textResult(
        `${res.count} image(s) synchronisée(s) depuis le projet ${id}.`,
        res
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_get_job",
  {
    title: "Détails d'une tâche",
    description: "Retourne l'état et les fichiers de sortie d'une tâche Google Flow MCP.",
    inputSchema: {
      jobId: z.string(),
    },
  },
  async ({ jobId }) => {
    const job = store.getJob(jobId);
    if (!job) {
      return textResult(`Tâche introuvable : ${jobId}`, { errorCode: "INVALID_INPUT" }, true);
    }
    return textResult(formatJobSummary(job), { job });
  }
);

server.registerTool(
  "flow_cancel_job",
  {
    title: "Annuler une tâche",
    description: "Annule une tâche en attente ou en cours.",
    inputSchema: {
      jobId: z.string(),
    },
  },
  async ({ jobId }) => {
    const cancelled = driver.cancelJob(jobId);
    return textResult(
      cancelled ? `Tâche ${jobId} annulée.` : `Impossible d'annuler ${jobId} (absente ou déjà terminée).`,
      { jobId, cancelled, job: store.getJob(jobId) }
    );
  }
);

// --- Multi-Account Management ---
server.registerTool(
  "flow_list_accounts",
  {
    title: "Lister les comptes Google",
    description: "Liste tous les comptes Google configurés (profils Chrome isolés), le compte actif, leur statut et leurs crédits.",
    inputSchema: {},
  },
  async () => {
    const { activeAccountId, accounts } = store.listAccounts();
    const lines = accounts.map(
      (a) =>
        `${a.id === activeAccountId ? "*" : "-"} ${a.label} (${a.id}) : ${a.status}${
          a.email ? ` | ${a.email}` : ""
        }${a.credits !== undefined ? ` | ${a.credits} cr.` : ""}`
    );
    return textResult(lines.join("\n"), { activeAccountId, accounts });
  }
);

server.registerTool(
  "flow_add_account",
  {
    title: "Ajouter un compte Google",
    description: "Crée un nouveau profil Chrome isolé pour un compte Google supplémentaire, l'active et optionnellement ouvre la fenêtre de connexion.",
    inputSchema: {
      label: z.string().optional().describe("Nom indicatif (ex. Compte secondaire, Travail)."),
      openLogin: z.boolean().default(false).optional().describe("Ouvrir immédiatement la fenêtre de connexion Chrome."),
    },
  },
  async ({ label, openLogin }) => {
    try {
      await browser.closeAll();
      const account = store.addAccount(label);
      if (openLogin) {
        const logged = await browser.openManualLoginWindow();
        return textResult(
          `Compte créé et activé : ${account.label} (${account.id}). Fenêtre de connexion ouverte.`,
          { account: logged, activeAccountId: account.id, accounts: store.listAccounts().accounts, state: store.getState() }
        );
      }
      return textResult(
        `Compte créé et activé : ${account.label} (${account.id}). Utilisez flow_login pour vous y connecter.`,
        { account, activeAccountId: account.id, accounts: store.listAccounts().accounts, state: store.getState() }
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "BROWSER_ERROR";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_switch_account",
  {
    title: "Changer de compte Google",
    description: "Bascule immédiatement le profil Chrome actif vers un autre compte Google enregistré (ferme proprement le navigateur en cours).",
    inputSchema: {
      accountId: z.string().min(1).describe("ID, email ou libellé du compte cible."),
    },
  },
  async ({ accountId }) => {
    try {
      await browser.closeAll();
      const account = store.switchAccount(accountId);
      const { activeAccountId, accounts } = store.listAccounts();
      return textResult(
        `Compte actif : ${account.label} (${account.id})${account.email ? ` | ${account.email}` : ""}.`,
        { account, activeAccountId, accounts, state: store.getState(), modelQuotas: store.getModelQuotas({ windowHours: 24 }) }
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "INVALID_INPUT";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_remove_account",
  {
    title: "Supprimer un compte Google secondaire",
    description: "Supprime un compte Google secondaire et son profil Chrome isolé (le compte principal 'default' est protégé).",
    inputSchema: {
      accountId: z.string().min(1),
    },
  },
  async ({ accountId }) => {
    try {
      const curActive = store.listAccounts().activeAccountId;
      if (curActive === accountId) {
        await browser.closeAll();
      }
      const deleted = store.removeAccount(accountId);
      const { activeAccountId, accounts } = store.listAccounts();
      return textResult(
        deleted ? `Compte ${accountId} supprimé.` : `Compte ${accountId} introuvable.`,
        { deleted, activeAccountId, accounts, state: store.getState(), modelQuotas: store.getModelQuotas({ windowHours: 24 }) },
        !deleted
      );
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      const code = err instanceof FlowError ? err.code : "INVALID_INPUT";
      return textResult(`Erreur [${code}] : ${msg}`, { errorCode: code, errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "flow_refresh_all_accounts",
  {
    title: "Vérifier tous les comptes Google",
    description: "Vérifie séquentiellement la session et les crédits de tous les comptes Google enregistrés, puis restaure le compte actif initial.",
    inputSchema: {},
  },
  async () => {
    const initialActive = store.listAccounts().activeAccountId;
    const list = store.listAccounts().accounts;
    const results: Array<{ id: string; label: string; status: string; email?: string; credits?: number; message?: string }> = [];
    try {
      for (const acc of list) {
        await browser.closeAll();
        store.switchAccount(acc.id);
        const check = await browser.checkStatus(true);
        results.push({
          id: acc.id,
          label: acc.label,
          status: check.account.status,
          email: check.account.email,
          credits: check.account.credits,
          message: check.account.message,
        });
      }
    } finally {
      await browser.closeAll();
      store.switchAccount(initialActive);
    }
    const lines = results.map(
      (r) =>
        `${r.id === initialActive ? "*" : "-"} ${r.label} (${r.id}) : ${r.status}${
          r.email ? ` | ${r.email}` : ""
        }${r.credits !== undefined ? ` | ${r.credits} cr.` : ""}`
    );
    return textResult(
      `Vérification terminée (${results.length} compte(s)) :\n${lines.join("\n")}`,
      { results, activeAccountId: initialActive, state: store.getState(), modelQuotas: store.getModelQuotas({ windowHours: 24 }) }
    );
  }
);

// --- App-only tools (visibility: ["app"]) ---
server.registerTool(
  "app_get_state",
  {
    title: "État interne UI",
    description: "Retourne l'état complet pour le panneau latéral.",
    inputSchema: {},
    _meta: { ui: { visibility: ["app"] } },
  },
  async () => {
    const state = store.getState();
    const modelQuotas = store.getModelQuotas({ windowHours: 24 });
    const accountQuotas: Record<string, ReturnType<typeof store.getModelQuotas>> = {};
    for (const acc of store.listAccounts().accounts) {
      accountQuotas[acc.id] = store.getModelQuotas({ windowHours: 24, accountId: acc.id });
    }
    return textResult("ok", {
      state,
      models: IMAGE_MODELS,
      aspectRatios: ASPECT_RATIOS,
      modelQuotas,
      accountQuotas,
    });
  }
);

server.registerTool(
  "app_update_settings",
  {
    title: "Mettre à jour les paramètres UI",
    description: "Met à jour maxCredits, proxyServer et les valeurs par défaut.",
    inputSchema: {
      maxCredits: z.number().int().min(0).nullable().optional(),
      proxyServer: z.string().nullable().optional(),
      defaultModel: z.string().optional(),
      defaultAspectRatio: z.enum(ASPECT_RATIOS).optional(),
      defaultResolution: z.enum(["1k", "2k"]).optional(),
      language: z.string().min(2).max(12).optional(),
    },
    _meta: { ui: { visibility: ["app"] } },
  },
  async (args) => {
    const patch: Record<string, unknown> = {};
    if (args.maxCredits !== undefined) patch.maxCredits = args.maxCredits === null ? undefined : args.maxCredits;
    if (args.proxyServer !== undefined) patch.proxyServer = args.proxyServer?.trim() || undefined;
    if (args.defaultModel) patch.defaultModel = args.defaultModel;
    if (args.defaultAspectRatio) patch.defaultAspectRatio = args.defaultAspectRatio;
    if (args.defaultResolution) patch.defaultResolution = args.defaultResolution;
    if (args.language !== undefined) patch.language = args.language.trim() || undefined;
    const settings = store.updateSettings(patch);
    return textResult("Paramètres enregistrés.", { settings, state: store.getState() });
  }
);

server.registerTool(
  "app_delete_job",
  {
    title: "Supprimer une tâche UI",
    description: "Supprime une entrée de la galerie locale.",
    inputSchema: { jobId: z.string() },
    _meta: { ui: { visibility: ["app"] } },
  },
  async ({ jobId }) => {
    const deleted = store.deleteJob(jobId);
    return textResult(deleted ? "Supprimée" : "Introuvable", { deleted, state: store.getState() });
  }
);

server.registerTool(
  "app_upload_reference",
  {
    title: "Importer une image de référence UI",
    description: "Enregistre une image de référence importée depuis le panneau latéral dans uploads/.",
    inputSchema: {
      filename: z.string().min(1),
      base64: z.string().min(1),
    },
    _meta: { ui: { visibility: ["app"] } },
  },
  async ({ filename, base64 }) => {
    try {
      const savedPath = store.saveUploadedReference(filename, base64);
      return textResult("Image de référence importée.", { path: savedPath, filename });
    } catch (err) {
      const msg = sanitizeErrorMessage(err);
      return textResult(`Erreur : ${msg}`, { errorMessage: msg }, true);
    }
  }
);

server.registerTool(
  "app_get_image_preview",
  {
    title: "Aperçu d'image UI",
    description: "Retourne une miniature légère (JPEG data URL) d'une image enregistrée dans outputs/.",
    inputSchema: {
      path: z.string(),
      maxWidth: z.number().int().min(120).max(2048).optional().default(480),
    },
    _meta: { ui: { visibility: ["app"] } },
  },
  async ({ path: imgPath, maxWidth }) => {
    let resolved = path.resolve(imgPath);
    if (!store.isPathInsideOutputs(resolved) || !fs.existsSync(resolved)) {
      const migrated = resolved.replace(
        `${path.sep}plugin_data${path.sep}google-flow-images${path.sep}`,
        `${path.sep}plugin_data${path.sep}google-flow-antigravity-mcp${path.sep}`
      );
      if (store.isPathInsideOutputs(migrated) && fs.existsSync(migrated)) {
        resolved = migrated;
      } else {
        return textResult("Fichier non autorisé ou introuvable.", { isError: true }, true);
      }
    }
    const targetWidth = Math.min(2048, Math.max(120, maxWidth ?? 480));
    try {
      const sharpMod = (await import("sharp")).default;
      const thumb = await sharpMod(resolved)
        .resize({ width: targetWidth, withoutEnlargement: true })
        .jpeg({ quality: targetWidth >= 1000 ? 85 : 78 })
        .toBuffer();
      const dataUrl = `data:image/jpeg;base64,${thumb.toString("base64")}`;
      return textResult("ok", { path: resolved, dataUrl });
    } catch {
      const data = fs.readFileSync(resolved);
      const mime = mimeFromExt(resolved);
      const dataUrl = `data:${mime};base64,${data.toString("base64")}`;
      return textResult("ok", { path: resolved, dataUrl });
    }
  }
);

const shutdown = async () => {
  if (webStudio) {
    await webStudio.close();
  }
  await browser.closeAll();
  process.exit(0);
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

if (process.argv.includes("--web-ui")) {
  const studio = await ensureWebStudio(!process.argv.includes("--no-open"));
  console.error(`Google Flow MCP Web Studio running at ${studio.url}`);
} else {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
