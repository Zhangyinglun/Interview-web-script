# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

chatGPTBox is a browser extension that integrates multiple LLM APIs (OpenAI, Claude, Bing, Moonshot, Ollama, etc.) into the browser. It provides site-specific AI integrations, selection tools, context menus, and an independent conversation panel. Supports Chrome, Firefox, Edge, Safari via `webextension-polyfill`.

## Build Commands

```bash
npm install          # Install dependencies
npm run dev          # Development build (with source maps)
npm run build        # Production build (minified)
npm run lint         # ESLint check (.js, .mjs, .jsx)
npm run lint:fix     # ESLint auto-fix
npm run pretty       # Prettier format all files
npm run analyze      # Webpack bundle analyzer
npm run verify       # Verify search engine configs
```

No unit test framework is configured. CI runs `npm run lint` + `npm run build` on PRs (Node 20). Pre-commit hooks run: pretty → stage → lint.

## Architecture

**Webpack 5 entry points** (defined in `build.mjs`):

| Entry | Role | Output |
|-------|------|--------|
| `background` | Service worker: commands, menus, API routing, session relay | `build/background.js` |
| `content-script` | Injected into all pages: site adapters, floating toolbar, selection tools | `build/content-script.js` |
| `popup` | Extension popup: config UI, model selection | `build/popup.js` |
| `IndependentPanel` | Standalone conversation page (Ctrl+Shift+H) | `build/IndependentPanel.js` |
| `shared` | Common chunk shared by content-script, popup, IndependentPanel | |

**UI framework**: Preact (with `@preact/compat` for React compatibility). Components in `src/components/`.

**Key directories**:

- `src/services/apis/` — LLM API adapters (~19). Each exports a `generateAnswersWith*` async function that takes `(port, question, session, apiKey)` and streams responses via SSE (`src/utils/fetch-sse.mjs`). Shared utilities in `apis/shared.mjs`.
- `src/content-script/site-adapters/` — Per-site integrations (Google, GitHub, YouTube, Reddit, etc.). Each adapter exports config with CSS selectors and insertion logic.
- `src/config/index.mjs` — Central config: model keys, trigger modes, theme modes, user config get/set via `Browser.storage`.
- `src/config/language.mjs` + `src/_locales/` — i18next internationalization (13 languages).
- `src/utils/` — Shared utilities (24 modules): SSE fetch, text cropping, model name conversion, DOM helpers.
- `src/hooks/` — Preact hooks: `use-config`, `use-theme`, `use-window-size`.

**Data flow**: Background script acts as message hub. Content scripts and popup communicate with background via `Browser.runtime.Port`. Background dispatches to the appropriate API adapter based on user's selected model. All API adapters use streaming (SSE) and post incremental responses back through the port.

## Code Style

- Prettier: 100 char width, no semicolons, single quotes, trailing commas
- ESLint: `eslint:recommended` + `plugin:react/recommended`, `react/react-in-jsx-scope` off
- File extensions: `.mjs` for modules, `.jsx` for components with JSX
- Imports use `lodash-es` (tree-shakeable), `webextension-polyfill` as `Browser`

## Browser Compatibility

- `src/manifest.json` — Manifest V3 (Chrome/Edge)
- `src/manifest.v2.json` — Manifest V2 (Firefox fallback)
- Safari build via `safari/build.sh` using Xcode conversion
