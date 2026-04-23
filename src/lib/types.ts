export interface Verse {
  surah: number;
  verse: number;
  text: string;
}

export interface SurahName {
  surah: number;
  name: string;
}

export interface Surah {
  id: string;
  surah_num: number;
  name_en: string;
  name_english: string;
  name_ar: string;
}

export interface TranslationInfo {
  id: string;
  name: string;
  translator: string;
  collection: string;
}

export interface WordMeaning {
  word: string;
  meaning: string;
}

export interface Preferences {
  darkMode: boolean;
  showTranslation: boolean;
  showOnlyTranslation: boolean;
  arabicTextSize: number;
  translationTextSize: number;
  enableWordLookup: boolean;
  twoPageView: boolean;
  selectedTranslation: string;
}

export interface PageContent {
  surah: number;
  startVerse: number;
  endVerse: number;
  verses: Verse[];
}

export interface PocketBaseConfig {
  url: string;
  collections: {
    quranArabic: string;
    quranTranslations: string;
    surahNames: string;
    quranWords: string;
  };
}

export interface AppConfig {
  useHash: boolean;
  surahPrefix: string;
}
