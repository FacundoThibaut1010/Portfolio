import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EffectsToggles } from './ui/EffectsToggles';
import { playKey } from '../utils/sfx';
import { stopSmoothScroll } from '../utils/smoothScroll';

type Lang = 'en' | 'es';
type Block = 'layout' | 'hero' | 'about' | 'skills' | 'work' | 'ai' | 'contact';
type Line = { indent: number; toks: [string, string][]; block?: Block };

const TEXT = {
  en: {
    subtitle: 'Web Development', btn: 'Start Project', file: 'portfolio.tsx',
    build: ['$ npm run build', '✓ 6 projects · 26 technologies · Facu AI online', '✓ ready in 0.42s, opening portfolio…'],
    role: 'Full-Stack Dev', hello: 'Hi! 👋',
  },
  es: {
    subtitle: 'Desarrollo Web', btn: 'Iniciar Proyecto', file: 'portfolio.tsx',
    build: ['$ npm run build', '✓ 6 proyectos · 26 tecnologías · Facu IA online', '✓ listo en 0.42s, abriendo portfolio…'],
    role: 'Full-Stack Dev', hello: '¡Hola! 👋',
  },
};

// Syntax colors
const K = 'text-[#c792ea]';      // keywords
const TG = 'text-orange-400';    // JSX tags
const AT = 'text-sky-300';       // attributes
const ST = 'text-emerald-300';   // strings
const NU = 'text-amber-300';     // numbers
const PU = 'text-gray-500';      // punctuation
const CM = 'text-gray-600 italic';
const FN = 'text-blue-300';
const TX = 'text-gray-200';

const buildCode = (lang: Lang): Line[] => [
  { indent: 0, toks: [['// portfolio.tsx · Facundo Thibaut', CM]] },
  { indent: 0, toks: [['import', K], [' { ', PU], ['Hero', TX], [', ', PU], ['Work', TX], [' } ', PU], ['from', K], [" './sections'", ST], [';', PU]] },
  { indent: 0, toks: [['import', K], [' { ', PU], ['FacuIA', TX], [' } ', PU], ['from', K], [" './ai'", ST], [';', PU]] },
  { indent: 0, toks: [] },
  { indent: 0, toks: [['export default function', K], [' Portfolio', FN], ['() {', PU]] },
  { indent: 1, toks: [['return', K], [' (', PU]] },
  { indent: 2, toks: [['<', PU], ['Layout', TG], [' lang', AT], ['=', PU], [`"${lang}"`, ST], ['>', PU]], block: 'layout' },
  { indent: 3, toks: [['<', PU], ['Hero', TG], [' role', AT], ['=', PU], [`"${TEXT[lang].role}"`, ST], [' />', PU]], block: 'hero' },
  { indent: 3, toks: [['<', PU], ['About', TG], [' years', AT], ['={', PU], ['4', NU], ['}', PU], [' />', PU]], block: 'about' },
  { indent: 3, toks: [['<', PU], ['Skills', TG], [' count', AT], ['={', PU], ['26', NU], ['}', PU], [' />', PU]], block: 'skills' },
  { indent: 3, toks: [['<', PU], ['Work', TG], [' projects', AT], ['={', PU], ['6', NU], ['}', PU], [' />', PU]], block: 'work' },
  { indent: 3, toks: [['<', PU], ['FacuIA', TG], [' online', AT], [' />', PU]], block: 'ai' },
  { indent: 3, toks: [['<', PU], ['Contact', TG], [' whatsapp', AT], [' />', PU]], block: 'contact' },
  { indent: 2, toks: [['</', PU], ['Layout', TG], ['>', PU]] },
  { indent: 1, toks: [[');', PU]] },
  { indent: 0, toks: [['}', PU]] },
];

// Typing pace: characters per second, plus a short pause at the end of every line
const CPS = 150;
const LINE_PAUSE = 7; // in characters
const START_DELAY = 450; // ms, while the editor window opens
const ZOOM_MS = 650;     // final dive into the hero
const ZOOM_EASE = [0.76, 0, 0.24, 1] as const; // easeInOutQuart: soft start, quick middle, soft landing

