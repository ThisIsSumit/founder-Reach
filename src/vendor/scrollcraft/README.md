# scrollcraft engine (vendored)

`scrollcraft.js` and `scrollcraft.css` are copied **unchanged** from the
scroll-craft skill (nateherkai/scroll-craft, nateherk-design 0.3.1, MIT, see
LICENSE). Do not edit them; page-specific behaviour lives in
`src/components/landing/`.

- The CSS is imported into the `scrollcraft` cascade layer (declared first in
  `src/app/globals.css`, so it has the lowest priority) by
  `src/app/(marketing)/landing.css`.
- The JS is loaded on the landing page only, by
  `src/components/landing/scroll-engine.tsx`, and torn down with `destroy()`
  on navigation.
