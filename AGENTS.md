# Google Flow MCP — Instructions pour OpenCode

## Serveur MCP
- Toutes les opérations d'image Google Flow (`Nano Banana 3`, `2.1`, `2 Lite`) utilisent le serveur MCP local **`google-flow`** déclaré dans `opencode.json` ou `~/.config/opencode/opencode.json`.
- L'interface graphique **Web Studio** (6 onglets, **40 langues + RTL**, Lightbox, édition par zone NB3, quotas SVG, règles, conditions/rapport) s'ouvre via l'outil `open_studio` ou `npm run studio` (`http://127.0.0.1:48910`).

## Règles obligatoires
1. **Zéro référence implicite** : décrire chaque sujet, proportion, géométrie, couleur hex, matière PBR, éclairage et cadrage explicitement sans s'appuyer sur des noms d'œuvres ou d'artistes non détaillés.
2. **Audit visuel obligatoire avant livraison** : toujours inspecter l'image générée (`read`) et vérifier physique/gravité, anatomie, fidélité au brief, texte sans faute et absence d'artefacts (`flow_audit_pack` + `flow_zoom_grid`).
3. **Retouche chirurgicale NB3** : en cas de défaut, corriger en place via `flow_edit_image` (`Nano Banana 3`, `thinkingLevel: "high"`, `autoCompare: true`, `changeOnly`, `preserveList`, `wait: true`) et inspecter le diff rouge.
4. **Sécurité & respect Google** : en cas de `AUTH_REQUIRED`, `NEEDS_ATTENTION`, 2FA ou `CAPTCHA_OR_CHALLENGE`, s'arrêter immédiatement et demander à l'utilisateur de se connecter manuellement via `flow_login`.

## Extensions OpenCode incluses
- **16 sous-agents** : `.opencode/agents/*.md` (`mode: subagent`)
- **29 commandes slash** : `.opencode/commands/*.md` (`/grill-me-image`, `/planimage`, `/turnaround`, `/fiximage`, `/spritesheet`, etc.)
- **36 skills** : `.opencode/skills/*/SKILL.md`

## Commandes projet
- Build : `npm run build`
- Tests : `npm test`
- Web Studio local : `npm run studio`
- Installation globale OpenCode : `npm run install:opencode`
