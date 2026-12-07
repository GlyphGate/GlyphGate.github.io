// Renders window.GS_SAMPLE into the page. No network calls — this file only reads a global the page
// itself defines (sample-data.js), keeps a little local UI state (open entries, active tab, swivel
// open/closed), and writes to the DOM.
(function () {
  'use strict';
  var data = window.GS_SAMPLE;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }

  // ---- sidebar: sessions, nested children, cache stats, concerns ----
  function renderSessions() {
    var host = document.getElementById('gs-sessions');
    var head = el('div', 'gs-sessions-head');
    head.innerHTML = '<strong>Sessions</strong><span style="color:var(--dim); font-size:11px;">sample</span>';
    host.appendChild(head);

    var scroll = el('div', 'gs-sessions-scroll');
    data.sessions.forEach(function (s) {
      var block = el('div', 'gs-session-block');
      var a = el('a', s.active ? 'active' : '');
      a.innerHTML =
        '<span class="gs-s-title">' + esc(s.title) + '</span>' +
        '<span class="gs-s-meta">' + esc(s.meta) + '</span>' +
        (s.cache ? '<span class="gs-s-cache">' + esc(s.cache) + '</span>' : '');
      a.addEventListener('click', function () {
        document.querySelectorAll('.gs-session-block > a').forEach(function (x) { x.classList.remove('active'); });
        a.classList.add('active');
        document.getElementById('gs-title').textContent = s.title;
      });
      block.appendChild(a);
      if (s.children && s.children.length) {
        var ul = el('ul', 'gs-children');
        s.children.forEach(function (c) {
          var li = el('li');
          var ca = el('a', c.paused ? 'paused' : '');
          ca.innerHTML = esc(c.title) + ' <span style="color:var(--dim)">— ' + esc(c.meta) + '</span>' +
            (c.paused ? '<span class="steward-badge">steward: paused</span>' : '');
          li.appendChild(ca);
          ul.appendChild(li);
        });
        block.appendChild(ul);
      }
      scroll.appendChild(block);
    });
    host.appendChild(scroll);

    var cwrap = el('div', 'gs-concerns');
    cwrap.appendChild(el('h4', null, 'Concerns'));
    data.concerns.forEach(function (c) {
      var row = el('div', 'gs-concern' + (c.state === 'closed' ? ' closed' : ''));
      row.innerHTML =
        '<span class="id">' + esc(c.id) + '</span>' +
        '<span class="sev ' + esc(c.severity) + '">' + esc(c.severity) + '</span>' +
        '<span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + esc(c.title) + '</span>' +
        '<span class="state ' + esc(c.state) + '">' + esc(c.state) + '</span>';
      cwrap.appendChild(row);
    });
    host.appendChild(cwrap);
  }

  // ---- tabs (the real view list) ----
  var activeView = 'thread';
  function renderTabs() {
    var host = document.getElementById('gs-tabs');
    data.views.forEach(function (v) {
      var btn = el('button', 'gs-tab' + (v === activeView ? ' active' : ''), v);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        activeView = v;
        document.querySelectorAll('.gs-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        renderBody();
      });
      host.appendChild(btn);
    });
  }

  // ---- entries (thread view) ----
  function renderEntry(e) {
    var wrap = el('div', 'gs-entry');
    var head = el('div', 'gs-entry-head');
    head.innerHTML =
      '<span class="gs-entry-n">#' + e.n + '</span>' +
      '<span class="gs-kind ' + e.kind + '">' + e.kind + '</span>' +
      '<span class="gs-entry-summary">' + esc(e.summary) + '</span>' +
      '<span class="gs-prov">' + esc(e.provenance) + '</span>' +
      '<span class="gs-caret">▸</span>';
    head.addEventListener('click', function () { wrap.classList.toggle('open'); });
    wrap.appendChild(head);

    var body = el('div', 'gs-entry-body');
    if (e.kind === 'THINKING' && e.thinking) {
      var tb = el('div', 'gs-thinking-box');
      tb.innerHTML =
        esc(e.thinking.text) +
        '<div class="gs-thinking-meta"><span>' + esc(e.thinking.signature) + '</span><span>kept in later requests: ' +
        (e.thinking.kept ? 'yes' : 'no') + '</span></div>';
      body.appendChild(tb);
    } else if (e.tool) {
      var t = el('div', 'gs-tool');
      t.innerHTML =
        '<span class="name">' + esc(e.tool.name) + '</span>(' + esc(e.tool.args) + ')' +
        '<div class="result">→ ' + esc(e.tool.result) + '</div>';
      body.appendChild(t);
    } else if (e.widget) {
      var w = el('div', 'gs-widget');
      w.innerHTML =
        '<div class="wtitle">' + esc(e.widget.title) + '</div>' +
        '<div class="wbody">' + esc(e.widget.body) + '<div class="viz"></div></div>';
      body.appendChild(w);
    } else {
      body.appendChild(el('div', null, esc(e.body || e.summary)));
    }
    wrap.appendChild(body);
    return wrap;
  }

  function renderBody() {
    var scroll = document.getElementById('gs-scroll');
    scroll.innerHTML = '';
    if (activeView === 'thread' || activeView === 'transcript') {
      data.entries.forEach(function (e) { scroll.appendChild(renderEntry(e)); });
      return;
    }
    if (activeView === 'inbox' || activeView === 'waiting') {
      var openConcerns = data.concerns.filter(function (c) { return c.state === 'open'; });
      openConcerns.forEach(function (c) {
        var card = el('div', 'gs-entry open');
        card.innerHTML =
          '<div class="gs-entry-head"><span class="gs-entry-n">' + c.id + '</span>' +
          '<span class="gs-kind ERROR">' + c.severity + '</span>' +
          '<span class="gs-entry-summary">' + esc(c.title) + '</span></div>' +
          '<div class="gs-entry-body" style="display:block">waiting on owner · opened against this session</div>';
        scroll.appendChild(card);
      });
      var pausedChild = data.sessions[0].children.filter(function (c) { return c.paused; })[0];
      if (pausedChild) {
        var pc = el('div', 'gs-entry open');
        pc.innerHTML =
          '<div class="gs-entry-head"><span class="gs-entry-n">⏸</span>' +
          '<span class="gs-kind ERROR">steward: paused</span>' +
          '<span class="gs-entry-summary">' + esc(pausedChild.title) + ' is waiting for a nudge</span></div>' +
          '<div class="gs-entry-body" style="display:block">an exchange ended in error; not retrying on its own</div>';
        scroll.appendChild(pc);
      }
      return;
    }
    if (activeView === 'metrics') {
      var grid = el('div', 'gs-counters');
      Object.keys(data.settings.counters).forEach(function (k) {
        var c = el('div', 'gs-counter');
        c.innerHTML = '<span class="k">' + k + '</span><span class="v">' + esc(data.settings.counters[k]) + '</span>';
        grid.appendChild(c);
      });
      scroll.appendChild(el('div', null, '<p style="color:var(--dim); font-size:12.5px; margin-bottom:var(--s3)">Session metrics — sample.</p>'));
      scroll.appendChild(grid);
      return;
    }
    if (activeView === 'payloads') {
      data.entries.filter(function (e) { return e.kind === 'PAYLOAD'; }).forEach(function (e) {
        scroll.appendChild(renderEntry(e));
      });
      return;
    }
    if (activeView === 'artifacts' || activeView === 'cards') {
      data.entries.filter(function (e) { return e.widget; }).forEach(function (e) { scroll.appendChild(renderEntry(e)); });
      return;
    }
    // Every other real view (flow, intent, search, files, local, focus, data, rules, execution):
    // sample placeholder content, present so the full nav surface is visible and clickable.
    var ph = el('div', 'gs-entry open');
    ph.innerHTML =
      '<div class="gs-entry-head"><span class="gs-entry-n">·</span>' +
      '<span class="gs-kind BOOKKEEPING">' + activeView + '</span>' +
      '<span class="gs-entry-summary">sample ' + activeView + ' view</span></div>' +
      '<div class="gs-entry-body" style="display:block">This view is part of the real dashboard\'s nav; sample content for it isn\'t crafted in this demo yet. The thread, inbox, metrics, payloads and artifacts views have real sample data — try those.</div>';
    scroll.appendChild(ph);
  }

  // ---- right settings panel ----
  function renderSettings() {
    var host = document.getElementById('gs-settings');
    var s = data.settings;
    host.innerHTML = '<h4>Session settings</h4>';

    var rows = [
      ['Preset', s.preset],
      ['Model', s.model],
      ['Effort', s.effort],
      ['Max $', '$' + s.maxUsd],
    ];
    rows.forEach(function (r) {
      var row = el('div', 'gs-setting-row');
      row.innerHTML = '<label>' + r[0] + '</label><span style="font:11.5px var(--mono); color:var(--text)">' + esc(r[1]) + '</span>';
      host.appendChild(row);
    });

    [['Earlier thinking kept', s.earlierThinkingKept], ['Ephemeral', s.ephemeral]].forEach(function (pair) {
      var row = el('div', 'gs-setting-row');
      var label = el('label', null, pair[0]);
      var toggle = el('div', 'gs-toggle' + (pair[1] ? ' on' : ''));
      toggle.appendChild(el('div', 'knob'));
      toggle.addEventListener('click', function () { toggle.classList.toggle('on'); });
      row.appendChild(label);
      row.appendChild(toggle);
      host.appendChild(row);
    });

    var lastSent = el('div', 'gs-lastsent');
    lastSent.innerHTML =
      'last sent: ' + s.lastSent.model + ' · ' + s.lastSent.effort + ' · thinking: ' + s.lastSent.thinking +
      ' · ' + s.lastSent.tools + ' tools';
    host.appendChild(lastSent);

    var counters = el('div', 'gs-counters');
    Object.keys(s.counters).forEach(function (k) {
      var c = el('div', 'gs-counter');
      c.innerHTML = '<span class="k">' + k + '</span><span class="v">' + esc(s.counters[k]) + '</span>';
      counters.appendChild(c);
    });
    host.appendChild(counters);
  }

  // ---- swivel ----
  function renderSwivel() {
    document.getElementById('gs-swivel-label').textContent =
      data.swivel.inFlight + ' in flight · ' + data.swivel.pinned + ' pinned';
    var body = document.getElementById('gs-swivel-body');
    function section(title, items, fmt) {
      var sec = el('div', 'gs-swivel-section');
      sec.appendChild(el('h5', null, title));
      items.forEach(function (it) {
        var row = el('div', 'gs-swivel-item');
        row.innerHTML = fmt(it);
        sec.appendChild(row);
      });
      body.appendChild(sec);
    }
    section('Running (' + data.swivel.running.length + ')', data.swivel.running, function (it) {
      return '<span>' + esc(it.title) + '</span><span class="age">' + esc(it.age) + '</span>';
    });
    section('Waiting', data.swivel.waiting, function (it) {
      return '<span>' + esc(it.title) + '</span><span class="age">' + esc(it.age) + '</span>';
    });
    section('Pinned (' + data.swivel.pins.length + ')', data.swivel.pins, function (it) {
      return '<span>' + esc(it.title) + '</span>';
    });

    var btn = document.getElementById('gs-swivel-btn');
    var panel = document.getElementById('gs-swivel-panel');
    var close = document.getElementById('gs-swivel-close');
    btn.addEventListener('click', function () { panel.hidden = !panel.hidden; });
    close.addEventListener('click', function () { panel.hidden = true; });
  }

  renderSessions();
  renderTabs();
  renderBody();
  renderSettings();
  renderSwivel();

  // fade the "this is a sample" toast after a few seconds so it never lingers over the tabs/topbar
  var toast = document.getElementById('toast');
  if (toast) {
    setTimeout(function () {
      toast.style.opacity = '0';
      setTimeout(function () { toast.style.display = 'none'; }, 500);
    }, 4000);
  }
})();
