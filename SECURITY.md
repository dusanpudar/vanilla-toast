# Security Policy

## Security Guarantees

`vanilla-toast` is designed for strict Content Security Policy (CSP) environments:

- **Zero `innerHTML` / `insertAdjacentHTML`:** All toast titles, messages, and action labels are rendered strictly via `document.createElement()` and `textContent`, preventing DOM-based XSS even when displaying user-supplied strings.
- **Zero runtime dependencies:** No third-party packages or supply-chain runtime footprint.
- **No inline styles or `eval`:** Animations, themes, and layout use external CSS classes and CSS custom properties (`--vt-*`).

## Reporting a Vulnerability

If you discover a security issue, please report it privately to **contact@pudar.me** instead of opening a public issue. You will receive a response within 48 hours.
