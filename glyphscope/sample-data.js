// Crafted sample data for the static demo — not a captured real session. Generic content only: no
// real hostnames, tokens, paths, or cross-references to any other project. Shaped to show the real
// dashboard's actual surface area (views, entries, thinking blocks, concerns, swivel, settings),
// not a simplified chat mockup.
window.GS_SAMPLE = {
  views: [
    'thread', 'inbox', 'flow', 'intent', 'search', 'metrics', 'artifacts', 'files',
    'waiting', 'local', 'cards', 'focus', 'transcript', 'payloads', 'data', 'rules', 'execution',
  ],

  sessions: [
    {
      id: 's1', title: 'lyric-visualizer: timing tool + WebGPU renderer', meta: 'active · 4 dispatched',
      active: true, cache: '62% hit · 1.1M ctx cached',
      children: [
        { id: 's1a', title: 's1-timing-tool', meta: 'done · sonnet' },
        { id: 's1b', title: 's1-visualizer', meta: 'steward: paused · sonnet', paused: true },
        { id: 's1c', title: 's1-visualizer2', meta: 'done · sonnet' },
        { id: 's1d', title: 's1-shader-consult', meta: 'done · fable' },
      ],
    },
    { id: 's2', title: 'host build + test verification', meta: '2 turns', cache: '31% hit · 240K ctx cached' },
    { id: 's3', title: 'scrub pipeline design', meta: 'queued', cache: '0% hit · fresh' },
  ],

  concerns: [
    { id: 'cn-7a21', title: 'wd-10 not yet browser-driven by its own author', severity: 'minor', state: 'open' },
    { id: 'cn-4f09', title: 'reasoning-extraction flag recurred across 2 models', severity: 'notable', state: 'open' },
    { id: 'cn-19c2', title: 'core.exec.js wd-8/9/10 landed', severity: 'minor', state: 'closed' },
  ],

  swivel: {
    inFlight: 2,
    pinned: 3,
    running: [
      { title: 's1-visualizer2 · effects/index.ts write', age: '0:38' },
      { title: 's1 · host npm run build (visualizer)', age: '0:12' },
    ],
    waiting: [
      { title: 's1b · paused on budget reset, needs a nudge', age: '4:02' },
    ],
    pins: [
      { title: 'docs/shader-design.md — rev 3' },
      { title: 'CONCERNS.md — rev 9' },
      { title: 'visualizer preview widget — rev 2' },
    ],
  },

  settings: {
    preset: 'dev-default', model: 'sonnet', effort: 'medium', maxUsd: '25.00',
    earlierThinkingKept: true, ephemeral: false,
    lastSent: { model: 'sonnet', effort: 'medium', thinking: 'summarized', tools: 6 },
    counters: { ctx: '118,402 tok', ledger: '2.3 MB', cacheHit: '71%', spent: '$0.69' },
  },

  entries: [
    {
      n: 188, kind: 'ASSISTANT', provenance: 'verified',
      summary: 'Structuring both pieces first, then implementing against the schema.',
      body: 'Structuring both pieces first, then implementing against the schema.',
    },
    {
      n: 189, kind: 'THINKING', provenance: 'self-reported',
      summary: 'Weighing MSDF atlas vs. per-line CanvasTexture for text rendering…',
      thinking: {
        text: 'thinking as returned by the API (summarized form): the shader-design doc specifies a per-glyph MSDF atlas, but a full instancing pipeline is a lot of surface for this pass. A per-line CanvasTexture quad gets the same event-driven effects working end to end faster, at the cost of per-glyph granularity. Flag it as a concern rather than silently diverging.',
        signature: 'sig:8f2c1e9a…d401',
        kept: true,
      },
    },
    {
      n: 190, kind: 'TOOL', provenance: 'verified',
      summary: 'core.file.write — docs/event-schema.md',
      tool: { name: 'core.file.write', args: 'docs/event-schema.md', result: 'ok: 67 lines' },
    },
    {
      n: 191, kind: 'TOOL', provenance: 'verified',
      summary: 'core.invoke — npm test (timing-tool)',
      tool: { name: 'core.invoke', args: 'npm test  (timing-tool)', result: 'ok: 17 passed, 0 failed' },
    },
    {
      n: 192, kind: 'BOOKKEEPING', provenance: 'announced',
      summary: 'session settings: model sonnet → opus (budget restored to $25)',
      body: 'session settings changed — model: sonnet → opus; spend.budget_usd: 0.50 → 25.00 (session-scoped)',
    },
    {
      n: 193, kind: 'CAPTURE', provenance: 'verified',
      summary: 'visualizer preview — sample track, WebGPU backend active',
      widget: {
        title: 'visualizer preview — sample track',
        body: 'WebGPU backend: active · 3 lines on screen · 2 shader effects live (reveal, drawn_out)',
      },
    },
    {
      n: 194, kind: 'ERROR', provenance: 'announced',
      summary: 'API Error: safety-classifier flag [reasoning_extraction] — exchange ended',
      body: 'error · sonnet · effort medium · $0.106 · 6 turns — "Sonnet\'s safeguards flagged this message." Session paused by steward control (action: pause, reason: an exchange ended in error).',
    },
    {
      n: 195, kind: 'ASSISTANT', provenance: 'verified',
      summary: 'Yes — the first run showed a line disappearing before its reveal had finished animating.',
      body: 'Yes — the first run showed a line disappearing before its reveal had finished animating. Fixed by clamping the exit progress against the reveal progress in the timeline model, not just time order.',
    },
    {
      n: 196, kind: 'PAYLOAD', provenance: 'verified',
      summary: 'exported event-track JSON — 4 lines, 7 events, schema_version 1',
      body: '{ "schema_version": 1, "track": {"audio_file": "sample.mp3", "duration_s": 30}, "lines": [4 entries], "events": [7 entries] }',
    },
    {
      n: 197, kind: 'REQUEST', provenance: 'announced',
      summary: 'child session s1-visualizer2 requested: continue from last commit',
      body: 'sent to s1-visualizer2: "Continue from where you left off — check git log and git status in ./repo first, then keep going."',
    },
  ],
};
