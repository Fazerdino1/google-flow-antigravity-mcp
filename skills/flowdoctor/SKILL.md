---
name: flowdoctor
description: >-
  Diagnostic complet du plugin Google Flow Images en 1 commande : session
  Chrome, tous les comptes (flow_refresh_all_accounts), quotas par modèle,
  règles actives et tests unitaires (node --test). Utilisé quand
  l'utilisateur tape /flowdoctor.
---

# `/flowdoctor` — Diagnostic Complet du Plugin

1. Appeler en parallèle `flow_list_accounts`, `flow_model_quotas`, `flow_list_rules` et `flow_credit_stats`.
2. Si demandé ou en cas de doute sur les sessions, exécuter `flow_refresh_all_accounts`.
3. Vérifier la santé technique du plugin en exécutant :
   `cd /home/fazerdino1/.gemini/config/plugins/google-flow-antigravity-mcp && node --test tests/core.test.mjs`
4. Afficher un rapport clair (`OK` / `WARN` / `FAIL`) couvrant : comptes connectés, crédits, quotas modèles, règles actives, et résultat exact des tests unitaires.
