// A small steppable, callout-annotated image carousel for the guide pages.
// Each step: { img, alt, title, body, callouts: [{x, y, label, text}] } — x/y in percent, top-left origin.
window.GCar = (function () {
  // Draws a smooth, arrow-free tie between a circular marker and its callout
  // box. The marker's exit point is continuous around its rim (not pinned to
  // one of four sides) so the line always leaves from whichever point on the
  // dot faces the callout; the callout's entry point is found the same way
  // against its rectangle, so the tie always lands on the nearest edge.
  function routeTie(slide, mark, pop, tie, tieDot) {
    const sRect = slide.getBoundingClientRect();
    if (sRect.width === 0 || sRect.height === 0) return;
    const mRect = mark.getBoundingClientRect();
    const pRect = pop.getBoundingClientRect();

    const mc = { x: mRect.left + mRect.width / 2 - sRect.left, y: mRect.top + mRect.height / 2 - sRect.top };
    const pc = { x: pRect.left + pRect.width / 2 - sRect.left, y: pRect.top + pRect.height / 2 - sRect.top };

    const dx = pc.x - mc.x, dy = pc.y - mc.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist, uy = dy / dist;

    // Marker: point on its rim facing the callout.
    const mr = mRect.width / 2;
    const start = { x: mc.x + ux * mr, y: mc.y + uy * mr };

    // Callout: point on its rectangle boundary facing the marker, found by
    // scaling the direction vector to the box's half-extents (classic
    // center-to-rect intersection).
    const hw = pRect.width / 2, hh = pRect.height / 2;
    const tx = hw / (Math.abs(ux) || 1e-6);
    const ty = hh / (Math.abs(uy) || 1e-6);
    const t = Math.min(tx, ty);
    const end = { x: pc.x - ux * t, y: pc.y - uy * t };

    // Gentle single-arc bezier: one control point at the midpoint, nudged
    // perpendicular to the line. A quadratic curve can't double back on
    // itself the way two independent cubic control points can, so it never
    // dips into (and behind) the callout box it's heading toward.
    const nx = -uy, ny = ux;
    const side = (mc.x <= pc.x ? 1 : -1) * (mc.y <= pc.y ? 1 : -1);
    const bow = Math.min(dist * 0.16, 22);
    const q = { x: (start.x + end.x) / 2 + nx * bow * side, y: (start.y + end.y) / 2 + ny * bow * side };

    tie.setAttribute('d', `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${q.x.toFixed(1)} ${q.y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
    tieDot.setAttribute('cx', end.x.toFixed(1));
    tieDot.setAttribute('cy', end.y.toFixed(1));

    const svg = tie.ownerSVGElement;
    if (svg) svg.setAttribute('viewBox', `0 0 ${sRect.width} ${sRect.height}`);
  }

  // The callout box is placed with percentage top/left/right/bottom, which
  // has no idea how tall its own text turned out once it wraps on a narrow
  // viewport — it can run past the frame's edge and get sheared off by the
  // frame's overflow:hidden. Nudge it back inside with a transform (which
  // doesn't disturb its percentage anchor) rather than clipping or fixing a
  // max-height that would just truncate a different way.
  function clampPop(slide, pop) {
    pop.style.transform = '';
    const sRect = slide.getBoundingClientRect();
    const pRect = pop.getBoundingClientRect();
    const margin = 10;
    let dx = 0, dy = 0;
    if (pRect.bottom > sRect.bottom - margin) dy = (sRect.bottom - margin) - pRect.bottom;
    if (pRect.top + dy < sRect.top + margin) dy = (sRect.top + margin) - pRect.top;
    if (pRect.right > sRect.right - margin) dx = (sRect.right - margin) - pRect.right;
    if (pRect.left + dx < sRect.left + margin) dx = (sRect.left + margin) - pRect.left;
    if (dx || dy) pop.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }

  function mount(root, steps) {
    root.classList.add('gcar');
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-roledescription', 'carousel');

    const head = document.createElement('div');
    head.className = 'gcar-head';
    const h3 = document.createElement('h3');
    const count = document.createElement('span');
    count.className = 'gcar-count';
    head.append(h3, count);

    const viewport = document.createElement('div');
    viewport.className = 'gcar-viewport';
    const frame = document.createElement('div');
    frame.className = 'gcar-frame';
    viewport.append(frame);

    const caption = document.createElement('div');
    caption.className = 'gcar-caption';

    const foot = document.createElement('div');
    foot.className = 'gcar-foot';
    const prevBtn = document.createElement('button');
    prevBtn.className = 'gcar-nav-btn';
    prevBtn.setAttribute('aria-label', 'Previous step');
    prevBtn.textContent = '‹';
    const dots = document.createElement('div');
    dots.className = 'gcar-dots';
    const nextBtn = document.createElement('button');
    nextBtn.className = 'gcar-nav-btn';
    nextBtn.setAttribute('aria-label', 'Next step');
    nextBtn.textContent = '›';
    const hint = document.createElement('span');
    hint.className = 'gcar-hint';
    hint.textContent = '← →';
    foot.append(prevBtn, dots, nextBtn, hint);

    root.append(head, viewport, caption, foot);

    const slideEls = steps.map((step, i) => {
      const slide = document.createElement('div');
      slide.className = 'gcar-slide';
      slide.dataset.step = String(i);
      const img = document.createElement('img');
      img.src = step.img;
      img.alt = step.alt || '';
      img.loading = i === 0 ? 'eager' : 'lazy';
      slide.append(img);

      const tieLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      tieLayer.setAttribute('class', 'gcar-tie-layer');
      tieLayer.setAttribute('aria-hidden', 'true');
      slide.append(tieLayer);

      const ties = [];

      (step.callouts || []).forEach((c, ci) => {
        const mark = document.createElement('button');
        mark.className = 'gcar-dot-mark';
        mark.type = 'button';
        mark.style.left = c.x + '%';
        mark.style.top = c.y + '%';
        mark.textContent = String(ci + 1);
        mark.setAttribute('aria-expanded', 'false');
        mark.setAttribute('aria-label', c.label || ('Detail ' + (ci + 1)));

        const pop = document.createElement('div');
        pop.className = 'gcar-callout-pop';
        pop.innerHTML = '<strong>' + (c.label || '') + '</strong><br>' + (c.text || '');
        // Give the tie real room to show: a marker in the lower half of the
        // frame gets its callout ABOVE it instead of squeezed below, so
        // there's always a clear gap for the curve to cross.
        if (c.y <= 55) { pop.style.top = Math.min(c.y + 11, 78) + '%'; }
        else { pop.style.bottom = Math.min((100 - c.y) + 11, 78) + '%'; }
        if (c.x <= 50) { pop.style.left = Math.max(c.x - 8, 2) + '%'; }
        else { pop.style.right = Math.max(94 - c.x, 2) + '%'; }

        const tie = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        tie.setAttribute('class', 'gcar-tie');
        const tieDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        tieDot.setAttribute('class', 'gcar-tie-dot');
        tieDot.setAttribute('r', '3');
        tieLayer.append(tie, tieDot);
        const t = { mark, pop, tie, tieDot };
        ties.push(t);

        function setTiedFor(rec, on) {
          rec.tie.classList.toggle('visible', on);
          rec.tieDot.classList.toggle('visible', on);
          if (on) { clampPop(slide, rec.pop); routeTie(slide, rec.mark, rec.pop, rec.tie, rec.tieDot); }
        }

        mark.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = pop.classList.toggle('show');
          mark.setAttribute('aria-expanded', open ? 'true' : 'false');
          slide.querySelectorAll('.gcar-callout-pop').forEach((p) => { if (p !== pop) { p.classList.remove('show'); p.style.transform = ''; } });
          slide.querySelectorAll('.gcar-dot-mark').forEach((m) => { if (m !== mark) m.setAttribute('aria-expanded', 'false'); });
          ties.forEach((other) => { if (other.pop !== pop) setTiedFor(other, false); });
          setTiedFor(t, open);
        });

        mark.addEventListener('mouseenter', () => setTiedFor(t, true));
        mark.addEventListener('mouseleave', () => { if (!pop.classList.contains('show')) setTiedFor(t, false); });

        slide.append(mark, pop);
      });

      const onResize = () => ties.forEach((t) => {
        if (t.tie.classList.contains('visible')) { clampPop(slide, t.pop); routeTie(slide, t.mark, t.pop, t.tie, t.tieDot); }
      });
      window.addEventListener('resize', onResize);

      frame.append(slide);
      return slide;
    });

    const dotEls = steps.map((_, i) => {
      const b = document.createElement('button');
      b.className = 'gcar-dotbtn';
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to step ' + (i + 1));
      b.addEventListener('click', () => show(i));
      dots.append(b);
      return b;
    });

    let idx = 0;
    function show(i) {
      idx = Math.max(0, Math.min(steps.length - 1, i));
      slideEls.forEach((s, si) => s.classList.toggle('active', si === idx));
      dotEls.forEach((d, di) => d.classList.toggle('active', di === idx));
      slideEls.forEach((s) => s.querySelectorAll('.gcar-callout-pop').forEach((p) => { p.classList.remove('show'); p.style.transform = ''; }));
      slideEls.forEach((s) => s.querySelectorAll('.gcar-dot-mark').forEach((m) => m.setAttribute('aria-expanded', 'false')));
      slideEls.forEach((s) => s.querySelectorAll('.gcar-tie, .gcar-tie-dot').forEach((el) => el.classList.remove('visible')));
      h3.textContent = steps[idx].title || '';
      count.textContent = (idx + 1) + ' / ' + steps.length;
      caption.innerHTML = steps[idx].body || '';
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === steps.length - 1;
      frame.style.aspectRatio = steps[idx].ratio || '16 / 10.2';
    }

    prevBtn.addEventListener('click', () => show(idx - 1));
    nextBtn.addEventListener('click', () => show(idx + 1));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
    });

    show(0);
    return { show };
  }

  return { mount };
})();
