/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  wrapTextLines, truncateText, formatPosterDate, computeCoverCrop, sanitizePosterFilename,
  svgMarkupToDataUrl, computePosterLayout, renderSharePoster, resolveImageSource,
  resolveThemeAccentColor, loadPosterImage,
  type PosterCanvasLike, type PosterContextLike, type PosterImageLike, type SharePosterInput,
// @ts-expect-error Node's native TypeScript test runner requires the .ts extension.
} from './poster.ts';

const measure = (text: string) => Array.from(text).length * 10;
const input: SharePosterInput = {
  url: 'https://example.com/story', siteTitle: 'Example', title: 'A poster title',
  description: 'Some text for the poster', author: 'Ada', pubDate: '2026-12-18T23:10:00Z',
};

test('wrapTextLines wraps at word boundaries, splits long words and preserves newlines', () => {
  assert.deepEqual(wrapTextLines(measure, 'hello world\n你好世界\n\nend', 50),
    ['hello', 'world', '你好世界', '', 'end']);
  assert.deepEqual(wrapTextLines(measure, 'abcdefgh', 30), ['abc', 'def', 'gh']);
  assert.deepEqual(wrapTextLines(measure, 'hello ', 50), ['hello']);
  assert.deepEqual(wrapTextLines(measure, '', 50), []);
});

test('truncateText fits its ellipsis and accepts a custom ellipsis', () => {
  assert.equal(truncateText(measure, 'abcdefgh', 60), 'abc...');
  assert.equal(truncateText(measure, 'abcdef', 40, '…'), 'abc…');
  assert.equal(truncateText(measure, 'abc', 30), 'abc');
  assert.equal(truncateText(measure, 'abc', 20), '');
});

test('formatPosterDate uses local or UTC date components and tolerates invalid input', () => {
  const date = new Date(2026, 11, 18, 23, 30);
  assert.equal(formatPosterDate(date), '2026.12.18');
  assert.equal(formatPosterDate('2026-12-18T23:30:00-05:00', true), '2026.12.19');
  assert.equal(formatPosterDate(new Date(Date.UTC(2026, 0, 2)), true), '2026.01.02');
  assert.equal(formatPosterDate('invalid'), '');
  assert.equal(formatPosterDate(new Date(NaN)), '');
  assert.equal(formatPosterDate(), '');
});

test('computeCoverCrop centers landscape and portrait crops', () => {
  assert.deepEqual(computeCoverCrop(400, 200, 100, 100), { sx: 100, sy: 0, sWidth: 200, sHeight: 200 });
  assert.deepEqual(computeCoverCrop(200, 400, 100, 100), { sx: 0, sy: 100, sWidth: 200, sHeight: 200 });
  assert.deepEqual(computeCoverCrop(400, 200, 200, 100), { sx: 0, sy: 0, sWidth: 400, sHeight: 200 });
  assert.throws(() => computeCoverCrop(0, 100, 100, 100), RangeError);
});

test('sanitizePosterFilename produces safe Unicode filenames with a fallback', () => {
  assert.equal(sanitizePosterFilename(' A / B: ? C.PNG '), 'poster-a-b-c-png.png');
  assert.equal(sanitizePosterFilename('你好，世界'), 'poster-你好-世界.png');
  assert.equal(sanitizePosterFilename('???', 'My site'), 'poster-my-site.png');
  assert.equal(sanitizePosterFilename(undefined, '???'), 'poster-share.png');
});

