import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Edit2, MessageSquare, Send, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isAiGenerated?: boolean;
  status?: 'pending' | 'accepted' | 'rejected';
}

const SUGGESTED_PROMPTS = {
  en: [
    'How do I export a selectable-text A4 PDF?',
    'How should I structure my professional summary as a fresher?',
    'How do I publish my portfolio safely?',
    'What skills should I highlight in my projects?',
  ],
  te: [
    'నా రెజ్యూమ్ PDF గా ఎలా డౌన్‌లోడ్ చేయాలి?',
    'ఫ్రెషర్‌గా నా ప్రొఫెషనల్ సారాంశం ఎలా రాయాలి?',
    'నా పోర్ట్‌ఫోలియోను సురక్షితంగా ఎలా పబ్లిష్ చేయాలి?',
  ],
};

export const AveloraAiWidget: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<'en' | 'te'>(user?.language ?? 'en');
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  useEffect(() => {
    const onOpenAi = (e: Event) => {
      setOpen(true);
      const custom = e as CustomEvent<{ prompt?: string }>;
      if (custom.detail?.prompt) {
        setInput(custom.detail.prompt);
      }
    };
    window.addEventListener('avelora:open-ai', onOpenAi);
    return () => window.removeEventListener('avelora:open-ai', onOpenAi);
  }, []);

  useEffect(() => {
    if (!open || !user) return;
    void (async () => {
      try {
        const [statusRes, histRes] = await Promise.all([api.ai.status(), api.ai.history()]);
        setAiAvailable(statusRes.available);
        setMessages(histRes.messages);
      } catch {
        setAiAvailable(false);
      }
    })();
  }, [open, user]);

  if (!user) return null;

  const persistMessages = async (next: ChatMessage[]) => {
    try {
      await api.ai.saveHistory(next.map((m) => ({ id: m.id, role: m.role, text: m.text })));
    } catch {
      // non-fatal
    }
  };

  const handleSend = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || sending) return;
    setInput('');
    setSending(true);

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', text: query };
    const nextWithUser = [...messages, userMsg];
    setMessages(nextWithUser);

    try {
      const res = await api.ai.assist({
        prompt: query,
        language,
        contextPage: location.pathname,
      });

      const replyText = res.available
        ? res.suggestion || 'No suggestion returned.'
        : res.message ||
          'Live AI generation is unavailable because no AI provider API key is configured on the server. Use Resume Analyzer, Job Match, or Interview Coach for deterministic local guidance.';

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: replyText,
        isAiGenerated: res.available,
        status: res.available ? 'pending' : undefined,
      };
      const finalMsgs = [...nextWithUser, assistantMsg];
      setMessages(finalMsgs);
      await persistMessages(finalMsgs);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: err instanceof Error ? err.message : 'Unable to process request.',
        isAiGenerated: false,
      };
      setMessages([...nextWithUser, errMsg]);
    } finally {
      setSending(false);
    }
  };

  const handleAccept = async (msg: ChatMessage) => {
    await navigator.clipboard?.writeText(msg.text).catch(() => undefined);
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, status: 'accepted' } : m))
    );
    setCopiedNotice('Suggestion accepted and copied to clipboard.');
    window.setTimeout(() => setCopiedNotice(null), 2500);
  };

  const handleReject = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: 'rejected' } : m))
    );
  };

  const handleClear = async () => {
    setMessages([]);
    await api.ai.clearHistory().catch(() => undefined);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Avelora AI Assistant"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-3 text-xs font-semibold text-ivory-50 shadow-card transition-transform hover:scale-105 dark:bg-lavender-600"
      >
        <Sparkles className="h-4 w-4 text-lavender-400 dark:text-ivory-50" />
        <span>Avelora AI</span>
      </button>

      {open && (
        <aside
          aria-label="Avelora AI Assistant"
          className="fixed bottom-20 right-5 z-50 flex h-[520px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-beige-200 bg-white shadow-card dark:border-navy-700 dark:bg-navy-900"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-beige-200 bg-navy-900 px-4 py-3 text-ivory-50 dark:border-navy-800">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-lavender-400" />
              <div>
                <p className="font-display text-sm font-semibold">Avelora AI</p>
                <p className="text-[10px] text-beige-300">Context: {location.pathname}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Assistant language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'te')}
                className="rounded-lg bg-navy-800 px-2 py-1 text-[11px] text-ivory-50"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు</option>
              </select>
              <button
                type="button"
                onClick={() => void handleClear()}
                aria-label="Clear chat history"
                className="rounded-lg p-1.5 text-beige-300 hover:bg-navy-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Avelora AI"
                className="rounded-lg p-1.5 text-beige-300 hover:bg-navy-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Honest AI Availability Banner */}
          {aiAvailable === false && (
            <div className="border-b border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-200">
              Live AI provider is not configured (<code>AI_API_KEY</code> missing on server). No
              fake AI responses are generated.
            </div>
          )}

          {copiedNotice && (
            <div className="bg-emerald-50 px-3.5 py-1.5 text-[11px] font-medium text-emerald-800">
              {copiedNotice}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-charcoal-600 dark:text-beige-200/80">
                  {language === 'te'
                    ? 'మీ రెజ్యూమ్, పోర్ట్‌ఫోలియో లేదా కెరీర్ సందేహాలను అడగండి:'
                    : 'Ask about your resume, portfolio, or career preparation:'}
                </p>
                <div className="flex flex-col gap-1.5">
                  {SUGGESTED_PROMPTS[language].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleSend(q)}
                      className="rounded-xl border border-beige-200 bg-ivory-50 px-3 py-2 text-left text-[11px] hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-800"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 ${
                  m.role === 'user'
                    ? 'ml-8 bg-navy-900 text-ivory-50 dark:bg-lavender-600'
                    : 'mr-4 border border-beige-200 bg-ivory-50 text-navy-900 dark:border-navy-700 dark:bg-navy-800 dark:text-ivory-50'
                }`}
              >
                {editingId === m.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="avelora-input text-xs"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMessages((prev) =>
                            prev.map((x) =>
                              x.id === m.id ? { ...x, text: editDraft, status: 'accepted' } : x
                            )
                          );
                          setEditingId(null);
                        }}
                        className="avelora-btn-primary px-2.5 py-1 text-[11px]"
                      >
                        Save Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="avelora-btn-secondary px-2.5 py-1 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                )}

                {m.role === 'assistant' && m.isAiGenerated && m.status === 'pending' && editingId !== m.id && (
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-beige-200 pt-2 dark:border-navy-700">
                    <button
                      type="button"
                      onClick={() => void handleAccept(m)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-medium text-white"
                    >
                      <Check className="h-3 w-3" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(m.id);
                        setEditDraft(m.text);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-beige-300 px-2 py-1 text-[10px] font-medium dark:border-navy-600"
                    >
                      <Edit2 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(m.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[10px] font-medium text-red-600"
                    >
                      Reject
                    </button>
                  </div>
                )}

                {m.status === 'accepted' && (
                  <p className="mt-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                    Accepted
                  </p>
                )}
                {m.status === 'rejected' && (
                  <p className="mt-1.5 text-[10px] font-medium text-charcoal-500">Rejected</p>
                )}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex gap-2 border-t border-beige-200 p-3 dark:border-navy-800"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'te' ? 'మీ ప్రశ్నను టైప్ చేయండి...' : 'Ask Avelora AI...'
              }
              className="avelora-input py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="avelora-btn-primary px-3 py-2"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
