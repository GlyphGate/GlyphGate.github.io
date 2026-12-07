// A small steppable, callout-annotated image carousel for the guide pages.
// Each step: { img, alt, title, body, callouts: [{x, y, label, text}] } — x/y in percent, top-left origin.
window.GCar = (function () {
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
        pop.style.top = Math.min(c.y + 8, 72) + '%';
        if (c.x <= 50) { pop.style.left = Math.max(c.x - 6, 2) + '%'; }
        else { pop.style.right = Math.max(94 - c.x, 2) + '%'; }

        mark.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = pop.classList.toggle('show');
          mark.setAttribute('aria-expanded', open ? 'true' : 'false');
          slide.querySelectorAll('.gcar-callout-pop').forEach((p) => { if (p !== pop) p.classList.remove('show'); });
          slide.querySelectorAll('.gcar-dot-mark').forEach((m) => { if (m !== mark) m.setAttribute('aria-expanded', 'false'); });
        });

        slide.append(mark, pop);
      });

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
      slideEls.forEach((s) => s.querySelectorAll('.gcar-callout-pop').forEach((p) => p.classList.remove('show')));
      slideEls.forEach((s) => s.querySelectorAll('.gcar-dot-mark').forEach((m) => m.setAttribute('aria-expanded', 'false')));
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
