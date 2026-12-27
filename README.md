# Marcelino Turangan — Portfolio

A React 19, TypeScript and Vite portfolio for Marcelino’s web, AI and Linux projects. The landing page uses his portrait, a textured orange print and an animated SVG wordmark. Fonts are served locally through Fontsource.

## Development

```bash
npm ci
npm run dev
```

## Production

```bash
npm run build
npm run preview
```

The build type-checks the application and outputs static files in `dist/`. The web app manifest and service worker are enabled in production.

## Editing the portfolio

- Update projects, screenshots, external links and contact details in `src/data/portfolio.ts`. Keep each slug stable to preserve shared project links.
- Store project covers in `public/assets/posters/` and supporting images in `public/assets/frames/`.
- The introduction and biography are in `Hero.tsx` and `AboutView.tsx` under `src/components/`. The hero cutout and original photograph are separate assets.

## Navigation

- The main sections use `#home`, `#work`, `#about` and `#contact`.
- Open a project from the grid, list or 3D gallery. Each project has a shareable `#work/<slug>` URL. Use the left and right arrow keys or swipe across the image to switch projects. Select a thumbnail to inspect a screenshot.
- In `#gallery`, drag or use the arrow keys to pan. Scroll, pinch or press + and - to zoom. Press R or 0 to reset. Automatic movement starts paused when reduced motion is enabled.
- Escape closes the active project or gallery.
