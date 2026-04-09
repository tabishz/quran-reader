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
  // Arabic characters - use 0.85 multiplier (characters appear wider than actual)
  // More chars per line = fewer lines = shorter estimation
  const avgCharWidth = fontSize * 0.85;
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
  // Note: This is for width, different from calculatePages which subtracts vertical padding for height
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

  // Calculate usable height by subtracting vertical padding (top + bottom = padding * 2)
  const usableHeight = options.containerHeight - options.padding * 2;

  // Log page dimensions once at the start
  console.log(`\n=== Page Calculation ===`);
  console.log(`containerHeight: ${options.containerHeight}, padding: ${options.padding}`);
  console.log(`usableHeight: ${usableHeight}px (same for single and wide mode)`);
  console.log(`containerWidth: ${options.containerWidth}, contentWidth for text: ${options.containerWidth - options.padding * 2}px`);

  let currentIndex = 0;
  let pageNumber = 0;

  while (currentIndex < arabicVerses.length) {
    pageNumber++;
    const startVerse = arabicVerses[currentIndex].verse;
    const startSurah = arabicVerses[currentIndex].surah;
    const pageVerses: Verse[] = [];
    let remainingHeight = usableHeight;

    // Log all pages for debugging
    const shouldLog = true;

    if (shouldLog) {
      console.log(`\n=== Page ${pageNumber} (Surah ${startSurah}) ===`);
      console.log(`usableHeight: ${usableHeight}px`);
    }

    while (currentIndex < arabicVerses.length) {
      const arabicVerse = arabicVerses[currentIndex];
      
      // Start new page for each surah
      if (pageVerses.length > 0 && arabicVerse.surah !== pageVerses[pageVerses.length - 1].surah) {
        if (shouldLog) console.log(`  -> NEW SURAH detected: ${arabicVerse.surah}, breaking to new page`);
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

      if (shouldLog) {
        console.log(`  ${arabicVerse.surah}:${arabicVerse.verse} | verseHeight: ${verseHeight.toFixed(1)}px | remainingHeight: ${remainingHeight.toFixed(1)}px | totalVerses: ${pageVerses.length + 1}`);
      }

      if (verseHeight > remainingHeight && pageVerses.length > 0) {
        if (shouldLog) console.log(`  -> BREAK: verseHeight (${verseHeight.toFixed(1)}) > remainingHeight (${remainingHeight.toFixed(1)})`);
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

    if (shouldLog) {
      console.log(`  Page ${pageNumber} SUMMARY: ${pageVerses.length} verses (${lastVerse?.surah}:${startVerse}-${endVerse}) | final remainingHeight: ${remainingHeight.toFixed(1)}px`);
    }

    pages.push({
      surah: startSurah,
      startVerse,
      endVerse,
      verses: pageVerses,
    });
  }

  console.log(`\n=== Total: ${pages.length} pages ===\n`);

  return pages;
}
