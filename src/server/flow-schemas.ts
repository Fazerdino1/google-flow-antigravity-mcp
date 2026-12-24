import { z } from "zod";

export const regionSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().min(0.01).max(1),
    height: z.number().min(0.01).max(1),
  })
  .describe("Zone normalisée (0..1) optionnelle sur l'image.");

export const promptSpecSchema = z
  .object({
    subject: z.string().optional(),
    poseOrAction: z.string().optional(),
    designRules: z.array(z.string()).optional(),
    environment: z.string().optional(),
    lighting: z.string().optional(),
    camera: z.string().optional(),
    style: z.string().optional(),
    palette: z.string().optional(),
    mood: z.string().optional(),
    textOverlay: z.string().optional(),
    negativeConstraints: z.array(z.string()).optional(),
  })
  .optional()
  .describe("Brief visuel structuré compilé automatiquement en prompt précis.");

export const typedReferencesSchema = z
  .array(
    z.object({
      path: z.string().min(1),
      role: z.enum(["character", "style", "pose", "background", "composition", "object"]),
      notes: z.string().optional(),
    })
  )
  .optional()
  .describe("Images de référence multi-rôles (character, style, pose, background, composition, object).");

export const shotTypeSchema = z
  .enum([
    "extreme_close_up",
    "close_up",
    "medium_close_up",
    "medium",
    "wide",
    "extreme_wide",
    "low_angle",
    "high_angle",
    "bird_eye",
    "dutch_angle",
    "over_the_shoulder",
  ])
  .optional();

export const focalLengthSchema = z.enum(["16mm", "24mm", "35mm", "50mm", "85mm", "135mm"]).optional();
export const depthOfFieldSchema = z.enum(["shallow", "balanced", "deep"]).optional();
export const lightingPresetSchema = z
  .enum([
    "dramatic_rim",
    "volumetric_neon",
    "golden_hour",
    "blue_hour",
    "noir_chiaroscuro",
    "soft_studio",
    "overcast_cinematic",
  ])
  .optional();
