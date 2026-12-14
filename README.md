# vanilla-toast

Zero-dependency, accessible, CSP-safe toast notifications in pure Vanilla JS and CSS variables.

- **Live Demo:** https://dusanpudar.github.io/vanilla-toast/
- **Author:** [Dušan Pudar](https://pudar.me/)

## Features

- **Zero dependencies** — pure ES module (`ESM`), CommonJS (`CJS`), browser global (`IIFE`), and TypeScript declarations (`.d.ts`).
- **CSP & XSS safe** — never uses `innerHTML` or `eval`; all strings are written strictly via `textContent`.
- **Accessible** — uses `role="status"` (`aria-live="polite"`) for info/success and `role="alert"` (`aria-live="assertive"`) for warning/error, plus `prefers-reduced-motion` support.
- **Ergonomic** — pause-on-hover/focus, `maxVisible` stack cap, optional action buttons, 6 positions, and 3 CSS-variable themes (`graphite`, `midnight`, `light`).

## Installation

```bash
npm install vanilla-toast
```

Or include `dist/vanilla-toast.css` and `dist/vanilla-toast.global.js` directly in HTML.

## Quick Start

```js
import { createToaster } from "vanilla-toast";
import "vanilla-toast/css";

const toast = createToaster({
  position: "bottom-right",
  theme: "graphite",
  duration: 4000,
  maxVisible: 5,
});

toast.success("Changes saved.", { title: "Saved" });
toast.error("Something went wrong.");

toast.info("Item archived", {
  action: {
    label: "Undo",
    onClick: () => toast.success("Restored!"),
  },
});
```

## Security

See [SECURITY.md](./SECURITY.md). All user-supplied strings are rendered using `textContent` only, making it safe under strict `Content-Security-Policy` headers without `'unsafe-inline'`.

## Development

```bash
npm run build
npm test
```

## License

[MIT](./LICENSE) © Dušan Pudar
