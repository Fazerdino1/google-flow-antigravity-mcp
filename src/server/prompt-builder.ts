import type { EditRegion } from "./types.js";

export type ReferenceRole =
  | "character"
  | "style"
  | "pose"
  | "background"
  | "composition"
  | "object";

export interface TypedReference {
  path: string;
  role: ReferenceRole;
  notes?: string;
}

export type ShotType =
  | "extreme_close_up"
  | "close_up"
  | "medium_close_up"
  | "medium"
  | "wide"
  | "extreme_wide"
  | "low_angle"
  | "high_angle"
  | "bird_eye"
  | "dutch_angle"
  | "over_the_shoulder";

export type FocalLength = "16mm" | "24mm" | "35mm" | "50mm" | "85mm" | "135mm";
export type DepthOfField = "shallow" | "balanced" | "deep";

export type LightingPreset =
  | "dramatic_rim"
  | "volumetric_neon"
  | "golden_hour"
  | "blue_hour"
  | "noir_chiaroscuro"
  | "soft_studio"
  | "overcast_cinematic";

export interface PromptSpec {
  subject?: string;
  poseOrAction?: string;
  designRules?: string[];
  environment?: string;
  lighting?: string;
  camera?: string;
  style?: string;
  palette?: string;
  mood?: string;
  textOverlay?: string;
  negativeConstraints?: string[];
}

const SHOT_LABELS: Record<ShotType, string> = {
  extreme_close_up: "extreme close-up shot",
  close_up: "close-up shot",
  medium_close_up: "medium close-up shot",
  medium: "medium shot",
  wide: "wide cinematic shot",
  extreme_wide: "extreme wide establishing shot",
  low_angle: "dynamic low-angle hero shot",
  high_angle: "high-angle shot",
  bird_eye: "top-down bird's-eye view",
  dutch_angle: "tilted Dutch-angle dynamic shot",
  over_the_shoulder: "over-the-shoulder shot",
};

const DOF_LABELS: Record<DepthOfField, string> = {
  shallow: "shallow depth of field with creamy bokeh",
  balanced: "balanced cinematic depth of field",
  deep: "deep focus keeping foreground and background sharp",
};

const LIGHTING_LABELS: Record<LightingPreset, string> = {
  dramatic_rim: "dramatic volumetric rim lighting with crisp edge separation",
  volumetric_neon: "volumetric neon glow with atmospheric haze and wet specular reflections",
  golden_hour: "warm golden hour sunlight with long cinematic shadows",
  blue_hour: "moody twilight blue hour illumination with warm practical accents",
  noir_chiaroscuro: "high-contrast chiaroscuro lighting with deep shadows",
  soft_studio: "soft diffused three-point studio lighting",
  overcast_cinematic: "cool overcast diffused daylight with rich tonal contrast",
};

const ROLE_LABELS: Record<ReferenceRole, string> = {
  character: "character identity and exact design",
  style: "visual art style, brushwork and rendering",
  pose: "body pose and silhouette",
  background: "environment and background architecture",
  composition: "framing and layout composition",
  object: "prop/object design and details",
};

export function compilePromptSpec(input: {
  prompt?: string;
  spec?: PromptSpec;
  shotType?: ShotType;
  focalLength?: FocalLength;
  depthOfField?: DepthOfField;
  lightingPreset?: LightingPreset;
  references?: TypedReference[];
}): string {
  const parts: string[] = [];
  const base = String(input.prompt || "").trim();
  if (base) parts.push(base);

  const s = input.spec;
  if (s?.subject) parts.push(`Subject: ${s.subject.trim()}`);
  if (s?.poseOrAction) parts.push(`Action/Pose: ${s.poseOrAction.trim()}`);
  if (s?.designRules && s.designRules.length > 0) {
    parts.push(`Design rules: ${s.designRules.map((r) => r.trim()).filter(Boolean).join("; ")}`);
  }
  if (s?.environment) parts.push(`Environment: ${s.environment.trim()}`);

  const lightParts: string[] = [];
  if (input.lightingPreset) lightParts.push(LIGHTING_LABELS[input.lightingPreset]);
  if (s?.lighting) lightParts.push(s.lighting.trim());
  if (lightParts.length > 0) parts.push(`Lighting: ${lightParts.join(", ")}`);

  const camParts: string[] = [];
  if (input.shotType) camParts.push(SHOT_LABELS[input.shotType]);
  if (input.focalLength) camParts.push(`${input.focalLength} cinema lens`);
  if (input.depthOfField) camParts.push(DOF_LABELS[input.depthOfField]);
  if (s?.camera) camParts.push(s.camera.trim());
  if (camParts.length > 0) parts.push(`Camera: ${camParts.join(", ")}`);

  if (s?.style) parts.push(`Style: ${s.style.trim()}`);
  if (s?.palette) parts.push(`Color palette: ${s.palette.trim()}`);
  if (s?.mood) parts.push(`Mood: ${s.mood.trim()}`);
  if (s?.textOverlay) parts.push(`Exact visible text: "${s.textOverlay.trim()}"`);

  if (input.references && input.references.length > 0) {
    const refNotes = input.references.map((ref, idx) => {
      const desc = ROLE_LABELS[ref.role];
      const extra = ref.notes?.trim() ? ` (${ref.notes.trim()})` : "";
      return `ref #${idx + 1} for ${desc}${extra}`;
    });
    parts.push(`References: ${refNotes.join("; ")}`);
  }

  if (s?.negativeConstraints && s.negativeConstraints.length > 0) {
    parts.push(
      `STRICTLY AVOID: ${s.negativeConstraints.map((n) => n.trim()).filter(Boolean).join(", ")}`
    );
  }

  return parts.filter(Boolean).join(". ").replace(/\.\s*\./g, ".").trim();
}

