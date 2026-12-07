// Belt-and-suspenders: this page ships no fetch/XHR/WebSocket calls, and this guard makes any attempt
// to add one (now or in a later edit) throw instead of silently reaching a network. Loaded first, before
// any other script on this page.
(function () {
  'use strict';
  function blocked(name) {
    return function () {
      throw new Error(
        'GlyphGate demo: ' + name + ' is disabled on this page. This is a static sample with no live backend.'
      );
    };
  }
  window.fetch = blocked('fetch');
  window.XMLHttpRequest = function () { throw new Error('GlyphGate demo: XMLHttpRequest is disabled on this page.'); };
  window.WebSocket = function () { throw new Error('GlyphGate demo: WebSocket is disabled on this page.'); };
  if (window.navigator && 'sendBeacon' in window.navigator) {
    window.navigator.sendBeacon = blocked('navigator.sendBeacon');
  }
  if (window.EventSource) {
    window.EventSource = function () { throw new Error('GlyphGate demo: EventSource is disabled on this page.'); };
  }
})();
