# MARCEL — Spatial Works & Systems

Swiss editorial, dark-mode brutalist interactive portfolio built as a 3D infinite spatial archive showcasing Marcelino M. Turangan's Linux infrastructure, autonomous AI agents, and full-stack web / PWA projects.

## Stack

- **Framework:** React 19 + TypeScript + Vite 6
- **Animation:** GSAP 3.13 (`timeline`, `SplitText`, `Flip`)
- **WebGL Shader:** OGL (`FluidShaderBg` domain-warped FBM gradient shader)
- **Typography:** `@fontsource/archivo-black` & `@fontsource/space-mono` (self-hosted)

## Features

- **Minimal Name Preloader:** Masked character reveal (`MARCELT`) opening directly into `About`.
- **3D Infinite Spatial Gallery (`WORK`):** 15 full-sized plates wrapping infinitely across `X`, `Y`, and `Z` with frame-rate-independent Lerp damping, organic drift, dynamic Depth-of-Field blur, boxed glass HUD controls (`- Z`, `+ Z`, `RESET`, `OPEN 01`), and minimal external leader-line callouts (capped to 2–3 distinct projects at a time).
- **Transitions:** Center-line open-window shutter (`WORK/DETAIL ↔ ABOUT/CONTACT`), full-viewport 2-way curtain wipe (`ABOUT ↔ CONTACT` & `PREV/NEXT` in project detail), shared-element `GSAP Flip` zoom-to-view, masked `SplitText` reveals, and brief chromatic fringe accents.
- **Adaptive Light/Dark Detail View:** Fullscreen wireframe lightbox stage with expandable `[ INFO ]` case-study drawer, keyboard/swipe navigation, and automatic light-mode inversion for bright monochrome projects (`07 — SWARM`).
- **Accessibility & Motion:** Real accessible DOM `<button>` controls, keyboard shortcuts (`Arrow` keys, `+`/`-`, `0`/`R` reset, `Escape`), and full `prefers-reduced-motion` support.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
