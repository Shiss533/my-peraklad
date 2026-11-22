import { useState, useRef, useCallback } from 'react';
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
  onImportText?: (text: string) => void;
  onImportFile?: (file: File) => void;
}

export default function MobileView({
  sentences, currentIndex, matches, glossaryTerms,
  onUpdateTranslation, onNext, onPrev, onGoTo,
  onApplyMatch, onAddToGlossary, onSaveToTM,
  onImportText, onImportFile,
}: Props) {
  const [selectedText, setSelectedText] = useState('');
  const [showAddTerm, setShowAddTerm] = useState(false);
  const [termTranslation, setTermTranslation] = useState('');
  const [showMatches, setShowMatches] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<{ term: string; translation: string; x: number; y: number } | null>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Swipe navigation
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(diff) > 80) {
      if (diff > 0) onPrev();
      else onNext();
    }
    setTouchStart(null);
  };

  const currentSentence = sentences[currentIndex];

  // Handle text selection for glossary
  const handleTextSelect = useCallback(() => {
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

  // Handle glossary term tap
  const handleGlossaryTap = (term: string, translation: string, e: React.TouchEvent | React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setActiveTooltip({
      term,
      translation,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
    setTimeout(() => setActiveTooltip(null), 3000);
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
          className="underline decoration-orange-400 decoration-2 font-medium"
          onClick={(e) => handleGlossaryTap(gt.term, gt.translation, e)}
          onTouchStart={(e) => handleGlossaryTap(gt.term, gt.translation, e)}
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

  // Empty state with text input
  if (sentences.length === 0) {
    return (
      <div className="h-full flex items-center justify-center px-6">
        <div className="text-center space-y-4 w-full max-w-sm">
          <div className="text-5xl">📝</div>
          <h2 className="text-xl font-bold text-gray-700">Начните перевод</h2>
          <p className="text-gray-500 text-sm">
            Вставьте текст для начала работы
          </p>
          <textarea
            id="mobile-text-input"
            placeholder="Вставьте или введите текст здесь..."
            className="w-full h-36 p-3 border-2 border-dashed border-gray-300 rounded-xl text-sm resize-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => {
                const el = document.getElementById('mobile-text-input') as HTMLTextAreaElement;
                if (el && el.value.trim() && onImportText) {
                  onImportText(el.value);
                }
              }}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              ✓ Начать
            </button>
            {onImportFile && (
              <label className="flex-1 py-2.5 bg-gray-600 text-white rounded-xl text-sm font-medium hover:bg-gray-700 transition-colors cursor-pointer text-center">
                📄 Файл
                <input
                  type="file"
                  accept=".txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportFile(file);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
          <button
            onClick={async () => {
              try {
                const text = await navigator.clipboard.readText();
                if (text && onImportText) {
                  onImportText(text);
                }
              } catch {
                // clipboard not available
              }
            }}
            className="w-full py-2.5 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200 transition-colors"
          >
            📋 Из буфера обмена
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col relative">
      {/* Tooltip for glossary */}
      {activeTooltip && (
        <div
          className="fixed z-50 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm shadow-xl animate-bounce"
          style={{
            left: Math.min(activeTooltip.x, window.innerWidth - 150),
            top: activeTooltip.y - 45,
            transform: 'translateX(-50%)',
          }}
        >
          <span className="font-bold">{activeTooltip.term}</span>
          <span className="mx-1">→</span>
          <span className="text-green-300">{activeTooltip.translation}</span>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full">
            <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900" />
          </div>
        </div>
      )}

      {/* Add term popup */}
      {showAddTerm && (
        <div className="fixed inset-0 bg-black/30 z-40 flex items-center justify-center px-6" onClick={() => setShowAddTerm(false)}>
          <div className="bg-white rounded-2xl p-4 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-sm text-gray-700 mb-2">Добавить в глоссарий</h3>
            <p className="text-sm text-gray-600 mb-3">
              Термин: <span className="font-bold text-indigo-700">«{selectedText}»</span>
            </p>
            <input
              type="text"
              value={termTranslation}
              onChange={(e) => setTermTranslation(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTerm()}
              placeholder="Введите перевод..."
              className="w-full px-3 py-2 border-2 rounded-xl text-sm focus:border-indigo-400 outline-none"
              autoFocus
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleAddTerm}
                className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700"
              >
                Добавить
              </button>
              <button
                onClick={() => { setShowAddTerm(false); setSelectedText(''); }}
                className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-300"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Matches panel (collapsible) */}
      {matches.length > 0 && (
        <div className="bg-white border-b flex-shrink-0">
          <button
            onClick={() => setShowMatches(!showMatches)}
            className="w-full px-4 py-2 flex items-center justify-between text-sm"
          >
            <span className="font-medium text-gray-600">
              💡 Подсказки ({matches.length})
            </span>
            <span className="text-gray-400">{showMatches ? '▲' : '▼'}</span>
          </button>
          {showMatches && (
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
              {matches.map((m, i) => (
                <button
                  key={i}
                  onClick={() => onApplyMatch(m.target)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border ${
                    m.type === 'exact'
                      ? 'bg-green-50 border-green-300 text-green-800'
                      : 'bg-blue-50 border-blue-300 text-blue-800'
                  }`}
                >
                  {m.target}
                  <span className="ml-1 opacity-60">
                    {m.type === 'exact' ? '100%' : `${Math.round(m.similarity * 100)}%`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Card */}
      <div
        className="flex-1 overflow-auto px-4 py-4"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="max-w-md mx-auto space-y-4">
          {/* Progress */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{currentIndex + 1} из {sentences.length}</span>
            <div className="flex-1 mx-3 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${((currentIndex + 1) / sentences.length) * 100}%` }}
              />
            </div>
            <span>{Math.round(((currentIndex + 1) / sentences.length) * 100)}%</span>
          </div>

          {/* Source card */}
          <div className="bg-white rounded-2xl shadow-sm border p-4">
            <div className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">Оригинал</div>
            <div
              className="text-base text-gray-800 leading-relaxed select-text"
              onMouseUp={handleTextSelect}
              onTouchEnd={handleTextSelect}
            >
              {currentSentence ? renderSourceWithHighlights(currentSentence.text) : ''}
            </div>
          </div>

          {/* Translation card */}
          <div className="bg-white rounded-2xl shadow-sm border p-4">
            <div className="text-xs text-gray-400 mb-2 font-medium uppercase tracking-wide">Перевод</div>
            <textarea
              ref={textareaRef}
              value={currentSentence?.translation || ''}
              onChange={(e) => onUpdateTranslation(e.target.value)}
              className="w-full min-h-[100px] p-3 border-2 border-gray-200 rounded-xl text-base resize-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
              placeholder="Введите перевод..."
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={onSaveToTM}
              disabled={!currentSentence?.translation.trim()}
              className="flex-1 py-2.5 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              💾 Сохранить
            </button>
            <button
              onClick={() => {
                if (currentSentence?.translation.trim()) onSaveToTM();
                onNext();
              }}
              disabled={currentIndex >= sentences.length - 1}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Далее →
            </button>
          </div>

          {/* Sentence navigator */}
          <div className="flex flex-wrap gap-1 justify-center py-2">
            {sentences.map((s, i) => (
              <button
                key={s.id}
                onClick={() => onGoTo(i)}
                className={`w-7 h-7 rounded-lg text-xs font-medium transition-all ${
                  i === currentIndex
                    ? 'bg-indigo-600 text-white shadow-md scale-110'
                    : s.translation
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom navigation */}
      <div className="bg-white border-t px-4 py-3 flex items-center justify-between flex-shrink-0">
        <button
          onClick={onPrev}
          disabled={currentIndex === 0}
          className="px-4 py-2 bg-gray-100 rounded-xl text-sm font-medium hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ← Назад
        </button>
        <button
          onClick={onNext}
          disabled={currentIndex >= sentences.length - 1}
          className="px-4 py-2 bg-gray-100 rounded-xl text-sm font-medium hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          Далее →
        </button>
      </div>
    </div>
  );
}
