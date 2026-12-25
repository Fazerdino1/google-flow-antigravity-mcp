<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

[Français](../../README.md) · [English](./README.en.md) · **Español** · [Português](./README.pt.md) · [Deutsch](./README.de.md) · [Italiano](./README.it.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Русский](./README.ru.md) · [Українська](./README.uk.md) · [Türkçe](./README.tr.md) · [العربية](./README.ar.md) · [עברית](./README.he.md) · [فارسی](./README.fa.md) · [اردو](./README.ur.md) · [हिन्दी](./README.hi.md) · [বাংলা](./README.bn.md) · [ਪੰਜਾਬੀ](./README.pa.md) · [தமிழ்](./README.ta.md) · [తెలుగు](./README.te.md) · [ไทย](./README.th.md) · [Tiếng Việt](./README.vi.md) · [Bahasa Indonesia](./README.id.md) · [Bahasa Melayu](./README.ms.md) · [Filipino](./README.tl.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Svenska](./README.sv.md) · [Dansk](./README.da.md) · [Norsk](./README.no.md) · [Suomi](./README.fi.md) · [Čeština](./README.cs.md) · [Slovenčina](./README.sk.md) · [Magyar](./README.hu.md) · [Română](./README.ro.md) · [Български](./README.bg.md) · [Ελληνικά](./README.el.md) · [Hrvatski](./README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

# Google Flow MCP — Estudio de Imágenes IA (LM Studio / AnythingLLM / Cherry Studio)

> Controla Google Flow (Nano Banana 3, 2.1 y 2 Lite) desde LM Studio / AnythingLLM / Cherry Studio con 54 herramientas MCP, interfaz Studio en 40 idiomas (con RTL), edición quirúrgica NB3, multicuentas aisladas, 16 agentes y 36 skills.

## Características principales

- 54 herramientas MCP: generación 2K PNG, lotes de hasta 10 prompts, edición quirúrgica NB3 (cuadrícula 10×10, zoom 0.05, historial V2 y diff rojo).
- Multicuentas de Google aisladas y cuotas diarias por modelo con anillos SVG.
- Reglas personalizadas (ON/OFF, JSON) auto-inyectadas y validación anti-referencias implícitas.
- Pipeline Pixel Art / Spritesheets (flow_slice_sheet con sharp en < 100 ms).
- Interfaz Studio de 6 pestañas en 40 idiomas sin conexión (RTL incluido) + pestaña Condiciones e Informes.

## Instalación automática en 1 prompt

Copia y pega este prompt en LM Studio / AnythingLLM / Cherry Studio para instalar y configurar todo automáticamente:

```text
Install and fully configure Google Flow MCP from branch `lmstudio-desktop` of https://github.com/Fazerdino1/google-flow-antigravity-mcp.git:
1. Check Node.js >= 22, npm, git, and Chrome/Chromium.
2. Clone branch `lmstudio-desktop` into `~/.lmstudio/google-flow-lmstudio-mcp`.
3. Run `npm install && npm run build && npm test && npm run install:lmstudio` and verify all tests pass.
4. Check connection with `flow_status` (if not signed in, instruct me to run `flow_login`; never bypass 2FA or CAPTCHA).
5. Open the Studio UI (`open_studio`) and show a short summary.
```

## Instalación manual rápida

```bash
git clone -b lmstudio-desktop https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.lmstudio/google-flow-lmstudio-mcp
cd ~/.lmstudio/google-flow-lmstudio-mcp
npm install && npm run build && npm test && npm run install:lmstudio
npm run studio
```

## Ramas disponibles por plataforma

| Platform | Branch |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |

## Condiciones de uso y Soporte

- Proyecto open source independiente bajo licencia MIT (© 2026 Fazerdino1), no afiliado a Google LLC. 100 % local, sin telemetría, nunca elude 2FA ni CAPTCHA.
- ¿Bug, seguridad o sugerencia? Escribe a: [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Report%20Google%20Flow%20MCP%20lmstudio-desktop%20v2.6.0)
- [Documentación completa en francés](../../README.md)
