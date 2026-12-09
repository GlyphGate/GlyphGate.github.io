# Concerns

Registered at the moment they arise. A node/item does not close while a concern tagged against it is
open.

## Open

- **C1 — guide callout popup had no direct dismiss.** The `.gcar-callout-pop` box (opened by clicking a
  numbered marker) could only be closed by clicking that same marker again — no click-on-the-card or
  click-elsewhere affordance. Closes when clicking the open card, or clicking anywhere outside it,
  closes it.
- **C2 — carousel tie connector routed to the wrong point under hover.** `routeTie()` computes a
  geometrically correct nearest-edge attachment point on the callout box, but the `mouseenter` handler
  made the tie visible (`setTiedFor(t, true)`) without ever showing the callout itself, so
  `pop.getBoundingClientRect()` returned an all-zero rect (display:none) and the line routed toward the
  slide's own (0,0) origin — reading as "always comes from the upper-left" regardless of actual marker
  or callout position. Root cause is the hover-only tie preview, not the edge-routing math itself (which
  is correct once the callout is actually shown). Closes when the tie only routes while the callout it
  points to is actually displayed.
- **C3 — no touch-swipe navigation on the guide carousel.** Only the chevron buttons (and arrow keys)
  stepped the carousel; a left/right swipe on the slide did nothing. Closes when a swipe left/right
  steps forward/back by one, without hijacking a vertical scroll gesture.
- **C4 — no tap-to-advance on the caption/body text.** Tapping the step's caption area did nothing;
  only the chevrons, dots, keys (and now swipe) advanced steps. Closes when tapping the caption (outside
  any inline link in it) advances to the next step, as an additional progress affordance.
- **C5 — dead decorative arrow glyphs in the carousel footer.** The `.gcar-hint` span ("← →") sat in the
  footer right next to the real chevron nav buttons, doing nothing on click/tap and inviting confusion
  with the functional `.gcar-nav-btn` circles. Closes when the non-functional hint element is removed
  and only the real prev/next buttons remain.
- **C6 — chapter label stored as pre-escaped HTML entities, assigned inconsistently.** `timeline.js`'s
  `CHAPTERS` array stored labels with a literal `&amp;` substring (e.g. `'Views &amp; the swivel'`),
  relying on `label.innerHTML = ...` to decode it back to `&` for display, while a second call site
  (the per-tick `aria-label`) had to patch around the same string with `.replace(/&amp;/g, '&')` to avoid
  showing the raw entity text to screen readers. Two representations of one string, one needing a
  patch — a double-escaping hazard waiting for a future call site that uses `textContent` or a plain
  attribute without the patch. Closes when `CHAPTERS` stores plain `&` text and every use is a safe
  plain-text assignment (`textContent`/attribute), with no entity-decoding call site and no `.replace()`
  patch.
- **C7 — carousel's prev/next/arrow-key/swipe/tap-advance each reimplemented step logic.** `show(idx-1)`
  / `show(idx+1)` math was duplicated across the chevron click handlers and the keydown handler, and
  the new swipe/tap affordances (C3, C4) would have been a third and fourth copy. Closes when every
  input method calls one shared `step(delta)` function.
- **C8 — no discoverability hint for the carousel's edge controls.** A first-time visitor has no visual
  cue that the viewport's left/right edges are navigable (beyond the small circular buttons below it).
  Closes when a faint "ghost chevron" fades in on pointer proximity to an edge (and immediately on first
  focus if the pointer is already there), self-dismisses after a few seconds, and respects a cooldown
  before re-appearing at the same edge — without becoming a persistent or spammy UI element.
