export interface SharePosterInput {
  url: string;
  title?: string;
  description?: string;
  author?: string;
  pubDate?: string | Date;
  siteTitle: string;
  siteLogo?: string | null;
  coverImage?: string | null;
  avatar?: string | null;
  compact?: boolean;
}

export interface SharePosterLabels {
  share: string;
  modalTitle: string;
  loading: string;
  error: string;
  retry: string;
  close: string;
  copyLink: string;
  copied: string;
  download: string;
  nativeShare: string;
  link: string;
  posterAlt: string;
  authorHeading: string;
  scanCaption: string;
  actionError: string;
}

export const DEFAULT_SHARE_POSTER_LABELS: SharePosterLabels = {
  share: 'Share', modalTitle: 'Share poster', loading: 'Creating your poster…',
  error: 'Could not create the poster.', retry: 'Retry', close: 'Close',
  copyLink: 'Copy link', copied: 'Copied!', download: 'Download PNG',
  nativeShare: 'Share via…', link: 'Share link', posterAlt: 'Generated share poster',
  authorHeading: 'Written by', scanCaption: 'Scan to read',
  actionError: 'The action failed. Please try again.',
};

export const ZH_CN_SHARE_POSTER_LABELS: SharePosterLabels = {
  share: '分享', modalTitle: '分享海报', loading: '正在生成海报…',
  error: '海报生成失败。', retry: '重试', close: '关闭',
  copyLink: '复制链接', copied: '已复制！', download: '下载 PNG',
  nativeShare: '系统分享', link: '分享链接', posterAlt: '生成的分享海报',
  authorHeading: '作者', scanCaption: '扫码阅读', actionError: '操作失败，请重试。',
};

export interface PosterImageLike {
  width: number;
  height: number;
  naturalWidth?: number;
  naturalHeight?: number;
}

export interface PosterCanvasLike {
  width: number;
  height: number;
  getContext(type: '2d'): PosterContextLike | null;
  toDataURL(type?: string): string;
}

export interface PosterContextLike {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  lineWidth: number;
  font: string;
  textBaseline: CanvasTextBaseline;
  textAlign: CanvasTextAlign;
  measureText(text: string): { width: number };
  fillText(text: string, x: number, y: number): void;
  fillRect(x: number, y: number, width: number, height: number): void;
  drawImage(image: PosterImageLike, ...coordinates: number[]): void;
  scale(x: number, y: number): void;
  save(): void;
  restore(): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void;
  fill(): void;
  stroke(): void;
  clip(): void;
}

export interface SharePosterRenderOptions {
  scale?: number;
  width?: number;
  padding?: number;
  accentColor?: string;
  headerTextColor?: string;
  backgroundColor?: string;
  dateUTC?: boolean;
  maxDescriptionLines?: number;
  maxDescriptionChars?: number;
  authorHeading?: string;
  scanCaption?: string;
  coverSelector?: string | null;
  avatarSelector?: string | null;
  imageTimeoutMs?: number;
  imageProxy?: ((src: string) => string | null) | false;
  renderQrCode?: (url: string, size: number) => Promise<string>;
  loadImage?: (src: string) => Promise<PosterImageLike | null>;
  createCanvas?: () => PosterCanvasLike;
  fonts?: { ready?: Promise<unknown>; load?: (font: string, text?: string) => Promise<unknown> };
  fontFamily?: string;
  signal?: AbortSignal;
}

export interface PosterLayout {
  width: number;
  height: number;
  padding: number;
  contentWidth: number;
  coverHeight: number;
  headerHeight: number;
  titleY: number;
  titleLines: string[];
  titleLineHeight: number;
  descY: number;
  descLines: string[];
  descLineHeight: number;
  footerY: number;
  footerHeight: number;
  qrSize: number;
  avatarSize: number;
  unit: number;
}

export interface PosterRenderResult {
  dataUrl: string;
  width: number;
  height: number;
  layout: PosterLayout;
}

