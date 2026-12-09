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
- **C9 — every guide page's own nav bar links straight into the demo, bypassing `enter.html`'s
  splash.** The root `index.html`'s own CTAs correctly point at `enter.html`, and `enter.html` itself
  shows the "Before you open it" splash (sample data / dispatched children / switching views, "Enter
  the demo →"). But all four guide pages (`guide/overview.html`, `guide/tenants.html`,
  `guide/assertion.html`, `guide/isolation.html`) carry a sticky nav bar whose own "Open the live demo
  →" button links directly to `../glyphscope/index.html` — skipping `enter.html` entirely — and
  `overview.html`/`isolation.html` each have a second inline CTA doing the same
  ("See it with a real session's shape →", "See a session with dispatched children in a live demo →").
  `glyphscope/index.html` itself (checked, including `demo-shim.js`) has no first-load intro of its
  own, so a visitor who reads a guide page first and clicks its nav CTA — a very natural path — lands
  straight in the dashboard with none of the splash's context. This is most likely what the "demo
  doesn't have the splashpage on the enter flow" report was pointing at: not that the splash is gone,
  but that several real entry paths route around it. Closes when every guide-page link that currently
  points at `glyphscope/index.html` points at `enter.html` instead (or `enter.html` gains a `?from=`
  so a guide page can send the visitor on to the right spot after the splash), and `enter.html`'s own
  "or skip straight in" link is confirmed as an intentional skip rather than another instance of this
  gap.
