---
name: flowstatus
description: >-
  Tableau de bord instantané Google Flow en 1 commande : tous les comptes,
  crédits, quotas par modèle (NB3 / NB 2.1 & 2 Lite + reset estimé) et règles
  actives. Utilisé quand l'utilisateur tape /flowstatus.
---

# `/flowstatus` — Tableau de Bord Google Flow

1. Appeler en parallèle :
   - `flow_list_accounts`
   - `flow_model_quotas` (`windowHours: 24`)
   - `flow_credit_stats`
   - `flow_list_rules`
2. Afficher un **résumé ultra-lisible** (tableau Markdown) contenant :
   - le compte actif (`*`), le statut et les crédits de chaque compte,
   - l'état de quota de chaque modèle (`NB3` pool dédié vs `NB 2.1 & 2 Lite` pool partagé) + estimation du reset en cas de blocage,
   - la liste des règles actives (`ON`) et leur portée (`all` / `generate` / `edit`).
3. Ne lancer aucune génération ni modification sans demande explicite.