- **C10 — `enter.html`'s splash is a hand-written info page, not the real product's animated
  entry.** w-glyphscope flagged that the user wants the actual production `/enter` splash
  animation (the real sign-in sequence from `hermes-sessiond`'s `web/entry/` — `page.mjs`'s
  `renderEntry()`, `entry.css`'s ~2s keyframe timeline, `entry.js`'s motion/pointer logic), not
  necessarily instead of the demo's own "Before you open it" three-info-point content, but
  composed with it somehow. w-glyphscope's own recommendation: render the real page
  (`renderEntry()` + the same two asset files) fed a demo model (`intro.enabled: true`, fake/real
  product data — `web/product/default.json`'s product is already named "GlyphScope"), rather than
  reimplementing the animation from a description. This is a static GitHub Pages site with no
  server, so `renderEntry()`'s output needs to be generated once (at authoring time, not
  per-request) and `entry.js`'s POST-on-submit swapped for a plain link into `glyphscope/index.html`
  (there is no real sign-in backend to post to here). Closes when `enter.html` plays the real
  animated sequence (ported faithfully, not reimplemented) and still carries the demo's own
  "Before you open it" info content somewhere in the flow, with nothing lost from either.

## Closed

- **C10 — `enter.html`'s splash is now the real product's animated entry.** Ported
  `hermes-sessiond`'s `web/entry/page.mjs` (`renderEntry()`), `entry.css` and `entry.js` verbatim
  (`enter/assets/entry.css`, `enter/assets/entry.js`); a one-time build script
  (`build-entry.mjs`, run at authoring time, not committed as a site asset) renders the real page
  with a demo model built from the real product's own `product/default.json` (GlyphScope's actual
  mark, theme and tagline), with demo-flavored panel copy ("Live demo" / the real tagline /
  "Real app, sample data.", "One session, eleven children.", "Four ways to read it."). Two
  adaptations, done on the rendered output rather than by touching the vendored files: the form's
  `method="post"` became `method="get"` (no sign-in backend on a static host — the button
  navigates straight to `glyphscope/index.html`, playing the real exit animation first), and no
  CSP headers (GitHub Pages can't set response headers). Sequencing: the real animated splash
  plays first, full-viewport, with its own "Enter the demo" CTA; a bobbing "three things first"
  cue scrolls to the original, unchanged "Before you open it" three-step info content and its own
  CTA directly below, on the same page. Both verified live in the browser: the button's click
  triggers the real exit transition then navigates to the demo, and the scroll cue reveals the
  full original info section intact. Nothing lost from either side.

  Revised after a follow-up clarification: the splash belongs behind the page's own existing
  "Enter the demo →" button (the one inside "Before you open it"), not auto-playing above it.
  `#splash` (the ported hero) now starts `hidden`; the "Before you open it" info content is the
  page's default, visible content again. Clicking "Enter the demo →" hides the info content and
  un-hides `#splash` — since its CSS animations hadn't run while `hidden`, the intro plays from
  frame 0, same as a real load of `/enter`. The splash's own real button (entry.js, untouched)
  then does the actual exit transition and navigation. "or skip straight in" is left as a true
  instant bypass, unchanged. Verified live end to end: info page -> click Enter the demo -> splash
  plays -> click its button -> real exit transition -> lands in glyphscope/index.html.

- **C9 — every guide page's own nav bar links straight into the demo, bypassing `enter.html`'s
  splash.** The root `index.html`'s own CTAs correctly point at `enter.html`, and `enter.html` itself
  shows the "Before you open it" splash (sample data / dispatched children / switching views, "Enter
  the demo →"). But all four guide pages (`guide/overview.html`, `guide/tenants.html`,
  `guide/assertion.html`, `guide/isolation.html`) carried a sticky nav bar whose own "Open the live
  demo →" button linked directly to `../glyphscope/index.html` — skipping `enter.html` entirely — and
  `overview.html`/`isolation.html` each had a second inline CTA doing the same
  ("See it with a real session's shape →", "See a session with dispatched children in a live demo →").
  `glyphscope/index.html` itself has no first-load intro of its own, so a visitor who reads a guide
  page first and clicks its nav CTA — a very natural path — landed straight in the dashboard with
  none of the splash's context. Closed: all six links across the four guide pages now point at
  `../enter.html` instead. No `?from=` forwarding param added — scope decision was to keep it simple,
  since every guide page just wants the standard demo entry, not a specific landing page afterward.
  `enter.html`'s own "or skip straight in" link is confirmed intentional (an opt-out after the splash
  has already been seen once), not another instance of this gap, and was left alone.
