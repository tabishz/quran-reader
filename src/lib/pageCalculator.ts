import type { Ayah, PageContent } from '$lib/types';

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
  const charsPerLine = Math.floor(containerWidth / charWidth);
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
  ayahs: { arabic: Ayah[]; english: Ayah[] },
  options: MeasureOptions
): PageContent[] {
  const pages: PageContent[] = [];
  const arabicAyahs = ayahs.arabic;
  const englishAyahs = ayahs.english;

  if (arabicAyahs.length === 0) return pages;

  let currentIndex = 0;

  while (currentIndex < arabicAyahs.length) {
    let remainingHeight = options.containerHeight - options.padding * 2;
    let startAyah = arabicAyahs[currentIndex].ayah;
    let pageAyahs: Ayah[] = [];

    while (currentIndex < arabicAyahs.length) {
      const arabicAyah = arabicAyahs[currentIndex];
      const englishAyah = englishAyahs.find((e) => e.ayah === arabicAyah.ayah);
      const translationText = englishAyah ? englishAyah.text : '';

      const ayahHeight = estimateCombinedHeight(
        arabicAyah.text,
        translationText,
        options
      );

      const separatorHeight = 16;
      const neededHeight = pageAyahs.length > 0 ? ayahHeight + separatorHeight : ayahHeight;

      if (neededHeight > remainingHeight && pageAyahs.length > 0) {
        break;
      }

      pageAyahs.push(arabicAyah);
      remainingHeight -= neededHeight;
      currentIndex++;
    }

    if (pageAyahs.length === 0) {
      pageAyahs.push(arabicAyahs[currentIndex]);
      currentIndex++;
    }

    pages.push({
      startAyah,
      endAyah: pageAyahs[pageAyahs.length - 1].ayah,
      ayahs: pageAyahs,
    });
  }

  return pages;
}
