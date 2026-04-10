export const pocketBaseConfig: PocketBaseConfig = {
  url: 'https://base.n.truthful.men/',
  collections: {
    quranArabic: 'quran_arabic',
    quranTranslations: 'quran_translations',
    surahNames: 'quran_surahs',
    quranWords: 'quran_words',
  },
};

export interface PocketBaseConfig {
  url: string;
  collections: {
    quranArabic: string;
    quranTranslations: string;
    surahNames: string;
    quranWords: string;
  };
}
