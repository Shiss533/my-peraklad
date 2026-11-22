import { TranslationUnit, GlossaryEntry, MatchResult } from '../types';

// Calculate Levenshtein distance between two strings
function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

// Calculate similarity ratio (0-1)
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  
  const distance = levenshtein(a.toLowerCase(), b.toLowerCase());
  return 1 - distance / maxLen;
}

// Find matches in translation memory
export function findMatches(
  source: string,
  translationMemory: TranslationUnit[],
  glossary: GlossaryEntry[],
  threshold: number = 0.5
): MatchResult[] {
  const results: MatchResult[] = [];
  
  if (!source.trim()) return results;
  
  // Search translation memory
  for (const unit of translationMemory) {
    const sim = similarity(source, unit.source);
    if (sim >= threshold) {
      results.push({
        source: unit.source,
        target: unit.target,
        similarity: sim,
        type: sim === 1 ? 'exact' : 'fuzzy'
      });
    }
  }
  
  // Sort by similarity descending
  results.sort((a, b) => b.similarity - a.similarity);
  
  return results.slice(0, 10); // Limit to top 10
}

// Find glossary terms in text
export function findGlossaryTerms(
  text: string,
  glossary: GlossaryEntry[]
): { term: string; translation: string; start: number; end: number }[] {
  const found: { term: string; translation: string; start: number; end: number }[] = [];
  
  if (!text.trim() || glossary.length === 0) return found;
  
  const lowerText = text.toLowerCase();
  
  // Sort by length descending to match longer terms first
  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
  
  for (const entry of sorted) {
    const lowerTerm = entry.term.toLowerCase();
    let startPos = 0;
    
    while (true) {
      const idx = lowerText.indexOf(lowerTerm, startPos);
      if (idx === -1) break;
      
      // Check if this position overlaps with already found terms
      const overlaps = found.some(f => 
        (idx >= f.start && idx < f.end) || 
        (idx + entry.term.length > f.start && idx + entry.term.length <= f.end)
      );
      
      if (!overlaps) {
        found.push({
          term: text.slice(idx, idx + entry.term.length),
          translation: entry.translation,
          start: idx,
          end: idx + entry.term.length
        });
      }
      
      startPos = idx + 1;
    }
  }
  
  // Sort by position
  found.sort((a, b) => a.start - b.start);
  
  return found;
}
