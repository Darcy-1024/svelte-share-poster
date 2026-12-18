<script lang="ts">
  let { name, size = 20 }: {
    name: 'share' | 'check' | 'link' | 'download' | 'close' | 'refresh';
    size?: number;
  } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'share'}
    <path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  {:else if name === 'check'}
    <path d="m5 12 4 4L19 6" />
  {:else if name === 'link'}
    <path d="m10 13 4-4m-6 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0)" />
  {:else if name === 'download'}
    <path d="M12 3v13m-5-5 5 5 5-5M4 18v3h16v-3" />
  {:else if name === 'close'}
    <path d="m6 6 12 12M18 6 6 18" />
  {:else}
    <path d="M20 11a8 8 0 1 0-2 6m2-13v7h-7" />
  {/if}
</svg>