type MeasureWidth = (text: string, font?: string) => number;
const DEFAULT_FONT = 'system-ui, sans-serif';
const graphemes = (text: string) => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment);

export function wrapTextLines(measureWidth: MeasureWidth, text: string, maxWidth: number): string[] {
  if (!text) return [];
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const start = lines.length;
    let line = '';
    for (const token of paragraph.match(/\S+|\s+/gu) ?? []) {
      if (measureWidth(line + token) <= maxWidth) {
        line += token;
        continue;
      }
      if (line.trim()) {
        lines.push(line.trimEnd());
        line = '';
      }
      if (!token.trim()) continue;
      for (const char of graphemes(token)) {
        if (line && measureWidth(line + char) > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    if (line.trim() || lines.length === start) lines.push(line.trimEnd());
  }
  return lines;
}

export function truncateText(measureWidth: MeasureWidth, text: string, maxWidth: number, ellipsis = '...'): string {
  if (measureWidth(text) <= maxWidth) return text;
  if (measureWidth(ellipsis) > maxWidth) return '';
  const chars = graphemes(text);
  while (chars.length && measureWidth(chars.join('').trimEnd() + ellipsis) > maxWidth) chars.pop();
  return chars.join('').trimEnd() + ellipsis;
}

export function formatPosterDate(pubDate?: string | Date, dateUTC = false): string {
  if (!pubDate) return '';
  const date = typeof pubDate === 'string' ? new Date(pubDate) : pubDate;
  if (!Number.isFinite(date.getTime())) return '';
  const parts = dateUTC
    ? [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()]
    : [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return parts.map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('.');
}

export function computeCoverCrop(imgWidth: number, imgHeight: number, targetWidth: number, targetHeight: number) {
  if ([imgWidth, imgHeight, targetWidth, targetHeight].some(value => !Number.isFinite(value) || value <= 0)) {
    throw new RangeError('Image and target dimensions must be positive.');
  }
  const ratio = Math.max(targetWidth / imgWidth, targetHeight / imgHeight);
  const sWidth = targetWidth / ratio;
  const sHeight = targetHeight / ratio;
  return { sx: (imgWidth - sWidth) / 2, sy: (imgHeight - sHeight) / 2, sWidth, sHeight };
}

export function sanitizePosterFilename(title?: string, fallback = 'share'): string {
  const slug = (value: string) => graphemes(value.normalize('NFKC').trim().toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_-]+/gu, '-').replace(/^[-_]+|[-_]+$/g, '')).slice(0, 80).join('');
  return 'poster-' + (slug(title ?? '') || slug(fallback) || 'share') + '.png';
}

export function svgMarkupToDataUrl(svgMarkup: string, color?: string, size?: number): string {
  let svg = svgMarkup.trim();
  if (color) svg = svg.replace(/currentColor/gi, () => color);
  svg = svg.replace(/<svg\b[^>]*>/i, tag => {
    const selfClosing = tag.endsWith('/>');
    let opening = tag.slice(0, selfClosing ? -2 : -1);
    if (!/\sxmlns\s*=/.test(opening)) opening += ' xmlns="http://www.w3.org/2000/svg"';
    if (size && Number.isFinite(size) && size > 0) {
      opening = opening.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
      opening += ' width="' + size + '" height="' + size + '"';
    } else if (!/\swidth\s*=/.test(opening) || !/\sheight\s*=/.test(opening)) {
      const vbMatch = opening.match(/\sviewBox\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const parts = (vbMatch?.[1] ?? vbMatch?.[2] ?? '').trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        if (!/\swidth\s*=/.test(opening)) opening += ' width="' + parts[2] + '"';
        if (!/\sheight\s*=/.test(opening)) opening += ' height="' + parts[3] + '"';
      }
    }
    return opening + (selfClosing ? '/>' : '>');
  });
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function resolveImageSource(src?: string | null, selector?: string | null, root?: ParentNode): string | null {
  try {
    const image = selector ? (root ?? (typeof document !== 'undefined' ? document : undefined))
      ?.querySelector(selector) as HTMLImageElement | null | undefined : undefined;
    return image?.currentSrc || image?.src || src || null;
  } catch {
    return src || null;
  }
}

export function resolveThemeAccentColor(fallback = '#558e88', cssVar = '--primary'): string {
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim() || fallback;
}

function abortable<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener('abort', abort);
      reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    promise.then(
      value => { signal.removeEventListener('abort', abort); resolve(value); },
      error => { signal.removeEventListener('abort', abort); reject(error); },
    );
  });
}

