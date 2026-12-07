// GlyphScope static demo shim. Loads before the app bundle. Intercepts every network surface the
// real app can reach (fetch, XHR, WebSocket, EventSource, and fetch/WebSocket/EventSource inside any
// Worker it creates) and answers from the same crafted dataset the page was prerendered with — never
// lets a byte reach a real network address. Unmatched paths get a harmless empty 200, not a throw,
// so the app degrades gracefully instead of crashing.
(function () {
  'use strict';

  var STATE = JSON.parse(document.getElementById('state').textContent);

  function json(body, status) {
    return new Response(JSON.stringify(body), {
      status: status || 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  function routeFor(path) {
    if (path === '/api/sessions') return json({ sessions: STATE.sessions, cursor: STATE.cursor });
    if (path === '/api/flows/concerns') return json({ concerns: STATE.concerns });
    var m;
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/entries/))) {
      return json({ entries: STATE.entries, head: STATE.head, etag: STATE.etag });
    }
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/draft/))) return json(STATE.draft);
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/flows/))) return json(STATE.flows);
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/marks/))) return json(STATE.marks || {});
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/settings\/resolve/))) {
      // composer/model.ts#Next: the composer reads `.resolved.<id>` unguarded past `next?.`, so this
      // must be a real (if empty) object, never the bare {} the catch-all below returns.
      return json({ resolved: {}, source: {}, route: {}, dropped: [], cache_forecast: [], sent_last: null, diff_last: null, proposals: [], transport: 'demo' });
    }
    // Metrics.vue reads `(await api('GET', '/api/flows/stats?...')).rows.length` unguarded — the
    // generic {} catch-all below left `.rows` undefined, throwing "reading 'length'" (C14).
    if (path.indexOf('/api/flows/stats') === 0) return json({ rows: [] });
    if (path === '/api/inspect/rules') return json({ rules: [] });
    if (path === '/api/settings/catalog') {
      // composer/model.ts#Catalog: ComposerHost reads `.composer.slots` unguarded once catalog is set,
      // so every field here must be present (empty arrays are fine, a missing key is not).
      return json({
        capabilities: { models: [], routes: {} },
        composer: { slots: [], fields: [] },
        provider: 'demo', models: ['sonnet', 'opus', 'fable'], limits: {}, presets: [],
      });
    }
    if (path === '/api/settings/defaults') return json({ model: 'sonnet', effort: 'medium', spend: { budget_usd: 15 } });
    if (path === '/api/owner/prompts') return json({ prompts: [] });
    if (path.indexOf('/api/plans/') === 0) return json({ plan: null });
    if (path.indexOf('/api/search') === 0) return json({ results: [] });
    // anything else under /api/ or /events: a harmless empty 200, never a real network hop
    return json({});
  }

  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var path;
    try { path = new URL(url, location.href).pathname; } catch (e) { path = url; }
    if (path.indexOf('/api/') === 0 || path === '/events') {
      return Promise.resolve(routeFor(path));
    }
    if (/^https?:\/\//.test(url) && new URL(url).origin !== location.origin) {
      console.warn('GlyphScope demo: blocked an attempted request to ' + url + ' — static sample, no live backend.');
      return Promise.resolve(json({}, 200));
    }
    return realFetch(input, init); // same-origin static assets (JS/CSS) load normally
  };

  window.EventSource = function (url) {
    var es = { url: url, readyState: 1, close: function () {}, addEventListener: function () {}, removeEventListener: function () {}, onopen: null, onmessage: null, onerror: null };
    setTimeout(function () { if (es.onopen) es.onopen({}); }, 0);
    return es;
  };

  window.WebSocket = function (url) {
    var ws = { url: url, readyState: 1, close: function () {}, send: function () {}, addEventListener: function () {}, removeEventListener: function () {}, onopen: null, onmessage: null, onerror: null, onclose: null };
    setTimeout(function () { if (ws.onopen) ws.onopen({}); }, 0);
    return ws;
  };

  // module workers (src/sync/worker.ts) get their own global scope with its own fetch/WebSocket —
  // wrap any Worker the app creates so the same guard runs inside it, whatever URL it's given.
  var RealWorker = window.Worker;
  window.Worker = function (url, opts) {
    // the built bundle resolves the worker chunk as new URL("/assets/...", import.meta.url), which
    // is an absolute path and ignores the page's own subpath; rewrite it back under this page's own
    // base dir (e.g. /glyphscope/assets/...) so it still loads when the site isn't served from "/".
    var base = location.pathname.replace(/[^/]*$/, '');
    var u;
    try { u = new URL(String(url), location.href); } catch (e) { u = null; }
    var resolved = String(url);
    if (u && u.pathname.indexOf('/assets/') === 0 && u.pathname.indexOf(base) !== 0) {
      resolved = u.origin + base + u.pathname.slice(1) + u.search;
    }
    // The real worker (web/src/sync/worker.ts) always reads got.body.items as an array and compares
    // got.body.head against its own bag's head (web/src/sync/bag.ts#matches) — a bare `{}` makes it
    // try to iterate `undefined` and throw inside its own error handling. Answer with a head that
    // already matches what this page seeded it with (nothing new, already revalidated) instead.
    var src =
      "var HEAD=" + JSON.stringify(STATE.head) + ";" +
      "self.fetch = function(i){var u=typeof i==='string'?i:(i&&i.url)||'';" +
      "return Promise.resolve(new Response(JSON.stringify({items:[],head:HEAD}),{status:200,headers:{'content-type':'application/json'}}));};" +
      "self.WebSocket = function(){return {close:function(){},send:function(){},addEventListener:function(){}};};" +
      "self.EventSource = function(){return {close:function(){},addEventListener:function(){}};};" +
      "import(" + JSON.stringify(resolved) + ");";
    var blob = new Blob([src], { type: 'text/javascript' });
    var blobUrl = URL.createObjectURL(blob);
    return new RealWorker(blobUrl, Object.assign({}, opts, { type: 'module' }));
  };

  console.info('GlyphScope demo: static sample, no live backend. All network calls are answered locally.');

  // the one visible marker that this is a sample, not the live dashboard: a small, dismissible,
  // non-blocking toast — never a modal, never something that covers real controls.
  function addToast() {
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2000;max-width:280px;' +
      'display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;' +
      'background:rgba(20,22,28,.92);backdrop-filter:blur(10px);border:1px solid rgba(120,170,255,.35);' +
      'box-shadow:0 8px 24px rgba(0,0,0,.35);font:12px system-ui,sans-serif;color:#e8eaf0;';
    el.innerHTML =
      '<span style="width:7px;height:7px;border-radius:50%;background:#6cf;flex:none"></span>' +
      '<span style="flex:1">Sample demo — static, read-only data. Nothing here is live.</span>' +
      '<button type="button" aria-label="Dismiss" style="all:unset;cursor:pointer;color:#9aa;padding:0 2px;flex:none">×</button>';
    el.querySelector('button').addEventListener('click', function () { el.remove(); });
    document.body.appendChild(el);
    setTimeout(function () { if (el.isConnected) el.style.opacity = '0'; el.style.transition = 'opacity .4s'; }, 6000);
    setTimeout(function () { if (el.isConnected) el.remove(); }, 6500);
  }
  if (document.body) addToast(); else document.addEventListener('DOMContentLoaded', addToast);
})();
