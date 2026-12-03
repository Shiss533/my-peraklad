import { TranslationUnit, GlossaryEntry } from '../types';
import * as XLSX from 'xlsx';

// Export translation memory to TSV
export function exportTMtoTSV(tm: TranslationUnit[]): string {
  return tm.map(u => `${u.source}\t${u.target}`).join('\n');
}

// Export glossary to TSV
export function exportGlossaryToTSV(glossary: GlossaryEntry[]): string {
  return glossary.map(g => `${g.term}\t${g.translation}`).join('\n');
}

// Export translation to TSV
export function exportTranslationToTSV(
  sentences: { text: string; translation: string }[]
): string {
  return sentences.map(s => `${s.text}\t${s.translation}`).join('\n');
}

// Parse TSV to translation units
export function parseTSVtoTM(text: string): TranslationUnit[] {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.map((line, idx) => {
    const parts = line.split('\t');
    return {
      id: `imported_tm_${Date.now()}_${idx}`,
      source: parts[0] || '',
      target: parts[1] || '',
      timestamp: Date.now(),
    };
  }).filter(u => u.source && u.target);
}

// Parse TSV to glossary entries
export function parseTSVtoGlossary(text: string): GlossaryEntry[] {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.map((line, idx) => {
    const parts = line.split('\t');
    return {
      id: `imported_gl_${Date.now()}_${idx}`,
      term: parts[0] || '',
      translation: parts[1] || '',
      timestamp: Date.now(),
    };
  }).filter(g => g.term && g.translation);
}

// Parse Excel file to translation units
export function parseExcelToTM(data: ArrayBuffer): TranslationUnit[] {
  const workbook = XLSX.read(data, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: string[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  return rows
    .filter(row => row.length >= 2 && row[0] && row[1])
    .map((row, idx) => ({
      id: `imported_tm_${Date.now()}_${idx}`,
      source: String(row[0]),
      target: String(row[1]),
      timestamp: Date.now(),
    }));
}

// Parse Excel file to glossary entries
export function parseExcelToGlossary(data: ArrayBuffer): GlossaryEntry[] {
  const workbook = XLSX.read(data, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: string[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  
  return rows
    .filter(row => row.length >= 2 && row[0] && row[1])
    .map((row, idx) => ({
      id: `imported_gl_${Date.now()}_${idx}`,
      term: String(row[0]),
      translation: String(row[1]),
      timestamp: Date.now(),
    }));
}

// Download text as file
export function downloadFile(content: string, filename: string, mimeType: string = 'text/plain'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Read file as text
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

// Read file as ArrayBuffer
export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
