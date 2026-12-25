---
name: imgdiff
description: >-
  Compare deux images via flow_compare_images, affiche la planche Avant | Après
  | Différences (rouge) et les métriques % global / dans la zone / hors zone.
  Utilisé quand l'utilisateur tape /imgdiff.
---

# `/imgdiff` — Comparaison Avant / Après & Carte de Différences

1. Appeler `flow_compare_images({ beforePath, afterPath, region?, threshold? })` (seuil par défaut `24`).
2. Copier la planche générée dans le répertoire d'artefacts si nécessaire et l'inspecter visuellement via la lecture/inspection visuelle de fichier.
3. Présenter clairement :
   - **`% global`**, **`% dans la zone`**, **`% hors zone`**,
   - le lien `file://` et l'aperçu inline de la planche triple `Avant | Après | Différences (rouge)`,
   - un verdict objectif (retouche propre / dérive hors zone / zone insuffisamment modifiée).
