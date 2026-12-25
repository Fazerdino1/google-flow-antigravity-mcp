---
name: compareall
description: >-
  Génère une planche contact comparative de plusieurs jobs ou fichiers locaux
  (flow_make_grid / sharp) avec résumé objectif pour choisir le gagnant.
  Utilisé quand l'utilisateur tape /compareall.
---

# `/compareall` — Planche Contact Comparative Multi-Images

1. Lister les fichiers images à comparer (issus de `flow_list_jobs` ou de chemins fournis par l'utilisateur).
2. Assembler une grille comparative lisible via `sharp` (ou `flow_make_grid` pour un contrôle de coordonnées) avec libellés discrets `#1`, `#2`, `#3`… et dimensions.
3. Inspecter visuellement la planche via la lecture/inspection visuelle de fichier.
4. Rendre un comparatif objectif (physique, anatomie, fidélité, lumière, netteté) et désigner clairement la meilleure image.
