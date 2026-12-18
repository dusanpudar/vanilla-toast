# Contributing to vanilla-toast

Thanks for contributing! This project aims to stay zero-dependency, accessible, and readable in plain HTML, CSS, and Vanilla JavaScript.

## Local Development

Requires **Node.js 18+** (CI runs on Node 20 and 22).

```bash
git clone https://github.com/dusanpudar/vanilla-command-palette.git
cd vanilla-command-palette
npm test
```

## Project Layout

- `src/matcher.mjs` — pure search, highlighting, filtering, and index helpers
- `src/command-palette.js` — DOM rendering, keyboard shortcuts, and ARIA bindings
- `src/command-palette.css` — theme variables and modal styles
- `scripts/build.js` — builds `dist/` bundles and syncs `docs/` assets
- `docs/` — interactive browser demo hosted on GitHub Pages

## Pull Requests

1. Branch from `main`.
2. Keep the library **zero-dependency**.
3. Run `npm test` so `dist/` and `docs/` stay rebuilt and all tests pass.
4. Open a Pull Request against `main`.
