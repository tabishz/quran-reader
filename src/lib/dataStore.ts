import { writable } from 'svelte/store';
import type { Verse, SurahName, TranslationInfo } from '$lib/types';

export const arabicVerses = writable<Verse[]>([]);
export const translationVerses = writable<Verse[]>([]);
export const surahNames = writable<SurahName[]>([]);
export const translationInfos = writable<TranslationInfo[]>([]);
