---
name: batchimage
description: >-
  Prépare, lance et suit une production d'images en série via
  flow_batch_generate, suivi des quotas par compte, relance des échecs
  (flow_retry_job) et export organisé (flow_export_images). Utilisé quand
  l'utilisateur tape /batchimage.
---

# `/batchimage` — Production en Série (Batch)

1. Vérifier `flow_list_accounts`, `flow_model_quotas` et `flow_list_rules`.
2. Configurer le lot (max 10 items par appel `flow_batch_generate`) avec les paramètres communs unifiés (`model`, `aspectRatio`, `resolution`, `thinkingLevel`, `outputFormat`, `strictSettings`, `maxCredits`).
3. Suivre l'avancement via `flow_list_jobs({ batchId })` ; relancer les échecs ponctuels via `flow_retry_job`.
   - Si `QUOTA_REACHED` : stopper le modèle bloqué, proposer `flow_switch_account` ou `Nano Banana 2.1` (pool distinct).
   - Si `AUTH_REQUIRED` / `CAPTCHA_OR_CHALLENGE` : s'arrêter immédiatement et demander `flow_login`.
4. Inspecter visuellement chaque `contact_sheet.png` générée via la lecture/inspection visuelle de fichier, marquer les meilleures en favori (`flow_favorite_job`), exporter (`flow_export_images`) et retourner un tableau récapitulatif (succès/échecs, dimensions, chemins, crédits).
