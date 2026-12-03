import { TranslationUnit, GlossaryEntry, Sentence } from '../types';

const STORAGE_KEYS = {
  TRANSLATION_MEMORY: 'cat_tm',
  GLOSSARY: 'cat_glossary',
  SENTENCES: 'cat_sentences',
  CURRENT_INDEX: 'cat_current_index',
};

export function loadTranslationMemory(): TranslationUnit[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.TRANSLATION_MEMORY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveTranslationMemory(tm: TranslationUnit[]): void {
  localStorage.setItem(STORAGE_KEYS.TRANSLATION_MEMORY, JSON.stringify(tm));
}

export function loadGlossary(): GlossaryEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.GLOSSARY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveGlossary(glossary: GlossaryEntry[]): void {
  localStorage.setItem(STORAGE_KEYS.GLOSSARY, JSON.stringify(glossary));
}

export function loadSentences(): Sentence[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SENTENCES);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveSentences(sentences: Sentence[]): void {
  localStorage.setItem(STORAGE_KEYS.SENTENCES, JSON.stringify(sentences));
}

export function loadCurrentIndex(): number {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_INDEX);
    return data ? parseInt(data, 10) : 0;
  } catch {
    return 0;
  }
}

export function saveCurrentIndex(index: number): void {
  localStorage.setItem(STORAGE_KEYS.CURRENT_INDEX, index.toString());
}

export function exportAllData(): string {
  const data = {
    translationMemory: loadTranslationMemory(),
    glossary: loadGlossary(),
    sentences: loadSentences(),
    currentIndex: loadCurrentIndex(),
    exportDate: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importAllData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.translationMemory) saveTranslationMemory(data.translationMemory);
    if (data.glossary) saveGlossary(data.glossary);
    if (data.sentences) saveSentences(data.sentences);
    if (data.currentIndex !== undefined) saveCurrentIndex(data.currentIndex);
    return true;
  } catch {
    return false;
  }
}
