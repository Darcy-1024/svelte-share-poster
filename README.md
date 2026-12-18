# svelte-share-poster

English | [简体中文](./README.zh-CN.md)

[![CI](https://github.com/Darcy-1024/svelte-share-poster/actions/workflows/ci.yml/badge.svg)](https://github.com/Darcy-1024/svelte-share-poster/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-36736C)](https://darcy-1024.github.io/svelte-share-poster/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A Svelte 5 share poster preview modal and a decoupled TypeScript Canvas poster generator.

**Live demo:** https://darcy-1024.github.io/svelte-share-poster/

## Features

- **Standalone Svelte 5 modal** — `SharePoster.svelte` uses runes (`$props`, `$state`, `$derived`, `$effect`, `$bindable`) and works with or without its built-in trigger.
- **Decoupled TypeScript Canvas generator** — `poster.ts` renders a PNG poster (cover image, title, description, author, site logo, avatar, date, and QR code) with no Svelte dependency.
- **Lazy `qrcode` import** — the QR code library is loaded on demand only when a poster is rendered.
- **Accessible portal** — renders into `document.body` with focus trapping, Escape/backdrop close, focus restoration, and ARIA dialog semantics.
- **Share actions** — Web Share API when supported, clipboard copy with an `execCommand` fallback, and PNG download with a sanitized filename.
- **Themes** — `light`, `dark`, and `auto` (follows `prefers-color-scheme`).
- **Localized labels** — built-in English (`DEFAULT_SHARE_POSTER_LABELS`) and Simplified Chinese (`ZH_CN_SHARE_POSTER_LABELS`) presets, with partial overrides.

## Quick Start

Requires Node.js `^22.12.0 || >=24.0.0` (Node 22.12+ or 24+).

```bash
npm install
npm run dev
npm run check
npm test
npm run build
```

## Usage

```svelte
<script lang="ts">
  import { SharePoster, ZH_CN_SHARE_POSTER_LABELS } from './lib';

  let open = $state(false);
</script>

<SharePoster
  bind:open
  url="https://example.com/post"
  siteTitle="My Blog"
  title="Post title"
  description="Post description"
  author="Alex Rivers"
  pubDate="2026-12-18"
  coverImage="/cover.jpg"
  avatar="/avatar.jpg"
  siteLogo="/logo.svg"
  accentColor="#36736c"
  labels={ZH_CN_SHARE_POSTER_LABELS}
/>
```

## Component Props

### `SharePoster.svelte`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | **required** | URL encoded in the QR code and shared/copied by the modal. |
| `siteTitle` | `string` | **required** | Site title shown in the poster header. |
| `title` | `string` | — | Poster title (hidden when `compact` is `true`). |
| `description` | `string` | — | Poster description text, wrapped, clamped, and ellipsized. |
| `author` | `string` | — | Author name; falls back to `siteTitle` in the poster footer. |
| `pubDate` | `string \| Date` | — | Publication date displayed in the poster header. |
| `coverImage` | `string \| null` | — | Cover image URL. |
| `coverImageSelector` | `string \| null` | — | CSS selector used to resolve the cover image from the DOM first. |
| `avatar` | `string \| null` | — | Author avatar URL. |
| `avatarSelector` | `string \| null` | — | CSS selector used to resolve the avatar from the DOM first. |
| `siteLogo` | `string \| null` | — | Site logo URL. |
| `accentColor` | `string` | theme `--primary` or `#558e88` | Accent color used for the poster and modal. |
| `dateUTC` | `boolean` | `false` | Format `pubDate` in UTC instead of local time. |
| `compact` | `boolean` | `false` | Hide the poster title for a shorter layout. |
| `open` | `boolean` (bindable) | `false` | Whether the modal is open. |
| `autoOpen` | `boolean` | `false` | Automatically open the modal on mount. |
| `hideTrigger` | `boolean` | `false` | Hide the built-in trigger button. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | Modal color theme. |
| `labels` | `Partial<SharePosterLabels>` | — | Overrides merged over `DEFAULT_SHARE_POSTER_LABELS`. |
| `imageProxy` | `((src: string) => string \| null) \| false` | — | Proxy URL resolver used after a direct image load fails. |
| `onclose` | `() => void` | — | Called when the modal closes. |
| `ongenerate` | `(result: PosterRenderResult) => void` | — | Called when a poster render succeeds. |
| `onerror` | `(error: unknown) => void` | — | Called when rendering or a share action fails. |

## Core TypeScript API

Everything in `src/lib/poster.ts` is re-exported from `src/lib/index.ts` alongside `SharePoster` and `Icon`.

| Export | Kind | Description |
| --- | --- | --- |
| `Icon` | Svelte component | Inline SVG icon. Props: `name: 'share' \| 'check' \| 'link' \| 'download' \| 'close' \| 'refresh'`, `size?: number` (default `20`). |
| `DEFAULT_SHARE_POSTER_LABELS` | `SharePosterLabels` | Default English UI labels and poster captions. |
| `ZH_CN_SHARE_POSTER_LABELS` | `SharePosterLabels` | Simplified Chinese UI labels and poster captions. |
| `renderSharePoster(input, options?)` | `Promise<PosterRenderResult>` | Renders the poster to a PNG data URL, returning `dataUrl`, `width`, `height`, and `layout`. Supports abort signals and injected image/canvas/QR/font adapters. |
| `computePosterLayout(measureWidth, input, options?)` | `PosterLayout` | Computes poster dimensions, text wrapping, truncation, and footer geometry. |
| `computeCoverCrop(imgWidth, imgHeight, targetWidth, targetHeight)` | `{ sx, sy, sWidth, sHeight }` | Computes a centered cover-crop rectangle. |
| `loadPosterImage(src, options?)` | `Promise<PosterImageLike \| null>` | Loads an image with timeout, abort support, and optional `imageProxy` retry. |
| `resolveImageSource(src?, selector?, root?)` | `string \| null` | Resolves an image URL from a DOM selector (`currentSrc`/`src`) with fallback to `src`. |
| `resolveThemeAccentColor(fallback?, cssVar?)` | `string` | Reads a CSS custom property from `:root` (default `--primary`). |
| `wrapTextLines(measureWidth, text, maxWidth)` | `string[]` | Wraps text at word boundaries while preserving newlines and splitting long tokens by grapheme. |
| `truncateText(measureWidth, text, maxWidth, ellipsis?)` | `string` | Truncates text to fit `maxWidth` with an ellipsis. |
| `formatPosterDate(pubDate?, dateUTC?)` | `string` | Formats a date as `YYYY.MM.DD`, or returns `''` for missing/invalid input. |
| `sanitizePosterFilename(title?, fallback?)` | `string` | Produces a safe `poster-<slug>.png` filename. |
| `svgMarkupToDataUrl(svgMarkup, color?, size?)` | `string` | Encodes SVG markup as a data URL, optionally replacing `currentColor`, adding `xmlns`, and setting dimensions. |
| `drawRoundedRect(ctx, x, y, width, height, radius)` | `void` | Adds a rounded rectangle path to a canvas context. |
| `SharePosterInput` | Type | Input fields accepted by `SharePoster` and `renderSharePoster`. |
| `SharePosterLabels` | Type | Shape of the label preset. |
| `SharePosterRenderOptions` | Type | Render options: `scale`, `width`, `padding`, colors, `dateUTC`, description limits, selectors, `imageTimeoutMs`, `imageProxy`, `renderQrCode`, `loadImage`, `createCanvas`, `fonts`, `fontFamily`, `signal`. |
| `PosterRenderResult` | Type | `{ dataUrl, width, height, layout }`. |
| `PosterLayout` | Type | Computed poster geometry and wrapped text lines. |
| `PosterImageLike`, `PosterCanvasLike`, `PosterContextLike` | Types | Minimal structural interfaces for injecting images, canvases, and 2D contexts. |

## Tests

```bash
npm test
```

Runs 13 `node:test` tests in `src/lib/poster.test.ts` covering text wrapping and truncation, date formatting, cover cropping, filename sanitization, SVG data URLs, image/theme helpers, layout computation, QR/media rendering, cancellation, and image proxy retry/timeout behavior.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the Issue → Branch → PR → CI → Merge workflow and local verification commands. Release history is in [CHANGELOG.md](CHANGELOG.md).

## Attribution

Extracted from [Darcy-1024/dcelysion-blog](https://github.com/Darcy-1024/dcelysion-blog). Released under the [MIT License](LICENSE).
