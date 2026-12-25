---
name: cutout
description: >-
  Détoure proprement une image ou un objet en PNG transparent via
  flow_remove_bg avec contrôle visuel des bords et des trous internes. Utilisé
  quand l'utilisateur tape /cutout.
---

# `/cutout` — Détourage PNG Transparent

1. Si l'image contient plusieurs objets/zones, appeler `flow_list_objects` pour cibler l'objet exact (`targetObject` ou `region`).
2. Appeler `flow_remove_bg` (`outputFormat: "png"`, `wait: true`, `autoCompare: true`).
3. Inspecter visuellement la sortie et la planche `Avant | Après | Différences (rouge)` via la lecture/inspection visuelle de fichier : vérifier la propreté des bords, l'absence de frange colorée et la préservation des détails internes.
4. Livrer le chemin absolu PNG + dimensions (`WxH`) + poids (Ko).
