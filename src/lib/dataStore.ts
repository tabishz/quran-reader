import { writable } from 'svelte/store';
import type { Ayah } from '$lib/types';

export const arabicAyahs = writable<Ayah[]>([]);
export const englishAyahs = writable<Ayah[]>([]);
