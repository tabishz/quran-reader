import type { PocketBaseConfig, AppConfig } from './types';

export const pocketBaseConfig: PocketBaseConfig = {
  url: 'https://base.n.truthful.men/',
  collections: {
    quranArabic: 'quran_arabic',
    quranTranslations: 'quran_translations',
    surahNames: 'quran_surahs',
    quranWords: 'quran_words',
  },
};

export const appConfig: AppConfig = {
  useHash: false, // Set to false for path-based routing (e.g. /1/1)
  surahPrefix: '', // Set to '' to remove the /surah/ prefix (e.g. /1/1 vs /surah/1/1)
};
