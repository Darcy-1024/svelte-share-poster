# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2026-12-18

### Fixed

- Infer missing `width` and `height` attributes from `viewBox` in `svgMarkupToDataUrl` so SVG data URLs render and crop accurately in Chromium `CanvasRenderingContext2D.drawImage()`.

## [0.1.0] - 2026-12-18

### Added

- Initial decoupled release of `svelte-share-poster`.
- `SharePoster.svelte`: standalone Svelte 5 share modal with trigger button, accessible focus-trapped portal, Escape/backdrop close, and `light` / `dark` / `auto` themes.
- `Icon.svelte`: inline SVG icon set (`share`, `check`, `link`, `download`, `close`, `refresh`).
- `poster.ts`: decoupled TypeScript Canvas poster generator with lazy `qrcode` import, optional cover image / avatar / logo, QR code, date formatting, text wrapping/truncation, image proxy retry, timeouts, and abort support.
- `DEFAULT_SHARE_POSTER_LABELS` and `ZH_CN_SHARE_POSTER_LABELS` for English and Simplified Chinese UI labels.
- Share actions: Web Share API (when available), clipboard copy with fallback, and PNG download.
- Interactive demo app and GitHub Pages deployment workflow.
- 13 `node:test` unit tests in `src/lib/poster.test.ts`.

[0.1.0]: https://github.com/Darcy-1024/svelte-share-poster/releases/tag/v0.1.0