type ImageOptions = Pick<SharePosterRenderOptions, 'imageTimeoutMs' | 'imageProxy' | 'signal'>;

export async function loadPosterImage(src: string, options: ImageOptions = {}): Promise<PosterImageLike | null> {
  const { signal, imageProxy, imageTimeoutMs = 8000 } = options;
  signal?.throwIfAborted();
  if (!src || typeof Image === 'undefined') return null;
  const attempt = (url: string) => new Promise<HTMLImageElement | null>((resolve, reject) => {
    signal?.throwIfAborted();
    const image = new Image();
    image.crossOrigin = 'anonymous';
    const cleanup = () => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      signal?.removeEventListener('abort', abort);
    };
    const finish = (value: HTMLImageElement | null) => {
      cleanup();
      if (!value) image.src = '';
      resolve(value);
    };
    const abort = () => {
      cleanup();
      image.src = '';
      reject(signal?.reason);
    };
    const timer = setTimeout(() => finish(null), imageTimeoutMs);
    image.onload = () => finish(image.naturalWidth && image.naturalHeight ? image : null);
    image.onerror = () => finish(null);
    signal?.addEventListener('abort', abort, { once: true });
    image.src = url;
  });
  const image = await attempt(src);
  signal?.throwIfAborted();
  if (image || !imageProxy) return image;
  const proxyUrl = imageProxy(src);
  if (!proxyUrl || proxyUrl === src) return null;
  return attempt(proxyUrl);
}

function fontStyles(unit: number, family: string) {
  return {
    title: '700 ' + 32 * unit + 'px ' + family,
    description: '400 ' + 19 * unit + 'px ' + family,
    site: '600 ' + 20 * unit + 'px ' + family,
    author: '600 ' + 20 * unit + 'px ' + family,
    small: '400 ' + 14 * unit + 'px ' + family,
  };
}

export function computePosterLayout(measureWidth: MeasureWidth, input: SharePosterInput, options: SharePosterRenderOptions = {}): PosterLayout {
  const width = options.width ?? 600;
  const unit = width / 600;
  const padding = options.padding ?? 36 * unit;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(padding) || padding < 0 || padding >= width / 2) {
    throw new RangeError('Invalid poster width or padding.');
  }
  const contentWidth = width - padding * 2;
  const fonts = fontStyles(unit, options.fontFamily ?? DEFAULT_FONT);
  const coverHeight = input.coverImage ? Math.round(width * 0.55) : 0;
  const headerHeight = 76 * unit;
  const titleLineHeight = 42 * unit;
  const descLineHeight = 30 * unit;
  const titleLines = input.compact ? [] : wrapTextLines(text => measureWidth(text, fonts.title), input.title ?? '', contentWidth);
  const maxChars = Math.max(0, Math.floor(options.maxDescriptionChars ?? 600));
  const maxLines = Math.max(0, Math.floor(options.maxDescriptionLines ?? 6));
  const description = graphemes(input.description ?? '');
  const descMeasure = (text: string) => measureWidth(text, fonts.description);
  const descWidth = Math.max(0, contentWidth - 16 * unit);
  const allDescLines = wrapTextLines(descMeasure, description.slice(0, maxChars).join(''), descWidth);
  const descLines = allDescLines.slice(0, maxLines);
  if (descLines.length && (allDescLines.length > maxLines || description.length > maxChars)) {
    const last = descLines.length - 1;
    descLines[last] = truncateText(descMeasure, descLines[last] + '...', descWidth);
  }
  const titleY = Math.max(coverHeight, headerHeight) + padding;
  const descY = titleY + titleLines.length * titleLineHeight + (titleLines.length && descLines.length ? 18 * unit : 0);
  const footerY = descY + descLines.length * descLineHeight + padding;
  const qrSize = Math.min(112 * unit, contentWidth * 0.32);
  const avatarSize = Math.min(60 * unit, contentWidth * 0.18);
  const footerHeight = qrSize + 48 * unit;
  return {
    width, height: Math.ceil(footerY + footerHeight + padding), padding, contentWidth,
    coverHeight, headerHeight, titleY, titleLines, titleLineHeight,
    descY, descLines, descLineHeight, footerY, footerHeight, qrSize, avatarSize, unit,
  };
}

