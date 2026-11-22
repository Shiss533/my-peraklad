export interface TranslationUnit {
  id: string;
  source: string;
  target: string;
  timestamp: number;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  translation: string;
  timestamp: number;
}

export interface Sentence {
  id: string;
  text: string;
  translation: string;
  index: number;
}

export interface MatchResult {
  source: string;
  target: string;
  similarity: number;
  type: 'exact' | 'fuzzy' | 'glossary';
}

export interface AppData {
  translationMemory: TranslationUnit[];
  glossary: GlossaryEntry[];
  sentences: Sentence[];
  currentSentenceIndex: number;
}
