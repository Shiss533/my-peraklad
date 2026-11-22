import { useState, useEffect, useCallback, useRef } from 'react';
import { TranslationUnit, GlossaryEntry, Sentence, MatchResult } from './types';
import { splitIntoSentences } from './utils/textSplitter';
import { findMatches, findGlossaryTerms } from './utils/fuzzyMatch';
import {
  loadTranslationMemory, saveTranslationMemory,
  loadGlossary, saveGlossary,
  loadSentences, saveSentences,
  loadCurrentIndex, saveCurrentIndex,
  exportAllData, importAllData,
} from './utils/storage';
import {
  exportTMtoTSV, exportGlossaryToTSV, exportTranslationToTSV,
  parseTSVtoTM, parseTSVtoGlossary,
  parseExcelToTM, parseExcelToGlossary,
  downloadFile, readFileAsText, readFileAsArrayBuffer,
} from './utils/importExport';
import { v4 as uuidv4 } from 'uuid';
import DesktopView from './components/DesktopView';
import MobileView from './components/MobileView';
import SettingsPanel from './components/SettingsPanel';

export default function App() {
  const [translationMemory, setTranslationMemory] = useState<TranslationUnit[]>(loadTranslationMemory);
  const [glossary, setGlossary] = useState<GlossaryEntry[]>(loadGlossary);
  const [sentences, setSentences] = useState<Sentence[]>(loadSentences);
  const [currentIndex, setCurrentIndex] = useState<number>(loadCurrentIndex);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showSettings, setShowSettings] = useState(false);
  const [notification, setNotification] = useState<string>('');

  // Detect mobile/desktop
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Save to localStorage on changes
  useEffect(() => { saveTranslationMemory(translationMemory); }, [translationMemory]);
  useEffect(() => { saveGlossary(glossary); }, [glossary]);
  useEffect(() => { saveSentences(sentences); }, [sentences]);
  useEffect(() => { saveCurrentIndex(currentIndex); }, [currentIndex]);

  // Update matches when current sentence changes
  useEffect(() => {
    if (sentences.length > 0 && currentIndex < sentences.length) {
      const source = sentences[currentIndex].text;
      const m = findMatches(source, translationMemory, glossary, 0.4);
      setMatches(m);
    } else {
      setMatches([]);
    }
  }, [currentIndex, sentences, translationMemory, glossary]);

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  }, []);

  // Import source text
  const importSourceText = useCallback(async (text: string) => {
    const parts = splitIntoSentences(text);
    const newSentences: Sentence[] = parts.map((t, i) => ({
      id: uuidv4(),
      text: t,
      translation: '',
      index: i,
    }));
    setSentences(newSentences);
    setCurrentIndex(0);
    showNotification(`Импортировано ${newSentences.length} предложений`);
  }, [showNotification]);

  // Import from clipboard
  const importFromClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        await importSourceText(text);
      }
    } catch {
      showNotification('Не удалось прочитать буфер обмена');
    }
  }, [importSourceText, showNotification]);

  // Import from file
  const importFromFile = useCallback(async (file: File) => {
    try {
      const text = await readFileAsText(file);
      await importSourceText(text);
    } catch {
      showNotification('Ошибка чтения файла');
    }
  }, [importSourceText, showNotification]);

  // Update translation for current sentence
  const updateTranslation = useCallback((translation: string) => {
    setSentences(prev => {
      const updated = [...prev];
      if (currentIndex < updated.length) {
        updated[currentIndex] = { ...updated[currentIndex], translation };
      }
      return updated;
    });
  }, [currentIndex]);

  // Save current translation to TM
  const saveToTM = useCallback(() => {
    if (currentIndex >= sentences.length) return;
    const sentence = sentences[currentIndex];
    if (!sentence.translation.trim()) return;

    const existing = translationMemory.find(
      u => u.source === sentence.text
    );
    
    if (existing) {
      setTranslationMemory(prev => prev.map(u =>
        u.id === existing.id ? { ...u, target: sentence.translation, timestamp: Date.now() } : u
      ));
    } else {
      const newUnit: TranslationUnit = {
        id: uuidv4(),
        source: sentence.text,
        target: sentence.translation,
        timestamp: Date.now(),
      };
      setTranslationMemory(prev => [...prev, newUnit]);
    }
    showNotification('Сохранено в базу переводов');
  }, [currentIndex, sentences, translationMemory, showNotification]);

  // Add to glossary
  const addToGlossary = useCallback((term: string, translation: string) => {
    if (!term.trim() || !translation.trim()) return;
    
    const existing = glossary.find(g => g.term.toLowerCase() === term.toLowerCase());
    if (existing) {
      setGlossary(prev => prev.map(g =>
        g.id === existing.id ? { ...g, translation, timestamp: Date.now() } : g
      ));
    } else {
      const newEntry: GlossaryEntry = {
        id: uuidv4(),
        term: term.trim(),
        translation: translation.trim(),
        timestamp: Date.now(),
      };
      setGlossary(prev => [...prev, newEntry]);
    }
    showNotification(`"${term}" добавлен в глоссарий`);
  }, [glossary, showNotification]);

  // Navigation
  const goToSentence = useCallback((index: number) => {
    if (index >= 0 && index < sentences.length) {
      setCurrentIndex(index);
    }
  }, [sentences.length]);

  const nextSentence = useCallback(() => {
    if (currentIndex < sentences.length - 1) {
      // Auto-save current translation to TM
      if (sentences[currentIndex]?.translation.trim()) {
        saveToTM();
      }
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, sentences, saveToTM]);

  const prevSentence = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex]);

  // Import TM from file
  const importTM = useCallback(async (file: File) => {
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const buffer = await readFileAsArrayBuffer(file);
        const units = parseExcelToTM(buffer);
        setTranslationMemory(prev => [...prev, ...units]);
        showNotification(`Импортировано ${units.length} записей в TM`);
      } else {
        const text = await readFileAsText(file);
        const units = parseTSVtoTM(text);
        setTranslationMemory(prev => [...prev, ...units]);
        showNotification(`Импортировано ${units.length} записей в TM`);
      }
    } catch {
      showNotification('Ошибка импорта TM');
    }
  }, [showNotification]);

  // Import glossary from file
  const importGlossary = useCallback(async (file: File) => {
    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const buffer = await readFileAsArrayBuffer(file);
        const entries = parseExcelToGlossary(buffer);
        setGlossary(prev => [...prev, ...entries]);
        showNotification(`Импортировано ${entries.length} терминов в глоссарий`);
      } else {
        const text = await readFileAsText(file);
        const entries = parseTSVtoGlossary(text);
        setGlossary(prev => [...prev, ...entries]);
        showNotification(`Импортировано ${entries.length} терминов в глоссарий`);
      }
    } catch {
      showNotification('Ошибка импорта глоссария');
    }
  }, [showNotification]);

  // Export functions
  const exportTM = useCallback(() => {
    const tsv = exportTMtoTSV(translationMemory);
    downloadFile(tsv, 'translation_memory.tsv', 'text/tab-separated-values');
    showNotification('TM экспортирован');
  }, [translationMemory, showNotification]);

  const exportGlossary = useCallback(() => {
    const tsv = exportGlossaryToTSV(glossary);
    downloadFile(tsv, 'glossary.tsv', 'text/tab-separated-values');
    showNotification('Глоссарий экспортирован');
  }, [glossary, showNotification]);

  const exportTranslation = useCallback(() => {
    const tsv = exportTranslationToTSV(sentences);
    downloadFile(tsv, 'translation.tsv', 'text/tab-separated-values');
    showNotification('Перевод экспортирован');
  }, [sentences, showNotification]);

  // Export/Import all data (for sync)
  const exportAll = useCallback(() => {
    const json = exportAllData();
    downloadFile(json, 'cat_data_backup.json', 'application/json');
    showNotification('Все данные экспортированы для синхронизации');
  }, [showNotification]);

  const importAll = useCallback(async (file: File) => {
    try {
      const text = await readFileAsText(file);
      if (importAllData(text)) {
        setTranslationMemory(loadTranslationMemory());
        setGlossary(loadGlossary());
        setSentences(loadSentences());
        setCurrentIndex(loadCurrentIndex());
        showNotification('Все данные импортированы');
      } else {
        showNotification('Ошибка импорта данных');
      }
    } catch {
      showNotification('Ошибка чтения файла');
    }
  }, [showNotification]);

  // Get glossary terms for current sentence
  const getGlossaryTerms = useCallback(() => {
    if (sentences.length === 0 || currentIndex >= sentences.length) return [];
    return findGlossaryTerms(sentences[currentIndex].text, glossary);
  }, [sentences, currentIndex, glossary]);

  // Apply match suggestion
  const applyMatch = useCallback((target: string) => {
    updateTranslation(target);
    showNotification('Подсказка применена');
  }, [updateTranslation, showNotification]);

  return (
    <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
      {/* Notification */}
      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg animate-pulse">
          {notification}
        </div>
      )}

      {/* Header */}
      <header className="bg-indigo-700 text-white px-4 py-2 flex items-center justify-between shadow-md flex-shrink-0">
        <h1 className="text-lg font-bold">CAT Translator</h1>
        <div className="flex items-center gap-2">
          {sentences.length > 0 && (
            <span className="text-sm opacity-80">
              {currentIndex + 1}/{sentences.length}
            </span>
          )}
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 hover:bg-indigo-600 rounded-lg transition-colors"
            title="Настройки"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
            </svg>
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {isMobile ? (
          <MobileView
            sentences={sentences}
            currentIndex={currentIndex}
            matches={matches}
            glossaryTerms={getGlossaryTerms()}
            onUpdateTranslation={updateTranslation}
            onNext={nextSentence}
            onPrev={prevSentence}
            onGoTo={goToSentence}
            onApplyMatch={applyMatch}
            onAddToGlossary={addToGlossary}
            onSaveToTM={saveToTM}
            onImportText={importSourceText}
            onImportFile={importFromFile}
          />
        ) : (
          <DesktopView
            sentences={sentences}
            currentIndex={currentIndex}
            matches={matches}
            glossary={glossary}
            glossaryTerms={getGlossaryTerms()}
            onUpdateTranslation={updateTranslation}
            onNext={nextSentence}
            onPrev={prevSentence}
            onGoTo={goToSentence}
            onApplyMatch={applyMatch}
            onAddToGlossary={addToGlossary}
            onSaveToTM={saveToTM}
            onImportClipboard={importFromClipboard}
            onImportFile={importFromFile}
            onImportText={importSourceText}
          />
        )}
      </main>

      {/* Settings Panel */}
      {showSettings && (
        <SettingsPanel
          onClose={() => setShowSettings(false)}
          onImportTM={importTM}
          onImportGlossary={importGlossary}
          onExportTM={exportTM}
          onExportGlossary={exportGlossary}
          onExportTranslation={exportTranslation}
          onExportAll={exportAll}
          onImportAll={importAll}
          tmCount={translationMemory.length}
          glossaryCount={glossary.length}
          sentenceCount={sentences.length}
        />
      )}
    </div>
  );
}
