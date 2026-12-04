import {
  siAstro, siTypescript, siTailwindcss, siGreensock, siVitest, siCloudflare, siHtml5, siCss3, siJavascript,
  siNextdotjs, siSupabase, siGooglegemini, siSpring, siMysql, siReact, siSqlite, siFramer, siVite,
} from 'simple-icons';

type Logo = { path: string; color: string } | { img: string } | { mono: string; color: string };

// Keyed by lowercase name so 'Javascript' / 'JavaScript' or 'React' / 'React.js' share one logo.
// Colors are the brand colors, except brands that are black or very dark: lifted so they read on the dark UI.
const LOGOS: Record<string, Logo> = {
  'astro': { path: siAstro.path, color: '#BC52EE' },
  'typescript': { path: siTypescript.path, color: '#3178C6' },
  'tailwind css': { path: siTailwindcss.path, color: '#06B6D4' },
  'gsap': { path: siGreensock.path, color: '#88CE02' },
  'vitest': { path: siVitest.path, color: '#729B1B' },
  'cloudflare': { path: siCloudflare.path, color: '#F38020' },
  'html': { path: siHtml5.path, color: '#E34F26' },
  'css': { path: siCss3.path, color: '#2D8CE0' },
  'javascript': { path: siJavascript.path, color: '#F7DF1E' },
  'next.js': { path: siNextdotjs.path, color: '#FFFFFF' },
  'supabase': { path: siSupabase.path, color: '#3FCF8E' },
  'gemini api': { path: siGooglegemini.path, color: '#A88BE0' },
  'spring mvc': { path: siSpring.path, color: '#6DB33F' },
  'mysql': { path: siMysql.path, color: '#5B95C7' },
  'react': { path: siReact.path, color: '#61DAFB' },
  'react.js': { path: siReact.path, color: '#61DAFB' },
  'sqlite': { path: siSqlite.path, color: '#4FA3D8' },
  'framer motion': { path: siFramer.path, color: '#FFFFFF' },
  'vite': { path: siVite.path, color: '#8B8FFF' },
  'java': { img: '/projets/java-logo-Photoroom.png' },
  'playwright': { mono: 'Pw', color: '#45BA4B' },
  'lenis': { mono: 'Ln', color: '#FF98A2' },
};

/** Small square tile with a technology's logo. The name is kept for screen readers and as a tooltip. */
export const TechLogo = ({ tech }: { tech: string }) => {
  const logo = LOGOS[tech.toLowerCase()];
  return (
    <span
      role="img"
      aria-label={tech}
      title={tech}
      className="size-8 shrink-0 flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]"
    >
      {!logo ? (
        <span className="font-mono font-bold text-[9px] text-orange-400 leading-none">{tech.slice(0, 2).toUpperCase()}</span>
      ) : 'path' in logo ? (
        <svg viewBox="0 0 24 24" className="size-[18px]" fill={logo.color} aria-hidden><path d={logo.path} /></svg>
      ) : 'img' in logo ? (
        <img src={logo.img} alt="" className="size-5 object-contain" draggable={false} />
      ) : (
        <span className="font-mono font-black text-[11px] leading-none tracking-tight" style={{ color: logo.color }}>{logo.mono}</span>
      )}
    </span>
  );
};
