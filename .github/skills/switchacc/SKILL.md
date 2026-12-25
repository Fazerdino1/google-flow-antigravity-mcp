---
name: switchacc
description: >-
  Liste les comptes Google enregistrés avec leur quota par modèle, bascule
  automatiquement vers le meilleur compte disponible (flow_switch_account) ou
  permet d'ajouter un nouveau profil isolé (flow_add_account). Utilisé quand
  l'utilisateur tape /switchacc.
---

# `/switchacc` — Bascule Multi-Comptes Google Flow

1. Appeler `flow_list_accounts` et `flow_model_quotas` (sur chaque compte si besoin).
2. Afficher un mini-tableau (compte actif `*`, email, crédits, état `NB3` / `NB 2.1`).
3. Si l'utilisateur demande un compte précis ou « le meilleur compte disponible », appeler `flow_switch_account({ accountId })` et confirmer le nouveau compte actif + ses quotas.
4. Si l'utilisateur veut ajouter un compte, appeler `flow_add_account({ label, openLogin: true })` et rappeler qu'il doit se connecter manuellement dans la fenêtre Chrome ouverte.
