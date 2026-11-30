import { useState, useRef, useCallback, useEffect } from 'react';
import { Sentence, MatchResult } from '../types';

interface Props {
  sentences: Sentence[];
  currentIndex: number;
  matches: MatchResult[];
  glossaryTerms: { term: string; translation: string; start: number; end: number }[];
  onUpdateTranslation: (translation: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onGoTo: (index: number) => void;
  onApplyMatch: (target: string) => void;
  onAddToGlossary: (term: string, translation: string) => void;
  onSaveToTM: () => void;
  onImportClipboard: () => void;
  onImportFile: (file: File) => void;
  onImportText?: (text: string) => void;
}

export default function DesktopView({
  sentences, currentIndex, matches, glossaryTerms,
  onUpdateTranslation, onNext, onPrev, onGoTo,
  onApplyMatch, onAddToGlossary, onSaveToTM,
  onImportClipboard, onImportFile, onImportText,
}: Props) {
  const [selectedText, setSelectedText] = useState('');
  const [showAddTerm, setShowAddTerm] = useState(false);
  const [termTranslation, setTermTranslation] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Enter or Cmd+Enter - next sentence
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        onNext();
      }
      // Ctrl+S - save to TM
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        onSaveToTM();
      }
      // Alt+Down - next sentence
      if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        onNext();
      }
      // Alt+Up - prev sentence
      if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        onPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onSaveToTM]);

  const currentSentence = sentences[currentIndex];

  // Handle text selection for glossary
  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      setSelectedText(selection.toString().trim());
      setShowAddTerm(true);
      setTermTranslation('');
    }
  }, []);

  const handleAddTerm = () => {
    if (selectedText && termTranslation) {
      onAddToGlossary(selectedText, termTranslation);
      setShowAddTerm(false);
      setSelectedText('');
      setTermTranslation('');
    }
  };

  // Render source text with glossary highlights
  const renderSourceWithHighlights = (text: string) => {
    if (glossaryTerms.length === 0) return <span>{text}</span>;

    const parts: JSX.Element[] = [];
    let lastEnd = 0;

    for (const gt of glossaryTerms) {
      if (gt.start > lastEnd) {
        parts.push(<span key={`t-${lastEnd}`}>{text.slice(lastEnd, gt.start)}</span>);
      }
      parts.push(
        <span
          key={`g-${gt.start}`}
          className="underline decoration-orange-400 decoration-2 font-medium cursor-help"
          title={gt.translation}
        >
          {text.slice(gt.start, gt.end)}
        </span>
      );
      lastEnd = gt.end;
    }
    if (lastEnd < text.length) {
      parts.push(<span key={`t-${lastEnd}`}>{text.slice(lastEnd)}</span>);
    }

    return <>{parts}</>;
  };

  // We need a prop for importing text directly
  const [directText, setDirectText] = useState('');

  // Empty state
  if (sentences.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4 max-w-lg w-full px-6">
          <div className="text-5xl">📝</div>
          <h2 className="text-2xl font-bold text-gray-700">Начните перевод</h2>
          <p className="text-gray-500 text-sm">
            Вставьте текст, загрузите файл или прочитайте из буфера обмена
          </p>
          <textarea
            value={directText}
            onChange={(e) => setDirectText(e.target.value)}
            placeholder="Вставьте текст для перевода сюда..."
            className="w-full h-40 p-4 border-2 border-dashed border-gray-300 rounded-xl text-sm resize-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-left"
          />
          <div className="flex gap-3 justify-center flex-wrap">
            <button
              onClick={() => {
                if (directText.trim() && onImportText) {
                  onImportText(directText);
                  setDirectText('');
                }
              }}
              disabled={!directText.trim() || !onImportText}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-40"
            >
              ✓ Начать перевод
            </button>
            <button
              onClick={onImportClipboard}
              className="px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
            >
              📋 Из буфера
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
            >
              📄 Файл
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Matches panel */}
      <div className="bg-white border-b px-4 py-2 flex-shrink-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-gray-600">Совпадения и глоссарий</h3>
          {selectedText && showAddTerm && (
            <div className="flex items-center gap-2 bg-yellow-50 px-3 py-1 rounded-lg border border-yellow-200">
              <span className="text-sm text-yellow-800">«{selectedText}» →</span>
              <input
                type="text"
                value={termTranslation}
                onChange={(e) => setTermTranslation(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTerm()}
                placeholder="перевод"
                className="px-2 py-1 border rounded text-sm w-32"
                autoFocus
              />
              <button
                onClick={handleAddTerm}
                className="px-2 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600"
              >
                ✓
              </button>
              <button
                onClick={() => { setShowAddTerm(false); setSelectedText(''); }}
                className="px-2 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400"
              >
                ✕
              </button>
            </div>
          )}
        </div>
        {matches.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {matches.map((m, i) => (
              <button
                key={i}
                onClick={() => onApplyMatch(m.target)}
                className={`flex-shrink-0 px-3 py-1 rounded-lg text-sm border transition-all hover:shadow-md ${
                  m.type === 'exact'
                    ? 'bg-green-50 border-green-300 text-green-800'
                    : 'bg-blue-50 border-blue-300 text-blue-800'
                }`}
                title={`${Math.round(m.similarity * 100)}% совпадение`}
              >
                <span className="font-medium">{m.target}</span>
                <span className="ml-2 opacity-60 text-xs">
                  {m.type === 'exact' ? '100%' : `${Math.round(m.similarity * 100)}%`}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">Совпадений не найдено</p>
        )}
      </div>

      {/* Main translation area */}
      <div className="flex-1 overflow-hidden flex">
        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-gray-100 z-10">
              <tr>
                <th className="w-8 px-2 py-2 text-xs text-gray-500 border-b">#</th>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600 border-b">Оригинал</th>
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-600 border-b">Перевод</th>
              </tr>
            </thead>
            <tbody>
              {sentences.map((s, i) => (
                <tr
                  key={s.id}
                  onClick={() => onGoTo(i)}
                  className={`cursor-pointer transition-colors ${
                    i === currentIndex
                      ? 'bg-indigo-50 border-l-4 border-l-indigo-500'
                      : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <td className="px-2 py-3 text-xs text-gray-400 text-center border-b">
                    {i + 1}
                  </td>
                  <td
                    className="px-4 py-3 text-sm border-b select-text"
                    onMouseUp={i === currentIndex ? handleMouseUp : undefined}
                  >
                    {i === currentIndex ? renderSourceWithHighlights(s.text) : s.text}
                  </td>
                  <td className="px-4 py-3 border-b">
                    {i === currentIndex ? (
                      <textarea
                        value={s.translation}
                        onChange={(e) => onUpdateTranslation(e.target.value)}
                        className="w-full min-h-[60px] p-2 border rounded text-sm resize-y focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
                        placeholder="Введите перевод..."
                      />
                    ) : (
                      <span className={`text-sm ${s.translation ? 'text-gray-800' : 'text-gray-300 italic'}`}>
                        {s.translation || '—'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-white border-t px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex gap-2 items-center">
          <button
            onClick={onPrev}
            disabled={currentIndex === 0}
            className="px-3 py-1.5 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ← Назад
          </button>
          <button
            onClick={onNext}
            disabled={currentIndex >= sentences.length - 1}
            className="px-3 py-1.5 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Далее →
          </button>
          <span className="text-xs text-gray-400 ml-2 hidden lg:inline">
            Alt+↑↓ навигация · Ctrl+S сохранить · Ctrl+Enter далее
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onSaveToTM}
            disabled={!currentSentence?.translation.trim()}
            className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm hover:bg-green-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            💾 В TM
          </button>
          <button
            onClick={onImportClipboard}
            className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-lg text-sm hover:bg-indigo-200 transition-colors"
          >
            📋 Вставить
          </button>
        </div>
      </div>
    </div>
  );
}
