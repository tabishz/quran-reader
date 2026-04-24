<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { preferences } from '$lib/preferencesStore';
  import { arabicVerses, translationVerses, surahNames, translationInfos } from '$lib/dataStore';
  import { calculatePages } from '$lib/pageCalculator';
  import type { PageContent, Verse, SurahName, TranslationInfo, Preferences, Surah } from '$lib/types';
  import { fetchArabicVerses, fetchTranslationInfos, fetchTranslationVerses, fetchSurahNames, fetchSurahs, fetchArabicVersesForSurah, fetchTranslationVersesForSurah, fetchArabicVersesForSurahRange, fetchTranslationVersesForSurahRange, isPocketBaseAvailable } from '$lib/pocketbase';
  import { parseCSV } from '$lib/csvParser';
  import { appConfig } from '$lib/config';
  import PageDisplay from './components/PageDisplay.svelte';
  import Settings from './components/Settings.svelte';
  import SurahMenu from './components/SurahMenu.svelte';
  import PageSlider from './components/PageSlider.svelte';

  const INITIAL_FETCH_COUNT = 50;
  const FETCH_BATCH_SIZE = 50;

  let arabicData = $state<Verse[]>([]);
  let transData = $state<Verse[]>([]);
  let surahNameData = $state<SurahName[]>([]);
  let transInfoData = $state<TranslationInfo[]>([]);
  let surahList = $state<Surah[]>([]);
  let pages = $state<PageContent[]>([]);
  let currentPage = $state(0);
  let isWideScreen = $state(false);
  let containerHeight = $state(600);
  let containerWidth = $state(800);
  let pageWidth = $state(0);
  let pageHeight = $state(0);
  let container = $state<HTMLElement | null>(null);
  let loading = $state(true);
  let loadingMore = $state(false);
  let loadingError = $state('');

  let isFlipping = $state(false);
  let flipDirection = $state<'left' | 'right'>('right');
  let swipeStartX = 0;
  let wasSwiped = false;
  let dataLoaded = false;

  let darkMode = $state(false);
  let headerVisible = $state(true);
  let currentPrefs = $state<Preferences | null>(null);

  let currentArabicPage = 1;
  let currentTransPage = 1;
  let totalArabicVerses = 0;
  let totalTransVerses = 0;
  let selectedTransCollection = '';

  let menuOpen = $state(false);
  let sliderOpen = $state(false);
  let settingsOpen = $state(false);
  let currentSurah = $state<number | null>(null);
  let fromVerse = $state<number | null>(null);
  let toVerse = $state<number | null>(null);

  function parseUrl() {
    const urlPath = appConfig.useHash 
      ? window.location.hash.slice(1) 
      : window.location.pathname;

    if (!urlPath || urlPath === '/' || urlPath === '') {
      return { surah: null, fromVerse: null, toVerse: null };
    }

    const parts = urlPath.split('/').filter(p => p);
    let partIndex = 0;

    if (appConfig.surahPrefix) {
      if (parts[partIndex] !== appConfig.surahPrefix) {
        return { surah: null, fromVerse: null, toVerse: null };
      }
      partIndex++;
    }

    if (parts.length <= partIndex) {
      return { surah: null, fromVerse: null, toVerse: null };
    }

    const surahNum = parseInt(parts[partIndex], 10);

    if (isNaN(surahNum) || surahNum < 1 || surahNum > 114) {
      return { surah: null, fromVerse: null, toVerse: null };
    }
    partIndex++;

    let from: number | null = null;
    let to: number | null = null;

    if (parts[partIndex]) {
      if (parts[partIndex].includes('-')) {
        const range = parts[partIndex].split('-');
        from = parseInt(range[0], 10);
        to = parseInt(range[1], 10);
      } else {
        from = parseInt(parts[partIndex], 10);
        to = from;
      }
    }

    return { 
      surah: surahNum, 
      fromVerse: (from !== null && !isNaN(from)) ? from : null, 
      toVerse: (to !== null && !isNaN(to)) ? to : null 
    };
  }

  function updateUrl(surah: number | null, from: number | null, to: number | null) {
    let path = '';
    if (surah !== null) {
      if (appConfig.surahPrefix) {
        path += `/${appConfig.surahPrefix}`;
      }
      path += `/${surah}`;
      if (from !== null) {
        path += to === from ? `/${from}` : `/${from}-${to}`;
      }
    } else {
      path = '/';
    }

    const fullPath = appConfig.useHash ? `#${path}` : path;
    const current = appConfig.useHash ? window.location.hash : window.location.pathname;

    if (current !== fullPath) {
      history.pushState(null, '', fullPath);
    }
  }
  function handlePopState() {
    const { surah, fromVerse: from, toVerse: to } = parseUrl();
    if (surah !== null) {
      loadFromUrl(surah, from, to);
    } else {
      backToMain();
    }
  }

  preferences.subscribe(p => {
    currentPrefs = p;
    darkMode = p.darkMode;
    if (dataLoaded) {
      checkSize();
    }
  });

  function toggleMenu() {
    menuOpen = !menuOpen;
  }

  function closeMenu() {
    menuOpen = false;
  }

  function toggleSlider() {
    sliderOpen = !sliderOpen;
  }

  function closeSlider() {
    sliderOpen = false;
  }

  function selectPage(page: number) {
    flipDirection = page > currentPage ? 'left' : 'right';
    isFlipping = true;
    currentPage = page;
    setTimeout(() => { isFlipping = false; }, 300);
  }

  async function loadFromUrl(surahNum: number, from: number | null, to: number | null) {
    fromVerse = from;
    toVerse = to;
    await selectSurah(surahNum, from, to);
  }

  function readFullChapter() {
    if (currentSurah !== null) {
      fromVerse = null;
      toVerse = null;
      updateUrl(currentSurah, null, null);
      selectSurah(currentSurah, null, null);
    }
  }

  async function selectSurah(surahNum: number, from: number | null = null, to: number | null = null) {
    loading = true;
    currentSurah = surahNum;
    fromVerse = from;
    toVerse = to;
    updateUrl(surahNum, from, to);

    try {
      let arabic: Verse[];

      if (from !== null && to !== null) {
        arabic = await fetchArabicVersesForSurahRange(surahNum, from, to);
      } else {
        arabic = await fetchArabicVersesForSurah(surahNum);
      }

      const trans = selectedTransCollection
        ? (from !== null && to !== null
            ? await fetchTranslationVersesForSurahRange(selectedTransCollection, surahNum, from, to)
            : await fetchTranslationVersesForSurah(selectedTransCollection, surahNum))
        : [];

      arabicData = arabic;
      transData = trans;
      currentPage = 0;
      dataLoaded = true;
      loading = false;

      await tick();
      recalculatePages();
    } catch (e) {
      console.error('Error loading surah:', e);
      loading = false;
    }
  }

  async function backToMain() {
    loading = true;
    currentSurah = null;
    fromVerse = null;
    toVerse = null;
    updateUrl(null, null, null);

    try {
      const [arabicResult, transResult] = await Promise.all([
        fetchArabicVerses(1, INITIAL_FETCH_COUNT),
        selectedTransCollection ? fetchTranslationVerses(selectedTransCollection, 1, INITIAL_FETCH_COUNT) : Promise.resolve({ items: [], totalItems: 0 })
      ]);

      arabicData = arabicResult.items;
      transData = transResult.items;
      totalArabicVerses = arabicResult.totalItems;
      totalTransVerses = transResult.totalItems;
      currentArabicPage = 1;
      currentTransPage = 1;
      currentPage = 0;
      dataLoaded = true;
      loading = false;

      await tick();
      recalculatePages();
    } catch (e) {
      console.error('Error loading main content:', e);
      loading = false;
    }
  }

  function recalculatePages() {
    if (arabicData.length === 0 || !currentPrefs || containerHeight <= 0 || containerWidth <= 0) return;

    const MIN_RATIO = 0.5;  // 1:2
    const MAX_RATIO = 0.75; // 3:4
    const MOBILE_BREAKPOINT = 600;
    const isMobile = containerWidth < MOBILE_BREAKPOINT;

    const headerOverhead = headerVisible ? 65 : 0;
    const availableHeight = Math.max(200, containerHeight - headerOverhead);
    const availableWidth = isMobile ? containerWidth : containerWidth - 20;

    let calculatedWidth: number;
    let calculatedHeight: number;
    const targetRatio = MAX_RATIO;

    if (!isWideScreen || isMobile) {
      calculatedHeight = availableHeight;
      calculatedWidth = calculatedHeight * targetRatio;

      if (calculatedWidth > availableWidth) {
        calculatedWidth = availableWidth;
        calculatedHeight = calculatedWidth / targetRatio;
      }
    } else {
      const twoPageWidth = availableWidth / 2 - 10;
      const twoPageHeight = availableHeight;
      const twoPageRatio = twoPageWidth / twoPageHeight;

      if (twoPageRatio >= MIN_RATIO) {
        calculatedWidth = twoPageWidth;
        calculatedHeight = twoPageHeight;
      } else {
        calculatedHeight = availableHeight;
        calculatedWidth = calculatedHeight * targetRatio;
        if (calculatedWidth > availableWidth) {
          calculatedWidth = availableWidth;
          calculatedHeight = calculatedWidth / targetRatio;
        }
        isWideScreen = false;
      }
    }

    pageWidth = Math.floor(calculatedWidth);
    pageHeight = Math.floor(calculatedHeight);

    const pagePadding = isMobile ? 8 : 16;
    const pageHeaderHeight = isMobile ? 55 : 70;

    pages = calculatePages(
      { arabic: arabicData, translation: transData },
      {
        containerHeight: pageHeight,
        containerWidth: pageWidth,
        arabicTextSize: currentPrefs.arabicTextSize,
        translationTextSize: currentPrefs.translationTextSize,
        showTranslation: currentPrefs.showTranslation,
        showOnlyTranslation: currentPrefs.showOnlyTranslation,
        padding: pagePadding,
        lineHeightMultiplier: 1.5,
        pageHeaderHeight,
      }
    );

    if (currentPage >= pages.length) {
      currentPage = Math.max(0, pages.length - 1);
    }
  }

  function toggleHeader() {
    headerVisible = !headerVisible;
    setTimeout(() => recalculatePages(), 350);
  }

  $effect(() => {
    darkMode;
    document.documentElement.classList.toggle('dark', darkMode);
  });

  async function loadFromPocketBase() {
    if (dataLoaded) return;
    loading = true;
    try {
      const [names, surahs, arabicResult, infos] = await Promise.all([
        fetchSurahNames(),
        fetchSurahs(),
        fetchArabicVerses(1, INITIAL_FETCH_COUNT),
        fetchTranslationInfos(),
      ]);

      surahNameData = names;
      surahList = surahs;
      arabicData = arabicResult.items;
      transInfoData = infos;
      totalArabicVerses = arabicResult.totalItems;
      currentArabicPage = 1;

      surahNames.set(names);
      translationInfos.set(infos);

      if (infos.length > 0 && !$preferences.selectedTranslation) {
        preferences.update((p) => ({ ...p, selectedTranslation: infos[0].collection }));
      }

      selectedTransCollection = $preferences.selectedTranslation || (infos.length > 0 ? infos[0].collection : '');
      if (selectedTransCollection) {
        const versesResult = await fetchTranslationVerses(selectedTransCollection, 1, INITIAL_FETCH_COUNT);
        transData = versesResult.items;
        translationVerses.set(versesResult.items);
        totalTransVerses = versesResult.totalItems;
        currentTransPage = 1;
      }

      dataLoaded = true;
      loading = false;
    } catch (e) {
      loadingError = 'PocketBase unavailable, loading sample data...';
      console.error('PocketBase error:', e);
      await loadSampleData();
    }
  }

  async function loadSampleData() {
    if (dataLoaded) return;
    try {
      const [arabicRes, englishRes] = await Promise.all([
        fetch('/sample/arabic.csv'),
        fetch('/sample/english.csv'),
      ]);
      const arabicText = await arabicRes.text();
      const englishText = await englishRes.text();
      const arabicParsed = parseCSV(arabicText);
      const englishParsed = parseCSV(englishText);

      arabicData = arabicParsed.map((a) => ({ surah: 43, verse: a.ayah, text: a.text }));
      transData = englishParsed.map((e) => ({ surah: 43, verse: e.ayah, text: e.text }));
      surahNameData = [{ surah: 43, name: 'Surah Az-Zukhruf' }];

      arabicVerses.set(arabicData);
      translationVerses.set(transData);
      surahNames.set(surahNameData);

      dataLoaded = true;
      loading = false;
    } catch (e) {
      loadingError = 'Failed to load data';
      console.error('Sample data error:', e);
      loading = false;
    }
  }

  async function fetchMoreVerses() {
    if (loadingMore) return;
    const hasMoreArabic = arabicData.length < totalArabicVerses;
    const hasMoreTrans = transData.length < totalTransVerses;

    if (!hasMoreArabic && !hasMoreTrans) return;

    loadingMore = true;

    try {
      if (hasMoreArabic) {
        currentArabicPage++;
        const result = await fetchArabicVerses(currentArabicPage, FETCH_BATCH_SIZE);
        arabicData = [...arabicData, ...result.items];
        arabicVerses.set(arabicData);
      }

      if (hasMoreTrans && selectedTransCollection) {
        currentTransPage++;
        const result = await fetchTranslationVerses(selectedTransCollection, currentTransPage, FETCH_BATCH_SIZE);
        transData = [...transData, ...result.items];
        translationVerses.set(transData);
      }

      recalculatePages();
    } catch (e) {
      console.error('Error fetching more verses:', e);
    } finally {
      loadingMore = false;
    }
  }

  function goNext() {
    if (isFlipping || pages.length === 0) return;
    const maxPage = isWideScreen ? Math.max(0, pages.length - 2) : pages.length - 1;

    if (currentPage < maxPage) {
      flipDirection = 'left';
      isFlipping = true;
      currentPage++;
      setTimeout(() => { isFlipping = false; }, 300);

      if (currentSurah === null && currentPage >= maxPage - 2) {
        fetchMoreVerses();
      }
    } else if (currentSurah !== null && currentPage === maxPage) {
      const nextSurah = currentSurah + 1;
      if (nextSurah <= 114) {
        selectSurah(nextSurah);
      }
    }
  }

  function goPrev() {
    if (isFlipping || pages.length === 0) return;

    if (currentPage > 0) {
      flipDirection = 'right';
      isFlipping = true;
      currentPage--;
      setTimeout(() => { isFlipping = false; }, 300);
    } else if (currentSurah !== null && currentPage === 0) {
      const prevSurah = currentSurah - 1;
      if (prevSurah >= 1) {
        selectSurah(prevSurah);
      }
    }
  }

  function isTextSelected(): boolean {
    const selection = window.getSelection();
    return selection !== null && selection.toString().length > 0;
  }

  function handleTouchStart(e: TouchEvent) {
    swipeStartX = e.touches[0].clientX;
  }

  function handleTouchEnd(e: TouchEvent) {
    if (isTextSelected()) return;
    const diff = swipeStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      wasSwiped = true;
      diff > 0 ? goNext() : goPrev();
    }
  }

  function handleMouseDown(e: MouseEvent) {
    swipeStartX = e.clientX;
  }

  function handleMouseUp(e: MouseEvent) {
    if (isTextSelected()) return;
    const diff = swipeStartX - e.clientX;
    if (Math.abs(diff) > 50) {
      wasSwiped = true;
      diff > 0 ? goNext() : goPrev();
    }
  }

  const checkSize = () => {
    if (container) {
      const rect = container.getBoundingClientRect();
      containerHeight = rect.height;
      containerWidth = rect.width;
      const MOBILE_BREAKPOINT = 600;
      const isMobile = containerWidth < MOBILE_BREAKPOINT;
      if (isMobile || !currentPrefs?.twoPageView) {
        isWideScreen = false;
      } else {
        const gap = 10;
        const targetRatio = 0.75;
        const maxTwoPageWidth = (containerWidth - gap) / 2;
        const requiredHeight = maxTwoPageWidth / targetRatio;
        isWideScreen = requiredHeight <= containerHeight;
      }
    }
    if (dataLoaded && containerHeight > 0) {
      recalculatePages();
    }
  };

  onMount(() => {
    initApp();
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('resize', checkSize);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('resize', checkSize);
    };
  });

  function handleHashChange() {
    handlePopState();
  }

  async function initApp() {
    const available = await isPocketBaseAvailable();
    if (available) {
      await loadFromPocketBase();
    } else {
      await loadSampleData();
    }

    await tick();

    checkSize();

    const { surah, fromVerse: from, toVerse: to } = parseUrl();
    if (surah !== null) {
      await loadFromUrl(surah, from, to);
    }
  }

  function getVisiblePages(): { page: PageContent; index: number }[] {
    if (pages.length === 0) return [];
    if (!isWideScreen) {
      return [{ page: pages[currentPage], index: currentPage }];
    }
    const result: { page: PageContent; index: number }[] = [];
    if (currentPage < pages.length) {
      result.push({ page: pages[currentPage], index: currentPage });
    }
    if (currentPage + 1 < pages.length) {
      result.push({ page: pages[currentPage + 1], index: currentPage + 1 });
    }
    return result;
  }
