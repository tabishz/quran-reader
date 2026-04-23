import { writable } from 'svelte/store';
import type { Preferences } from '$lib/types';

const STORAGE_KEY = 'quran-preferences';

const defaultPreferences: Preferences = {
  darkMode: false,
  showTranslation: true,
  showOnlyTranslation: false,
  arabicTextSize: 28,
  translationTextSize: 16,
  enableWordLookup: true,
  twoPageView: false,
  selectedTranslation: '',
};

function loadPreferences(): Preferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...defaultPreferences, ...JSON.parse(stored) };
    }
  } catch {
    // ignore
  }
  return defaultPreferences;
}

function savePreferences(prefs: Preferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export const preferences = writable<Preferences>(loadPreferences());

preferences.subscribe((prefs) => {
  savePreferences(prefs);
});
