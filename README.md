# Runeball

A 2D physics side-scroller. Roll and bounce a rune-etched ball from the left side of each level to the golden star.

- **Physics:** [Planck.js](https://piqnt.com/planck.js/) (Box2D). The ball really rolls, driven by torque and friction.
- **Controls:** ← → / A D roll · ↑ / W / Space jump (hold for higher) · R restart · Esc pause. Touch buttons appear on phones and tablets.
- **Levels:** 6 levels in `src/levels/index.ts`, built with the `surf()` / `island()` / `block()` helpers.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

In dev mode, `bot(levelIndex, seconds, [x, y]?)` in the browser console runs a simple autoplayer for smoke-testing.
