import { useEffect, useMemo, useRef, useState } from 'react';
import {
  siSpringboot, siAngular, siPython, siNodedotjs, siReact, siTypescript, siTailwindcss,
  siSupabase, siJavascript, siHtml5, siCss3, siGithub, siMysql, siPostgresql, siMongodb,
  siRedis, siDocker, siGit, siNextdotjs, siNestjs, siDotnet, siPrisma, siVite, siGraphql, siVercel,
} from 'simple-icons';

// ── Skill definitions ────────────────────────────────────────────

export type SkillCategory = 'frontend' | 'backend' | 'data' | 'devops';

interface Skill {
  name: string;
  cat: SkillCategory;
  color: string;   // tuned for a dark background
  path?: string;   // simple-icons SVG path (24x24)
  img?: string;    // fallback image from /public
}

const icon = (si: { path: string }) => si.path;

// Ordered so categories spread around the sphere instead of clumping
const SKILLS: Skill[] = [
  { name: 'React',         cat: 'frontend', color: '#61DAFB', path: icon(siReact) },
  { name: 'Java',          cat: 'backend',  color: '#f89820', img: '/projets/java-icon.png' },
  { name: 'PostgreSQL',    cat: 'data',     color: '#6b9bdf', path: icon(siPostgresql) },
  { name: 'Docker',        cat: 'devops',   color: '#2496ED', path: icon(siDocker) },
  { name: 'TypeScript',    cat: 'frontend', color: '#4d94e0', path: icon(siTypescript) },
  { name: 'Spring Boot',   cat: 'backend',  color: '#6DB33F', path: icon(siSpringboot) },
  { name: 'MongoDB',       cat: 'data',     color: '#47A248', path: icon(siMongodb) },
  { name: 'Next.js',       cat: 'frontend', color: '#f3f4f6', path: icon(siNextdotjs) },
  { name: 'Node.js',       cat: 'backend',  color: '#5FA04E', path: icon(siNodedotjs) },
  { name: 'Git',           cat: 'devops',   color: '#F05032', path: icon(siGit) },
  { name: 'MySQL',         cat: 'data',     color: '#5d9bd1', path: icon(siMysql) },
  { name: 'Angular',       cat: 'frontend', color: '#e2334f', path: icon(siAngular) },
  { name: 'NestJS',        cat: 'backend',  color: '#E0234E', path: icon(siNestjs) },
  { name: 'Tailwind',      cat: 'frontend', color: '#06B6D4', path: icon(siTailwindcss) },
  { name: 'Redis',         cat: 'data',     color: '#FF4438', path: icon(siRedis) },
  { name: 'Python',        cat: 'backend',  color: '#5a9fd4', path: icon(siPython) },
  { name: 'GitHub',        cat: 'devops',   color: '#e6edf3', path: icon(siGithub) },
  { name: 'JavaScript',    cat: 'frontend', color: '#F7DF1E', path: icon(siJavascript) },
  { name: '.NET',          cat: 'backend',  color: '#9b7bea', path: icon(siDotnet) },
  { name: 'Prisma',        cat: 'data',     color: '#a5b4fc', path: icon(siPrisma) },
  { name: 'HTML5',         cat: 'frontend', color: '#E34F26', path: icon(siHtml5) },
  { name: 'GraphQL',       cat: 'backend',  color: '#E10098', path: icon(siGraphql) },
  { name: 'Vercel',        cat: 'devops',   color: '#f3f4f6', path: icon(siVercel) },
  { name: 'CSS3',          cat: 'frontend', color: '#3d8fd6', path: icon(siCss3) },
  { name: 'Supabase',      cat: 'data',     color: '#3FCF8E', path: icon(siSupabase) },
  { name: 'Vite',          cat: 'frontend', color: '#a78bfa', path: icon(siVite) },
];

export const SKILL_COUNTS: Record<SkillCategory, number> = SKILLS.reduce(
  (acc, s) => ({ ...acc, [s.cat]: acc[s.cat] + 1 }),
  { frontend: 0, backend: 0, data: 0, devops: 0 } as Record<SkillCategory, number>,
);
export const SKILL_TOTAL = SKILLS.length;

// ── Sphere math ──────────────────────────────────────────────────

// Radius as a fraction of the stage; the stage size comes from the parent (real pixels, no CSS scaling = crisp)
const RADIUS_RATIO = 0.385;
const AUTO_SPEED = 0.15; // rad/s (slow, calm drift)