export function compileEditInstruction(input: {
  prompt: string;
  changeOnly?: string;
  preserveList?: string[];
  targetObject?: string;
  region?: EditRegion;
}): string {
  const parts: string[] = [];
  const main = String(input.prompt || "").trim();
  if (main) parts.push(main);

  if (input.changeOnly?.trim()) {
    parts.push(`CHANGE ONLY: ${input.changeOnly.trim()}`);
  }
  if (input.targetObject?.trim()) {
    parts.push(`Target object: "${input.targetObject.trim()}"`);
  }
  if (input.preserveList && input.preserveList.length > 0) {
    parts.push(
      `PRESERVE EXACTLY (do not alter): ${input.preserveList
        .map((p) => p.trim())
        .filter(Boolean)
        .join(", ")}`
    );
  }
  return parts.join(". ").trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function lintPromptSpec(input: {
  prompt?: string;
  spec?: PromptSpec;
}): string[] {
  const warnings: string[] = [];
  const positiveBlob = [
    input.prompt ?? "",
    input.spec?.subject ?? "",
    input.spec?.poseOrAction ?? "",
    input.spec?.environment ?? "",
    input.spec?.style ?? "",
    ...(input.spec?.designRules ?? []),
  ]
    .join(" ")
    .toLowerCase();

  // Check for implicit cultural/artwork references sentence-by-sentence
  const implicitPatterns: Array<{ re: RegExp; label: string }> = [
    { re: /\binspired\s+by\b/i, label: "inspired by" },
    { re: /\binspir[eé]\s+(de|du|d'|par)\b/i, label: "inspiré de" },
    { re: /\bin\s+the\s+style\s+of\b/i, label: "in the style of" },
    { re: /\bstyle\s+(de|du|d')\b/i, label: "style de" },
    { re: /\bfa[cç]on\b/i, label: "façon" },
    { re: /\b[aà]\s+la\s+[a-z0-9]/i, label: "à la ..." },
  ];
  const visualTermsRe =
    /\b(heads?\s+tall|proportions?|pbr|subsurface|matte|glossy|satin|tapered|brushwork|lighting|quills?|silhouette)\b/i;
  const designRulesBlob = (input.spec?.designRules ?? []).join(" ").toLowerCase();
  const designRulesRich =
    (input.spec?.designRules?.length ?? 0) >= 3 &&
    /#[0-9a-f]{3,6}\b/i.test(designRulesBlob) &&
    visualTermsRe.test(designRulesBlob);

  const sentences = positiveBlob.split(/[.!?\n;]+/).map((s) => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    const matched = implicitPatterns.find((p) => p.re.test(sentence));
    if (!matched) continue;
    const sentenceHasVisualSpec =
      /#[0-9a-f]{3,6}\b/i.test(sentence) && visualTermsRe.test(sentence);
    if (!sentenceHasVisualSpec && !designRulesRich) {
      warnings.push(
        `Référence implicite détectée ("${matched.label}") sans détails visuels complets : les modèles image n'ont pas accès à internet. Décrivez explicitement proportions, formes, couleurs (hex) et matières PBR.`
      );
      break;
    }
  }

  const negatives = (input.spec?.negativeConstraints ?? [])
    .map((n) => n.trim().toLowerCase())
    .filter((n) => n.length >= 4);
  if (negatives.length === 0) return warnings;

  for (const neg of negatives) {
    // Flag direct keyword collision using whole-word boundaries (avoids "text" matching "texture"/"context")
    const cleaned = neg.replace(/^(no|without|avoid)\s+/i, "").trim();
    if (cleaned.length >= 4) {
      const wordRe = new RegExp(`\\b${escapeRegExp(cleaned)}\\b`, "i");
      if (wordRe.test(positiveBlob)) {
        warnings.push(
          `Contradiction détectée dans le brief : "${cleaned}" apparaît à la fois dans la description positive et dans negativeConstraints.`
        );
      }
    }
  }
  return warnings;
}
