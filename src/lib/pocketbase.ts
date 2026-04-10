import PocketBase from 'pocketbase';
import type { Verse, SurahName, TranslationInfo, Surah } from '$lib/types';
import { pocketBaseConfig } from '$lib/config';

let pb: PocketBase | null = null;

function getClient(): PocketBase {
  if (!pb) {
    pb = new PocketBase(pocketBaseConfig.url);
  }
  return pb;
}

interface RawSurah {
  id: string;
  surah_num: number;
  name_en: string;
  name_english: string;
  name_ar: string;
}

interface RawArabicVerse {
  id: string;
  serial: number;
  surah: number;
  ayah: number;
  text: string;
}

interface RawTranslationInfo {
  id: string;
  name: string;
  language: string;
  translator: string;
  collection_name: string;
  created: Date;
  updated: Date;
}

interface RawTranslationVerse {
  id: string;
  serial: number;
  surah: number;
  ayah: number;
  text: string;
}

interface PagedResult<T> {
  items: T[];
  totalPages: number;
  totalItems: number;
}

export async function fetchSurahNames(): Promise<SurahName[]> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.surahNames).getFullList<RawSurah>({
      sort: 'surah_num',
    });
    return records.map(r => ({
      surah: r.surah_num,
      name: r.name_en,
    }));
  } catch {
    return [];
  }
}

export async function fetchSurahs(): Promise<Surah[]> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.surahNames).getFullList<RawSurah>({
      sort: 'surah_num',
    });
    return records.map(r => ({
      id: r.id,
      surah_num: r.surah_num,
      name_en: r.name_en,
      name_english: r.name_english,
      name_ar: r.name_ar,
    }));
  } catch {
    return [];
  }
}

export async function fetchArabicVersesForSurah(surahNum: number): Promise<Verse[]> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.quranArabic).getFullList<RawArabicVerse>({
      filter: `surah = ${surahNum}`,
      sort: 'serial',
    });
    return records.map(r => ({
      surah: r.surah,
      verse: r.ayah,
      text: r.text,
    }));
  } catch {
    return [];
  }
}

export async function fetchTranslationVersesForSurah(collectionName: string, surahNum: number): Promise<Verse[]> {
  try {
    const client = getClient();
    const records = await client.collection(collectionName).getFullList<RawTranslationVerse>({
      filter: `surah = ${surahNum}`,
      sort: 'serial',
    });
    return records.map(r => ({
      surah: r.surah,
      verse: r.ayah,
      text: r.text,
    }));
  } catch {
    return [];
  }
}

export async function fetchArabicVersesForSurahRange(surahNum: number, fromVerse: number, toVerse: number): Promise<Verse[]> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.quranArabic).getFullList<RawArabicVerse>({
      filter: `surah = ${surahNum} && ayah >= ${fromVerse} && ayah <= ${toVerse}`,
      sort: 'serial',
    });
    return records.map(r => ({
      surah: r.surah,
      verse: r.ayah,
      text: r.text,
    }));
  } catch {
    return [];
  }
}

export async function fetchTranslationVersesForSurahRange(collectionName: string, surahNum: number, fromVerse: number, toVerse: number): Promise<Verse[]> {
  try {
    const client = getClient();
    const records = await client.collection(collectionName).getFullList<RawTranslationVerse>({
      filter: `surah = ${surahNum} && ayah >= ${fromVerse} && ayah <= ${toVerse}`,
      sort: 'serial',
    });
    return records.map(r => ({
      surah: r.surah,
      verse: r.ayah,
      text: r.text,
    }));
  } catch {
    return [];
  }
}

export async function fetchArabicVerses(page: number = 1, perPage: number = 500): Promise<PagedResult<Verse>> {
  try {
    const client = getClient();
    const result = await client.collection(pocketBaseConfig.collections.quranArabic).getList<RawArabicVerse>(page, perPage, {
      sort: 'serial',
    });
    return {
      items: result.items.map(r => ({
        surah: r.surah,
        verse: r.ayah,
        text: r.text,
      })),
      totalPages: result.totalPages,
      totalItems: result.totalItems,
    };
  } catch {
    return { items: [], totalPages: 0, totalItems: 0 };
  }
}

export async function fetchTranslationInfos(): Promise<TranslationInfo[]> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.quranTranslations).getFullList<RawTranslationInfo>({
      sort: 'name',
    });
    return records.map(r => ({
      id: r.id,
      name: r.name,
      translator: r.translator,
      collection: r.collection_name,
    }));
  } catch {
    return [];
  }
}

export async function fetchTranslationVerses(collectionName: string, page: number = 1, perPage: number = 500): Promise<PagedResult<Verse>> {
  try {
    const client = getClient();
    const result = await client.collection(collectionName).getList<RawTranslationVerse>(page, perPage, {
      sort: 'serial',
    });
    return {
      items: result.items.map(r => ({
        surah: r.surah,
        verse: r.ayah,
        text: r.text,
      })),
      totalPages: result.totalPages,
      totalItems: result.totalItems,
    };
  } catch {
    return { items: [], totalPages: 0, totalItems: 0 };
  }
}

export async function isPocketBaseAvailable(): Promise<boolean> {
  try {
    const client = getClient();
    await client.health.check();
    return true;
  } catch {
    return false;
  }
}

interface RawWordEntry {
  id: string;
  word: string;
  english_meaning: string;
}

export async function fetchWordMeaning(word: string): Promise<string | null> {
  try {
    const client = getClient();
    const records = await client.collection(pocketBaseConfig.collections.quranWords).getList<RawWordEntry>(1, 1, {
      filter: `word = "${word}"`,
    });
    if (records.items.length > 0) {
      return records.items[0].english_meaning;
    }
    return null;
  } catch {
    return null;
  }
}
