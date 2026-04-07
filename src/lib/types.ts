export interface Ayah {
  ayah: number;
  text: string;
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
}

export interface PageContent {
  startAyah: number;
  endAyah: number;
  ayahs: Ayah[];
}
