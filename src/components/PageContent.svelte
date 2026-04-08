<script lang="ts">
  import type { Verse } from '$lib/types';
  import WordPopup from './WordPopup.svelte';
  import { preferences } from '$lib/preferencesStore';

  interface Props {
    verses: Verse[];
    translationVerses: Verse[];
    surahName?: string;
  }

  let { verses, translationVerses, surahName }: Props = $props();
  let prefs = $derived($preferences);

  let hoveredWord = $state<{ word: string; meaning: string; x: number; y: number } | null>(null);

  function splitIntoWords(text: string): string[] {
    return text.split(/\s+/).filter((w) => w.length > 0);
  }

  async function lookupWord(word: string, event: MouseEvent) {
    if (!prefs.enableWordLookup) return;

    const cleaned = word.replace(/[\u064B-\u065F\u0670]/g, '');

    const mockMeanings: Record<string, string> = {
      'بِسْمِ': 'In the name',
      'اللَّهِ': 'of Allah',
      'الرَّحْمَٰنِ': 'the Most Gracious',
      'الرَّحِيمِ': 'the Most Merciful',
    };

    const meaning = mockMeanings[cleaned] || 'Meaning unavailable (API not connected)';

    const rect = (event.target as HTMLElement).getBoundingClientRect();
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
    <div class="ayah-block">
      {#if index > 0}
        <div class="separator"></div>
      {/if}

      <div class="ayah-number">﴿{verse.verse}﴾</div>

      {#if !prefs.showOnlyTranslation}
        <div class="arabic-line" style="font-size: {prefs.arabicTextSize}px;">
          {#if prefs.enableWordLookup}
            {#each splitIntoWords(verse.text) as word}
              <span
                class="arabic-word"
                onmouseenter={(e) => lookupWord(word, e)}
                onmouseleave={hidePopup}
              >{word} </span>
            {/each}
          {:else}
            <span class="arabic-text">{verse.text}</span>
          {/if}
        </div>
      {/if}

      {#if prefs.showTranslation}
        {@const tVerse = translationVerses.find((t) => t.surah === verse.surah && t.verse === verse.verse)}
        {#if tVerse}
          <div class="translation-line" style="font-size: {prefs.translationTextSize}px;">
            {tVerse.text}
          </div>
        {/if}
      {/if}
    </div>
  {/each}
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

  .arabic-line {
    direction: rtl;
    text-align: justify;
    text-align-last: center;
    font-family: 'Amiri', 'Traditional Arabic', 'Scheherazade New', serif;
    line-height: 1.6;
    color: #1a1a1a;
    padding: 4px 0;
  }

  .arabic-word {
    cursor: help;
    transition: color 0.2s;
  }

  .arabic-word:hover {
    color: #b8860b;
  }

  .arabic-text {
    display: inline;
  }

  .translation-line {
    text-align: left;
    font-family: 'Georgia', 'Times New Roman', serif;
    line-height: 1.4;
    color: #444;
    padding: 4px 0;
  }

  .separator {
    height: 1px;
    background: linear-gradient(to right, transparent, #ccc, transparent);
    margin: 16px 0;
  }

  :global(.dark) .ayah-number {
    color: #888;
  }

  :global(.dark) .arabic-line {
    color: #f0f0f0;
  }

  :global(.dark) .translation-line {
    color: #bbb;
  }

  :global(.dark) .separator {
    background: linear-gradient(to right, transparent, #555, transparent);
  }
</style>
