import type { Verse, PageContent } from '$lib/types';

interface MeasureOptions {
  containerHeight: number;
  containerWidth: number;
  arabicTextSize: number;
  translationTextSize: number;
  showTranslation: boolean;
  showOnlyTranslation: boolean;
  padding: number;
  lineHeightMultiplier: number;
}

function estimateTextHeight(
  text: string,
  fontSize: number,
  contentWidth: number,
  lineHeightMultiplier: number
): number {
  const charWidth = fontSize * 0.5;
  const charsPerLine = Math.max(1, Math.floor(contentWidth / charWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  return lines * lineHeight;
}

function estimateCombinedHeight(
  arabicText: string,
  translationText: string,
  options: MeasureOptions
): number {
  const contentWidth = options.containerWidth - options.padding * 2;

  if (options.showOnlyTranslation) {
    return estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.4);
  }

  if (!options.showTranslation) {
    return estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.5);
  }

  const arabicHeight = estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.5);
  const translationHeight = estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.3);
  const gap = 4;

  return arabicHeight + gap + translationHeight;
}

export function calculatePages(
  verses: { arabic: Verse[]; translation: Verse[] },
  options: MeasureOptions
): PageContent[] {
  const pages: PageContent[] = [];
  const arabicVerses = verses.arabic;
  const translationVerses = verses.translation;

  if (arabicVerses.length === 0) return pages;

  const usableHeight = options.containerHeight - options.padding * 2;

  let currentIndex = 0;

  while (currentIndex < arabicVerses.length) {
    const startVerse = arabicVerses[currentIndex].verse;
    const startSurah = arabicVerses[currentIndex].surah;
    const pageVerses: Verse[] = [];

    let currentSurah = startSurah;

    while (currentIndex < arabicVerses.length) {
      const arabicVerse = arabicVerses[currentIndex];
      const translationVerse = translationVerses.find(
        (t) => t.surah === arabicVerse.surah && t.verse === arabicVerse.verse
      );
      const translationText = translationVerse?.text || '';

      const verseHeight = estimateCombinedHeight(
        arabicVerse.text,
        translationText,
        options
      );

      if (verseHeight > usableHeight && pageVerses.length > 0) {
        break;
      }

      pageVerses.push(arabicVerse);

      if (arabicVerse.surah !== currentSurah && currentIndex < arabicVerses.length - 1) {
        currentSurah = arabicVerse.surah;
      }

      currentIndex++;
    }

    if (pageVerses.length === 0 && currentIndex < arabicVerses.length) {
      pageVerses.push(arabicVerses[currentIndex]);
      currentIndex++;
    }

    const lastVerse = pageVerses[pageVerses.length - 1];
    const endSurah = lastVerse?.surah ?? startSurah;
    const endVerse = lastVerse?.verse ?? startVerse;

    pages.push({
      surah: startSurah,
      startVerse,
      endVerse,
      verses: pageVerses,
    });
  }

  return pages;
}
