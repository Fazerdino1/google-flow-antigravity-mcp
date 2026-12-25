# Google Flow MCP — Instructions pour OpenAI Codex

## Serveur MCP
- Toutes les opérations d'image Google Flow (`Nano Banana 3`, `Nano Banana 2.1`, `Nano Banana 2 Lite`) passent par le serveur MCP **`google-flow`** configuré dans `.codex/config.toml` ou `~/.codex/config.toml`.
- L'interface Web Studio locale (6 onglets, 40 langues + RTL, galerie, éditeur de zone NB3, quotas SVG, règles, conditions/rapport) s'ouvre automatiquement via `open_studio` ou `npm run studio` (`http://127.0.0.1:48910`).

## Règles obligatoires de génération & d'édition
1. **Zéro référence implicite** : les modèles génératifs d'images n'ont pas accès à internet. Ne jamais écrire *« style jeu X »* ou *« inspiré de Y »* sans décrire explicitement les proportions, géométries, codes couleurs hex, matières PBR, éclairage et cadrage.
2. **Audit visuel obligatoire avant livraison** : ne jamais livrer une image sans l'avoir inspectée visuellement (et vérifiée avec `flow_audit_pack` + `flow_zoom_grid` si besoin) : physique/gravité, anatomie/mains, fidélité au brief, texte sans faute, zéro artefact.
3. **Retouche chirurgicale en place** : en cas de défaut, localiser la zone (`flow_audit_pack` / `flow_list_objects` / `flow_zoom_grid`), corriger avec `flow_edit_image` (`Nano Banana 3`, `thinkingLevel: "high"`, `autoCompare: true`, `changeOnly`, `preserveList`, `wait: true`), puis vérifier l'image résultante et le diff rouge.
4. **Sécurité & respect Google** : en cas de `AUTH_REQUIRED`, `NEEDS_ATTENTION`, 2FA ou `CAPTCHA_OR_CHALLENGE`, s'arrêter immédiatement et demander à l'utilisateur de se connecter manuellement via `flow_login`. Ne jamais tenter de contourner une protection.

## Skills & Agents intégrés
- **36 skills** disponibles dans `.agents/skills/` (chargement progressif natif Codex).
- **16 playbooks d'agents spécialisés** dans `.codex/agents/` (`flow-orchestrator`, `flow-generator`, `flow-editor`, `flow-qa-auditor`, `flow-spritesheet`, `flow-rigging-artist`, etc.).

## Commandes de développement
- Build : `npm run build`
- Tests : `npm test`
- Web Studio local : `npm run studio`
- Installation Codex automatique : `npm run install:codex`
