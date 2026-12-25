---
name: expressions
description: >-
  Génère une planche d'expressions faciales cohérentes (sourire confiant,
  détermination, colère, surprise, rire, sérieux) sur fond studio neutre en
  PNG 2K, avec descriptions 100 % explicites pour rigging ou BD. Utilisé quand
  l'utilisateur tape /expressions.
---

# `/expressions` — Planche d'Expressions Faciales

1. Vérifier `flow_list_rules` et `flow_model_quotas` (`Nano Banana 3`, `16:9`, `2k`, `png`, `thinkingLevel: "high"`, `strictSettings: true`).
2. Générer une grille **3×2** (6 portraits buste/visage identiques, même cadrage, même éclairage studio neutre `#1B2433` → `#2E3B4E`) :
   - **Sourire confiant asymétrique**, **Détermination intense**, **Surprise**, **Colère contenue**, **Rire ouvert** (dents stylisées blanches, langue douce), **Sérieux / contemplatif**.
3. Décrire **100 % visuellement** le personnage (proportions, yeux, couleur hex, textures, zéro référence implicite).
4. Inspecter visuellement la planche via la lecture/inspection visuelle de fichier et vérifier la cohérence stricte du visage entre les 6 cases. Corriger toute case incohérente via `flow_edit_image` (`autoCompare: true`).