export function drawRoundedRect(ctx: PosterContextLike, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCover(ctx: PosterContextLike, image: PosterImageLike, x: number, y: number, width: number, height: number) {
  const crop = computeCoverCrop(image.naturalWidth || image.width, image.naturalHeight || image.height, width, height);
  ctx.drawImage(image, crop.sx, crop.sy, crop.sWidth, crop.sHeight, x, y, width, height);
}

export async function renderSharePoster(input: SharePosterInput, options: SharePosterRenderOptions = {}): Promise<PosterRenderResult> {
  const { signal, scale = 2, fontFamily = DEFAULT_FONT } = options;
  signal?.throwIfAborted();
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('Invalid poster scale.');
  const canvas = options.createCanvas?.() ?? document.createElement('canvas') as unknown as PosterCanvasLike;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  const unit = (options.width ?? 600) / 600;
  const fonts = fontStyles(unit, fontFamily);
  const fontSet = options.fonts ?? (typeof document !== 'undefined' ? document.fonts : undefined);
  const fontText = [input.title, input.description, input.siteTitle, input.author, options.authorHeading, options.scanCaption].filter(Boolean).join(' ');
  const fontReady = async () => {
    if (!fontSet) return;
    await Promise.allSettled(Object.values(fonts).map(async font => fontSet.load?.(font, fontText)));
    await fontSet.ready?.catch(() => undefined);
  };
  const load = async (source?: string | null) => {
    if (!source) return null;
    try {
      const image = await abortable(Promise.resolve().then(() => options.loadImage ? options.loadImage(source) : loadPosterImage(source, options)), signal);
      return image && (image.naturalWidth || image.width) > 0 && (image.naturalHeight || image.height) > 0 ? image : null;
    } catch {
      signal?.throwIfAborted();
      return null;
    }
  };
  const qrData = async () => {
    const size = Math.max(128, Math.ceil(112 * unit * scale));
    const data = options.renderQrCode
      ? await options.renderQrCode(input.url, size)
      : await (await import('qrcode')).toDataURL(input.url, { width: size, margin: 4, errorCorrectionLevel: 'M' });
    const image = await load(data);
    if (!image) throw new Error('Could not load the QR code.');
    return image;
  };
  const [cover, avatar, logo, qr] = await abortable(Promise.all([
    load(resolveImageSource(input.coverImage, options.coverSelector)),
    load(resolveImageSource(input.avatar, options.avatarSelector)),
    load(input.siteLogo),
    qrData(),
    fontReady(),
  ]), signal);
  signal?.throwIfAborted();
  const layout = computePosterLayout((text, font) => {
    if (font) ctx.font = font;
    return ctx.measureText(text).width;
  }, { ...input, coverImage: cover ? 'loaded' : null }, options);
  const { width, height, padding, contentWidth, coverHeight, headerHeight, titleY, titleLines, titleLineHeight,
    descY, descLines, descLineHeight, footerY, qrSize, avatarSize } = layout;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.textBaseline = 'top';
  const accent = options.accentColor ?? resolveThemeAccentColor();
  ctx.fillStyle = options.backgroundColor ?? '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.10;
  for (const [x, y, radius] of [[width, height * 0.55, 116 * unit], [0, height, 92 * unit]]) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (cover) drawCover(ctx, cover, 0, 0, width, coverHeight);
  ctx.fillStyle = cover ? 'rgba(20, 29, 32, 0.66)' : accent;
  ctx.fillRect(0, 0, width, headerHeight);
  const logoSize = Math.min(38 * unit, contentWidth * 0.16);
  if (logo) {
    ctx.save();
    drawRoundedRect(ctx, padding, (headerHeight - logoSize) / 2, logoSize, logoSize, 8 * unit);
    ctx.clip();
    drawCover(ctx, logo, padding, (headerHeight - logoSize) / 2, logoSize, logoSize);
    ctx.restore();
  }
  ctx.fillStyle = options.headerTextColor ?? '#ffffff';
  const date = formatPosterDate(input.pubDate, options.dateUTC);
  ctx.font = fonts.small;
  const dateWidth = date ? ctx.measureText(date).width + 12 * unit : 0;
  ctx.textAlign = 'right';
  if (date) ctx.fillText(date, width - padding, (headerHeight - 14 * unit) / 2);
  ctx.textAlign = 'left';
  ctx.font = fonts.site;
  const siteX = padding + (logo ? logoSize + 12 * unit : 0);
  ctx.fillText(truncateText(text => ctx.measureText(text).width, input.siteTitle, width - padding - siteX - dateWidth), siteX, (headerHeight - 20 * unit) / 2);
  ctx.fillStyle = '#1b2830';
  ctx.font = fonts.title;
  titleLines.forEach((line, index) => ctx.fillText(line, padding, titleY + index * titleLineHeight));
  if (descLines.length) {
    ctx.fillStyle = accent;
    ctx.fillRect(padding, descY, 4 * unit, descLines.length * descLineHeight);
    ctx.font = fonts.description;
    ctx.fillStyle = '#52616a';
    descLines.forEach((line, index) => ctx.fillText(line, padding + 16 * unit, descY + index * descLineHeight));
  }
  ctx.fillStyle = '#dce3e5';
  ctx.fillRect(padding, footerY, contentWidth, unit);
  const qrX = width - padding - qrSize - 16 * unit;
  const qrY = footerY + 16 * unit;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, qrX, qrY, qrSize + 16 * unit, qrSize + 16 * unit, 10 * unit);
  ctx.fill();
  ctx.drawImage(qr, qrX + 8 * unit, qrY + 8 * unit, qrSize, qrSize);
  ctx.fillStyle = '#52616a';
  ctx.font = fonts.small;
  ctx.textAlign = 'center';
  ctx.fillText(truncateText(text => ctx.measureText(text).width, options.scanCaption ?? DEFAULT_SHARE_POSTER_LABELS.scanCaption, qrSize + 16 * unit), qrX + (qrSize + 16 * unit) / 2, qrY + qrSize + 22 * unit);
  ctx.textAlign = 'left';
  const authorY = footerY + 30 * unit;
  let authorX = padding;
  if (avatar) {
    const centerX = padding + avatarSize / 2;
    const centerY = authorY + avatarSize / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, avatarSize / 2, 0, Math.PI * 2);
    ctx.clip();
    drawCover(ctx, avatar, padding, authorY, avatarSize, avatarSize);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(centerX, centerY, avatarSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2 * unit;
    ctx.stroke();
    authorX += avatarSize + 14 * unit;
  }
  const authorWidth = Math.max(0, qrX - authorX - 12 * unit);
  ctx.font = fonts.small;
  ctx.fillStyle = '#52616a';
  ctx.fillText(truncateText(text => ctx.measureText(text).width, options.authorHeading ?? DEFAULT_SHARE_POSTER_LABELS.authorHeading, authorWidth), authorX, authorY + 5 * unit);
  ctx.font = fonts.author;
  ctx.fillStyle = '#1b2830';
  ctx.fillText(truncateText(text => ctx.measureText(text).width, input.author || input.siteTitle, authorWidth), authorX, authorY + 28 * unit);
  signal?.throwIfAborted();
  return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, layout };
}



