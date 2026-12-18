<script lang="ts">
  import Icon from './Icon.svelte';
  import {
    DEFAULT_SHARE_POSTER_LABELS, renderSharePoster, sanitizePosterFilename,
    type SharePosterInput, type SharePosterLabels, type SharePosterRenderOptions,
    type PosterRenderResult,
  } from './poster';

  type Props = SharePosterInput & {
    coverImageSelector?: string | null;
    avatarSelector?: string | null;
    accentColor?: string;
    dateUTC?: boolean;
    open?: boolean;
    autoOpen?: boolean;
    hideTrigger?: boolean;
    theme?: 'light' | 'dark' | 'auto';
    labels?: Partial<SharePosterLabels>;
    imageProxy?: SharePosterRenderOptions['imageProxy'];
    onclose?: () => void;
    ongenerate?: (result: PosterRenderResult) => void;
    onerror?: (error: unknown) => void;
  };

  let {
    url, siteTitle, title, description, author, pubDate, coverImage, coverImageSelector,
    avatar, avatarSelector, siteLogo, accentColor, dateUTC, compact, open = $bindable(false),
    autoOpen = false, hideTrigger = false, theme = 'auto', labels, imageProxy,
    onclose, ongenerate, onerror,
  }: Props = $props();

  const headingId = $props.id();
  let words = $derived({ ...DEFAULT_SHARE_POSTER_LABELS, ...labels });
  let posterImage = $state('');
  let loading = $state(false);
  let failed = $state(false);
  let copied = $state(false);
  let actionError = $state(false);
  let retry = $state(0);
  let urlInput = $state<HTMLInputElement>();
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let canShare = $state(false);

  $effect(() => {
    if (autoOpen) open = true;
    canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  });

  $effect(() => {
    const input = { url, siteTitle, title, description, author, pubDate, coverImage, avatar, siteLogo, compact };
    const options = {
      coverSelector: coverImageSelector, avatarSelector, accentColor, dateUTC, imageProxy,
      authorHeading: words.authorHeading, scanCaption: words.scanCaption,
    };
    void retry;
    posterImage = '';
    failed = false;
    copied = false;
    actionError = false;
    clearTimeout(copyTimer);
    if (!open) {
      loading = false;
      return;
    }
    const controller = new AbortController();
    loading = true;
    void renderSharePoster(input, { ...options, signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      posterImage = result.dataUrl;
      loading = false;
      ongenerate?.(result);
    }, error => {
      if (controller.signal.aborted) return;
      loading = false;
      failed = true;
      onerror?.(error);
    });
    return () => {
      controller.abort();
      clearTimeout(copyTimer);
    };
  });

  function close() {
    open = false;
    onclose?.();
  }

  function portal(node: HTMLElement) {
    const opener = document.activeElement;
    document.body.appendChild(node);
    const dialog = node.querySelector<HTMLElement>('[role="dialog"]')!;
    const focusable = () => [...dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]',
    )].filter(element => element.getClientRects().length > 0);
    const focusFirst = () => (focusable()[0] ?? dialog).focus();
    const isTop = () => [...document.querySelectorAll('[data-share-poster-portal]')].at(-1) === node;
    const handleKey = (event: KeyboardEvent) => {
      if (!isTop()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'Tab') {
        const elements = focusable();
        const first = elements[0];
        const last = elements.at(-1);
        if (!first || !last) {
          event.preventDefault();
          dialog.focus();
        } else if (event.shiftKey && (document.activeElement === first || !elements.includes(document.activeElement as HTMLElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !elements.includes(document.activeElement as HTMLElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    const handleFocus = (event: FocusEvent) => {
      if (isTop() && !dialog.contains(event.target as Node)) focusFirst();
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('focusin', handleFocus);
    focusFirst();
    return {
      destroy() {
        document.removeEventListener('keydown', handleKey);
        document.removeEventListener('focusin', handleFocus);
        node.remove();
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      },
    };
  }

  async function copyLink() {
    const copiedUrl = url;
    actionError = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(copiedUrl);
      } else {
        urlInput?.focus();
        urlInput?.select();
        if (!document.execCommand('copy')) throw new Error('Clipboard unavailable.');
      }
      if (!open || url !== copiedUrl) return;
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copied = false; }, 2000);
    } catch (error) {
      if (!open || url !== copiedUrl) return;
      actionError = true;
      onerror?.(error);
    }
  }

  async function nativeShare() {
    actionError = false;
    try {
      await navigator.share({ url, title, text: description });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (open) {
        actionError = true;
        onerror?.(error);
      }
    }
  }

  function download() {
    if (!posterImage) return;
    const link = document.createElement('a');
    link.href = posterImage;
    link.download = sanitizePosterFilename(title, siteTitle);
    link.click();
  }
</script>

{#if !hideTrigger}
  <button type="button" class="trigger" style:--poster-accent={accentColor} onclick={() => open = true}>
    <Icon name="share" /> {words.share}
  </button>
{/if}

{#if open}
  <div class="portal" data-share-poster-portal use:portal data-theme={theme} style:--poster-accent={accentColor}>
    <button type="button" class="backdrop" tabindex="-1" aria-label={words.close} onclick={close}></button>
    <div role="dialog" aria-modal="true" aria-labelledby={headingId} tabindex="-1" class="dialog">
      <header>
        <h2 id={headingId}>{words.modalTitle}</h2>
        <button type="button" class="icon-button" aria-label={words.close} onclick={close}><Icon name="close" /></button>
      </header>
      <div class="preview" aria-busy={loading}>
        {#if loading}
          <div class="message" role="status"><span class="spinner"></span>{words.loading}</div>
        {:else if failed}
          <div class="message" role="alert">
            {words.error}
            <button type="button" onclick={() => retry++}><Icon name="refresh" /> {words.retry}</button>
          </div>
        {:else if posterImage}
          <img src={posterImage} alt={words.posterAlt} />
        {/if}
      </div>
      <div class="controls">
        <label>
          <span>{words.link}</span>
          <input bind:this={urlInput} value={url} readonly onfocus={(event) => event.currentTarget.select()} />
        </label>
        <div class="actions">
          {#if canShare}<button type="button" onclick={nativeShare}><Icon name="share" /> {words.nativeShare}</button>{/if}
          <button type="button" onclick={copyLink}><Icon name={copied ? 'check' : 'link'} /> <span aria-live="polite">{copied ? words.copied : words.copyLink}</span></button>
          <button type="button" class="primary" disabled={!posterImage || loading} onclick={download}><Icon name="download" /> {words.download}</button>
        </div>
        {#if actionError}<p class="error" role="alert">{words.actionError}</p>{/if}
      </div>
    </div>
  </div>
{/if}

<style>
  button { font: inherit; cursor: pointer; }
  .trigger, .actions button, .message button {
    display: inline-flex; justify-content: center; align-items: center; gap: .5rem;
    border: 1px solid var(--poster-border, #d8e0e1); border-radius: .65rem;
    background: var(--poster-surface, #fff); color: var(--poster-text, #203039);
    padding: .7rem .95rem; font-weight: 600;
  }
  .trigger, .actions .primary { background: var(--poster-accent, #36736c); color: white; border-color: transparent; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--poster-accent, #36736c); outline-offset: 3px; }
  .portal {
    position: fixed; inset: 0; z-index: var(--poster-z-index, 1000);
    display: grid; place-items: center; padding: 1rem; box-sizing: border-box;
    font-family: system-ui, sans-serif;
    --poster-surface: #fff; --poster-text: #203039; --poster-border: #d8e0e1; --poster-muted: #64747b; --poster-preview: #edf2f2;
  }
  .portal[data-theme="dark"] {
    --poster-surface: #202a30; --poster-text: #eef4f4; --poster-border: #46545a; --poster-muted: #b4c1c5; --poster-preview: #121b20;
  }
  @media (prefers-color-scheme: dark) {
    .portal[data-theme="auto"] {
      --poster-surface: #202a30; --poster-text: #eef4f4; --poster-border: #46545a; --poster-muted: #b4c1c5; --poster-preview: #121b20;
    }
  }
  .backdrop { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: rgb(14 24 30 / .65); }
  .dialog {
    position: relative; width: min(100%, 520px); max-height: calc(100vh - 2rem); max-height: calc(100dvh - 2rem);
    display: flex; flex-direction: column; overflow: auto; border-radius: 1rem;
    background: var(--poster-surface); color: var(--poster-text); box-shadow: 0 20px 70px #0004;
  }
  header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; gap: 1rem; }
  h2 { font-size: 1.1rem; margin: 0; }
  .icon-button { background: transparent; color: inherit; border: 0; display: grid; place-items: center; padding: .4rem; border-radius: .5rem; }
  .preview { background: var(--poster-preview); min-height: 8rem; padding: 1rem; display: grid; place-items: center; }
  .preview img { display: block; max-width: 100%; max-height: 52vh; object-fit: contain; border-radius: .25rem; box-shadow: 0 4px 18px #0002; }
  .message { display: grid; justify-items: center; gap: 1rem; padding: 2rem 0; text-align: center; color: var(--poster-muted); }
  .spinner { width: 1.75rem; height: 1.75rem; border: 3px solid var(--poster-border); border-top-color: var(--poster-accent, #36736c); border-radius: 50%; animation: spin .8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2s; } }
  .controls { padding: 1rem 1.25rem 1.25rem; }
  label { display: grid; gap: .4rem; font-size: .85rem; color: var(--poster-muted); }
  input { box-sizing: border-box; width: 100%; border-radius: .5rem; padding: .65rem; border: 1px solid var(--poster-border); background: var(--poster-preview); color: var(--poster-text); font: inherit; }
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .8rem; }
  .actions button { flex: 1 1 auto; font-size: .85rem; white-space: nowrap; }
  .error { margin: .6rem 0 0; font-size: .85rem; color: var(--poster-muted); }
</style>

