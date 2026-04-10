<script lang="ts">
  import type { PageContent, Verse, Surah } from '$lib/types';
  import PageContentView from './PageContent.svelte';

  interface Props {
    page: PageContent;
    translationVerses: Verse[];
    surahList: Surah[];
    pageWidth: number;
    pageHeight: number | null;
    isMobile?: boolean;
    showReadFull?: boolean;
    onReadFull?: () => void;
  }

  let { page, translationVerses, surahList, pageWidth, pageHeight, isMobile = false, showReadFull = false, onReadFull }: Props = $props();
  const boxHeight = $derived(pageHeight ? `${pageHeight}px` : '100%');

  const surahData = $derived(
    surahList.find((s) => s.surah_num === page.surah)
  );

  const surahTitle = $derived(
    surahData 
      ? `${surahData.surah_num}. ${surahData.name_en}: ${surahData.name_english} - ${surahData.name_ar}`
      : `Surah ${page.surah}`
  );
  const boxPadding = $derived(isMobile ? 5 : 10);
  const innerPadding = $derived(isMobile ? 6 : 16);
  const innerMargin = $derived(isMobile ? 2 : 8);
</script>

<div class="page-box" class:mobile={isMobile} style="width: {isMobile ? '100%' : pageWidth + 'px'}; height: {boxHeight}; padding: {boxPadding}px;">
  <div class="page-border" class:mobile={isMobile}>
    <div class="inner-border" style="margin: {innerMargin}px; padding: {innerPadding}px;">
      <div class="page-header">
        <span class="header-ornament">❁</span>
        <span class="page-title">{surahTitle}</span>
        <span class="header-ornament">❁</span>
      </div>
      <PageContentView verses={page.verses} {translationVerses} {showReadFull} {onReadFull} />
    </div>
  </div>
</div>

<style>
  .page-box {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
    flex-shrink: 0;
  }

  .page-border {
    width: 100%;
    height: 100%;
    border: 3px solid #b8860b;
    border-radius: 8px;
    position: relative;
    background: #fffef8;
    box-shadow:
      inset 0 0 0 1px #d4af37,
      inset 0 0 0 4px #fffef8,
      inset 0 0 0 5px #b8860b,
      0 2px 8px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    box-sizing: border-box;
  }

  .page-border::before,
  .page-border::after {
    content: '✦';
    position: absolute;
    color: #b8860b;
    font-size: 14px;
    z-index: 1;
  }

  .page-border::before {
    top: 4px;
    left: 6px;
  }

  .page-border::after {
    top: 4px;
    right: 6px;
  }

  .inner-border {
    height: 100%;
    border: 1px solid #d4af37;
    border-radius: 4px;
    margin: 0;
    padding: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
  }

  .page-box:not(.mobile) .inner-border {
    margin: 8px;
    padding: 16px;
  }


  .page-border::before,
  .page-border::after {
    content: '✦';
    position: absolute;
    color: #b8860b;
    font-size: 14px;
    z-index: 1;
  }

  .page-border::before {
    top: 4px;
    left: 6px;
  }

  .page-border::after {
    top: 4px;
    right: 6px;
  }

  .inner-border {
    height: 100%;
    border: 1px solid #d4af37;
    border-radius: 4px;
    margin: 8px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .page-header {
    text-align: center;
    padding: 8px 0 16px;
    border-bottom: 1px solid #d4af37;
    margin-bottom: 12px;
  }

  .header-ornament {
    color: #b8860b;
    font-size: 18px;
    margin: 0 12px;
  }

  .page-title {
    font-family: 'Amiri', serif;
    font-size: 20px;
    color: #8b6914;
  }

  :global(.dark) .page-border {
    background: #1e1e1e;
    border-color: #8b6914;
    box-shadow:
      inset 0 0 0 1px #6b5310,
      inset 0 0 0 4px #1e1e1e,
      inset 0 0 0 5px #8b6914,
      0 2px 8px rgba(0, 0, 0, 0.4);
  }

  :global(.dark) .page-border::before,
  :global(.dark) .page-border::after {
    color: #8b6914;
  }

  :global(.dark) .inner-border {
    border-color: #6b5310;
  }

  :global(.dark) .header-ornament {
    color: #8b6914;
  }

  :global(.dark) .page-title {
    color: #d4af37;
  }
</style>
