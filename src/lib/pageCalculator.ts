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
  containerWidth: number,
  lineHeightMultiplier: number,
  isArabic: boolean
): number {
  const charWidth = fontSize * (isArabic ? 0.6 : 0.5);
  const charsPerLine = Math.max(1, Math.floor(containerWidth / charWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  const ayahNumberHeight = fontSize * 0.8;
  return lines * lineHeight + ayahNumberHeight;
}

function estimateCombinedHeight(
  arabicText: string,
  translationText: string,
  options: MeasureOptions
): number {
  const contentWidth = options.containerWidth - options.padding * 2;
  const lineGap = 8;

  if (options.showOnlyTranslation) {
    return estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.4, false);
  }

  if (!options.showTranslation) {
    return estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.6, true);
  }

  const arabicHeight = estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.6, true);
  const translationHeight = estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.4, false);

  return arabicHeight + lineGap + translationHeight;
}

export function calculatePages(
  verses: { arabic: Verse[]; translation: Verse[] },
  options: MeasureOptions
): PageContent[] {
  const pages: PageContent[] = [];
  const arabicVerses = verses.arabic;
  const translationVerses = verses.translation;

  if (arabicVerses.length === 0) return pages;

  let currentIndex = 0;

  while (currentIndex < arabicVerses.length) {
    let remainingHeight = options.containerHeight - options.padding * 2;
    let startVerse = arabicVerses[currentIndex].verse;
    let surah = arabicVerses[currentIndex].surah;
    let pageVerses: Verse[] = [];

    while (currentIndex < arabicVerses.length) {
      const arabicVerse = arabicVerses[currentIndex];
      const translationVerse = translationVerses.find(
        (t) => t.surah === arabicVerse.surah && t.verse === arabicVerse.verse
      );
      const translationText = translationVerse ? translationVerse.text : '';

      const verseHeight = estimateCombinedHeight(
        arabicVerse.text,
        translationText,
        options
      );

      const separatorHeight = 16;
      const neededHeight = pageVerses.length > 0 ? verseHeight + separatorHeight : verseHeight;

      if (neededHeight > remainingHeight && pageVerses.length > 0) {
        break;
      }

      pageVerses.push(arabicVerse);
      remainingHeight -= neededHeight;
      currentIndex++;
    }

    if (pageVerses.length === 0) {
      pageVerses.push(arabicVerses[currentIndex]);
      surah = arabicVerses[currentIndex].surah;
      startVerse = arabicVerses[currentIndex].verse;
      currentIndex++;
    }

    pages.push({
      surah,
      startVerse,
      endVerse: pageVerses[pageVerses.length - 1].verse,
      verses: pageVerses,
    });
  }

  return pages;
}
