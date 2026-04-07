<script lang="ts">
  import { onMount } from 'svelte';
  import { arabicAyahs, englishAyahs } from '$lib/dataStore';
  import { preferences } from '$lib/preferencesStore';
  import { parseCSV } from '$lib/csvParser';
  import { calculatePages } from '$lib/pageCalculator';
  import type { PageContent, Ayah } from '$lib/types';
  import PageDisplay from './components/PageDisplay.svelte';
  import Settings from './components/Settings.svelte';

  let arabicData = $state<Ayah[]>([]);
  let englishData = $state<Ayah[]>([]);
  let pages = $state<PageContent[]>([]);
  let currentPage = $state(0);
  let isWideScreen = $state(false);
  let containerHeight = $state(600);
  let containerWidth = $state(800);
  let prefs = $state($preferences);
  let container: HTMLElement;

  let isFlipping = $state(false);
  let flipDirection = $state<'left' | 'right'>('right');
  let swipeStartX = 0;

  $effect(() => {
    prefs = $preferences;
  });

  $effect(() => {
    if (arabicData.length > 0) {
      recalculatePages();
    }
  });

  function recalculatePages() {
    const padding = 40;
    pages = calculatePages(
      { arabic: arabicData, english: englishData },
      {
        containerHeight,
        containerWidth: isWideScreen ? containerWidth / 2 - 20 : containerWidth - 40,
        arabicTextSize: prefs.arabicTextSize,
        translationTextSize: prefs.translationTextSize,
        showTranslation: prefs.showTranslation,
        showOnlyTranslation: prefs.showOnlyTranslation,
        padding,
        lineHeightMultiplier: 1.5,
      }
    );
    if (currentPage >= pages.length) {
      currentPage = Math.max(0, pages.length - 1);
    }
  }

  async function loadCSVs() {
    try {
      const [arabicRes, englishRes] = await Promise.all([
        fetch('/sample/arabic.csv'),
        fetch('/sample/english.csv'),
      ]);
      const arabicText = await arabicRes.text();
      const englishText = await englishRes.text();
      arabicData = parseCSV(arabicText);
      englishData = parseCSV(englishText);
      arabicAyahs.set(arabicData);
      englishAyahs.set(englishData);
    } catch (e) {
      console.error('Failed to load CSV files:', e);
    }
  }

  function flipPage(direction: 'left' | 'right') {
    if (isFlipping || pages.length === 0) return;

    if (direction === 'left' && currentPage < pages.length - 1) {
      flipDirection = 'left';
      isFlipping = true;
      setTimeout(() => {
        currentPage++;
        setTimeout(() => {
          isFlipping = false;
        }, 50);
      }, 200);
    } else if (direction === 'right' && currentPage > 0) {
      flipDirection = 'right';
      isFlipping = true;
      setTimeout(() => {
        currentPage--;
        setTimeout(() => {
          isFlipping = false;
        }, 50);
      }, 200);
    }
  }

  function handleTouchStart(e: TouchEvent) {
    swipeStartX = e.touches[0].clientX;
  }

  function handleTouchEnd(e: TouchEvent) {
    const diff = swipeStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      flipPage(diff > 0 ? 'left' : 'right');
    }
  }

  function handleMouseDown(e: MouseEvent) {
    swipeStartX = e.clientX;
  }

  function handleMouseUp(e: MouseEvent) {
    const diff = swipeStartX - e.clientX;
    if (Math.abs(diff) > 50) {
      flipPage(diff > 0 ? 'left' : 'right');
    }
  }

  onMount(() => {
    loadCSVs();

    const checkSize = () => {
      isWideScreen = window.innerWidth >= 1200;
      if (container) {
        const rect = container.getBoundingClientRect();
        containerHeight = rect.height;
        containerWidth = rect.width;
      }
    };

    checkSize();
    window.addEventListener('resize', checkSize);

    return () => {
      window.removeEventListener('resize', checkSize);
    };
  });

  function getVisiblePages(): { page: PageContent; index: number; side: 'left' | 'right' }[] {
    if (pages.length === 0) return [];
    if (!isWideScreen) {
      return [{ page: pages[currentPage], index: currentPage, side: 'right' as const }];
    }
    const result = [];
    if (currentPage < pages.length) {
      result.push({ page: pages[currentPage], index: currentPage, side: 'left' as const });
    }
    if (currentPage + 1 < pages.length) {
      result.push({ page: pages[currentPage + 1], index: currentPage + 1, side: 'right' as const });
    }
    return result;
  }
