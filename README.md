<div align="center">

<img src=".github/assets/preview.jpg" width="880" alt="vanilla-toast interactive playground preview">

# vanilla-toast

**Zero-dependency, accessible, CSP-safe toast notifications in pure Vanilla JS and CSS variables.**

A lightweight notification library with frosted-glass surfaces, SVG status icons, live duration progress bars, optional Web Audio chimes, and six built-in CSS themes. Ships as ESM, CommonJS, and IIFE browser bundles with TypeScript declarations.

[![CI](https://github.com/dusanpudar/vanilla-toast/actions/workflows/ci.yml/badge.svg?style=flat-square)](https://github.com/dusanpudar/vanilla-toast/actions/workflows/ci.yml)
![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-c5f467?labelColor=17191c&style=flat-square)
![CSP safe: no innerHTML](https://img.shields.io/badge/CSP-safe-c5f467?labelColor=17191c&style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-f3f4f2?labelColor=17191c&style=flat-square)

[Live Playground](https://pudar.me/vanilla-toast/) · [Security Policy](./SECURITY.md) · [Portfolio](https://pudar.me)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Previews](#previews)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [License & Credits](#license--credits)

## Overview

`vanilla-toast` provides toast and snackbar notifications without framework runtimes, icon packs, or external audio files. It is built for strict `Content-Security-Policy` environments where `innerHTML` and `'unsafe-inline'` scripts are disallowed.

Any application using plain HTML, ES modules, CommonJS, or TypeScript can drop it in directly and style it through CSS custom properties.

## Features

- **CSP and XSS safe:** Renders every title, message, and action label via `textContent` and `createElementNS`, with zero `innerHTML` or `eval`.
- **Accessible by default:** Uses `role="status"` (`aria-live="polite"`) for info/success, `role="alert"` (`aria-live="assertive"`) for warning/error, `Escape` key dismissal, pause-on-hover/focus, and `prefers-reduced-motion`.
- **Six themes and six positions:** Includes `graphite`, `midnight`, `light`, `sunset`, `ocean`, and `minimal` themes across `top-*` and `bottom-*` viewport positions.
- **Duration progress and actions:** Displays a rounded progress bar that pauses on hover/focus and supports interactive action pills such as `Undo` or `Retry`.
- **Optional Web Audio chimes:** Synthesizes subtle notification tones per severity via `AudioContext` when `sound: true` is enabled, requiring zero audio assets.
- **Triple module packaging:** Builds `ESM` (`dist/vanilla-toast.mjs`), `CommonJS` (`dist/vanilla-toast.cjs`), `IIFE` (`dist/vanilla-toast.global.js`), CSS (`dist/vanilla-toast.css`), and `dist/index.d.ts`.

## Tech Stack

- **Library:** Vanilla JavaScript (`ES2022`), CSS3 Custom Properties, SVG (`createElementNS`), Web Audio API
- **Build & Testing:** Node.js (`>=20`), `node:test` test runner, custom zero-dependency build script (`scripts/build.mjs`)
- **CI & Hosting:** GitHub Actions (Node 20 & 22 matrix), GitHub Pages (`demo/index.html`)

## Previews

<div align="center">
  <img src=".github/assets/preview.png" width="900" alt="vanilla-toast interactive playground showing frosted-glass toast notifications and theme switcher">
</div>

## Getting Started

### Prerequisites

- **Node.js** `>=20`

### Installation

```bash
git clone https://github.com/dusanpudar/vanilla-toast.git
cd vanilla-toast
```

Or install via npm:

```bash
npm install vanilla-toast
```

### Usage

#### Library API

```js
import { createToaster } from "vanilla-toast";
import "vanilla-toast/css";

const toast = createToaster({
  position: "bottom-right",
  theme: "graphite",
  sound: true,
  duration: 4000,
  maxVisible: 5,
});

toast.success("Production build is live.", { title: "Deployed" });
toast.info("Invoice archived.", {
  title: "Archived",
  action: { label: "Undo", onClick: () => toast.success("Restored!") },
});
```

#### Local Development & Verification

```bash
npm run build    # Build ESM, CJS, IIFE, CSS, and .d.ts into dist/
npm test         # Run node:test unit tests
npm run check    # Run build and tests together
```

## Project Structure

```text
vanilla-toast/
├── .github/
│   ├── workflows/ci.yml      Node 20/22 test matrix and GitHub Pages deploy
│   └── dependabot.yml        Weekly GitHub Actions updates
├── demo/
│   └── index.html            Interactive playground published to GitHub Pages
├── scripts/
│   └── build.mjs             Generates dist/ bundles and TypeScript types
├── src/
│   ├── index.mjs             Toaster factory, DOM builder, Escape & Web Audio logic
│   └── vanilla-toast.css     Themes, layout, frosted-glass styling, progress animation
├── test/
│   └── toast.test.mjs        Unit tests using node:test and a mock DOM
├── LICENSE                   MIT License
├── SECURITY.md               CSP/XSS guarantees and vulnerability reporting
├── package.json
└── README.md
```

## License & Credits

Licensed under the [MIT License](./LICENSE).

© 2026 [Dušan Pudar](https://pudar.me).

---

Built with care.