/** The typed part of a line, keeping each token's color. */
const TypedLine = ({ line, shown }: { line: Line; shown: number }) => {
  let left = shown;
  return (
    <>
      {line.toks.map(([text, cls], i) => {
        if (left <= 0) return null;
        const part = text.slice(0, left);
        left -= text.length;
        return <span key={i} className={cls}>{part}</span>;
      })}
    </>
  );
};

/** Mini website that assembles itself, one block per typed component. */
const Preview = ({ on, lang, built }: { on: Set<Block>; lang: Lang; built: boolean }) => {
  const piece = (b: Block, extra = '') =>
    `transition-all duration-500 ease-out ${on.has(b) ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-[0.97]'} ${extra}`;
  return (
    <div
      className={`relative w-full h-full rounded-xl border bg-[#111115] overflow-hidden flex flex-col transition-[border-color,box-shadow] duration-500 ${
        built ? 'border-orange-500/70 shadow-[0_0_60px_-10px_rgba(249,115,22,0.55)]' : 'border-gray-800 shadow-[0_30px_70px_-25px_rgba(0,0,0,0.9)]'
      }`}
    >
      {/* Browser bar */}
      <div className="shrink-0 flex items-center gap-2 px-3 h-7 border-b border-gray-800 bg-[#18181d]">
        <span className="flex gap-1">
          <i className="w-2 h-2 rounded-full bg-[#ff5f57]" /><i className="w-2 h-2 rounded-full bg-[#febc2e]" /><i className="w-2 h-2 rounded-full bg-[#28c840]" />
        </span>
        <span className="flex-1 mx-2 h-4 rounded bg-black/40 flex items-center px-2 font-mono text-[8px] text-gray-500">localhost:5173</span>
      </div>

      <div className="relative flex-1 min-h-0">
        {/* Layout: grid + side nav */}
        <div className={piece('layout', 'absolute inset-0')}>
          <div className="absolute inset-0 opacity-[0.18]" style={{ backgroundImage: 'linear-gradient(to right,#f9741686 1px,transparent 1px),linear-gradient(to bottom,#f9741686 1px,transparent 1px)', backgroundSize: '16px 16px' }} />
          <div className="absolute right-0 inset-y-0 w-5 border-l border-gray-800 bg-[#16161a]/80 flex flex-col items-center justify-center gap-2">
            {[0, 1, 2, 3, 4].map((i) => <i key={i} className={`w-1 h-1 rounded-full ${i === 0 ? 'bg-orange-500' : 'bg-gray-700'}`} />)}
          </div>
        </div>

        <div className="relative h-full pr-7 pl-4 py-3 flex flex-col gap-[6%]">
          {/* Hero */}
          <div data-hero className={piece('hero', 'flex items-center gap-3')}>
            <div className="flex-1 space-y-1.5">
              <div className="w-14 h-2 rounded-sm border border-orange-500/40 bg-orange-500/10" />
              <div className="w-[70%] h-3 rounded-sm bg-gray-100" />
              <div className="w-[85%] h-3 rounded-sm bg-gradient-to-r from-orange-400 via-pink-400 to-blue-500" />
              <div className="flex gap-1.5 pt-1">
                <div className="w-12 h-4 rounded bg-[#25D366]/25 border border-[#25D366]/40" />
                <div className="w-12 h-4 rounded bg-gray-800 border border-gray-700" />
              </div>
            </div>
            <div className="w-[38%] aspect-[4/3] rounded-md border border-gray-700 bg-[#16161a] p-1.5 space-y-1">
              <div className="w-[60%] h-1 rounded bg-[#c792ea]/70" />
              <div className="w-[80%] h-1 rounded bg-orange-400/70" />
              <div className="w-[50%] h-1 rounded bg-emerald-300/70 ml-2" />
              <div className="w-[65%] h-1 rounded bg-sky-300/70 ml-2" />
            </div>
          </div>

          {/* About */}
          <div className={piece('about', 'flex gap-2 items-start')}>
            <div className="flex-1 space-y-1">
              <div className="w-full h-1.5 rounded bg-gray-600" />
              <div className="w-[90%] h-1.5 rounded bg-gray-700" />
              <div className="w-[75%] h-1.5 rounded bg-gray-700" />
            </div>
            {['4+', '26', '6'].map((n) => (
              <div key={n} className="w-8 h-7 rounded border border-gray-800 bg-[#16161a] flex items-center justify-center font-mono text-[8px] font-bold text-orange-400">{n}</div>
            ))}
          </div>

          {/* Skills: tiny orbit */}
          <div className={piece('skills', 'flex justify-center')}>
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border border-dashed border-orange-500/40 animate-[spin_6s_linear_infinite]">
                <i className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-sky-400" />
                <i className="absolute -bottom-1 left-1/2 w-2 h-2 rounded-full bg-emerald-400" />
                <i className="absolute top-1/2 -left-1 w-2 h-2 rounded-full bg-[#c792ea]" />
              </div>
              <div className="absolute inset-4 rounded-full bg-orange-500/30 blur-[2px]" />
              <div className="absolute inset-[22px] rounded-full bg-orange-500" />
            </div>
          </div>

          {/* Work: project cards */}
          <div className={piece('work', 'grid grid-cols-3 gap-1.5')}>
            {['from-orange-500/60 to-pink-500/40', 'from-yellow-400/60 to-red-500/40', 'from-sky-500/60 to-violet-500/40'].map((g) => (
              <div key={g} className={`aspect-[4/3] rounded bg-gradient-to-br ${g} border border-white/10`} />
            ))}
          </div>

          {/* Contact */}
          <div className={piece('contact', 'flex items-center gap-2')}>
            <div className="flex-1 h-5 rounded border border-gray-800 bg-black/30" />
            <div className="w-14 h-5 rounded bg-orange-500" />
          </div>
        </div>

        {/* Facu IA bubble */}
        <div className={piece('ai', 'absolute right-7 bottom-3 flex items-end gap-1.5')}>
          <span className="rounded-lg rounded-br-sm bg-[#1e1e25] border border-gray-700 px-2 py-1 font-mono text-[8px] text-gray-200">{TEXT[lang].hello}</span>
          <img src="/projets/avatarFacu.jpeg" alt="" className="w-6 h-6 rounded-full object-cover object-top ring-2 ring-orange-500" draggable={false} />
        </div>
      </div>
    </div>
  );
};