</script>

<div class="app" class:dark={prefs.darkMode}>
  <div class="header">
    <h1>القرآن الكريم</h1>
    <Settings />
  </div>

  <div
    class="book-container"
    role="group"
    aria-label="Quran pages"
    bind:this={container}
    ontouchstart={handleTouchStart}
    ontouchend={handleTouchEnd}
    onmousedown={handleMouseDown}
    onmouseup={handleMouseUp}
  >
    <button
      class="nav-btn prev-btn"
      disabled={currentPage <= 0 || isFlipping}
      onclick={() => flipPage('right')}
    >
      ‹
    </button>

    <div class="pages-wrapper" class:wide={isWideScreen}>
      {#each getVisiblePages() as item (item.index)}
        <div
          class="page-slot"
          class:flip-left={isFlipping && flipDirection === 'left'}
          class:flip-right={isFlipping && flipDirection === 'right'}
        >
          <PageDisplay
            page={item.page}
            englishAyahs={englishData}
            pageNumber={item.index + 1}
            totalPages={pages.length}
          />
        </div>
      {/each}
    </div>

    <button
      class="nav-btn next-btn"
      disabled={currentPage >= pages.length - (isWideScreen ? 2 : 1) || isFlipping}
      onclick={() => flipPage('left')}
    >
      ›
    </button>
  </div>

  <div class="page-indicator">
    {#if pages.length > 0}
      {#if isWideScreen && currentPage + 1 < pages.length}
        Pages {currentPage + 1}-{currentPage + 2} of {pages.length}
      {:else}
        Page {currentPage + 1} of {pages.length}
      {/if}
    {/if}
  </div>
</div>

<style>
  :global(:root) {
    --bg-color: #f5f0e8;
    --text-color: #1a1a1a;
    --header-bg: #fffef8;
    --border-color: #d4af37;
  }

  :global(.dark) {
    --bg-color: #1a1a1a;
    --text-color: #f0f0f0;
    --header-bg: #2d2d2d;
    --border-color: #6b5310;
  }

  .app {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--bg-color);
    color: var(--text-color);
    transition: background 0.3s, color 0.3s;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    background: var(--header-bg);
    border-bottom: 2px solid var(--border-color);
  }

  .header h1 {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 28px;
    color: #8b6914;
  }

  .book-container {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    overflow: hidden;
    position: relative;
  }

  .pages-wrapper {
    flex: 1;
    max-width: 700px;
    height: 100%;
    position: relative;
  }

  .pages-wrapper.wide {
    max-width: 100%;
    display: flex;
    gap: 20px;
  }

  .page-slot {
    height: 100%;
    transition: transform 0.3s ease, opacity 0.3s ease;
  }

  .page-slot.flip-left {
    animation: flipLeft 0.3s ease;
  }

  .page-slot.flip-right {
    animation: flipRight 0.3s ease;
  }

  @keyframes flipLeft {
    0% {
      transform: perspective(1200px) rotateY(0);
      opacity: 1;
    }
    50% {
      transform: perspective(1200px) rotateY(-15deg);
      opacity: 0.7;
    }
    100% {
      transform: perspective(1200px) rotateY(0);
      opacity: 1;
    }
  }

  @keyframes flipRight {
    0% {
      transform: perspective(1200px) rotateY(0);
      opacity: 1;
    }
    50% {
      transform: perspective(1200px) rotateY(15deg);
      opacity: 0.7;
    }
    100% {
      transform: perspective(1200px) rotateY(0);
      opacity: 1;
    }
  }

  .nav-btn {
    background: none;
    border: 2px solid #b8860b;
    color: #b8860b;
    font-size: 32px;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    flex-shrink: 0;
    z-index: 10;
  }

  .nav-btn:hover:not(:disabled) {
    background: #b8860b;
    color: #fff;
  }

  .nav-btn:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  .page-indicator {
    text-align: center;
    padding: 8px;
    font-size: 13px;
    color: #888;
    font-family: 'Georgia', serif;
  }

  :global(.dark) .nav-btn {
    border-color: #8b6914;
    color: #8b6914;
  }

  :global(.dark) .nav-btn:hover:not(:disabled) {
    background: #8b6914;
    color: #1a1a1a;
  }

  :global(.dark) .page-indicator {
    color: #888;
  }
</style>
