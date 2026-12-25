---
name: promptrefine
description: >-
  Transforme un prompt court ou implicite en promptSpec JSON complet et 100 %
  explicite (zéro référence implicite, zéro contradiction) sans lancer de
  génération. Utilisé quand l'utilisateur tape /promptrefine.
---

# `/promptrefine` — Raffinement `promptSpec` (Sans Génération)

Mode **préparation uniquement** — ne lance aucune génération.

1. Appeler `flow_list_rules` pour intégrer les règles actives de l'utilisateur.
2. Traduire **toute référence implicite** (nom de jeu, film, modèle, artiste) en **descriptions visuelles concrètes** : proportions/ratio têtes, formes, longueurs et courbures, couleurs hex, finitions PBR, caméra (`shotType`, `focalLength`, `depthOfField`), `lightingPreset`.
3. Vérifier qu'aucun mot-clé de `negativeConstraints` ne contredit les champs positifs.
4. Retourner uniquement le bloc JSON `promptSpec` prêt à copier ou à envoyer à `flow_generate_image`.
