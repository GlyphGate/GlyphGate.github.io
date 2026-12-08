// Chapter rail: shows where the current page's carousel sits in the whole
// 4-page guide. Docked beside the content on desktop; on mobile it's an
// overlay that stays out of the way until the handle is tapped (or swiped
// in), and dismisses itself with a tap on the backdrop or a swipe away.
window.GTimeline = (function () {
  // Plain text, never pre-escaped — every use below is a plain-text
  // assignment (textContent / attribute), so there's nothing to decode and
  // nothing that can get double-escaped.
  var CHAPTERS = [
    { href: 'overview.html', short: 'How it works', steps: 4 },
    { href: 'tenants.html', short: 'Views & the swivel', steps: 4 },
    { href: 'assertion.html', short: 'Entries & concerns', steps: 2 },
    { href: 'isolation.html', short: 'Sessions & settings', steps: 3 }
  ];

  function mount(opts) {
    var activeHref = (opts && opts.href) || location.pathname.split('/').pop();
    var activeIdx = CHAPTERS.findIndex(function (c) { return c.href === activeHref; });
    if (activeIdx < 0) activeIdx = 0;

    var backdrop = document.createElement('div');
    backdrop.className = 'gtl-backdrop';

    var handle = document.createElement('button');
    handle.className = 'gtl-handle';
    handle.type = 'button';
    handle.setAttribute('aria-label', 'Show guide progress');
    handle.textContent = (activeIdx + 1) + ' / ' + CHAPTERS.length;

    var rail = document.createElement('nav');
    rail.className = 'gtl-rail';
    rail.setAttribute('aria-label', 'Guide progress');

    var railTicksByChapter = [];

    CHAPTERS.forEach(function (ch, ci) {
      var row = document.createElement('div');
      row.className = 'gtl-chapter' + (ci === activeIdx ? ' active' : '');

      var label = document.createElement(ci === activeIdx ? 'span' : 'a');
      label.className = 'gtl-label';
      label.textContent = (ci + 1) + '. ' + ch.short;
      if (ci !== activeIdx) label.setAttribute('href', ch.href);
      row.append(label);

      var ticks = document.createElement('div');
      ticks.className = 'gtl-ticks';
      var tickEls = [];
      for (var s = 0; s < ch.steps; s++) {
        var t = document.createElement('button');
        t.type = 'button';
        t.className = 'gtl-tick';
        t.setAttribute('aria-label', ch.short + ' — step ' + (s + 1));
        t.addEventListener('click', makeTickHandler(ci, ch, s));
        ticks.append(t);
        tickEls.push(t);
      }
      row.append(ticks);
      rail.append(row);
      railTicksByChapter.push(tickEls);
    });

    function makeTickHandler(ci, ch, s) {
      return function () {
        if (ci === activeIdx) {
          if (opts && typeof opts.onJump === 'function') opts.onJump(s);
        } else {
          location.href = ch.href + '#s=' + s;
          return;
        }
        closeOverlay();
      };
    }

    document.body.append(backdrop, rail, handle);

    function openOverlay() {
      rail.classList.add('gtl-open');
      backdrop.classList.add('gtl-open');
      handle.classList.add('gtl-hidden');
    }
    function closeOverlay() {
      rail.classList.remove('gtl-open');
      backdrop.classList.remove('gtl-open');
      handle.classList.remove('gtl-hidden');
    }
    handle.addEventListener('click', openOverlay);
    backdrop.addEventListener('click', closeOverlay);

    var touchStartX = null;
    rail.addEventListener('touchstart', function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
    rail.addEventListener('touchmove', function (e) {
      if (touchStartX == null) return;
      if (e.touches[0].clientX - touchStartX > 40) closeOverlay();
    }, { passive: true });
    rail.addEventListener('touchend', function () { touchStartX = null; });

    // A left-edge swipe anywhere on the page brings the rail back on mobile.
    var pageTouchStartX = null;
    document.addEventListener('touchstart', function (e) {
      pageTouchStartX = e.touches[0].clientX;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (pageTouchStartX == null) return;
      var dx = e.changedTouches[0].clientX - pageTouchStartX;
      var fromEdge = pageTouchStartX > window.innerWidth - 24;
      if (fromEdge && dx < -30 && !rail.classList.contains('gtl-open')) openOverlay();
      pageTouchStartX = null;
    });

    function setCurrentStep(stepIdx) {
      var ticks = railTicksByChapter[activeIdx] || [];
      ticks.forEach(function (t, i) { t.classList.toggle('current', i === stepIdx); });
      handle.textContent = (activeIdx + 1) + '.' + (stepIdx + 1);
    }

    return { setCurrentStep: setCurrentStep };
  }

  return { mount: mount };
})();
