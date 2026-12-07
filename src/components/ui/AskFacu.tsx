import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, ChevronUp, Lightbulb, Sparkles, X } from 'lucide-react';
import { TypingMascot } from './TypingMascot';
import type { Translations } from '../../data/translations';

type Msg = { role: 'user' | 'assistant'; content: string };

// Links inside the AI's replies: full URLs, bare domains (rodadevelop.com, *.vercel.app...), the CV PDFs
// (/cv/...pdf) and emails. Trailing punctuation stays out of the link.
const LINK_RE = /(https?:\/\/[^\s<>()]+|\/cv\/[\w.-]+\.pdf|[\w.+-]+@[\w-]+\.[\w.]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:vercel\.app|com\.ar|com|dev|app|io|me)(?:\/[^\s<>()]*)?)/gi;

const Linkified = ({ text, cvLabel }: { text: string; cvLabel: string }) => {
  const out: (string | JSX.Element)[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    let raw = m[0];
    const trail = raw.match(/[.,;:!?)\]]+$/)?.[0] ?? '';
    raw = raw.slice(0, raw.length - trail.length);
    const start = m.index ?? 0;
    out.push(text.slice(last, start));
    const isCv = raw.startsWith('/cv/');
    const isMail = !isCv && raw.includes('@') && !raw.includes('/');
    const href = isCv ? raw : isMail ? `mailto:${raw}` : /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    out.push(
      <a
        key={start}
        href={href}
        {...(isCv ? { download: '' } : isMail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        className={isCv
          ? 'inline-flex items-center gap-1 my-0.5 px-2 py-0.5 rounded-md border border-orange-500/50 bg-orange-500/10 text-orange-300 hover:bg-orange-500 hover:text-black no-underline transition-colors'
          : 'text-orange-300 underline decoration-orange-500/50 underline-offset-2 hover:text-orange-200 break-words'}
      >
        {isCv ? `⬇ ${cvLabel}` : raw.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
      </a>,
    );
    out.push(trail);
    last = start + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
};

const PHOTO = '/projets/fotoFacu.jpeg';

/** Dispatch on window to open the chat (used by the mobile navigation). */
export const OPEN_EVENT = 'askfacu:open';
export const openAskFacu = () => window.dispatchEvent(new Event(OPEN_EVENT));

/**
 * "Facu IA": desktop chat under the side navigation. Facundo's photo opens a small panel where
 * visitors talk to an AI that knows his profile and projects (POST /api/chat, streamed text).
 */
export const AskFacu = ({ t, lang }: { t: Translations; lang: 'en' | 'es' }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const suggestions: string[] = [t.chat_q1, t.chat_q2, t.chat_q3, t.chat_q4];
  // Full list, always reachable from the "Suggested questions" toggle above the input
  const allSuggestions: string[] = [t.chat_q1, t.chat_q2, t.chat_q3, t.chat_q5, t.chat_q6, t.chat_q7, t.chat_q4, t.chat_q8];

  // Keep the latest message in view while the reply streams in
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    // Phones: don't pop the keyboard on open (it covered the chat); it appears when the input is tapped
    const id = window.setTimeout(() => { if (window.innerWidth >= 1024) inputRef.current?.focus(); }, 180);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShowIdeas((s) => { if (!s) setOpen(false); return false; });
    };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(id); window.removeEventListener('keydown', onKey); };
  }, [open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // The mobile top bar opens the chat with this event (no floating button covering the page on phones)
  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, openChat);
    return () => window.removeEventListener(OPEN_EVENT, openChat);
  }, []);

  // Phones: fit the chat to the part of the screen the keyboard leaves visible. Mobile browsers keep
  // 100vh/100dvh as the full screen when the keyboard opens, which hid the header and the input.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = panelRef.current;
    if (!open || !vv || !el) return;
    const fit = () => {
      if (window.innerWidth >= 1024) { el.style.height = ''; el.style.top = ''; return; }
      el.style.height = `${Math.round(vv.height)}px`;
      el.style.top = `${Math.round(vv.offsetTop)}px`;
      const list = listRef.current;
      if (list) list.scrollTop = list.scrollHeight;
    };
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
      el.style.height = '';
      el.style.top = '';
    };
  }, [open]);

  // Phones: the chat is full screen, so the page behind must not scroll
  useEffect(() => {
    if (!open || window.innerWidth >= 1024) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const send = async (raw: string) => {
    const question = raw.trim().slice(0, 800);
    if (!question || busy) return;
    setShowIdeas(false);
    const history: Msg[] = [...messages, { role: 'user', content: question }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const write = (fn: (prev: string) => string) =>
      setMessages((m) => {
        const copy = m.slice();
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = { ...last, content: fn(last.content) };
        return copy;
      });
    try {
      const res = await fetch(`/api/chat?lang=${lang}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      });
      // 404 (no /api in this environment) or any failure without a readable message
      if (!res.body || res.status === 404 || res.status >= 500 && res.status !== 503) throw new Error(`status ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        write((prev) => prev + chunk);
      }
      write((prev) => prev || t.chat_error); // stream ended without any text
    } catch {
      if (!ctrl.signal.aborted) write((prev) => prev || t.chat_error);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  return (
    <div data-grid-shield>
      {/* Launcher: the photo, in the column of the side navigation */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t.chat_open}
        className="group fixed right-2 bottom-6 z-[60] w-16 h-16 hidden lg:flex items-center justify-center"
      >
        <span className="absolute right-16 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-[#1e1e24] border border-gray-700/50 rounded-md px-3 py-1.5 whitespace-nowrap font-mono text-[11px] text-gray-200">
          {open ? t.chat_close : t.chat_open}
        </span>
        <span className="relative w-12 h-12 rounded-full p-[2px] bg-gradient-to-br from-orange-500 via-orange-500/40 to-blue-500/60 transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
          {open ? (
            <span className="w-full h-full rounded-full bg-[#16161a] flex items-center justify-center text-gray-300">
              <X size={18} />
            </span>
          ) : (
            <img src={PHOTO} alt="" className="w-full h-full rounded-full object-cover object-top border-2 border-[#111115]" draggable={false} />
          )}
          {!open && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-black shadow-[0_0_10px_rgba(249,115,22,0.6)]">
              <Sparkles size={11} strokeWidth={2.5} />
            </span>
          )}
        </span>
      </button>

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-label={t.chat_title}
        className={`fixed inset-x-0 top-0 z-[200] h-[100dvh] w-full lg:inset-auto lg:right-[5.25rem] lg:bottom-6 lg:z-[60] lg:w-[380px] lg:h-[min(560px,calc(100svh-6.5rem))] flex flex-col lg:rounded-2xl lg:border border-gray-800 bg-[#141418] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)] overflow-hidden origin-bottom lg:origin-bottom-right transition-[opacity,transform] duration-200 ease-out ${
          open ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
        }`}
        aria-hidden={!open}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] border-b border-gray-800 bg-[#1a1a20]">
          <span className="relative shrink-0">
            <img src={PHOTO} alt="" className="w-9 h-9 rounded-full object-cover object-top" draggable={false} />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#1a1a20]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white leading-tight">
              {t.chat_title} <span className="ml-1 align-middle font-mono text-[9px] tracking-widest text-orange-400 border border-orange-500/40 rounded px-1 py-px">IA</span>
            </p>
            <p className="font-mono text-[10px] leading-snug text-gray-500">{t.chat_subtitle}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label={t.chat_close} className="text-gray-400 hover:text-gray-200 transition-colors p-2 -mr-1 lg:p-1">
            <X size={20} className="lg:w-4 lg:h-4" />
          </button>
        </div>

        {/* Messages */}
        <div ref={listRef} data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3 [scrollbar-width:thin]">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <div className="flex gap-2.5">
                <img src={PHOTO} alt="" className="w-7 h-7 rounded-full object-cover object-top shrink-0 mt-0.5" draggable={false} />
                <p className="text-[13px] leading-relaxed text-gray-200 bg-[#1e1e25] border border-gray-800 rounded-2xl rounded-tl-sm px-3.5 py-2.5">
                  {t.chat_hello}
                </p>
              </div>
              <div className="pl-9 flex flex-col items-start gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="text-left text-[12px] text-orange-300 border border-orange-500/30 bg-orange-500/5 hover:bg-orange-500/15 hover:border-orange-500/60 rounded-full px-3 py-1.5 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="flex justify-end">
                  <p className="max-w-[85%] text-[13px] leading-relaxed text-black bg-orange-500 rounded-2xl rounded-tr-sm px-3.5 py-2 whitespace-pre-wrap break-words">
                    {m.content}
                  </p>
                </div>
              ) : (
                <div key={i} className="flex gap-2.5">
                  <img src={PHOTO} alt="" className="w-7 h-7 rounded-full object-cover object-top shrink-0 mt-0.5" draggable={false} />
                  <p className="max-w-[85%] text-[13px] leading-relaxed text-gray-200 bg-[#1e1e25] border border-gray-800 rounded-2xl rounded-tl-sm px-3.5 py-2.5 whitespace-pre-wrap break-words">
                    {m.content ? <Linkified text={m.content} cvLabel={t.contact_cv_label} /> : <TypingMascot label={t.chat_typing} />}
                  </p>
                </div>
              ),
            )
          )}
        </div>

        {/* Suggested questions: a toggle that unfolds the full list over the conversation */}
        <div className="relative border-t border-gray-800 bg-[#16161b]">
          <div
            className={`absolute inset-x-0 bottom-full border-t border-gray-800 bg-[#16161b]/[0.98] px-3 pt-3 pb-2 transition-[opacity,transform] duration-200 ease-out origin-bottom ${
              showIdeas ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
            }`}
            aria-hidden={!showIdeas}
          >
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-gray-500">{t.chat_ideas_title}</p>
            <div className="flex flex-wrap gap-1.5">
              {allSuggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  tabIndex={showIdeas ? 0 : -1}
                  disabled={busy}
                  onClick={() => send(q)}
                  className="text-left text-[12px] text-orange-300 border border-orange-500/30 bg-orange-500/5 hover:bg-orange-500/15 hover:border-orange-500/60 disabled:opacity-40 rounded-full px-3 py-1.5 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIdeas((v) => !v)}
            aria-expanded={showIdeas}
            className="w-full flex items-center justify-between px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-gray-400 hover:text-orange-400 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Lightbulb size={13} className="text-orange-500" />
              {t.chat_ideas}
            </span>
            <ChevronUp size={14} className={`transition-transform duration-200 ${showIdeas ? 'rotate-0' : 'rotate-180'}`} />
          </button>
        </div>

        {/* Input */}
        <form onSubmit={onSubmit} className="border-t border-gray-800 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#16161b]">
          <div className="flex items-end gap-2 rounded-xl border border-gray-800 bg-black/30 focus-within:border-orange-500/50 transition-colors px-3 py-2">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={800}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); }
              }}
              placeholder={t.chat_placeholder}
              className="flex-1 resize-none bg-transparent text-[16px] lg:text-[13px] text-gray-100 placeholder:text-gray-600 outline-none max-h-24 py-1"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label={t.chat_send}
              className="shrink-0 w-8 h-8 rounded-lg bg-orange-500 text-black flex items-center justify-center transition-[opacity,transform] disabled:opacity-30 active:scale-95"
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
          </div>
          <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-gray-600">{t.chat_disclaimer}</p>
        </form>
      </div>
    </div>
  );
};
