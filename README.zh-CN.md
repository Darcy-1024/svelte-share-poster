# svelte-share-poster

[English](./README.md) | 简体中文

[![CI](https://github.com/Darcy-1024/svelte-share-poster/actions/workflows/ci.yml/badge.svg)](https://github.com/Darcy-1024/svelte-share-poster/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-36736C)](https://darcy-1024.github.io/svelte-share-poster/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

基于 Svelte 5 的分享海报预览弹窗，以及可独立使用的 TypeScript Canvas 海报生成器。

**在线演示：** https://darcy-1024.github.io/svelte-share-poster/

## 特性

- **独立的 Svelte 5 弹窗** — `SharePoster.svelte` 使用 runes（`$props`、`$state`、`$derived`、`$effect`、`$bindable`），可搭配内置触发按钮使用，也可完全自行控制。
- **解耦的 TypeScript Canvas 生成器** — `poster.ts` 负责绘制 PNG 海报（封面图、标题、简介、作者、站点 Logo、头像、日期与二维码），不依赖 Svelte。
- **按需懒加载 `qrcode`** — 仅在渲染海报时才动态导入二维码库。
- **无障碍 Portal** — 挂载到 `document.body`，支持焦点捕获、Esc 键/点击遮罩关闭、关闭后恢复焦点，并具备 ARIA 对话框语义。
- **分享操作** — 在支持的浏览器中调用 Web Share API，支持剪贴板复制（带 `execCommand` 回退），以及以安全文件名下载 PNG。
- **主题** — 支持 `light`、`dark` 和 `auto`（跟随 `prefers-color-scheme`）。
- **多语言文案** — 内置英文（`DEFAULT_SHARE_POSTER_LABELS`）与简体中文（`ZH_CN_SHARE_POSTER_LABELS`）预设，并支持局部覆盖。

## 快速开始

需要 Node.js `^22.12.0 || >=24.0.0`（Node 22.12+ 或 24+）。

```bash
npm install
npm run dev
npm run check
npm test
npm run build
```

## 用法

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

## 组件 Props

### `SharePoster.svelte`

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `url` | `string` | **必填** | 写入二维码并用于分享/复制的链接。 |
| `siteTitle` | `string` | **必填** | 海报顶部显示的站点标题。 |
| `title` | `string` | — | 海报标题（`compact` 为 `true` 时隐藏）。 |
| `description` | `string` | — | 海报简介文本，自动换行、限制行数并截断省略。 |
| `author` | `string` | — | 作者名；缺省时海报页脚回退为 `siteTitle`。 |
| `pubDate` | `string \| Date` | — | 海报顶部显示的发布日期。 |
| `coverImage` | `string \| null` | — | 封面图 URL。 |
| `coverImageSelector` | `string \| null` | — | 优先用于从 DOM 解析封面图的 CSS 选择器。 |
| `avatar` | `string \| null` | — | 作者头像 URL。 |
| `avatarSelector` | `string \| null` | — | 优先用于从 DOM 解析头像的 CSS 选择器。 |
| `siteLogo` | `string \| null` | — | 站点 Logo URL。 |
| `accentColor` | `string` | 主题 `--primary` 或 `#558e88` | 海报与弹窗使用的强调色。 |
| `dateUTC` | `boolean` | `false` | 使用 UTC 而非本地时间格式化 `pubDate`。 |
| `compact` | `boolean` | `false` | 隐藏海报标题，生成更紧凑的布局。 |
| `open` | `boolean`（可绑定） | `false` | 弹窗是否打开。 |
| `autoOpen` | `boolean` | `false` | 挂载后自动打开弹窗。 |
| `hideTrigger` | `boolean` | `false` | 隐藏内置触发按钮。 |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | 弹窗配色主题。 |
| `labels` | `Partial<SharePosterLabels>` | — | 合并覆盖 `DEFAULT_SHARE_POSTER_LABELS` 的文案。 |
| `imageProxy` | `((src: string) => string \| null) \| false` | — | 图片直接加载失败后使用的代理 URL 解析函数。 |
| `onclose` | `() => void` | — | 弹窗关闭时调用。 |
| `ongenerate` | `(result: PosterRenderResult) => void` | — | 海报渲染成功时调用。 |
| `onerror` | `(error: unknown) => void` | — | 渲染或分享操作失败时调用。 |

## 核心 TypeScript API

`src/lib/poster.ts` 中的全部导出都会通过 `src/lib/index.ts` 与 `SharePoster`、`Icon` 一并重新导出。

| 导出 | 类型 | 说明 |
| --- | --- | --- |
| `Icon` | Svelte 组件 | 内联 SVG 图标。Props：`name: 'share' \| 'check' \| 'link' \| 'download' \| 'close' \| 'refresh'`，`size?: number`（默认 `20`）。 |
| `DEFAULT_SHARE_POSTER_LABELS` | `SharePosterLabels` | 默认英文界面文案与海报说明文字。 |
| `ZH_CN_SHARE_POSTER_LABELS` | `SharePosterLabels` | 简体中文界面文案与海报说明文字。 |
| `renderSharePoster(input, options?)` | `Promise<PosterRenderResult>` | 将海报渲染为 PNG data URL，返回 `dataUrl`、`width`、`height` 和 `layout`。支持中止信号以及注入图片/画布/二维码/字体适配器。 |
| `computePosterLayout(measureWidth, input, options?)` | `PosterLayout` | 计算海报尺寸、文本换行、截断与页脚几何信息。 |
| `computeCoverCrop(imgWidth, imgHeight, targetWidth, targetHeight)` | `{ sx, sy, sWidth, sHeight }` | 计算居中的封面裁剪区域。 |
| `loadPosterImage(src, options?)` | `Promise<PosterImageLike \| null>` | 加载图片，支持超时、中止以及可选的 `imageProxy` 重试。 |
| `resolveImageSource(src?, selector?, root?)` | `string \| null` | 优先从 DOM 选择器解析图片地址（`currentSrc`/`src`），否则回退到 `src`。 |
| `resolveThemeAccentColor(fallback?, cssVar?)` | `string` | 读取 `:root` 上的 CSS 自定义属性（默认 `--primary`）。 |
| `wrapTextLines(measureWidth, text, maxWidth)` | `string[]` | 按单词边界换行，保留换行符，并按字素拆分超长词。 |
| `truncateText(measureWidth, text, maxWidth, ellipsis?)` | `string` | 截断文本以适配 `maxWidth`，并附加省略号。 |
| `formatPosterDate(pubDate?, dateUTC?)` | `string` | 将日期格式化为 `YYYY.MM.DD`，缺失或无效时返回 `''`。 |
| `sanitizePosterFilename(title?, fallback?)` | `string` | 生成安全的 `poster-<slug>.png` 文件名。 |
| `svgMarkupToDataUrl(svgMarkup, color?, size?)` | `string` | 将 SVG 标记编码为 data URL，可选替换 `currentColor`、补全 `xmlns` 并设置尺寸。 |
| `drawRoundedRect(ctx, x, y, width, height, radius)` | `void` | 在 Canvas 上下文中添加圆角矩形路径。 |
| `SharePosterInput` | 类型 | `SharePoster` 与 `renderSharePoster` 接收的输入字段。 |
| `SharePosterLabels` | 类型 | 文案预设的结构。 |
| `SharePosterRenderOptions` | 类型 | 渲染选项：`scale`、`width`、`padding`、颜色、`dateUTC`、简介限制、选择器、`imageTimeoutMs`、`imageProxy`、`renderQrCode`、`loadImage`、`createCanvas`、`fonts`、`fontFamily`、`signal`。 |
| `PosterRenderResult` | 类型 | `{ dataUrl, width, height, layout }`。 |
| `PosterLayout` | 类型 | 计算得到的海报几何信息与换行后的文本行。 |
| `PosterImageLike`、`PosterCanvasLike`、`PosterContextLike` | 类型 | 用于注入图片、画布与 2D 上下文的最小结构化接口。 |

## 测试

```bash
npm test
```

运行 `src/lib/poster.test.ts` 中的 13 个 `node:test` 测试，覆盖文本换行与截断、日期格式化、封面裁剪、文件名清理、SVG data URL、图片/主题辅助函数、布局计算、二维码/媒体渲染、取消操作，以及图片代理重试与超时行为。

## 参与贡献

工作流（Issue → Branch → PR → CI → Merge）与本地验证命令请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)。版本变更历史见 [CHANGELOG.md](CHANGELOG.md)。

## 来源说明

本项目提取自 [Darcy-1024/dcelysion-blog](https://github.com/Darcy-1024/dcelysion-blog)，基于 [MIT License](LICENSE) 发布。
