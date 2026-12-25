---
name: turnaround
description: >-
  Génère un character sheet 360° complet sur 4 planches studio assorties
  (face/3/4/profil/dos, vues complémentaires, plongée/contre-plongée/semelle,
  vue de dessus/poses A et T/bouche ouverte sur le côté) puis assemble une
  planche maître 5K via sharp. Utilisé quand l'utilisateur tape /turnaround.
---

# `/turnaround` — Character Sheet 360° & Planche Maître 5K

Tu produis une **bible de modélisation / rigging 360° complète** sur fond studio neutre assorti (`#1B2433` → `#2E3B4E`), avec descriptions **100 % visuelles explicites** (zéro référence implicite).

## Procédure
1. Vérifier `flow_list_rules`, `flow_list_accounts` et `flow_model_quotas` (`Nano Banana 3`, `16:9`, `2k`, `png`, `thinkingLevel: "high"`, `strictSettings: true`).
2. **Planche 1** : face, 3/4 face gauche, profil gauche, dos + gros plan chaussure/accessoire externe.
3. **Planche 2** : profil droit, 3/4 dos droit, plongée 3/4 + gros plan visage/main.
4. **Planche 3** : 3/4 face droit, 3/4 dos gauche, légère contre-plongée + gros plan semelle/détail bas.
5. **Planche 4 (rigging)** : vue de dessus 90°, **pose en A** (~40°), **pose en T** (90°), + gros plan **bouche ouverte asymétrique** (dents blanches stylisées, langue douce).
6. Inspecter visuellement chaque planche (la lecture/inspection visuelle de fichier) et corriger tout défaut via `flow_edit_image` (`autoCompare: true`, `thinkingLevel: "high"`).
7. Assembler les 4 planches finales en **planche maître 2×2 (`5512×3132` PNG)** via `sharp` et livrer les liens `file://` (+ archive `.zip` si demandé).
