---
name: exportpack
description: >-
  Exporte, renomme proprement, assemble une planche maître optionnelle et crée
  une archive .zip prête à partager (ex. dans Téléchargements ou un dossier
  cible). Utilisé quand l'utilisateur tape /exportpack.
---

# `/exportpack` — Export Propre, Planche Maître & Archive `.zip`

1. Récupérer la liste exacte des fichiers / `jobIds` à exporter (vérifier qu'ils existent tous).
2. Copier et renommer proprement (`01_...png`, `02_...png`, etc.) dans le dossier cible demandé (`~/Téléchargements/<nom>/` par défaut).
3. Si demandé (ou pour 4 planches assorties), assembler une **planche maître 2×2** sans perte via `sharp` (`00_MASTER_BOARD.png`).
4. Créer l'archive `.zip` (ou `.tar.gz` si `zip` absent) à l'emplacement demandé et vérifier sa taille réelle (`ls -lh`).
5. Retourner les liens `file://` cliquables du dossier et de l'archive.