// On phones the full list feels crowded: show these core skills, or only the chosen category
export const CORE_SKILLS = ['React', 'TypeScript', 'JavaScript', 'Next.js', 'Node.js', 'Java', 'Spring Boot', 'Python', 'PostgreSQL', 'MySQL', 'MongoDB', 'Docker', 'Git', 'Tailwind'];

// Fibonacci sphere — even distribution for n points
const fibonacci = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    return { x: Math.cos(theta) * r, y: y * 0.92, z: Math.sin(theta) * r };
  });

type V3 = { x: number; y: number; z: number };

function project(p: V3, rx: number, ry: number) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { sx: x1, sy: y2, depth: z2 };
}

// Particle shell (computed once): an even cloud of dots that makes the planet's surface
const SHELL: V3[] = (() => {
  const n = 340;
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    return { x: Math.cos(golden * i) * r, y, z: Math.sin(golden * i) * r };
  });
})();

// Constellation: each skill linked to its nearest neighbours on the sphere (unique pairs)
const linksFor = (pts: V3[], k = 3) => {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  pts.forEach((a, i) => {
    pts
      .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
      .filter((o) => o.j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, k)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) { seen.add(key); out.push(i < j ? [i, j] : [j, i]); }
      });
  });
  return out;
};

// ── Component ────────────────────────────────────────────────────