/** Phones: the same idea inside a phone screen, laid out like the real site on mobile (stacked). */
const PhonePreview = ({ on, lang, built }: { on: Set<Block>; lang: Lang; built: boolean }) => {
  const piece = (b: Block, extra = '') =>
    `transition-all duration-500 ease-out ${on.has(b) ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-[0.97]'} ${extra}`;
  return (
    <div
      className={`relative h-full aspect-[9/17] max-w-full rounded-[1.6rem] border-[3px] bg-[#111115] overflow-hidden flex flex-col transition-[border-color,box-shadow] duration-500 ${
        built ? 'border-orange-500/80 shadow-[0_0_50px_-8px_rgba(249,115,22,0.55)]' : 'border-gray-700 shadow-[0_30px_70px_-25px_rgba(0,0,0,0.9)]'
      }`}
    >
      {/* Status bar with the notch */}
      <div className="shrink-0 relative h-5 flex items-center justify-between px-4 font-mono text-[7px] text-gray-400">
        <span>9:41</span>
        <span className="absolute left-1/2 -translate-x-1/2 top-1 w-12 h-3 rounded-full bg-black" />
        <span className="flex gap-0.5 items-end">
          <i className="w-0.5 h-1 bg-gray-400" /><i className="w-0.5 h-1.5 bg-gray-400" /><i className="w-0.5 h-2 bg-gray-400" />
        </span>
      </div>

      <div className="relative flex-1 min-h-0">
        {/* Layout: grid + mobile top bar (name, Facu IA, menu) */}
        <div className={piece('layout', 'absolute inset-0')}>
          <div className="absolute inset-0 opacity-[0.18]" style={{ backgroundImage: 'linear-gradient(to right,#f9741686 1px,transparent 1px),linear-gradient(to bottom,#f9741686 1px,transparent 1px)', backgroundSize: '14px 14px' }} />
          <div className="absolute inset-x-0 top-0 h-7 border-b border-gray-800 bg-[#16161a]/90 flex items-center justify-between px-2.5">
            <span className="font-mono text-[7px] font-bold text-white">FT<span className="text-orange-500">.</span></span>
            <span className="flex items-center gap-1.5">
              <img
                src="/projets/avatarFacu.jpeg"
                alt=""
                draggable={false}
                className={`w-4 h-4 rounded-full object-cover object-top ring-1 ring-orange-500 transition-all duration-500 ${on.has('ai') ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}
              />
              <span className="flex flex-col gap-[2px]"><i className="w-2.5 h-[1.5px] bg-gray-300" /><i className="w-2.5 h-[1.5px] bg-gray-300" /><i className="w-2.5 h-[1.5px] bg-gray-300" /></span>
            </span>
          </div>
        </div>

        <div className="relative h-full px-2.5 pt-9 pb-2 flex flex-col gap-2.5 overflow-hidden">
          {/* Hero: text, buttons, then the code window below (as on phones) */}
          <div data-hero className={piece('hero', 'space-y-1.5')}>
            <div className="w-12 h-1.5 rounded-sm border border-orange-500/40 bg-orange-500/10" />
            <div className="w-[55%] h-2.5 rounded-sm bg-gray-100" />
            <div className="w-[90%] h-2.5 rounded-sm bg-gradient-to-r from-orange-400 via-pink-400 to-blue-500" />
            <div className="w-[80%] h-1 rounded bg-gray-600" />
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <div className="h-4 rounded bg-[#25D366]/25 border border-[#25D366]/40" />
              <div className="h-4 rounded bg-gray-800 border border-gray-700" />
            </div>
            <div className="rounded-md border border-gray-700 bg-[#16161a] p-1.5 space-y-1">
              <div className="w-[55%] h-1 rounded bg-[#c792ea]/70" />
              <div className="w-[75%] h-1 rounded bg-orange-400/70" />
              <div className="w-[45%] h-1 rounded bg-emerald-300/70 ml-2" />
            </div>
          </div>

          {/* About */}
          <div className={piece('about', 'space-y-1')}>
            <div className="w-full h-1 rounded bg-gray-600" />
            <div className="w-[85%] h-1 rounded bg-gray-700" />
            <div className="grid grid-cols-3 gap-1 pt-0.5">
              {['4+', '26', '6'].map((n) => (
                <div key={n} className="h-5 rounded border border-gray-800 bg-[#16161a] flex items-center justify-center font-mono text-[7px] font-bold text-orange-400">{n}</div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className={piece('skills', 'flex justify-center')}>
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full border border-dashed border-orange-500/40 animate-[spin_6s_linear_infinite]">
                <i className="absolute -top-1 left-1/2 w-1.5 h-1.5 rounded-full bg-sky-400" />
                <i className="absolute -bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <i className="absolute top-1/2 -left-1 w-1.5 h-1.5 rounded-full bg-[#c792ea]" />
              </div>
              <div className="absolute inset-[16px] rounded-full bg-orange-500" />
            </div>
          </div>

          {/* Work: one big card of the carousel + dots */}
          <div className={piece('work', 'space-y-1')}>
            <div className="mx-3 aspect-[4/3] rounded-md bg-gradient-to-br from-orange-500/60 to-pink-500/40 border border-white/10" />
            <div className="flex justify-center gap-0.5">
              <i className="w-2.5 h-1 rounded-full bg-orange-500" /><i className="w-1 h-1 rounded-full bg-gray-700" /><i className="w-1 h-1 rounded-full bg-gray-700" />
            </div>
          </div>

          {/* Contact */}
          <div className={piece('contact', 'flex items-center gap-1')}>
            <div className="flex-1 h-4 rounded border border-gray-800 bg-black/30" />
            <div className="w-9 h-4 rounded bg-orange-500" />
          </div>
        </div>
      </div>
      <span className="sr-only">{TEXT[lang].hello}</span>
    </div>
  );
};

export const LoadingScreen = ({ onComplete }: { onComplete: (lang: Lang) => void }) => {
  // Phones get a phone-shaped preview and a tighter editor so everything fits without scrolling
  const [isPhone] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);

  // No scrolling while loading: neither the page behind nor the overlay
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    stopSmoothScroll(true);
    return () => { html.style.overflow = prev; stopSmoothScroll(false); };
  }, []);
  const [lang, setLang] = useState<Lang>('es');
  const [phase, setPhase] = useState<'idle' | 'coding' | 'done'>('idle');
  const [elapsed, setElapsed] = useState(0); // ms since Start
  const [visible, setVisible] = useState(true);
  const txt = TEXT[lang];

  const code = useMemo(() => buildCode(lang), [lang]);
  // Where each line starts on the typing timeline (in "characters", line pauses included)
  const { starts, total } = useMemo(() => {
    const s: number[] = [];
    let acc = 0;
    for (const l of code) {
      s.push(acc);
      acc += l.toks.reduce((n, [t]) => n + t.length, 0) + LINE_PAUSE;
    }
    return { starts: s, total: acc };
  }, [code]);

  const typingMs = (total / CPS) * 1000;
  const typedBudget = Math.max(0, ((elapsed - START_DELAY) / 1000) * CPS);
  const typingDone = typedBudget >= total;
  const afterTyping = elapsed - START_DELAY - typingMs; // ms since the last character
  const buildLines = typingDone ? [0, 300, 650].filter((d) => afterTyping >= d).length : 0;
  const built = typingDone && afterTyping >= 650;

  const langRef = useRef(lang);
  langRef.current = lang;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const doneRef = useRef(false);
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase('done');
    setVisible(false);
    window.setTimeout(() => onCompleteRef.current(langRef.current), 450);
  }, []);

  const start = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    setPhase('coding');
  }, [finish]);

  // Reveal: the camera dives into the preview's hero (it matches the real hero's layout) and the real
  // site fades in while the zoom is still moving, so there's no cut. Transforms only, so it stays smooth.
  const previewRef = useRef<HTMLDivElement>(null);
  const [cover, setCover] = useState<{ x: number; y: number; scale: number } | null>(null);
  const zoomIn = useCallback(() => {
    const el = previewRef.current;
    const hero = el?.querySelector<HTMLElement>('[data-hero]');
    if (!el || !hero || doneRef.current) { finish(); return; }
    const current = 1.03; // the preview is slightly scaled up once built
    const r = el.getBoundingClientRect();
    const h = hero.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Hero center relative to the preview center, in unscaled pixels
    const dx = (h.left + h.width / 2 - (r.left + r.width / 2)) / current;
    const dy = (h.top + h.height / 2 - (r.top + r.height / 2)) / current;
    // Big enough for the hero to fill the screen width (and never smaller than the screen height)
    const scale = Math.max((vw / (h.width / current)) * 0.95, vh / (r.height / current));
    setCover({
      x: vw / 2 - (r.left + r.width / 2) - scale * dx,
      y: vh / 2 - (r.top + r.height / 2) - scale * dy,
      scale,
    });
    window.setTimeout(finish, ZOOM_MS * 0.5); // cross-fade into the site halfway through the zoom
  }, [finish]);

  // Timeline: one rAF clock drives typing, the build log and the reveal
  useEffect(() => {
    if (phase !== 'coding') return;
    const t0 = performance.now();
    const end = START_DELAY + typingMs + 1250;
    let raf = 0;
    let lastChars = 0;
    let lastSound = 0;
    const tick = (now: number) => {
      const ms = now - t0;
      setElapsed(ms);
      // A soft key tick while characters appear (only if sound is on: playKey checks it)
      const chars = Math.floor(((ms - START_DELAY) / 1000) * CPS);
      if (chars > lastChars && chars < total && now - lastSound > 70) { playKey(); lastSound = now; }
      lastChars = chars;
      if (ms >= end) { zoomIn(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, typingMs, total, zoomIn]);

  // Keyboard shortcut to skip (Enter / Escape / Space); there's no visible skip button
  useEffect(() => {
    if (phase !== 'coding') return;
    const onKey = (e: KeyboardEvent) => { if (['Enter', 'Escape', ' '].includes(e.key)) { e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish]);

  // Blocks of the mini site that are already "written"
  const blocksOn = new Set<Block>();
  code.forEach((l, i) => {
    const len = l.toks.reduce((n, [t]) => n + t.length, 0);
    if (l.block && typedBudget >= starts[i] + len) blocksOn.add(l.block);
  });

  // Current caret line (the first one not fully typed)
  let caretLine = code.length - 1;
  for (let i = 0; i < code.length; i++) {
    const len = code[i].toks.reduce((n, [t]) => n + t.length, 0);
    if (typedBudget < starts[i] + len) { caretLine = i; break; }
  }
  const caretCol = Math.max(0, Math.min(code[caretLine].toks.reduce((n, [t]) => n + t.length, 0), Math.floor(typedBudget - starts[caretLine])));

  const showEditor = phase !== 'idle';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loading"
          // After the zoom the preview covers the screen: just dissolve into the site. When skipped, a soft zoom out
          exit={cover ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
          transition={{ duration: cover ? 0.4 : 0.5, ease: [0.4, 0, 0.2, 1] }}
          className="fixed inset-0 z-[9999] bg-[#0f0f12] flex flex-col items-center justify-center overflow-hidden"
        >
          {/* Grid background */}
          <div
            className="absolute inset-0 opacity-[0.15] pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(to right, #f9741686 1px, transparent 1px), linear-gradient(to bottom, #f9741686 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />

          <AnimatePresence mode="wait">
            {!showEditor ? (
              <motion.div
                key="intro"
                exit={{ opacity: 0, y: -16, filter: 'blur(4px)' }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                {/* Language + effects */}
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="absolute top-6 right-6 z-10 flex items-center gap-2"
                >
                  <EffectsToggles />
                  <div className="flex items-center bg-gray-900 border border-gray-800 rounded-full p-1">
                    {(['en', 'es'] as const).map((l) => (
                      <button
                        key={l}
                        onClick={() => setLang(l)}
                        className={`px-4 py-1.5 rounded-full text-xs font-mono uppercase transition-colors ${lang === l ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </motion.div>

                {/* Name + subtitle */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="relative z-10 text-center mb-10 px-6"
                >
                  <h1 className="text-4xl sm:text-6xl font-mono font-black tracking-tighter text-white mb-1">
                    Facundo <span className="text-orange-500">Thibaut</span>
                  </h1>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={lang}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="text-gray-500 font-mono text-xs tracking-[0.35em] uppercase mt-2"
                    >
                      {txt.subtitle}
                    </motion.p>
                  </AnimatePresence>
                </motion.div>

                <motion.button
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.35 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={start}
                  className="relative z-10 px-8 py-3 bg-orange-500 hover:bg-orange-600 text-black font-mono font-bold text-sm tracking-widest rounded-xl transition-colors shadow-[0_0_24px_rgba(249,115,22,0.45)]"
                >
                  {txt.btn}
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="build"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="relative z-10 w-full max-w-6xl h-full min-h-0 px-4 sm:px-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-10 flex flex-col lg:flex-row items-stretch justify-center gap-3 sm:gap-4 lg:gap-6"
              >
                {/* Editor + terminal */}
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: cover ? 0 : built ? 0.35 : 1, y: 0, scale: built ? 0.97 : 1 }}
                  transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                  className="shrink-0 lg:shrink lg:flex-[1.05] min-w-0 flex flex-col rounded-xl border border-gray-800 bg-[#141418]/95 shadow-[0_30px_70px_-25px_rgba(0,0,0,0.9)] overflow-hidden lg:self-center"
                >
                  <div className="flex items-center gap-2 px-3 h-7 sm:h-8 border-b border-gray-800 bg-[#18181d]">
                    <span className="flex gap-1.5">
                      <i className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" /><i className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" /><i className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                    </span>
                    <span className="ml-2 px-2.5 h-6 flex items-center gap-1.5 rounded-t-md bg-[#141418] border-x border-t border-gray-800 font-mono text-[10px] text-gray-300 translate-y-[5px]">
                      <span className="text-sky-400">⚛</span>{txt.file}
                    </span>
                  </div>

                  <div className="px-2 sm:px-3 py-2 sm:py-3 font-mono text-[10px] sm:text-[12.5px] leading-[1.5] sm:leading-[1.7] whitespace-pre overflow-hidden">
                    {code.map((line, i) => {
                      const len = line.toks.reduce((n, [t]) => n + t.length, 0);
                      const shown = Math.max(0, Math.min(len, Math.floor(typedBudget - starts[i])));
                      const reached = typedBudget >= starts[i];
                      return (
                        <div key={i} className={`flex ${i === caretLine && !typingDone ? 'bg-white/[0.03]' : ''}`}>
                          <span className={`w-6 sm:w-8 shrink-0 text-right pr-2 sm:pr-3 select-none ${i === caretLine && !typingDone ? 'text-gray-400' : 'text-gray-700'}`}>{i + 1}</span>
                          <span className="min-w-0">
                            {reached && <span>{'  '.repeat(line.indent)}</span>}
                            {reached && <TypedLine line={line} shown={shown} />}
                            {i === caretLine && (
                              <span className={`inline-block w-[0.55em] h-[1.15em] align-[-0.2em] bg-orange-500 ${typingDone ? 'animate-[pulse_1s_steps(1)_infinite]' : ''}`} />
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Terminal */}
                  <div className="border-t border-gray-800 bg-black/40 px-3 py-2 font-mono text-[10px] sm:text-[11px] leading-[1.6] sm:leading-[1.7] min-h-[3.9rem] sm:min-h-[4.6rem]">
                    {txt.build.slice(0, buildLines).map((l, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={i === 0 ? 'text-gray-400' : 'text-emerald-400'}
                      >
                        {l}
                      </motion.p>
                    ))}
                    {buildLines === 0 && (
                      <p className="text-gray-600">Ln {caretLine + 1}, Col {caretCol + 1} · TypeScript JSX</p>
                    )}
                  </div>
                </motion.div>

                {/* Live preview: the site assembles itself, then lights up when it's built */}
                <motion.div
                  ref={previewRef}
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={cover ? { opacity: 1, x: cover.x, y: cover.y, scale: cover.scale } : { opacity: 1, x: 0, y: 0, scale: built ? 1.03 : 1 }}
                  transition={cover ? { duration: ZOOM_MS / 1000, ease: ZOOM_EASE } : { duration: 0.5, delay: built ? 0 : 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                  style={cover ? { willChange: 'transform' } : undefined}
                  className={`relative z-10 flex-1 min-h-0 lg:max-h-[30rem] lg:self-center lg:h-[min(30rem,70vh)] ${isPhone ? 'flex justify-center' : ''}`}
                >
                  {isPhone ? <PhonePreview on={blocksOn} lang={lang} built={built} /> : <Preview on={blocksOn} lang={lang} built={built} />}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
