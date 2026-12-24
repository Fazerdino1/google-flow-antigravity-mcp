---
name: flow-batch-production
description: >-
  Runbook de production en série sur Google Flow Images : flow_batch_generate
  asynchrone (wait/waitTimeoutMs), suivi flow_list_jobs, reprise flow_retry_job,
  garde-fou maxCredits, statistiques flow_credit_stats et export
  flow_export_images.
---

# Production Batch — Google Flow Images

## Procédure
1. Vérifier la session et le solde via `flow_status` + `flow_credit_stats`.
2. Utiliser `flow_batch_generate` (max 10 items par appel) avec les paramètres communs (`preset`, `model`, `aspectRatio`, `resolution`, `thinkingLevel`, `outputFormat`, `strictSettings`, `maxCredits`).
3. Pour les gros batchs, passer `wait: false` et suivre l'avancement avec `flow_list_jobs({ batchId })`.
4. En cas d'échec ponctuel, relancer uniquement la tâche via `flow_retry_job({ jobId })`. En cas d'`AUTH_REQUIRED` ou `CAPTCHA_OR_CHALLENGE`, stopper et demander `flow_login`.
5. Vérifier les sorties, marquer les favoris (`flow_favorite_job`) et exporter le lot (`flow_export_images({ jobIds, targetDir })`).