test('svgMarkupToDataUrl encodes Unicode and replaces color, namespace and dimensions', () => {
  const data = svgMarkupToDataUrl('<svg width="10" height="12" viewBox="0 0 10 12"><text fill="currentColor">你好</text></svg>', '#008877', 64);
  assert.ok(data.startsWith('data:image/svg+xml;charset=utf-8,'));
  const markup = decodeURIComponent(data.split(',')[1]);
  assert.match(markup, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(markup, /width="64" height="64"/);
  assert.match(markup, /fill="#008877">你好/);
  assert.doesNotMatch(markup, /currentColor|width="10"/);

  const inferred = svgMarkupToDataUrl('<svg viewBox="0 0 900 500"><rect width="900" height="500"/></svg>');
  const inferredMarkup = decodeURIComponent(inferred.split(',')[1]);
  assert.match(inferredMarkup, /\swidth="900"/);
  assert.match(inferredMarkup, /\sheight="500"/);
});

test('image and theme source helpers support SSR and invalid selectors', () => {
  assert.equal(resolveImageSource('/fallback.png', '#cover'), '/fallback.png');
  const root = { querySelector: () => ({ currentSrc: '/responsive.webp', src: '/original.png' }) } as unknown as ParentNode;
  assert.equal(resolveImageSource('/fallback.png', '#cover', root), '/responsive.webp');
  const broken = { querySelector: () => { throw new SyntaxError(); } } as unknown as ParentNode;
  assert.equal(resolveImageSource('/fallback.png', '[', broken), '/fallback.png');
  assert.equal(resolveThemeAccentColor('#123456'), '#123456');
});

test('computePosterLayout reserves cover and text height, hides compact title and clamps descriptions', () => {
  const base = computePosterLayout(measure, input);
  const cover = computePosterLayout(measure, { ...input, coverImage: '/cover.png' });
  const compact = computePosterLayout(measure, { ...input, compact: true });
  assert.equal(base.coverHeight, 0);
  assert.ok(cover.coverHeight > cover.headerHeight);
  assert.ok(cover.height > base.height);
  assert.equal(compact.titleLines.length, 0);
  assert.ok(compact.height < base.height);
  const long = computePosterLayout(measure, { ...input, description: 'line\n'.repeat(20) });
  assert.equal(long.descLines.length, 6);
  assert.match(long.descLines[5], /\.\.\.$/);
  assert.equal(long.footerY, long.descY + 6 * long.descLineHeight + long.padding);
  assert.ok(long.height >= long.footerY + long.footerHeight + long.padding);
  const limited = computePosterLayout(measure, input, { maxDescriptionChars: 4, maxDescriptionLines: 2 });
  assert.deepEqual(limited.descLines, ['Some...']);
});

function mockCanvas() {
  const drawnImages: PosterImageLike[] = [];
  const drawnText: string[] = [];
  const noop = () => {};
  const context: PosterContextLike = {
    fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1, font: '',
    textBaseline: 'top', textAlign: 'left',
    measureText: text => ({ width: measure(text) }),
    fillText: text => drawnText.push(text), drawImage: image => drawnImages.push(image),
    fillRect: noop, scale: noop, save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, quadraticCurveTo: noop, arc: noop, fill: noop, stroke: noop, clip: noop,
  };
  const canvas: PosterCanvasLike = {
    width: 0, height: 0, getContext: () => context, toDataURL: () => 'data:image/png;base64,test',
  };
  return { canvas, drawnImages, drawnText };
}

test('renderSharePoster loads media and QR, measures fonts and returns scaled PNG dimensions', async () => {
  const { canvas, drawnImages, drawnText } = mockCanvas();
  const sources: string[] = [];
  const loadedFonts: string[] = [];
  const result = await renderSharePoster({ ...input, coverImage: 'cover', avatar: 'avatar', siteLogo: 'logo' }, {
    createCanvas: () => canvas,
    renderQrCode: async (url, size) => {
      assert.equal(url, input.url);
      assert.ok(size >= 112);
      return 'qr';
    },
    loadImage: async src => {
      sources.push(src);
      return { width: 400, height: 300 };
    },
    fonts: { ready: Promise.resolve(), load: async font => { loadedFonts.push(font); } },
    scale: 2, dateUTC: true,
  });
  assert.deepEqual(sources.sort(), ['avatar', 'cover', 'logo', 'qr']);
  assert.ok(loadedFonts.length > 0);
  assert.equal(drawnImages.length, 4);
  assert.ok(drawnText.includes(input.title!));
  assert.ok(drawnText.includes('2026.12.18'));
  assert.equal(result.dataUrl, 'data:image/png;base64,test');
  assert.equal(result.width, result.layout.width * 2);
  assert.equal(result.height, result.layout.height * 2);
});

test('renderSharePoster handles absent and failed optional images', async () => {
  const { canvas, drawnImages, drawnText } = mockCanvas();
  const result = await renderSharePoster({ ...input, coverImage: 'broken', avatar: 'missing' }, {
    createCanvas: () => canvas,
    renderQrCode: async () => 'qr',
    loadImage: async src => {
      if (src === 'broken') throw new Error('load failed');
      return src === 'qr' ? { width: 100, height: 100 } : null;
    },
  });
  assert.equal(result.layout.coverHeight, 0);
  assert.equal(drawnImages.length, 1);
  assert.ok(drawnText.includes(input.author!));
});

test('renderSharePoster rejects if its QR cannot be loaded', async () => {
  const { canvas } = mockCanvas();
  await assert.rejects(renderSharePoster(input, {
    createCanvas: () => canvas, renderQrCode: async () => 'qr', loadImage: async () => null,
  }), /QR code/);
});

test('renderSharePoster cancels before and during asynchronous generation', async () => {
  const controller = new AbortController();
  const { canvas, drawnImages } = mockCanvas();
  const pending = renderSharePoster(input, {
    createCanvas: () => canvas, renderQrCode: async () => new Promise<string>(() => {}),
    signal: controller.signal,
  });
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(drawnImages.length, 0);
  await assert.rejects(renderSharePoster(input, { signal: controller.signal }), { name: 'AbortError' });
  await assert.rejects(loadPosterImage('image', { signal: controller.signal }), { name: 'AbortError' });
});



test('loadPosterImage retries with only the supplied proxy, times out and aborts', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  const requests: { src: string; crossOrigin: string }[] = [];
  class MockImage {
    crossOrigin = '';
    naturalWidth = 100;
    naturalHeight = 100;
    width = 100;
    height = 100;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(src: string) {
      if (!src) return;
      requests.push({ src, crossOrigin: this.crossOrigin });
      queueMicrotask(() => {
        if (src === 'good') this.onload?.();
        if (src === 'bad') this.onerror?.();
      });
    }
  }
  Object.defineProperty(globalThis, 'Image', { configurable: true, value: MockImage });
  try {
    assert.equal(await loadPosterImage('bad'), null);
    assert.ok(await loadPosterImage('bad', { imageProxy: () => 'good' }));
    assert.deepEqual(requests, [
      { src: 'bad', crossOrigin: 'anonymous' },
      { src: 'bad', crossOrigin: 'anonymous' },
      { src: 'good', crossOrigin: 'anonymous' },
    ]);
    assert.equal(await loadPosterImage('pending', { imageTimeoutMs: 5 }), null);
    const controller = new AbortController();
    const pending = loadPosterImage('pending', { signal: controller.signal, imageTimeoutMs: 1000 });
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'Image', previous);
    else Reflect.deleteProperty(globalThis, 'Image');
  }
});

