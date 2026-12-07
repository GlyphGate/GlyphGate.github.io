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
      var sid = decodeURIComponent(m[1]);
      if (sid === STATE.current) return json({ entries: STATE.entries, head: STATE.head, etag: STATE.etag });
      var kids = STATE.childEntries || {}, kidHeads = STATE.childHeads || {};
      if (kids[sid]) return json({ entries: kids[sid], head: kidHeads[sid], etag: '"demo-etag-' + sid + '"' });
      // an id we didn't craft entries for: a real (if empty) answer, not "no entries at all" vs. a crash
      return json({ entries: [], head: { epoch: STATE.head.epoch, count: 0, max_seq: 0, digest: '00000000000000000000000000000000' }, etag: '' });
    }
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/draft/))) return json(STATE.draft);
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/flows/))) {
      var fsid = decodeURIComponent(m[1]), kidFlows = STATE.childFlows || {};
      return json(kidFlows[fsid] || STATE.flows);
    }
    if ((m = path.match(/^\/api\/sessions\/([^/]+)\/marks/))) return json(STATE.marks || {});
    // FilesPane.vue#list() reads `got.entries` unguarded into a Map, then a computed `.length`s that
    // Map entry; FilesPane.vue#loadTrash() reads `got.items` the same way. The generic {} catch-all
    // below left both undefined, throwing "reading 'length'" on the files view of any session with no
    // crafted workspace (C19) — read-only demo, so empty tree/trash and both grants false is correct.
    if ((m = path.match(/^\/api\/files\/([^/]+)\/list/))) {
      return json({ path: '', entries: [], grants: { 'file.read': false, 'file.write': false }, excluded: [] });
    }
    if ((m = path.match(/^\/api\/files\/([^/]+)\/trash/))) return json({ items: [] });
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

  // The app hardcodes root-absolute app paths (history.pushState('', '/s/'+session), <a href="/s/...">)
  // — it assumes it's served at the site root. Served under /glyphscope/ instead, that drops the base
  // segment from the address bar the moment you open a session, which 404s on reload and breaks any
  // direct link into a child session. Rebase every app-root path (`/s/...`, `/`) under this page's own
  // base dir before it reaches the real pushState/replaceState, so the address bar always stays correct.
  var BASE = location.pathname.replace(/[^/]*$/, ''); // e.g. "/glyphscope/"
  function rebase(url) {
    if (typeof url !== 'string') return url;
    if (url.indexOf(BASE) === 0) return url; // already based (e.g. the session's own hash/query updates)
    if (url === '/') return BASE;
    if (url.charAt(0) === '/') return BASE + url.slice(1);
    return url;
  }
  var realPush = history.pushState.bind(history), realReplace = history.replaceState.bind(history);
  history.pushState = function (state, title, url) { return realPush(state, title, rebase(url)); };
  history.replaceState = function (state, title, url) { return realReplace(state, title, rebase(url)); };
  // <a href="/s/...">: rewrite at click time (capture phase, before the app's own listener can act)
  // so a middle-click / open-in-new-tab / failed-preventDefault still lands under the right base.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="/"]');
    if (a && a.getAttribute('href').indexOf(BASE) !== 0) a.setAttribute('href', rebase(a.getAttribute('href')));
  }, true);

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
    // web/src/sync/net.ts#get() does an unguarded `new URL(path, location.href)` for byte-size
    // telemetry after every fetch. Inside a blob: worker (this one), self.location.href IS the blob:
    // URL used to create it — an opaque base a path-only reference can't resolve against, so that
    // line throws "Failed to construct 'URL': Invalid URL" on every session open and the worker's own
    // catch surfaces it as a user-visible error (reproduced live: opening any dispatched child showed
    // this alert and "No entries yet." because hydrate() never got past it). Patch self.URL to fall
    // back to a real origin base instead of throwing when the given base is opaque.
    // The worker also fetches `/api/sessions/:id/draft|flows|marks` itself (sync/hydrate.ts#views) for
    // any session that wasn't seeded from the SSR page (i.e. every dispatched child). A worker-side
    // self.fetch that always answered {items:[],head:HEAD} regardless of path (previous version of this
    // patch) fed that shape to flows/draft/marks too, so e.g. store.flows.plans was reading `.plans` off
    // {items,head} — undefined, "is not iterable" / "reading 'filter'"/'map'" across every flows-reading
    // view the moment a child session opened. Route by path here exactly like window.fetch above does.
    var src =
      "var HEAD=" + JSON.stringify(STATE.head) + ";" +
      "var ENTRIES=" + JSON.stringify(STATE.entries) + ";" +
      "var CURRENT=" + JSON.stringify(STATE.current) + ";" +
      "var CHILD_ENTRIES=" + JSON.stringify(STATE.childEntries || {}) + ";" +
      "var CHILD_HEADS=" + JSON.stringify(STATE.childHeads || {}) + ";" +
      "var DRAFT=" + JSON.stringify(STATE.draft) + ";" +
      "var FLOWS=" + JSON.stringify(STATE.flows) + ";" +
      "var CHILD_FLOWS=" + JSON.stringify(STATE.childFlows || {}) + ";" +
      "var MARKS=" + JSON.stringify(STATE.marks || {}) + ";" +
      "function j(b){return new Response(JSON.stringify(b),{status:200,headers:{'content-type':'application/json'}})}" +
      "var RealURL=self.URL;" +
      "self.URL=function(u,b){try{return new RealURL(u,b)}catch(e){try{return new RealURL(u,'" + location.origin + "/')}catch(e2){return new RealURL('" + location.origin + "/')}}};" +
      "self.URL.createObjectURL=RealURL.createObjectURL.bind(RealURL);" +
      "self.URL.revokeObjectURL=RealURL.revokeObjectURL.bind(RealURL);" +
      "self.fetch = function(i){var u=typeof i==='string'?i:(i&&i.url)||'';var p;try{p=new RealURL(u,self.location.href).pathname}catch(e){try{p=new RealURL(u,'" + location.origin + "/').pathname}catch(e2){p=u}}" +
      "var m;" +
      "if((m=p.match(/^\\/api\\/sessions\\/([^/]+)\\/entries/))){var sid=decodeURIComponent(m[1]);" +
      "if(sid===CURRENT)return Promise.resolve(j({items:ENTRIES,head:HEAD}));" +
      "if(CHILD_ENTRIES[sid])return Promise.resolve(j({items:CHILD_ENTRIES[sid],head:CHILD_HEADS[sid]||HEAD}));" +
      "return Promise.resolve(j({items:[],head:HEAD}));}" +
      "if(/\\/draft(?:[/?]|$)/.test(p))return Promise.resolve(j(DRAFT));" +
      "if((m=p.match(/^\\/api\\/sessions\\/([^/]+)\\/flows/))){var fsid=decodeURIComponent(m[1]);return Promise.resolve(j(CHILD_FLOWS[fsid]||FLOWS));}" +
      "if(/\\/marks(?:[/?]|$)/.test(p))return Promise.resolve(j(MARKS));" +
      "if(/\\/manifest(?:[/?]|$)/.test(p))return Promise.resolve(j({head:HEAD,items:[]}));" +
      "return Promise.resolve(j({items:[],head:HEAD}));};" +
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
