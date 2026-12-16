import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, Translations } from '../i18n';
import type {
  AppPageId,
  DiaryEntry,
  ImvuraChatMessage,
  PersonalAlert,
  PersonalProfile,
  PersonalReading,
  RedirectablePageId,
} from '../types';

interface ImvuraAiProps {
  t: Translations;
  language: Language;
  profile: PersonalProfile;
  readings: PersonalReading[];
  diaryEntries: DiaryEntry[];
  alerts: PersonalAlert[];
  messages: ImvuraChatMessage[];
  onUpdateMessages: (next: ImvuraChatMessage[]) => void;
  onClearChat: () => void;
  onOpenPage: (page: AppPageId) => void;
  onOpenSettings: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function makeMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ImvuraAi({
  t,
  language,
  profile,
  readings,
  diaryEntries,
  alerts,
  messages,
  onUpdateMessages,
  onClearChat,
  onOpenPage,
  onOpenSettings,
}: ImvuraAiProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, isTyping]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    setMicNotice(null);
    const userMsg: ImvuraChatMessage = {
      id: makeMessageId('user'),
      role: 'user',
      text: trimmed,
      created_at: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onUpdateMessages(nextHistory);
    setInput('');
    setIsTyping(true);

    try {
      const now = new Date();
      const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(now.getDate()).padStart(2, '0')}`;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-8).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          userContext: {
            profile,
            readings: readings.map((r) => ({
              id: r.id,
              province: r.province,
              district: r.district,
              rainfall_mm: r.rainfall_mm,
              recorded_at: r.recorded_at,
              crop: r.crop,
              notes: r.notes,
            })),
            diaryEntries,
            alerts,
            uiLanguage: language,
            todayDate,
          },
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof body.error === 'string' ? body.error : `Request failed (${res.status})`
        );
      }

      const redirectPage = body.redirectPage as RedirectablePageId | undefined;

      const assistantMsg: ImvuraChatMessage = {
        id: makeMessageId('ai'),
        role: 'assistant',
        text:
          typeof body.reply === 'string' && body.reply.trim()
            ? body.reply.trim()
            : t.imvuraAi.offlineError,
        created_at: new Date().toISOString(),
        redirectPage,
      };

      onUpdateMessages([...nextHistory, assistantMsg]);
    } catch (error) {
      console.error('Imvura AI request failed:', error);
      const fallbackMsg: ImvuraChatMessage = {
        id: makeMessageId('err'),
        role: 'assistant',
        text: t.imvuraAi.offlineError,
        created_at: new Date().toISOString(),
        isError: true,
      };
      onUpdateMessages([...nextHistory, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleToggleMic = () => {
    setMicNotice(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicNotice(t.imvuraAi.micUnsupported);
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = language === 'rw' ? 'rw-RW' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          setInput((prev) =>
            prev ? `${prev} ${transcript.trim()}` : transcript.trim()
          );
        }
      };
      rec.onerror = () => {
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setMicNotice(t.imvuraAi.micUnsupported);
    }
  };

  const handleRedirectClick = (page: RedirectablePageId) => {
    if (page === 'settings') {
      setOpen(false);
      onOpenSettings();
      return;
    }
    onOpenPage(page);
    setOpen(false);
  };

  return (
    <>
      {/* Round "Ask Imvura AI" button in bottom-left corner of every page */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.imvuraAi.openButton}
          className="fixed left-4 bottom-32 lg:left-8 lg:bottom-16 z-30 min-h-[54px] px-3.5 sm:px-4 py-3 rounded-full bg-[#0B5C8E] hover:bg-[#094a73] text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-sky-950/25 inline-flex items-center gap-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B134]"
        >
          <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.imvuraAi.openButton}</span>
        </button>
      )}

      {/* Chat Panel: full screen on phones, side panel on desktop */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.imvuraAi.title}
          className="fixed inset-0 z-50 sm:inset-y-4 sm:right-4 sm:left-auto sm:w-[440px] flex flex-col bg-[var(--bg-card)] sm:border sm:border-[var(--border-card)] sm:rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#0B5C8E] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#F2B134]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold leading-tight truncate">
                  {t.imvuraAi.title}
                </h2>
                <p className="text-xs text-white/85 truncate">{t.imvuraAi.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs font-extrabold rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.imvuraAi.clearChat}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.common.close}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages & Welcome */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--bg-canvas)]">
            {/* Welcome message & 5 quick question buttons */}
            <div className="space-y-3">
              <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[var(--bg-card)] border border-[var(--border-card)] p-3.5 text-sm text-[var(--text-main)] shadow-sm">
                <p className="leading-relaxed">{t.imvuraAi.welcomeMessage}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {t.imvuraAi.suggestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={isTyping}
                    onClick={() => void sendQuestion(question)}
                    className="min-h-[44px] px-3 py-2 text-xs font-extrabold rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] text-[#0B5C8E] dark:text-sky-300 hover:bg-[var(--bg-subtle)] disabled:opacity-50 transition-colors cursor-pointer text-left"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation History */}
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl p-3.5 text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'bg-[#0B5C8E] text-white rounded-tr-sm'
                        : msg.isError
                          ? 'bg-amber-500/10 border border-amber-500/50 text-[var(--text-main)] rounded-tl-sm'
                          : 'bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-main)] rounded-tl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {/* Redirect button when user asked to save/edit/delete or change settings */}
                    {msg.redirectPage && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--border-card)]">
                        <button
                          type="button"
                          onClick={() => handleRedirectClick(msg.redirectPage!)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-[#2E8B57] hover:bg-[#247045] rounded-xl cursor-pointer transition-colors"
                        >
                          <span>
                            {t.imvuraAi.openPagePrefix} {t.pages[msg.redirectPage]}
                          </span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm bg-[var(--bg-card)] border border-[var(--border-card)] px-4 py-3 text-xs font-bold text-[var(--text-muted)] flex items-center gap-2 shadow-sm">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-2 h-2 rounded-full bg-[#0B5C8E] animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-[#0B5C8E] animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 rounded-full bg-[#0B5C8E] animate-bounce [animation-delay:300ms]" />
                  </span>
                  <span>{t.imvuraAi.typing}</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Speech Notice if unsupported */}
          {micNotice && (
            <div className="px-4 py-2 bg-amber-500/15 border-t border-amber-500/40 text-xs font-bold text-[var(--text-main)]">
              {micNotice}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[var(--bg-card)] border-t border-[var(--border-card)] flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={listening ? t.imvuraAi.micStop : t.imvuraAi.micStart}
              title={listening ? t.imvuraAi.micStop : t.imvuraAi.micStart}
              className={`min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                listening
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-main)] border border-[var(--border-card)] hover:bg-[var(--bg-canvas)]'
              }`}
            >
              {listening ? (
                <MicOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.imvuraAi.inputPlaceholder}
              className="flex-1 min-w-0 min-h-[46px] px-3.5 text-sm bg-[var(--bg-subtle)] border border-[var(--border-card)] rounded-xl text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5C8E]"
            />

            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label={t.imvuraAi.send}
              title={t.imvuraAi.send}
              className="min-h-[46px] min-w-[46px] px-3.5 rounded-xl bg-[#2E8B57] hover:bg-[#247045] disabled:opacity-50 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
