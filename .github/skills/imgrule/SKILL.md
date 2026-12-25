---
name: imgrule
description: >-
  Gère rapidement les règles personnalisées Google Flow sans ouvrir le panneau
  UI : lister, créer, modifier, activer/désactiver ou supprimer via
  flow_list_rules, flow_save_rule et flow_delete_rule. Utilisé quand
  l'utilisateur tape /imgrule.
---

# `/imgrule` — Gestion Rapide des Règles Utilisateur

1. Si l'utilisateur veut voir les règles (ou sans argument) : appeler `flow_list_rules` et afficher chaque règle avec son statut (`ON`/`OFF`), son `id`, sa portée (`all` / `generate` / `edit`) et sa consigne.
2. Pour ajouter ou modifier une règle : appeler `flow_save_rule({ id?, name, text, scope, enabled })`.
3. Pour activer/désactiver une règle : appeler `flow_save_rule` avec `enabled: true | false`.
4. Pour supprimer une règle : appeler `flow_delete_rule({ idOrName })`.
5. Confirmer brièvement l'état final (`flow_list_rules`).
