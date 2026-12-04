import { useState, useEffect } from 'react';
import type { Translations, TranslationKey } from '../../data/translations';

import { Cpu, Folder, Phone, Menu, X, Sparkles } from 'lucide-react';
import { openAskFacu } from '../ui/AskFacu';

import { stopSmoothScroll } from '../../utils/smoothScroll';

import { EffectsToggles } from '../ui/EffectsToggles';



export const Navigation = ({ t, activeSection, scrollTo, sections, lang, setLang }: { t: Translations, activeSection: string, scrollTo: (id: string) => void, sections: string[], lang?: 'en' | 'es', setLang?: (lang: 'en' | 'es') => void }) => {

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [scrolled, setScrolled] = useState(false);



  useEffect(() => {

    const handleScroll = () => setScrolled(window.scrollY > 20);

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);

  }, []);

  useEffect(() => {

    document.body.style.overflow = isMobileOpen ? 'hidden' : '';
    stopSmoothScroll(isMobileOpen);

    return () => { document.body.style.overflow = ''; stopSmoothScroll(false); };

  }, [isMobileOpen]);



  return (

    <>

      {/* --- 1. DESKTOP NAVIGATION (Lado derecho, fijo) --- */}

      <div data-grid-shield className="fixed right-2 top-1/2 -translate-y-1/2 flex-col items-center z-50 hidden lg:flex">

        <div className="absolute w-px bg-gray-800 inset-y-8 -z-10"></div>

        {sections.map((sec) => {

          const isActive = activeSection === sec;

          const iconMap: { [key: string]: React.ReactNode } = {

            hero: <span className="text-orange-500 font-mono text-sm font-bold tracking-tighter">&lt;/&gt;</span>,

            about: <span className="text-orange-500 font-mono text-xs font-bold pl-1">&gt;_</span>,

            skills: <Cpu className="w-5 h-5 text-orange-500" />,

            work: <Folder className="w-5 h-5 text-orange-500" />,

            contact: <Phone className="w-5 h-5 text-orange-500" />,

          };



          return (

            <div key={sec} className="relative group w-16 h-16 flex items-center justify-center">

              <div className="absolute right-16 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center justify-center bg-[#1e1e24] border border-gray-700/50 rounded-md px-4 py-2 shadow-xl whitespace-nowrap">

                <span className="text-orange-500 font-mono text-sm mr-2 font-bold">&gt;</span>

                <span className="text-gray-300 text-sm font-semibold capitalize font-mono tracking-widest">{t[`nav_${sec}` as TranslationKey]}</span>

              </div>

              {isActive ? (

                <div className="relative flex items-center justify-center w-full h-full">

                  <div className="absolute inset-1 rounded-full border border-orange-500/50 border-dashed animate-[spin_10s_linear_infinite]"></div>

                  <div className="w-10 h-10 rounded-full bg-[#1e1e24] border-[3px] border-orange-500 flex items-center justify-center z-10 shadow-[0_0_20px_rgba(249,115,22,0.4)]">

                    {iconMap[sec] || iconMap.hero}

                  </div>

                </div>

              ) : (

                <button

                  onClick={() => scrollTo(sec)}

                  className="w-4 h-4 rounded-full bg-[#2a2a30] hover:bg-orange-500/50 border border-gray-800 transition-colors z-10"

                ></button>

              )}

            </div>

          );

        })}

      </div>



      {/* --- 1. DESKTOP NAVIGATION (Dejalo como estaba) --- */}

      {/* ... acá va tu código de desktop ... */}



      {/* --- HEADER MOBILE REFINADO --- */}

      {/* --- HEADER MOBILE REFINADO --- */}

      <nav className={`fixed top-0 left-0 right-0 z-[100] lg:hidden transition-all duration-500 ${scrolled

        ? 'bg-[#0f0f12]/95 border-b border-gray-800/50 py-3'

        : 'bg-transparent py-5' // Más transparente y alto cuando está arriba

        }`}>

        <div className="flex items-center justify-between px-6">

          {/* Lado Izquierdo: Solo el Logo P cuando no hay scroll para no saturar */}

          <div className="flex items-center gap-3">

            <div className={`w-9 h-9 rounded-xl overflow-hidden border border-orange-500/60 shadow-[0_0_15px_rgba(249,115,22,0.3)] transition-transform ${!scrolled && 'scale-90 opacity-80'}`}>

              <img src="/projets/avatarFacu.jpeg" alt="Facundo" className="w-full h-full object-cover" />

            </div>



            {/* El texto solo aparece cuando el usuario baja, para dejar limpio el inicio */}

            {scrolled && (

              <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">

                <span className="text-orange-500 font-mono text-[10px] font-medium uppercase tracking-widest opacity-80">

                  {t[`nav_${activeSection}` as TranslationKey] || activeSection}

                </span>

              </div>

            )}

          </div>



          <div className="flex items-center gap-2">

          {/* Chat con la IA: vive en la barra, así no tapa nada de la página */}
          <button
            type="button"
            onClick={() => { setIsMobileOpen(false); openAskFacu(); }}
            aria-label={t.chat_open}
            className={`h-11 pl-3 pr-3.5 flex items-center gap-1.5 rounded-xl font-mono text-[11px] font-bold uppercase tracking-widest transition-all active:scale-90 ${scrolled
              ? 'bg-orange-500/10 border border-orange-500/40 text-orange-400'
              : 'bg-white/5 border border-white/10 text-orange-300'
              }`}
          >
            <Sparkles size={15} /> IA
          </button>

          {/* Botón de Menú más sutil */}

          <button

            onClick={() => setIsMobileOpen(!isMobileOpen)}

            className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all ${scrolled

              ? 'bg-gray-800/40 border border-gray-700/50 text-orange-500'

              : 'bg-white/5 border border-white/10 text-white/70'

              } active:scale-90`}

          >

            {isMobileOpen ? <X size={22} /> : <Menu size={22} />}

          </button>

          </div>

        </div>

      </nav>







      {/* --- 3. MOBILE OVERLAY --- */}

      {isMobileOpen && (

        <div className="fixed inset-0 z-[150] bg-[#0f0f12] lg:hidden flex flex-col items-center justify-center overflow-y-auto py-16">

          <button onClick={() => setIsMobileOpen(false)} className="absolute top-6 right-6 text-orange-500">

            <X size={32} />

          </button>

          {/* Balanced grid: [number | label | spacer] — numbers line up on the side, labels stay centered on screen */}
          <div className="grid grid-cols-[2.25rem_auto_2.25rem] items-center gap-x-3 gap-y-6 [@media(max-height:700px)]:gap-y-3">

            {sections.map((sec, idx) => (

              <button

                key={sec}

                onClick={() => {
                  // Close first (this unlocks page scrolling), then glide to the section
                  setIsMobileOpen(false);
                  requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(sec)));
                }}

                className={`col-span-3 grid grid-cols-subgrid items-center text-[1.7rem] min-[400px]:text-3xl font-mono tracking-widest uppercase transition-colors ${activeSection === sec ? 'text-orange-500 font-black' : 'text-gray-500 active:text-gray-300'}`}

              >

                <span className={`justify-self-end font-mono tabular-nums transition-all duration-300 ${activeSection === sec ? 'text-lg font-black text-orange-500 drop-shadow-[0_0_10px_rgba(249,115,22,0.6)]' : 'text-sm font-bold text-orange-500/35'}`}>0{idx + 1}</span>

                <span className="text-left">{t[`nav_${sec}` as TranslationKey]}</span>
                <span aria-hidden />

              </button>

            ))}

            <div className="col-span-3 justify-self-center mt-6"><EffectsToggles size="lg" /></div>

            {lang && setLang && (

              <div className="col-span-3 justify-self-center mt-4 flex items-center bg-gray-900 border border-gray-800 rounded-full p-1">

                <button onClick={() => setLang('en')} className={`px-6 py-2 rounded-full text-xs font-mono ${lang === 'en' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>EN</button>

                <button onClick={() => setLang('es')} className={`px-6 py-2 rounded-full text-xs font-mono ${lang === 'es' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}>ES</button>

              </div>

            )}

          </div>

        </div>

      )}

    </>

  );

}