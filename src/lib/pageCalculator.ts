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
  const minCharWidth = fontSize * 0.4;
  const avgCharWidth = fontSize * 0.6;
  const effectiveWidth = Math.max(50, contentWidth);
  const charsPerLine = Math.max(1, Math.floor(effectiveWidth / avgCharWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  return lines * lineHeight;
}

function estimateCombinedHeight(
  arabicText: string,
  translationText: string,
  options: MeasureOptions
): number {
  // Calculate content width by subtracting horizontal padding (left + right = padding * 2)
  const contentWidth = options.containerWidth - options.padding * 2;

  if (options.showOnlyTranslation) {
    // CSS overhead: ayah-number margin (14px) + padding (8px top + 4px bottom) + translation padding (8px top + 4px bottom) = 38px
    return estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.4) + 32;
  }

  if (!options.showTranslation) {
    // CSS overhead: ayah-number margin (14px) + padding (4px top + 4px bottom) + Arabic padding (4px top + 4px bottom) = 30px
    return estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.5) + 24;
  }

  // Default: show both Arabic + translation
  // CSS overhead breakdown:
  //   - ayah-number margin-bottom: 8px
  //   - Arabic line padding: 8px (4px top + 4px bottom)
  //   - Translation line padding: 8px (4px top + 4px bottom)
  //   - Gap between Arabic and translation: 4px
  //   - Total: 8 + 8 + 8 + 4 = 28px, plus a buffer
  const arabicHeight = estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.5);
  const translationHeight = estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.3);

  return arabicHeight + translationHeight + 36;
}

export function calculatePages(
  verses: { arabic: Verse[]; translation: Verse[] },
  options: MeasureOptions
): PageContent[] {
  const pages: PageContent[] = [];
  const arabicVerses = verses.arabic;
  const translationVerses = verses.translation;

  if (arabicVerses.length === 0) return pages;

  // Calculate usable height by subtracting padding (top + bottom = padding * 2)
  const usableHeight = options.containerHeight - options.padding * 2;

  let currentIndex = 0;

  while (currentIndex < arabicVerses.length) {
    const startVerse = arabicVerses[currentIndex].verse;
    const startSurah = arabicVerses[currentIndex].surah;
    const pageVerses: Verse[] = [];
    let remainingHeight = usableHeight;

    while (currentIndex < arabicVerses.length) {
      const arabicVerse = arabicVerses[currentIndex];
      
      // Start new page for each surah
      if (pageVerses.length > 0 && arabicVerse.surah !== pageVerses[pageVerses.length - 1].surah) {
        break;
      }

      const translationVerse = translationVerses.find(
        (t) => t.surah === arabicVerse.surah && t.verse === arabicVerse.verse
      );
      const translationText = translationVerse?.text || '';

      const verseHeight = estimateCombinedHeight(
        arabicVerse.text,
        translationText,
        options
      );

      if (verseHeight > remainingHeight && pageVerses.length > 0) {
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

    pages.push({
      surah: startSurah,
      startVerse,
      endVerse,
      verses: pageVerses,
    });
  }

  return pages;
}
