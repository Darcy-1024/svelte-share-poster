<script lang="ts">
  import { SharePoster, Icon, renderSharePoster, svgMarkupToDataUrl, DEFAULT_SHARE_POSTER_LABELS, ZH_CN_SHARE_POSTER_LABELS, type PosterRenderResult } from './lib';

  const cover = svgMarkupToDataUrl('<svg viewBox="0 0 900 500" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c3ded9"/><stop offset="1" stop-color="#f3dfba"/></linearGradient></defs><rect width="900" height="500" fill="url(#sky)"/><circle cx="685" cy="170" r="84" fill="#fff1c8"/><path d="M0 363 205 144 390 340 560 202 900 390V500H0Z" fill="#799f99"/><path d="M0 414 230 278 420 408 655 274 900 408V500H0Z" fill="#4e817c"/><path d="M0 435Q210 380 420 443T900 419V500H0Z" fill="#285a57"/><path d="M0 474Q250 450 440 471T900 454" fill="none" stroke="#a1c2ac" stroke-width="3"/></svg>');
  const avatar = svgMarkupToDataUrl('<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="120" fill="#e9c9a9"/><circle cx="60" cy="45" r="24" fill="#a55f42"/><path d="M12 120a48 48 0 0 1 96 0" fill="#3d716d"/><circle cx="60" cy="48" r="17" fill="#f3d9ba"/><path d="M41 43q15-30 38 0" fill="#604038"/></svg>');
  const logo = svgMarkupToDataUrl('<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="12" fill="#e7eece"/><path d="M11 48 29 17 39 33 45 23 55 48Z" fill="#36736c"/><circle cx="45" cy="14" r="5" fill="#d39b49"/></svg>');
  let title = $state('A quiet morning in the mountains');
  let description = $state('Taking the scenic route, slowing down, and finding the small moments worth remembering. A little inspiration for your next escape.');
  let author = $state('Alex Rivers');
  let siteTitle = $state('Notes from the trail');
  let url = $state('https://example.com/mountain-morning');
  let accentColor = $state('#36736c');
  let showCover = $state(true);
  let showAvatar = $state(true);
  let showLogo = $state(true);
  let compact = $state(false);
  let dark = $state(false);
  let chinese = $state(false);
  let modalOpen = $state(false);
  let labels = $derived(chinese ? ZH_CN_SHARE_POSTER_LABELS : DEFAULT_SHARE_POSTER_LABELS);
  let input = $derived({ title, description, author, siteTitle, url, compact, pubDate: '2026-12-18',
    coverImage: showCover ? cover : null, avatar: showAvatar ? avatar : null, siteLogo: showLogo ? logo : null });
  let preview = $state<PosterRenderResult | null>(null);
  let error = $state(false);
  let loading = $state(true);
  $effect(() => {
    const snapshot = input;
    const options = { accentColor, authorHeading: labels.authorHeading, scanCaption: labels.scanCaption };
    const controller = new AbortController();
    loading = true;
    error = false;
    preview = null;
    void renderSharePoster(snapshot, { ...options, signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      preview = result;
      loading = false;
    }, () => {
      if (controller.signal.aborted) return;
      error = true;
      loading = false;
    });
    return () => controller.abort();
  });
</script>

