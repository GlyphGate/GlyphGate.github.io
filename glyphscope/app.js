// Renders window.GS_SAMPLE into the page. No network calls — this file only reads a global the page
// itself defines (sample-data.js) and writes to the DOM.
(function () {
  'use strict';
  var data = window.GS_SAMPLE;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function renderSessions() {
    var list = document.getElementById('gs-session-list');
    data.sessions.forEach(function (s) {
      var li = el('li');
      var a = el('a', s.active ? 'active' : '');
      a.innerHTML =
        '<span class="gs-s-title">' + s.title + '</span>' +
        '<span class="gs-s-meta">' + s.meta + '</span>';
      a.addEventListener('click', function () {
        document.querySelectorAll('#gs-session-list a').forEach(function (x) { x.classList.remove('active'); });
        a.classList.add('active');
        document.getElementById('gs-title').textContent = s.title;
      });
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function renderTurn(t) {
    var wrap = el('div', 'gs-turn ' + t.who);
    wrap.appendChild(el('div', 'who', t.who === 'user' ? 'You' : 'Assistant'));
    var bubble = el('div', 'bubble', escapeHtml(t.text));
    wrap.appendChild(bubble);
    (t.tools || []).forEach(function (tool) {
      var box = el('div', 'gs-tool');
      box.innerHTML =
        '<span class="name">' + escapeHtml(tool.name) + '</span>(' + escapeHtml(tool.args) + ')' +
        '<div class="result">→ ' + escapeHtml(tool.result) + '</div>';
      wrap.appendChild(box);
    });
    if (t.widget) {
      var w = el('div', 'gs-widget');
      w.innerHTML =
        '<div class="wtitle">' + escapeHtml(t.widget.title) + '</div>' +
        '<div class="wbody">' + escapeHtml(t.widget.body) + '<div class="viz"></div></div>';
      wrap.appendChild(w);
    }
    return wrap;
  }

  function escapeHtml(s) {
    var d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function renderTurns() {
    var scroll = document.getElementById('gs-scroll');
    data.turns.forEach(function (t) { scroll.appendChild(renderTurn(t)); });
  }

  renderSessions();
  renderTurns();
})();
