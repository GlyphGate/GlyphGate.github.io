# GlyphGate.github.io

The public site for GlyphGate: a splash page, a guide to its real design (tenants & grants, the
assertion, hosts & isolation), and a static, backend-free sample of what GlyphScope — one of
GlyphGate's backends — looks like in use.

Static files only, served by GitHub Pages from `main`. No build step, no backend, no live network
calls anywhere on `/glyphscope` (see `glyphscope/no-network-guard.js`): everything there is a crafted
sample, marked as such by a toast on load.

- `/` — splash
- `/guide/` — overview, tenants & grants, the assertion, hosts & isolation
- `/glyphscope/` — the static dashboard sample
