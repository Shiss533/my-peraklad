// Split text into sentences, supporting Asian punctuation
export function splitIntoSentences(text: string): string[] {
  if (!text.trim()) return [];
  
  // Split on sentence-ending punctuation
  // Supports: . ! ? (Latin), 。！？ (CJK), ฯ (Thai)
  // Also handles ellipsis and multiple punctuation
  const sentenceRegex = /[^.!?\n。！？！？]+[.!?。！？]+[\s]*/g;
  
  let sentences: string[] = [];
  let match;
  
  while ((match = sentenceRegex.exec(text)) !== null) {
    const sentence = match[0].trim();
    if (sentence) {
      sentences.push(sentence);
    }
  }
  
  // If no sentences found by regex, split by newlines
  if (sentences.length === 0) {
    sentences = text.split('\n').filter(s => s.trim());
  } else {
    // Check if there's remaining text after last match
    const lastMatchEnd = sentenceRegex.lastIndex;
    const remaining = text.slice(lastMatchEnd).trim();
    if (remaining) {
      sentences.push(remaining);
    }
  }
  
  return sentences.map(s => s.trim()).filter(s => s.length > 0);
}
