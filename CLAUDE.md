# Google Flow MCP — Instructions pour Claude Code (CLI & Desktop)

## Serveur MCP
- Toutes les générations, audits et retouches Google Flow (`Nano Banana 3`, `2.1`, `2 Lite`) passent par le serveur MCP **`google-flow`** (déclaré dans `.mcp.json`, `~/.claude.json` pour Claude Code CLI, ou `claude_desktop_config.json` pour Claude Desktop).
- L'interface graphique **Web Studio** (6 onglets, **40 langues + RTL**, Lightbox, zone NB3, quotas SVG, règles, conditions/rapport) se lance via l'outil `open_studio` ou `npm run studio` (`http://127.0.0.1:48910`).

## Règles obligatoires
1. **Zéro référence implicite** : ne jamais s'appuyer sur un nom de jeu, film ou artiste sans description visuelle complète (proportions, géométrie, couleurs hex, matières PBR, éclairage, cadrage).
2. **Audit visuel obligatoire avant livraison** : toujours inspecter l'image générée (via `Read` dans Claude Code CLI) et vérifier physique/gravité, anatomie/mains, fidélité au brief, texte sans faute et absence d'artefacts (`flow_audit_pack` + `flow_zoom_grid`).
3. **Retouche chirurgicale en place** : corriger tout défaut avec `flow_edit_image` (`Nano Banana 3`, `thinkingLevel: "high"`, `autoCompare: true`, `changeOnly`, `preserveList`, `wait: true`), puis vérifier la nouvelle image et le diff rouge.
4. **Sécurité & respect Google** : en cas de `AUTH_REQUIRED`, `NEEDS_ATTENTION`, 2FA ou `CAPTCHA_OR_CHALLENGE`, s'arrêter immédiatement et demander à l'utilisateur de se connecter via `flow_login`.

## Plugin Claude Code
- Manifeste : `.claude-plugin/plugin.json`
- **16 sous-agents** : `agents/*.md`
- **36 skills / commandes slash** : `skills/*/SKILL.md`

## Commandes projet
- Build : `npm run build`
- Tests : `npm test`
- Web Studio local : `npm run studio`
- Installer Claude Code CLI : `npm run install:claude-code`
- Installer Claude Desktop : `npm run install:claude-desktop`
- Installer les deux : `npm run install:all`
