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
  pageHeaderHeight: number;
}

function estimateTextHeight(
  text: string,
  fontSize: number,
  contentWidth: number,
  lineHeightMultiplier: number,
  language: string,
): number {
  // Arabic characters - use 0.85 multiplier (characters appear wider than actual)
  // More chars per line = fewer lines = shorter estimation
  let fontMultiplier = 0.22;
  let gap = 12; // 12px (.arabic-container)
  if (language === 'english') {
    fontMultiplier = 1;
    gap = 0;
  }
  const avgCharWidth = fontSize * fontMultiplier;
  const effectiveWidth = Math.max(100, contentWidth);
  const charsPerLine = Math.max(1, Math.floor(effectiveWidth / avgCharWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  return lines * lineHeight + gap * lines;
}

function calculateContentWidth(containerWidth: number, padding: number, isMobile: boolean): number {
  const boxPadding = isMobile ? 0 : padding;
  const borderWidth = isMobile ? 2 : 3;
  const innerMargin = isMobile ? 0 : padding / 2;
  const innerPadding = isMobile ? padding : padding * 2;
  const innerBorder = 1;

  return containerWidth - (boxPadding * 2) - (borderWidth * 2) - (innerMargin * 2) - (innerPadding * 2) - (innerBorder * 2);
}

function estimateCombinedHeight(
  arabicText: string,
  translationText: string,
  contentWidth: number,
  options: MeasureOptions
): number {
  if (options.showOnlyTranslation) {
    return estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1, 'english');
  }

  if (!options.showTranslation) {
    return estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.71, 'arabic');
  }

  const arabicHeight = estimateTextHeight(arabicText, options.arabicTextSize, contentWidth, 1.71, 'arabic');
  const translationHeight = estimateTextHeight(translationText, options.translationTextSize, contentWidth, 1.1, 'english');

  return arabicHeight + translationHeight + 10;
}

export function calculatePages(
  verses: { arabic: Verse[]; translation: Verse[] },
  options: MeasureOptions
): PageContent[] {
  const pages: PageContent[] = [];
  const arabicVerses = verses.arabic;
  const translationVerses = verses.translation;

  if (arabicVerses.length === 0) return pages;

  // Calculate usable height by subtracting vertical padding and page header
  const usableHeight = options.containerHeight - options.padding * 2 - options.pageHeaderHeight;

  // Calculate content width accounting for all CSS box model overhead
  const contentWidth = calculateContentWidth(options.containerWidth, options.padding, options.containerWidth < 600);

  // Log page dimensions once at the start
  console.log(`\n=== Page Calculation ===`);
  console.log(`containerHeight: ${options.containerHeight}, padding: ${options.padding}, pageHeaderHeight: ${options.pageHeaderHeight}`);
  console.log(`usableHeight: ${usableHeight}px`);
  console.log(`containerWidth: ${options.containerWidth}, contentWidth for text: ${contentWidth}px`);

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
        contentWidth,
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
