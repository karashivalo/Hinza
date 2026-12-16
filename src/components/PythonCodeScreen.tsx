import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import appPyRaw from '../../streamlit_app/app.py?raw';
import databasePyRaw from '../../streamlit_app/database.py?raw';
import requirementsTxtRaw from '../../streamlit_app/requirements.txt?raw';
import type { Translations } from '../i18n';

interface PythonCodeScreenProps {
  t: Translations;
}

type CodeFileKey = 'app.py' | 'database.py' | 'requirements.txt';

const FILE_META: Record<
  CodeFileKey,
  { title: string; content: string }
> = {
  'app.py': {
    title: 'app.py',
    content: appPyRaw,
  },
  'database.py': {
    title: 'database.py',
    content: databasePyRaw,
  },
  'requirements.txt': {
    title: 'requirements.txt',
    content: requirementsTxtRaw,
  },
};

export function PythonCodeScreen({ t }: PythonCodeScreenProps) {
  const [activeFile, setActiveFile] = useState<CodeFileKey>('app.py');
  const [copied, setCopied] = useState(false);

  const currentFile = FILE_META[activeFile];
  const fileSummaries: Record<CodeFileKey, string> = {
    'app.py': t.python.fileSummaries.app,
    'database.py': t.python.fileSummaries.database,
    'requirements.txt': t.python.fileSummaries.requirements,
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section aria-label={t.python.title} className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
          {t.python.title}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-3xl">
          {t.python.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {t.python.explanations.map((item) => (
          <div
            key={item.step}
            className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 space-y-2"
          >
            <h2 className="text-base font-extrabold text-[var(--text-main)]">{item.step}</h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={t.python.fileListLabel}
            className="inline-flex items-center p-1 bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl"
          >
            {(Object.keys(FILE_META) as CodeFileKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeFile === key}
                onClick={() => setActiveFile(key)}
                className={`min-h-[42px] px-3.5 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFile === key
                    ? 'bg-[#0B5C8E] text-white shadow-sm'
                    : 'text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--border-card)] hover:bg-[var(--bg-subtle)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#2E8B57]" aria-hidden="true" />
                <span>{t.python.copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t.python.copyLabel} {currentFile.title}
                </span>
              </>
            )}
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[var(--border-card)] text-sm text-[var(--text-muted)] bg-[var(--bg-card)]">
          <strong className="text-[var(--text-main)]">{currentFile.title}:</strong>{' '}
          {fileSummaries[activeFile]}
        </div>

        <pre className="p-5 bg-slate-950 text-slate-100 text-xs sm:text-sm leading-relaxed overflow-x-auto max-h-[540px]">
          <code>{currentFile.content}</code>
        </pre>
      </div>
    </section>
  );
}
