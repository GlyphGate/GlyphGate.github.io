// Crafted sample data for the static demo — not a captured real session. Generic content only: no
// real hostnames, tokens, paths, or cross-references to any other project.
window.GS_SAMPLE = {
  sessions: [
    { id: 's1', title: 'lyric-visualizer: timing tool + WebGPU renderer', meta: 'active · sample', active: true },
    { id: 's2', title: 'shader effect-language consult', meta: '3 turns · sample' },
    { id: 's3', title: 'host build + test verification', meta: '2 turns · sample' },
  ],
  turns: [
    { who: 'user', text: 'Build a keyboard-driven lyric-timing tool, then a Three.js + WebGPU visualizer that consumes its output.' },
    {
      who: 'assistant',
      text: 'Structuring both pieces first, then implementing against the schema.',
      tools: [
        { name: 'core.file.write', args: 'docs/event-schema.md', result: 'ok: 67 lines' },
        { name: 'core.invoke', args: 'npm test  (timing-tool)', result: 'ok: 17 passed, 0 failed' },
      ],
    },
    {
      who: 'assistant',
      text: 'The renderer is live with a sample track loaded — reveal, hold and disappear effects are all firing.',
      widget: {
        title: 'visualizer preview — sample track',
        body: 'WebGPU backend: active · 3 lines on screen · 2 shader effects live (reveal, drawn_out)',
      },
    },
    { who: 'user', text: 'Did the verification pass catch anything real?' },
    {
      who: 'assistant',
      text: 'Yes — the first run showed a line disappearing before its reveal had finished animating. Fixed by clamping the exit progress against the reveal progress in the timeline model, not just time order.',
      tools: [
        { name: 'core.invoke', args: 'npm run build', result: 'ok: tsc --noEmit && vite build' },
      ],
    },
  ],
};
