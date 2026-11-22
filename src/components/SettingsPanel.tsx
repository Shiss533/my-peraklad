import { useRef } from 'react';

interface Props {
  onClose: () => void;
  onImportTM: (file: File) => void;
  onImportGlossary: (file: File) => void;
  onExportTM: () => void;
  onExportGlossary: () => void;
  onExportTranslation: () => void;
  onExportAll: () => void;
  onImportAll: (file: File) => void;
  tmCount: number;
  glossaryCount: number;
  sentenceCount: number;
}

export default function SettingsPanel({
  onClose, onImportTM, onImportGlossary,
  onExportTM, onExportGlossary, onExportTranslation,
  onExportAll, onImportAll,
  tmCount, glossaryCount, sentenceCount,
}: Props) {
  const tmInputRef = useRef<HTMLInputElement>(null);
  const glossaryInputRef = useRef<HTMLInputElement>(null);
  const allDataInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-800">⚙️ Настройки и данные</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-indigo-50 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-indigo-700">{tmCount}</div>
              <div className="text-xs text-indigo-500">Записей в TM</div>
            </div>
            <div className="bg-orange-50 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-orange-700">{glossaryCount}</div>
              <div className="text-xs text-orange-500">Терминов</div>
            </div>
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-green-700">{sentenceCount}</div>
              <div className="text-xs text-green-500">Предложений</div>
            </div>
          </div>

          {/* Import source text */}
          <section>
            <h3 className="font-semibold text-gray-700 mb-2">📄 Импорт текста</h3>
            <p className="text-xs text-gray-500 mb-2">
              Вставьте текст в поле на рабочем столе или используйте кнопку "Вставить" внизу.
            </p>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-sm text-gray-600">
                💡 На компьютере: нажмите "Вставить" для чтения из буфера обмена, или загрузите TXT-файл.
              </p>
              <p className="text-sm text-gray-600 mt-1">
                📱 На телефоне: используйте экспорт/импорт всех данных для синхронизации.
              </p>
            </div>
          </section>

          {/* Translation Memory */}
          <section>
            <h3 className="font-semibold text-gray-700 mb-2">📚 База переводов (TM)</h3>
            <div className="flex gap-2">
              <button
                onClick={onExportTM}
                disabled={tmCount === 0}
                className="flex-1 py-2 px-3 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 disabled:opacity-30 transition-colors"
              >
                📤 Экспорт TSV
              </button>
              <button
                onClick={() => tmInputRef.current?.click()}
                className="flex-1 py-2 px-3 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors"
              >
                📥 Импорт
              </button>
            </div>
            <input
              ref={tmInputRef}
              type="file"
              accept=".txt,.tsv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportTM(file);
                e.target.value = '';
              }}
            />
            <p className="text-xs text-gray-400 mt-1">Формат: TXT/TSV (табуляция) или Excel</p>
          </section>

          {/* Glossary */}
          <section>
            <h3 className="font-semibold text-gray-700 mb-2">📖 Глоссарий</h3>
            <div className="flex gap-2">
              <button
                onClick={onExportGlossary}
                disabled={glossaryCount === 0}
                className="flex-1 py-2 px-3 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 disabled:opacity-30 transition-colors"
              >
                📤 Экспорт TSV
              </button>
              <button
                onClick={() => glossaryInputRef.current?.click()}
                className="flex-1 py-2 px-3 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors"
              >
                📥 Импорт
              </button>
            </div>
            <input
              ref={glossaryInputRef}
              type="file"
              accept=".txt,.tsv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportGlossary(file);
                e.target.value = '';
              }}
            />
            <p className="text-xs text-gray-400 mt-1">Формат: TXT/TSV (табуляция) или Excel</p>
          </section>

          {/* Translation export */}
          <section>
            <h3 className="font-semibold text-gray-700 mb-2">📝 Экспорт перевода</h3>
            <button
              onClick={onExportTranslation}
              disabled={sentenceCount === 0}
              className="w-full py-2 px-3 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 disabled:opacity-30 transition-colors"
            >
              📤 Экспортировать перевод (TSV)
            </button>
          </section>

          {/* Sync */}
          <section>
            <h3 className="font-semibold text-gray-700 mb-2">🔄 Синхронизация</h3>
            <p className="text-xs text-gray-500 mb-2">
              Экспортируйте все данные в JSON-файл и загрузите на другом устройстве для синхронизации.
              Рекомендуется хранить файл в Google Drive.
            </p>
            <div className="flex gap-2">
              <button
                onClick={onExportAll}
                className="flex-1 py-2 px-3 bg-purple-100 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-200 transition-colors"
              >
                📤 Экспорт всех данных
              </button>
              <button
                onClick={() => allDataInputRef.current?.click()}
                className="flex-1 py-2 px-3 bg-purple-100 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-200 transition-colors"
              >
                📥 Импорт данных
              </button>
            </div>
            <input
              ref={allDataInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportAll(file);
                e.target.value = '';
              }}
            />
          </section>

          {/* Instructions */}
          <section className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-700 mb-2">💡 Как пользоваться</h3>
            <ul className="text-xs text-gray-600 space-y-1.5">
              <li>• <b>ПК:</b> Выделите текст в колонке оригинала → введите перевод термина → он добавится в глоссарий</li>
              <li>• <b>Телефон:</b> Нажмите на подсвеченный термин → появится подсказка с переводом</li>
              <li>• <b>Совпадения:</b> При переводе предложения автоматически ищутся похожие в базе</li>
              <li>• <b>Синхронизация:</b> Экспортируйте JSON → загрузите в Google Drive → импортируйте на другом устройстве</li>
              <li>• <b>Навигация:</b> На телефоне — свайп/кнопки. На ПК — клик по строке в таблице</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
