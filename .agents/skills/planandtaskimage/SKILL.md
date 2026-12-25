---
name: planandtaskimage
description: >-
  Crée à la fois un plan d'image complet (niveau /planimage) ET une liste
  d'étapes/tâches atomiques synchronisée dans OpenAI Codex (update_steps +
  artefact image_tasks.md), avec agents/outils MCP cibles, dépendances, checks
  QA visuels, retouches chirurgicales et suivi pas-à-pas. Utilisé quand
  l'utilisateur tape /planandtaskimage.
---

# `/planandtaskimage` — Plan Complet + Tâches Pas-à-Pas (Image)

Tu dois produire **deux livrables synchronisés** avant toute génération d'image sur Google Flow MCP (`google-flow`) :
1. Un **plan d'image complet** (`image_plan.md`, niveau `/planimage`).
2. Une **liste de tâches atomiques** (`image_tasks.md` + `update_steps`) prête à être exécutée étape par étape après approbation.

## Procédure obligatoire

1. **Vérifier les prérequis** :
   - Appeler `flow_list_rules` (appliquer toutes les règles actives de l'utilisateur).
   - Appeler `flow_list_accounts` + `flow_model_quotas` pour connaître les quotas/crédits disponibles.
   - Clarifier les choix manquants via une question interactive directe à l'utilisateur (une question à la fois si nécessaire).

2. **Créer les deux artefacts** (avec `RequestFeedback: true`) :
   - **`image_plan.md`** : objectif, règles actives, description 100 % explicite (zéro référence implicite), palette hex, 3 plans de profondeur, éclairage, caméra, `promptSpec` JSON complet, `negativeConstraints`, critères QA et stratégie fallback quota.
   - **`image_tasks.md`** : checklist numérotée et atomique couvrant tout le pipeline, avec pour chaque tâche :
     - agent ou outil MCP cible (`flow-art-director`, `flow-concept-artist`, `flow-generator`, `flow-qa-auditor`, `flow-editor`, `flow_generate_image`, `flow_audit_pack`, `flow_zoom_grid`, `flow_edit_image`, `flow_compare_images`, `flow_favorite_job`, `flow_export_images`, `open_studio`),
     - livrable attendu / chemin de sortie,
     - critère de validation vérifiable.

3. **Synchroniser `update_steps`** :
   - Envoyer la liste ordonnée des 5 à 8 grandes étapes (première étape `in_progress` ou `pending` en attente d'approbation).

4. **Exécution après validation** :
   - Avancer tâche par tâche en cochant `image_tasks.md` et en mettant à jour `update_steps` à chaque transition.
   - Ne jamais livrer une image sans l'avoir inspectée visuellement via la lecture/inspection visuelle de fichier (+ diff rouge si retouche).
   - En cas de `QUOTA_REACHED`, suivre le plan de secours (compte secondaire, `Nano Banana 2.1`, ou `image-generator` + `flow_compare_images` + fusion `sharp` 2K).
