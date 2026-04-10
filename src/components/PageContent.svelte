<script lang="ts">
  import type { Verse, SurahName } from '$lib/types';
  import WordPopup from './WordPopup.svelte';
  import { preferences } from '$lib/preferencesStore';
  import { fetchWordMeaning } from '$lib/pocketbase';

  interface Props {
    verses: Verse[];
    translationVerses: Verse[];
    surahName?: string;
    allSurahNames?: SurahName[];
    showReadFull?: boolean;
    onReadFull?: () => void;
  }

  let { verses, translationVerses, surahName, allSurahNames = [], showReadFull = false, onReadFull }: Props = $props();
  let prefs = $derived($preferences);

  let hoveredWord = $state<{ word: string; meaning: string; x: number; y: number } | null>(null);

  function getSurahName(surahNum: number): string {
    return allSurahNames.find((s) => s.surah === surahNum)?.name || `Surah ${surahNum}`;
  }

  function isSurahTransition(verse: Verse, index: number): boolean {
    return index > 0 && verse.surah !== verses[index - 1].surah;
  }

  function splitWords(text: string): string[] {
    return text.split(/(\s+)/).filter(x => x);
  }

  async function showWordPopup(word: string, event: MouseEvent) {
    if (!prefs.enableWordLookup) return;

    const target = event.target as HTMLElement;
    const rect = target.getBoundingClientRect();

    const cleaned = word.replace(/[\u064B-\u065F\u0670]/g, '');

    const meaning = await fetchWordMeaning(cleaned) || 'Meaning not found';

    hoveredWord = {
      word: cleaned,
      meaning,
      x: rect.left + rect.width / 2,
      y: rect.top,
    };
  }

  function hidePopup() {
    hoveredWord = null;
  }
</script>

<div class="page-content">
  {#each verses as verse, index (verse.surah + ':' + verse.verse)}
    {#if isSurahTransition(verse, index)}
      <div class="surah-transition">
        <span class="surah-transition-line"></span>
        <span class="surah-transition-text">{getSurahName(verse.surah)}</span>
        <span class="surah-transition-line"></span>
      </div>
    {/if}

    <div class="ayah-block">
      {#if !prefs.showOnlyTranslation}
        <div class="arabic-container">
          <span class="ayah-number-inline">﴿{verse.verse}﴾</span>
          <span class="arabic-line" style="font-size: {prefs.arabicTextSize}px;">
            {#if prefs.enableWordLookup}
              {#each splitWords(verse.text) as part}
                {#if /[\u0621-\u064A]/.test(part)}
                  <span 
                    class="word-part"
                    onmouseenter={(e) => showWordPopup(part, e)}
                    onmouseleave={hidePopup}
                  >{part}</span>
                {:else}
                  {part}
                {/if}
              {/each}
            {:else}
              {verse.text}
            {/if}
          </span>
        </div>
        {#if prefs.showTranslation}
          {@const tVerse = translationVerses.find((t) => t.surah === verse.surah && t.verse === verse.verse)}
          {#if tVerse}
            <div class="translation-line" style="font-size: {prefs.translationTextSize}px;">
              {tVerse.text}
            </div>
          {/if}
        {/if}
      {:else}
        {@const tVerse = translationVerses.find((t) => t.surah === verse.surah && t.verse === verse.verse)}
        {#if tVerse}
          <div class="translation-line" style="font-size: {prefs.translationTextSize}px;">
            <span class="ayah-number-inline">﴿{verse.verse}﴾</span>
            {tVerse.text}
          </div>
        {/if}
      {/if}
    </div>
  {/each}

  {#if showReadFull && onReadFull}
    <div class="read-full-container">
      <button class="read-full-btn" onclick={onReadFull}>
        Read Full Chapter
      </button>
    </div>
  {/if}
</div>

{#if hoveredWord && prefs.enableWordLookup}
  <WordPopup
    word={hoveredWord.word}
    meaning={hoveredWord.meaning}
    x={hoveredWord.x}
    y={hoveredWord.y}
  />
{/if}

<style>
  .page-content {
    padding: 20px;
    display: flex;
    flex-direction: column;
  }

  .ayah-block {
    margin-bottom: 0;
  }

  .ayah-number {
    text-align: center;
    font-size: 14px;
    color: #888;
    margin-bottom: 8px;
    font-family: 'Amiri', serif;
  }

  .arabic-container {
    direction: rtl;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: baseline;
    gap: 12px;
    padding: 4px 0;
  }

  .ayah-number-inline {
    font-size: 16px;
    color: #888;
    font-family: 'Amiri', serif;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .arabic-line {
    direction: rtl;
    text-align: center;
    font-family: 'Amiri', 'Traditional Arabic', 'Scheherazade New', serif;
    line-height: 1.8;
    color: #1a1a1a;
    flex: 1;
    min-width: 0;
    white-space: pre-wrap;
  }

  .word-part {
    display: inline;
    unicode-bidi: isolate;
  }

  .translation-line {
    text-align: center;
    font-family: 'Georgia', 'Times New Roman', serif;
    line-height: 1.6;
    color: #444;
    padding: 4px 0;
  }

  .surah-transition {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 12px 0;
    margin: 8px 0;
  }

  .surah-transition-line {
    flex: 1;
    height: 1px;
    background: linear-gradient(to right, transparent, #d4af37, transparent);
  }

  .surah-transition-text {
    font-family: 'Amiri', serif;
    font-size: 18px;
    color: #8b6914;
    white-space: nowrap;
  }

  :global(.dark) .ayah-number-inline {
    color: #888;
  }

  :global(.dark) .arabic-line {
    color: #f0f0f0;
  }

  :global(.dark) .translation-line {
    color: #bbb;
  }

  :global(.dark) .surah-transition-line {
    background: linear-gradient(to right, transparent, #8b6914, transparent);
  }

  :global(.dark) .surah-transition-text {
    color: #d4af37;
  }

  .read-full-container {
    display: flex;
    justify-content: center;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid #d4af37;
  }

  .read-full-btn {
    background: var(--border-color);
    color: #fff;
    border: none;
    padding: 10px 20px;
    border-radius: 20px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }

  .read-full-btn:hover {
    opacity: 0.9;
    transform: scale(1.02);
  }

  .read-full-btn:active {
    transform: scale(0.98);
  }

  :global(.dark) .read-full-container {
    border-color: #6b5310;
  }
</style>
