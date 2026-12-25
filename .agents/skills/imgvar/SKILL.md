---
name: imgvar
description: >-
  Lance une comparaison de variations (count: 4 ou 2–3 styles/cadrages
  distincts en flow_batch_generate) avec inspection visuelle de la planche
  contact et recommandation objective. Utilisé quand l'utilisateur tape /imgvar.
---

# `/imgvar` — Comparaison de Variations

1. Vérifier `flow_list_rules` et `flow_model_quotas` (adapter le modèle/compte si `QUOTA_REACHED`).
2. Choisir la stratégie :
   - **Variations sur 1 même brief** : `flow_generate_image` avec `count: 4`, `outputFormat: "png"`, `strictSettings: true`.
   - **Comparaison de 2–3 styles/cadrages distincts** : `flow_batch_generate` avec descriptions 100 % explicites pour chaque variante.
3. Copier et inspecter visuellement `contact_sheet.png` (et les meilleurs candidats) via la lecture/inspection visuelle de fichier.
4. Retourner un tableau comparatif objectif (physique, anatomie, fidélité, cadrage, netteté) et recommander clairement le meilleur candidat à retenir ou retoucher.
