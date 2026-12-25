---
name: poster
description: >-
  Transforme une image validée en affiche, miniature YouTube ou bannière
  (recadrage adapté 16:9 / 9:16 / 21:9 + composition et typographie lisible
  contrôlée). Utilisé quand l'utilisateur tape /poster.
---

# `/poster` — Affiche, Miniature & Bannière

1. Demander ou confirmer le **format cible** (`16:9` miniature, `9:16` vertical, `21:9` bannière) et le **texte exact** (`textOverlay`, ou sans texte).
2. Recadrer (`flow_crop_image`) ou composer une variante dédiée (`flow_edit_image` / `flow_generate_image` avec `aspectRatio` cible, `outputFormat: "png"`, `resolution: "2k"`).
3. Inspecter visuellement via la lecture/inspection visuelle de fichier : orthographe exacte du texte, contraste, lisibilité en petit format, équilibre visuel et absence de découpe sur le visage/sujet principal.
4. Appeler `open_studio({ focusJobId })` et livrer le fichier final.
