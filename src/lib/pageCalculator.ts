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
  const height = lines * lineHeight;
  return height;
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
  console.log('calculatePages start:', { usableHeight, containerHeight: options.containerHeight, padding: options.padding * 2 });

  let currentIndex = 0;
  let pageNum = 0;

  while (currentIndex < arabicVerses.length) {
    pageNum++;
    const startVerse = arabicVerses[currentIndex].verse;
    const startSurah = arabicVerses[currentIndex].surah;
    const pageVerses: Verse[] = [];
    let remainingHeight = usableHeight;
    console.log(`Page ${pageNum}: starting with remainingHeight=${remainingHeight}`);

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

      console.log(`  Verse ${arabicVerse.surah}:${arabicVerse.verse} estimated=${verseHeight}px, remaining=${remainingHeight}px, count=${pageVerses.length}`);

      if (verseHeight > remainingHeight && pageVerses.length > 0) {
        console.log(`  -> Breaking page (${verseHeight} > ${remainingHeight})`);
        break;
      }

      pageVerses.push(arabicVerse);
      remainingHeight -= verseHeight;
      currentIndex++;
    }

    if (pageVerses.length === 0 && currentIndex < arabicVerses.length) {
      pageVerses.push(arabicVerses[currentIndex]);
      currentIndex++;
    }

    const lastVerse = pageVerses[pageVerses.length - 1];
    const endVerse = lastVerse?.verse ?? startVerse;
    console.log(`Page ${pageNum}: ended with ${pageVerses.length} verses (${lastVerse?.surah}:${startVerse}-${endVerse}), remainingHeight=${remainingHeight}`);

    pages.push({
      surah: startSurah,
      startVerse,
      endVerse,
      verses: pageVerses,
    });
  }

  console.log('calculatePages complete:', pages.length, 'pages');
  return pages;
}
