---
name: planimage
description: >-
  Crée un plan d'image complet et vérifiable (Spec-Driven Image Planning) avant
  toute génération sur Google Flow MCP : lecture des règles actives
  (flow_list_rules), bible visuelle, palette hex, plans de profondeur, caméra,
  éclairage, promptSpec 100 % explicite (zéro référence implicite), contraintes
  négatives, critères QA et validation utilisateur avant exécution. Utilisé
  quand l'utilisateur tape /planimage.
---

# `/planimage` — Plan Complet pour Génération d'Image

Tu dois produire un **plan complet et approuvable** avant de lancer toute génération sur Google Flow MCP (`google-flow`). **Ne génère aucune image tant que l'utilisateur n'a pas validé le plan.**

## Procédure obligatoire

1. **Vérifier le contexte & les règles actives** :
   - Appeler `flow_list_rules` (règles utilisateur actives à respecter impérativement).
   - Appeler `flow_model_quotas` et `flow_list_accounts` si pertinent pour vérifier quel modèle/compte est disponible (`Nano Banana 3`, `NB 2.1`, `Compte 2`, etc.).
   - Si le brief utilisateur contient des zones floues (décor, cadrage, rendu, style, texte ou format), poser **une question ciblée à la fois** via une question interactive directe à l'utilisateur avec une recommandation claire.

2. **Créer un artefact plan (`image_plan.md`)** contenant :
   - **Objectif & périmètre** : sujet exact, ratio (`16:9`, `1:1`, etc.), résolution (`2k`), format (`png`), modèle, `thinkingLevel`.
   - **Règle d'or — Zéro référence implicite** : décomposer *chaque* référence (jeu, film, style, artiste) en **détails visuels explicites** (proportions/ratio têtes, formes géométriques, longueur et courbure exactes, matières PBR, finitions).
   - **Bible visuelle** :
     - palette colorimétrique précise (**codes hex** dominant / secondaire / accents),
     - architecture des **3 plans de profondeur** (premier plan, sujet, plan moyen / arrière-plan),
     - **direction d'éclairage** (`lightingPreset`, key/rim/fill, ombres de contact, reflets),
     - **caméra & optique** (`shotType`, `focalLength`, `depthOfField`, composition).
   - **`promptSpec` prêt à exécuter** (bloc JSON complet + `negativeConstraints` sans contradiction).
   - **Critères de validation QA** (physique/gravité, anatomie/doigts, fidélité au brief, perspective, propreté technique).
   - **Plan de secours quota** (`QUOTA_REACHED` → bascule compte via `flow_switch_account`, modèle `Nano Banana 2.1`, ou fallback natif `image-generator` + `flow_compare_images` + fusion locale `sharp`).

3. **Validation humaine** :
   - Présenter le lien cliquable vers l'artefact avec `RequestFeedback: true` et attendre le feu vert de l'utilisateur avant de générer.
