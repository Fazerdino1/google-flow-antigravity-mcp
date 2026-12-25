<!-- I18N_LANG_BAR_START -->
<details>
<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>

[Français](../../README.md) · [English](./README.en.md) · [Español](./README.es.md) · [Português](./README.pt.md) · [Deutsch](./README.de.md) · [Italiano](./README.it.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Русский](./README.ru.md) · [Українська](./README.uk.md) · [Türkçe](./README.tr.md) · [العربية](./README.ar.md) · [עברית](./README.he.md) · [فارسی](./README.fa.md) · [اردو](./README.ur.md) · [हिन्दी](./README.hi.md) · [বাংলা](./README.bn.md) · [ਪੰਜਾਬੀ](./README.pa.md) · [தமிழ்](./README.ta.md) · [తెలుగు](./README.te.md) · [ไทย](./README.th.md) · [Tiếng Việt](./README.vi.md) · [Bahasa Indonesia](./README.id.md) · [Bahasa Melayu](./README.ms.md) · [Filipino](./README.tl.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Svenska](./README.sv.md) · [Dansk](./README.da.md) · [Norsk](./README.no.md) · [Suomi](./README.fi.md) · [Čeština](./README.cs.md) · [Slovenčina](./README.sk.md) · [Magyar](./README.hu.md) · **Română** · [Български](./README.bg.md) · [Ελληνικά](./README.el.md) · [Hrvatski](./README.hr.md)

</details>
<!-- I18N_LANG_BAR_END -->

# Google Flow MCP — Studio de Imagini AI (LM Studio / AnythingLLM / Cherry Studio)

> Control Google Flow (Nano Banana 3, 2.1 & 2 Lite) directly from LM Studio / AnythingLLM / Cherry Studio with 54 MCP tools, a 40-language Studio UI (RTL included), surgical NB3 editing, isolated multi-accounts, 16 specialized agents, and 36 skills.

## Funcționalități cheie

- 54 MCP tools: 2K PNG generation, batch up to 10 prompts, surgical NB3 zone editing with 10×10 grid, 0.05 zoom, V2 History capture, and red Before/After diff.
- Isolated Google multi-accounts & per-model daily quota tracking (Nano Banana 3 dedicated vs NB 2.1 / 2 Lite shared) with SVG rings.
- Custom user rules (ON/OFF, JSON import/export) auto-injected into generations and edits, plus anti-implicit-reference linting.
- GameDev Pixel Art / Spritesheet pipeline (flow_slice_sheet in pure Node via sharp, autoTrim, inner hole removal, < 100 ms).
- 6-tab Studio UI in 40 offline languages (with RTL support for Arabic, Hebrew, Persian, Urdu) + built-in Terms & Report tab.

## Instalare automată dintr-un prompt

Copy-paste this prompt into LM Studio / AnythingLLM / Cherry Studio to automatically install, build, test, and configure everything:

```text
Install and fully configure Google Flow MCP from branch `lmstudio-desktop` of https://github.com/Fazerdino1/google-flow-antigravity-mcp.git:
1. Check Node.js >= 22, npm, git, and Chrome/Chromium.
2. Clone branch `lmstudio-desktop` into `~/.lmstudio/google-flow-lmstudio-mcp`.
3. Run `npm install && npm run build && npm test && npm run install:lmstudio` and verify all tests pass.
4. Check connection with `flow_status` (if not signed in, instruct me to run `flow_login`; never bypass 2FA or CAPTCHA).
5. Open the Studio UI (`open_studio`) and show a short summary.
```

## Instalare manuală rapidă

```bash
git clone -b lmstudio-desktop https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ~/.lmstudio/google-flow-lmstudio-mcp
cd ~/.lmstudio/google-flow-lmstudio-mcp
npm install && npm run build && npm test && npm run install:lmstudio
npm run studio
```

## Ramuri disponibile

| Platform | Branch |
| :--- | :--- |
| **Antigravity (AGY)** | [`antigravity`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [`codex`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [`claude-code`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [`opencode`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |

## Termeni de utilizare și suport

- Independent open-source MIT project (© 2026 Fazerdino1), not affiliated with Google LLC. Use only your own Google accounts in compliance with Google Flow ToS. 100% local, zero telemetry, never bypasses auth/2FA/CAPTCHA.
- Bug, security issue, or feature request? Email: [`fazerdinotheck@outlook.fr`](mailto:fazerdinotheck@outlook.fr?subject=Report%20Google%20Flow%20MCP%20lmstudio-desktop%20v2.6.0)
- [Full French documentation](../../README.md)