export function SkillSphere({ activeCat = null, size, compact = false }: { activeCat?: SkillCategory | null; size: number; compact?: boolean }) {
  const [hovered, setHovered] = useState<string | null>(null);

  // Which tags are on the sphere: everything on desktop (others dimmed by the filter);
  // on phones a lighter set — the core list, or only the selected category
  const visible = SKILLS;
  const positions = useMemo(() => fibonacci(visible.length), [visible]);
  const links = useMemo(() => linksFor(positions), [positions]);
  const linksRef = useRef(links);
  linksRef.current = links;
  const compactRef = useRef(compact);
  compactRef.current = compact;
  const visibleRef = useRef({ list: visible, pos: positions });
  visibleRef.current = { list: visible, pos: positions };

  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 1x: dots and thin lines look the same, and filling a 1.5x canvas every frame halved the frame rate on mid-range laptops
  const [dpr] = useState(1);
  const dprRef = useRef(dpr);
  // Pointer parallax: the planet leans slightly toward the cursor (desktop)
  const lean = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  // Animation state lives in refs: the loop writes straight to the DOM, no React re-render per frame
  const rot = useRef({ x: 0.38, y: 0 });
  const vel = useRef({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const catRef = useRef<SkillCategory | null>(activeCat);
  const speed = useRef(AUTO_SPEED);
  const sizeRef = useRef(size);
  hoveredRef.current = hovered;
  catRef.current = activeCat;
  sizeRef.current = size;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let running = false;
    let prev = 0;

    const render = (now = performance.now()) => {
      const rx = rot.current.x + lean.current.y;
      const ry = rot.current.y + lean.current.x;
      const R = sizeRef.current * RADIUS_RATIO;
      const C = sizeRef.current / 2;
      const cat = catRef.current;
      const hov = hoveredRef.current;
      const { list, pos } = visibleRef.current;
      for (let i = 0; i < list.length; i++) {
        const node = itemRefs.current[i];
        if (!node) continue;
        const pr = project(pos[i], rx, ry);
        const sx = pr.sx * R, sy = pr.sy * R, depth = pr.depth;
        const t = (depth + 1) / 2; // 0 back · 1 front
        const skill = list[i];
        const isHov = hov === skill.name;
        const dimmed = cat !== null && skill.cat !== cat;
        const scale = isHov ? 1 : 0.8 + t * 0.17;
        const opacity = isHov ? 1 : dimmed ? 0.07 + t * 0.12 : compactRef.current ? 0.08 + t * t * 0.92 : 0.22 + t * 0.78;
        node.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
        const z = String(isHov ? 200 : Math.round(t * 20));
        if (node.style.zIndex !== z) node.style.zIndex = z;
      }
      drawCanvas(rx, ry, R, C, now, cat, hov, list, pos);
    };

    // Particle shell, scanner ring and constellation links, drawn on one canvas
    const drawCanvas = (
      rx: number, ry: number, R: number, C: number, now: number,
      cat: SkillCategory | null, hov: string | null, list: Skill[], pos: V3[],
    ) => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (!cv || !ctx) return;
      const k = dprRef.current;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, cv.width / k, cv.height / k);

      // Scanner: a horizontal band that sweeps the planet top to bottom and back
      const scan = reduced ? 2 : Math.sin(now / 1000 * 0.55) * 1.05;

      // Dots are batched into a few alpha buckets (one path + one fill per bucket instead of 340 fills).
      // Back buckets are filled before front ones, so nearer dots still sit on top.
      const BUCKETS = 8;
      const greyPaths: Path2D[] = Array.from({ length: BUCKETS }, () => new Path2D());
      const hotPaths: Path2D[] = Array.from({ length: BUCKETS }, () => new Path2D());
      for (const p of SHELL) {
        const q = project(p, rx, ry);
        const t = (q.depth + 1) / 2;
        const near = Math.exp(-((q.sy - scan) ** 2) / 0.0045);
        const a = Math.min(1, 0.08 + t * t * 0.6 + near * (0.25 + t * 0.6));
        const r = 0.55 + t * 0.95 + near * 0.9;
        const b = Math.min(BUCKETS - 1, Math.floor(a * BUCKETS));
        const path = near > 0.25 ? hotPaths[b] : greyPaths[b];
        const x = C + q.sx * R, y = C + q.sy * R;
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, Math.PI * 2);
      }
      for (let b = 0; b < BUCKETS; b++) {
        const a = ((b + 0.5) / BUCKETS).toFixed(3);
        const lum = Math.round(160 + (b / BUCKETS) * 75);
        ctx.fillStyle = `rgba(${lum},${lum - 4},${lum + 6},${a})`;
        ctx.fill(greyPaths[b]);
        ctx.fillStyle = `rgba(251,146,60,${a})`;
        ctx.fill(hotPaths[b]);
      }

      // Scanner ring: the latitude circle at the scan height, drawn as a thin glowing ellipse
      if (Math.abs(scan) < 1) {
        const rr = Math.sqrt(1 - scan * scan) * R;
        ctx.beginPath();
        ctx.ellipse(C, C + scan * R, rr, rr * 0.16, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(249,115,22,0.12)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251,146,60,0.42)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Constellation links between skills
      const lk = linksRef.current;
      ctx.lineCap = 'round';
      for (const [i, j] of lk) {
        if (!pos[i] || !pos[j]) continue;
        const a = project(pos[i], rx, ry);
        const b = project(pos[j], rx, ry);
        const t = ((a.depth + b.depth) / 2 + 1) / 2;
        const si = list[i], sj = list[j];
        const hit = hov !== null && (si.name === hov || sj.name === hov);
        const inCat = cat !== null && si.cat === cat && sj.cat === cat;
        const off = cat !== null && !inCat;
        let alpha = off ? 0.03 : 0.05 + t * t * 0.3;
        let color = '249,115,22';
        if (inCat) alpha = 0.15 + t * 0.5;
        if (hit) {
          alpha = 0.85;
          const hex = (si.name === hov ? si.color : sj.color).replace('#', '');
          color = `${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)}`;
        }
        ctx.strokeStyle = `rgba(${color},${alpha.toFixed(3)})`;
        ctx.lineWidth = hit ? 1.4 : 0.6 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(C + a.sx * R, C + a.sy * R);
        ctx.lineTo(C + b.sx * R, C + b.sy * R);
        ctx.stroke();
      }

      // Faint limb so the planet reads as a solid body
      ctx.strokeStyle = 'rgba(249,115,22,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(C, C, R, 0, Math.PI * 2);
      ctx.stroke();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      // Ease the pointer lean
      const L = lean.current;
      L.x += (L.tx - L.x) * Math.min(1, dt * 3);
      L.y += (L.ty - L.y) * Math.min(1, dt * 3);
      if (!drag.current) {
        // Auto-rotation eases down while hovering a tag, back up afterwards
        const target = reduced ? 0 : hoveredRef.current ? 0.04 : AUTO_SPEED;
        speed.current += (target - speed.current) * Math.min(1, dt * 4);
        // Inertia from a drag decays smoothly
        const decay = Math.exp(-dt * 2.6);
        vel.current.x *= decay;
        vel.current.y *= decay;
        rot.current.y += (speed.current + vel.current.y) * dt;
        rot.current.x += vel.current.x * dt;
        // Gently return the tilt toward the resting angle
        rot.current.x += (0.38 - rot.current.x) * Math.min(1, dt * 0.8);
      }
      render(now);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // Only animate while on screen and the tab is visible
    let inView = false;
    const sync = () => (inView && !document.hidden ? start() : stop());
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { rootMargin: '0px' });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    const checkOnScreen = () => {
      const r = el.getBoundingClientRect();
      inView = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
      sync();
    };
    const watchdog = window.setInterval(checkOnScreen, 1500);
    let scrollQueued = 0;
    const onScroll = () => { if (!scrollQueued) scrollQueued = requestAnimationFrame(() => { scrollQueued = 0; checkOnScreen(); }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(checkOnScreen);
    render();

    // Pointer drag (mouse + touch). touch-action: pan-y keeps vertical page scroll working on phones.
    const onDown = (e: PointerEvent) => {
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      vel.current = { x: 0, y: 0 };
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !drag.current) {
        const r = el.getBoundingClientRect();
        lean.current.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
        lean.current.ty = -((e.clientY - r.top) / r.height - 0.5) * 0.3;
      }
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      const dts = Math.max(0.008, (now - d.t) / 1000);
      rot.current.y += dx * 0.006;
      rot.current.x = Math.max(-1.2, Math.min(1.2, rot.current.x - dy * 0.006));
      vel.current = { x: (-dy * 0.006) / dts * 0.6, y: (dx * 0.006) / dts * 0.6 };
      drag.current = { id: d.id, x: e.clientX, y: e.clientY, t: now };
      if (!running) render();
    };
    const onUp = (e: PointerEvent) => {
      if (drag.current?.id !== e.pointerId) return;
      drag.current = null;
      // Clamp the fling so it never spins wildly
      vel.current.x = Math.max(-4, Math.min(4, vel.current.x));
      vel.current.y = Math.max(-6, Math.min(6, vel.current.y));
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('lostpointercapture', onUp);
    const onLeave = () => { lean.current.tx = 0; lean.current.ty = 0; };
    el.addEventListener('pointerleave', onLeave);

    return () => {
      stop();
      io.disconnect();
      window.clearInterval(watchdog);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(scrollQueued);
      document.removeEventListener('visibilitychange', sync);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('lostpointercapture', onUp);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // Font/icon size follow the stage so the tags keep proportion on every screen
  const fontPx = compact ? 10 : Math.round(Math.max(11, Math.min(14, size / 38)));
  const iconPx = Math.round(fontPx * 1.3);
  const R = size * RADIUS_RATIO;

  return (
    <div
      ref={containerRef}
      className="relative select-none cursor-grab active:cursor-grabbing"
      style={{ width: size, height: size, touchAction: 'none' }}
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none rounded-full"
        style={{ background: 'radial-gradient(circle at 50% 50%, rgba(249,115,22,0.08) 0%, rgba(6,182,212,0.035) 38%, transparent 66%)' }}
      />

      {/* Core glow, breathing slowly */}
      <div
        className="absolute pointer-events-none rounded-full sphere-core"
        style={{ left: '50%', top: '50%', width: R * 1.1, height: R * 1.1, marginLeft: -R * 0.55, marginTop: -R * 0.55, background: 'radial-gradient(circle, rgba(249,115,22,0.16) 0%, rgba(249,115,22,0.05) 45%, transparent 70%)' }}
      />

      {/* Particle planet + constellation (canvas, drawn by the loop) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none"
        width={Math.round(size * dpr)}
        height={Math.round(size * dpr)}
        style={{ width: size, height: size }}
        aria-hidden
      />

      {/* Tags — position/scale/opacity are written by the animation loop */}
      <ul className="absolute inset-0" aria-label="Skills">
        {visible.map((skill, i) => {
          const isHov = hovered === skill.name;
          return (
            <li key={skill.name} className="contents">
              <div
                ref={(n) => { itemRefs.current[i] = n; }}
                className="absolute left-1/2 top-1/2 will-change-transform"
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(skill.name); }}
                onPointerLeave={() => setHovered((h) => (h === skill.name ? null : h))}
              >
                <span
                  className={`flex items-center rounded-full font-mono whitespace-nowrap border transition-[color,background-color,border-color,box-shadow] duration-200 ${compact ? 'gap-1.5 px-2 py-1' : 'gap-2 px-3 py-1.5'}`}
                  style={{
                    fontSize: fontPx,
                    borderColor: isHov ? `${skill.color}99` : `${skill.color}38`,
                    background: isHov ? `${skill.color}1f` : 'rgba(17,17,21,0.75)',
                    color: isHov ? skill.color : '#c4c7ce',
                    boxShadow: isHov ? `0 0 18px ${skill.color}55, 0 0 42px ${skill.color}22` : 'none',
                  }}
                >
                  <span className="shrink-0 flex items-center justify-center" style={{ width: iconPx, height: iconPx }}>
                    {skill.path ? (
                      <svg viewBox="0 0 24 24" width={iconPx} height={iconPx} fill={skill.color} aria-hidden shapeRendering="geometricPrecision">
                        <path d={skill.path} />
                      </svg>
                    ) : (
                      <img src={skill.img} alt="" draggable={false} className="w-full h-full object-contain" />
                    )}
                  </span>
                  {skill.name}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