<div class="page" class:dark style:--accent={accentColor}>
  <header class="top">
    <div class="brand"><img src={logo} alt="" /><span>svelte-share-poster</span></div>
    <label class="theme-control"><input type="checkbox" bind:checked={dark} /> Dark theme</label>
  </header>
  <main>
    <div class="intro">
      <h1>Create a share poster</h1>
      <p>Customize the content and appearance, then share a link or download a PNG.</p>
    </div>
    <div class="workspace">
      <section class="editor" aria-labelledby="edit-heading">
        <h2 id="edit-heading">Poster content</h2>
        <label>Title<input bind:value={title} /></label>
        <label>Description<textarea bind:value={description} rows="4"></textarea></label>
        <div class="pair">
          <label>Author<input bind:value={author} /></label>
          <label>Site title<input bind:value={siteTitle} /></label>
        </div>
        <label>URL<input type="url" bind:value={url} /></label>
        <div class="color-row">
          <label for="accent">Accent color</label>
          <div class="color-value"><input id="accent" type="color" bind:value={accentColor} /><span>{accentColor}</span></div>
        </div>
        <fieldset>
          <legend>Appearance</legend>
          <div class="toggles">
            <label><input type="checkbox" bind:checked={showCover} /> Cover</label>
            <label><input type="checkbox" bind:checked={showAvatar} /> Avatar</label>
            <label><input type="checkbox" bind:checked={showLogo} /> Logo</label>
            <label><input type="checkbox" bind:checked={compact} /> Compact mode</label>
            <label><input type="checkbox" bind:checked={chinese} /> 中文 labels</label>
          </div>
        </fieldset>
        <button class="open" type="button" onclick={() => modalOpen = true}><Icon name="share" /> Open Share Modal</button>
        <SharePoster {...input} {accentColor} {labels} theme={dark ? 'dark' : 'light'} bind:open={modalOpen} hideTrigger />
      </section>
      <section class="preview-panel" aria-labelledby="preview-heading">
        <div class="preview-heading"><h2 id="preview-heading">Live preview</h2>{#if preview}<span>{preview.width} × {preview.height} px</span>{/if}</div>
        <div class="canvas" aria-busy={loading}>
          {#if loading}<p role="status">{labels.loading}</p>
          {:else if error}<p role="alert">{labels.error}</p>
          {:else if preview}<img src={preview.dataUrl} alt={labels.posterAlt} />{/if}
        </div>
      </section>
    </div>
  </main>
</div>

<style>
  :global(*) { box-sizing: border-box; }
  :global(body) { margin: 0; font-family: system-ui, -apple-system, sans-serif; }
  .page { --surface: #fff; --background: #f3f5f2; --text: #1c302f; --muted: #60716e; --border: #dce4df; --preview: #e6ece7;
    min-height: 100vh; color: var(--text); background: var(--background); }
  .dark { --surface: #202c2b; --background: #121d1c; --text: #edf3ee; --muted: #a9bbb3; --border: #43554f; --preview: #172522; color-scheme: dark; }
  .top { min-height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0 5%; border-bottom: 1px solid var(--border); background: var(--surface); }
  .brand { display: flex; align-items: center; gap: .65rem; font-weight: 700; letter-spacing: -.035em; }
  .brand img { width: 34px; height: 34px; }
  main { max-width: 1200px; margin: auto; padding: 3rem 1.5rem; }
  .intro { margin-bottom: 2rem; }
  h1 { font-size: clamp(2rem, 4vw, 3rem); letter-spacing: -.055em; line-height: 1.1; margin: 0 0 .7rem; }
  p { color: var(--muted); margin: 0; line-height: 1.6; }
  .workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 1.5rem; align-items: start; }
  section { border: 1px solid var(--border); border-radius: 1rem; background: var(--surface); overflow: hidden; }
  .editor { display: grid; gap: 1.05rem; padding: 1.5rem; }
  h2 { margin: 0; font-size: 1.15rem; letter-spacing: -.025em; }
  label { display: grid; gap: .4rem; font-size: .875rem; font-weight: 600; min-width: 0; }
  input, textarea { width: 100%; font: inherit; font-weight: 400; color: var(--text); border: 1px solid var(--border); border-radius: .5rem; padding: .7rem; background: var(--background); min-width: 0; }
  textarea { resize: vertical; }
  input:focus-visible, textarea:focus-visible, button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .pair { display: grid; gap: .75rem; grid-template-columns: 1fr 1fr; }
  .color-row { display: flex; align-items: center; justify-content: space-between; }
  .color-value { display: flex; align-items: center; gap: .65rem; font-size: .85rem; color: var(--muted); }
  input[type="color"] { width: 42px; height: 34px; padding: 3px; cursor: pointer; }
  fieldset { border: 0; border-top: 1px solid var(--border); padding: .8rem 0 0; margin: 0; min-width: 0; }
  legend { padding-right: .5rem; font-weight: 600; font-size: .875rem; }
  .toggles { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
  .toggles label, .theme-control { display: flex; align-items: center; gap: .5rem; font-weight: 500; }
  input[type="checkbox"] { width: 1rem; height: 1rem; accent-color: var(--accent); }
  .open { display: inline-flex; align-items: center; justify-content: center; gap: .6rem; border: 0; border-radius: .6rem; font: inherit; font-weight: 650; padding: .9rem; background: var(--accent); color: white; cursor: pointer; }
  .preview-heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: 1.25rem 1.5rem; }
  .preview-heading span { color: var(--muted); font-size: .8rem; font-variant-numeric: tabular-nums; }
  .canvas { display: grid; place-items: center; min-height: 450px; padding: 2rem; background: var(--preview); }
  .canvas img { width: 100%; max-width: 425px; height: auto; border-radius: .3rem; box-shadow: 0 12px 35px #12292226; }
  @media (max-width: 780px) { main { padding: 2rem 1rem; } .workspace { grid-template-columns: 1fr; } .canvas { min-height: 300px; padding: 1.25rem; } }
  @media (max-width: 400px) { .pair { grid-template-columns: 1fr; } .top { padding: .7rem 1rem; flex-wrap: wrap; } .editor { padding: 1rem; } }
</style>