</script>

<div class="app">
  <div class="header" class:hidden={!headerVisible}>
    <div class="header-actions">
      <button class="hamburger" onclick={toggleMenu} aria-label="Open surah menu">
        <span></span>
        <span></span>
        <span></span>
      </button>
      <button class="header-toggle" onclick={toggleHeader} aria-label="Hide header">
        ✕
      </button>
    </div>
    <h1>القرآن الكريم</h1>
    <Settings translationInfos={transInfoData} bind:isOpen={settingsOpen} />
  </div>

  {#if !headerVisible}
    <button class="header-expand" onclick={toggleHeader} aria-label="Show header">
      ☰
    </button>
  {/if}

  <SurahMenu
    isOpen={menuOpen}
    surahs={surahList}
    currentSurah={currentSurah}
    onSelectSurah={selectSurah}
    onClose={closeMenu}
    onBackToMain={backToMain}
  />

  {#if loading}
    <div class="loading">Loading...</div>
  {:else if loadingError && pages.length === 0}
    <div class="error">{loadingError}</div>
  {:else}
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
        disabled={(currentPage <= 0 && (currentSurah === null || currentSurah <= 1)) || isFlipping}
        onclick={goPrev}
      >
        ‹
      </button>

      <button
        class="nav-btn next-btn"
        disabled={(currentPage >= (isWideScreen ? Math.max(0, pages.length - 2) : pages.length - 1) && (currentSurah === null || currentSurah >= 114)) || isFlipping}
        onclick={goNext}
      >
        ›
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
              translationVerses={transData}
              surahList={surahList}
              pageWidth={pageWidth}
              pageHeight={isWideScreen ? pageHeight : null}
              isMobile={containerWidth < 600}
              showReadFull={currentSurah !== null && (fromVerse !== null || toVerse !== null) && item.index >= pages.length - 1}
              onReadFull={readFullChapter}
            />
          </div>
        {/each}
      </div>
    </div>

    <div class="page-indicator" onclick={toggleSlider} role="button" tabindex="0" onkeydown={(e) => e.key === 'Enter' && toggleSlider()}>
      {#if pages.length > 0}
        {#if isWideScreen && currentPage + 1 < pages.length}
          Pages {currentPage + 1}-{currentPage + 2} of {pages.length}
        {:else}
          Page {currentPage + 1} of {pages.length}
        {/if}
      {/if}
    </div>

    <PageSlider
      isOpen={sliderOpen}
      currentPage={currentPage}
      totalPages={pages.length}
      onSelectPage={selectPage}
      onClose={closeSlider}
    />
  {/if}
</div>

<style>
  :global(html, body) {
    margin: 0;
    padding: 0;
    height: 100%;
    overflow: hidden;
  }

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
    height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg-color);
    color: var(--text-color);
    transition: background 0.3s, color 0.3s;
    overflow: hidden;
    box-sizing: border-box;
    padding-top: env(safe-area-inset-top, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    background: var(--header-bg);
    border-bottom: 2px solid var(--border-color);
    flex-shrink: 0;
    transition: all 0.3s ease;
    overflow: hidden;
    max-height: 60px;
    position: relative;
    z-index: 999;
  }

  .header.hidden {
    max-height: 0;
    padding-top: 0;
    padding-bottom: 0;
    border-bottom: none;
  }

  .header h1 {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 28px;
    color: #8b6914;
  }

  .hamburger {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
    width: 36px;
    height: 36px;
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    transition: background 0.2s;
  }

  .hamburger:hover {
    background: rgba(0, 0, 0, 0.1);
  }

  .hamburger span {
    display: block;
    width: 100%;
    height: 2px;
    background: #8b6914;
    border-radius: 1px;
  }

  :global(.dark) .hamburger:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  :global(.dark) .hamburger span {
    background: #d4af37;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .header-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    background: none;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 18px;
    color: #8b6914;
    transition: all 0.2s;
  }

  .header-toggle:hover {
    background: rgba(139, 105, 20, 0.15);
    color: #6b5310;
  }

  :global(.dark) .header-toggle {
    color: #d4af37;
  }

  :global(.dark) .header-toggle:hover {
    background: rgba(212, 175, 55, 0.2);
    color: #d4af37;
  }

  .header-expand {
    position: fixed;
    top: calc(8px + env(safe-area-inset-top, 0px));
    left: 8px;
    width: 40px;
    height: 40px;
    background: var(--header-bg);
    border: 2px solid var(--border-color);
    border-radius: 8px;
    cursor: pointer;
    font-size: 20px;
    color: #8b6914;
    z-index: 999;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    transition: all 0.2s;
  }

  .header-expand:hover {
    background: var(--border-color);
    color: #fff;
  }

  :global(.dark) .header-expand {
    color: #d4af37;
  }

  :global(.dark) .header-expand:hover {
    background: #d4af37;
    color: #1a1a1a;
  }

  .loading,
  .error {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    color: #888;
  }

  .error {
    color: #c0392b;
  }

  .book-container {
    flex: 1;
    display: flex;
    align-items: stretch;
    justify-content: center;
    overflow: hidden;
    min-height: 0;
    position: relative;
  }

  .pages-wrapper {
    flex: 1;
    position: relative;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: stretch;
    overflow: hidden;
  }

  .pages-wrapper.wide {
    flex-direction: row;
    gap: 10px;
  }

  .pages-wrapper:not(.wide) .page-slot {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .page-slot {
    transition: transform 0.3s ease, opacity 0.3s ease;
    overflow: hidden;
    flex-shrink: 0;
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
    background: rgba(255, 254, 248, 0.8);
    border: 2px solid #b8860b;
    color: #b8860b;
    font-size: 24px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    flex-shrink: 0;
    z-index: 100;
    opacity: 0.5;
    position: fixed;
    top: 50%;
    transform: translateY(-50%);
  }

  .nav-btn:hover:not(:disabled) {
    background: #b8860b;
    color: #fff;
    opacity: 1;
  }

  .prev-btn {
    left: 8px;
  }

  .next-btn {
    right: 8px;
  }

  .nav-btn:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  .page-indicator {
    font-size: 12px;
    color: #888;
    font-family: 'Georgia', serif;
    position: fixed;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    left: 50%;
    transform: translateX(-50%);
    background: rgba(245, 240, 232, 0.9);
    padding: 4px 16px;
    border-radius: 16px;
    border: 1px solid #d4af37;
    z-index: 100;
    cursor: pointer;
    user-select: none;
  }

  .page-indicator:hover {
    background: rgba(245, 240, 232, 1);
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
    background: rgba(26, 26, 26, 0.9);
    border-color: #6b5310;
  }
</style>
