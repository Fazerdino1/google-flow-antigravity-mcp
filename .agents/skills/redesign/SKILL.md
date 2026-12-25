---
name: redesign
description: >-
  Pipeline complet pour moderniser un personnage ou design existant :
  recherche rapide des attentes communautaires, tableau Avant/Après, règles
  visuelles 100 % explicites (zéro référence implicite) et turnaround validé.
  Utilisé quand l'utilisateur tape /redesign.
---

# `/redesign` — Redesign Modernisé (Évolution Maîtrisée)

1. **Recherche communautaire** (`search_web`) : identifier ce que les fans apprécient et ce qu'ils rejettent sur le design d'origine (éviter toute surcharge inutile).
2. **Cahier des charges Avant / Après** : proportions (ratio têtes), silhouette/piquants/cheveux, visage/expressivité, palette hex, matières PBR — **zéro référence implicite**.
3. Validation rapide avec l'utilisateur (une question interactive directe à l'utilisateur si plusieurs directions).
4. Générer le **turnaround studio 2K PNG** (ou enchaîner sur `/turnaround` pour le 360° complet), inspecter via la lecture/inspection visuelle de fichier, corriger tout défaut via `/fiximage` et livrer les liens `file://`.
