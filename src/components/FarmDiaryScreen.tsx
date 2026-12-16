import { useState, type FormEvent } from 'react';
import { BookOpen, Calendar, Lock, Plus, Sprout, Trash2 } from 'lucide-react';
import type { Translations } from '../i18n';
import type { DiaryEntry, DiaryEntryType, PersonalProfile } from '../types';

interface FarmDiaryScreenProps {
  t: Translations;
  profile: PersonalProfile;
  entries: DiaryEntry[];
  onAddEntry: (entry: {
    entry_type: DiaryEntryType;
    crop: string;
    date: string;
    notes: string;
  }) => void;
  onDeleteEntry: (id: string) => void;
}

export function FarmDiaryScreen({
  t,
  profile,
  entries,
  onAddEntry,
  onDeleteEntry,
}: FarmDiaryScreenProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [entryType, setEntryType] = useState<DiaryEntryType>('planting');
  const [crop, setCrop] = useState(profile.crop || '');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!crop.trim()) {
      setFormError(t.diary.errCropRequired);
      return;
    }
    if (!date) {
      setFormError(t.diary.errDateRequired);
      return;
    }
    setFormError(null);
    onAddEntry({
      entry_type: entryType,
      crop: crop.trim(),
      date,
      notes: notes.trim(),
    });
    setNotes('');
  };

  return (
    <section aria-label={t.diary.title} className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-main)]">
          {t.diary.title}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-2xl">
          {t.diary.subtitle}
        </p>
        <div className="inline-flex items-center gap-2 text-sm font-bold text-[#2E8B57] dark:text-emerald-300">
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.common.privacyNote}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-lg font-extrabold text-[var(--text-main)] flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#2E8B57]" aria-hidden="true" />
            <span>{t.diary.addHeading}</span>
          </h2>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-500/10 border border-red-400/60 text-sm font-bold text-red-700 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[var(--text-main)] mb-1.5">
              {t.diary.typeLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['planting', 'harvest', 'observation'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEntryType(type)}
                  className={`min-h-[44px] px-2.5 text-xs font-extrabold rounded-xl border transition-colors cursor-pointer ${
                    entryType === type
                      ? 'bg-[#0B5C8E] text-white border-[#0B5C8E]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-main)] border-[var(--border-card)]'
                  }`}
                >
                  {t.diary.types[type]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="diary-crop"
              className="block text-sm font-bold text-[var(--text-main)]"
            >
              {t.common.cropLabel}
            </label>
            <input
              id="diary-crop"
              type="text"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              placeholder={t.add.cropPlaceholder}
              className="mt-1.5 w-full min-h-[48px] px-3.5 text-sm bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
            />
          </div>

          <div>
            <label
              htmlFor="diary-date"
              className="block text-sm font-bold text-[var(--text-main)]"
            >
              {t.add.dateLabel}
            </label>
            <input
              id="diary-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full min-h-[48px] px-3.5 text-sm bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
            />
          </div>

          <div>
            <label
              htmlFor="diary-notes"
              className="block text-sm font-bold text-[var(--text-main)]"
            >
              {t.history.colNotes}
            </label>
            <textarea
              id="diary-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.diary.notesPlaceholder}
              className="mt-1.5 w-full p-3.5 text-sm bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>{t.diary.saveButton}</span>
          </button>
        </form>

        <div className="lg:col-span-7 farm-card bg-[var(--bg-card)] border border-[var(--border-card)] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[var(--text-main)] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0B5C8E] dark:text-sky-300" aria-hidden="true" />
              <span>
                {t.diary.entriesHeading} ({entries.length})
              </span>
            </h2>
          </div>

          {entries.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--text-muted)]">
              {t.diary.emptyText}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-card)]">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="px-5 py-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-[#0B5C8E]/10 text-[#0B5C8E] dark:text-sky-300">
                        {t.diary.types[entry.entry_type]}
                      </span>
                      <span className="text-base font-extrabold text-[var(--text-main)]">
                        {entry.crop}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] tabular-nums">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{entry.date}</span>
                    </div>
                    {entry.notes && (
                      <p className="text-sm text-[var(--text-main)]">{entry.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={t.common.deleteReading}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-red-600 rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
