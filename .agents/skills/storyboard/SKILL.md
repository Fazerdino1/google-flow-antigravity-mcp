---
name: storyboard
description: >-
  Génère une planche de storyboard 2×2 ou 3×2 cohérente (mêmes personnages,
  palette et lumière, enchaînement de plans larges/moyens/gros plans).
  Utilisé quand l'utilisateur tape /storyboard.
---

# `/storyboard` — Planche de Storyboard Cohérente

1. Fixer un preset commun (`flow_save_preset` ou options identiques : palette hex, style, design explicite des personnages, éclairage).
2. Générer une grille **`2×2` (4 cases)** ou **`3×2` (6 cases)** en `16:9` `2k` PNG avec des **cadres fins propres** et un enchaînement cinématique clair : plan d'ensemble → plan moyen → contre-plongée/action → gros plan émotion.
3. Inspecter visuellement la planche via la lecture/inspection visuelle de fichier (continuité des personnages, direction des regards/mouvements, lumière cohérente).
4. Corriger toute case incohérente via `flow_edit_image` (`region` sur la case concernée, `autoCompare: true`).
