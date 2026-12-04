import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT } from './_profile.js';

/**
 * POST /api/chat?lang=es|en — streams the "Facu IA" reply as plain text.
 * Body: { messages: { role: 'user' | 'assistant'; content: string }[] }
 * Needs GEMINI_API_KEY in the environment (free key from aistudio.google.com → Get API key).
 * Optional GEMINI_MODEL to switch model without touching code.
 */

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'; // free tier
const MAX_TURNS = 12;          // only the latest messages are sent
const MAX_CHARS = 800;         // per visitor message
const RATE_LIMIT = 25;         // messages per IP…
const RATE_WINDOW = 10 * 60e3; // …every 10 minutes (best effort: per server instance)

type Msg = { role: 'user' | 'assistant'; content: string };

const hits = new Map<string, number[]>();
const limited = (ip: string) => {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT;
};

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

/** Keeps a clean, alternating history that starts and ends with the visitor. */
function sanitize(raw: unknown): Msg[] | null {
  if (!Array.isArray(raw)) return null;
  const out: Msg[] = [];
  for (const m of raw.slice(-MAX_TURNS)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
    const content = m.content.trim().slice(0, m.role === 'user' ? MAX_CHARS : 2000);
    if (!content) continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content = `${last.content}\n${content}`;
    else out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length || out[out.length - 1].role !== 'user') return null;
  return out;
}

export async function POST(request: Request): Promise<Response> {
  const lang = new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'es';
  const sorry = (es: string, en: string, status: number) => text(lang === 'en' ? en : es, status);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sorry('El chat todavía no está configurado. Escribime por WhatsApp o mail 🙂', 'The chat is not set up yet. Reach me on WhatsApp or email 🙂', 503);
  }

  const ip = (request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (limited(ip)) {
    return sorry('Muchos mensajes seguidos 😅 Probá en unos minutos o escribime por WhatsApp.', 'Too many messages in a row 😅 Try again in a few minutes or message me on WhatsApp.', 429);
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return text('Bad request', 400);
  }
  const messages = sanitize(body.messages);
  if (!messages) return text('Bad request', 400);

  const ai = new GoogleGenAI({ apiKey });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let wrote = false;
      try {
        const events = await ai.interactions.create({
          model: MODEL,
          stream: true,
          store: false,
          system_instruction: `${SYSTEM_PROMPT}\n\nVisitor's site language: ${lang === 'en' ? 'English' : 'Spanish'}.`,
          generation_config: { max_output_tokens: 600 },
          input: messages.map((m) => ({
            type: m.role === 'user' ? 'user_input' as const : 'model_output' as const,
            content: [{ type: 'text' as const, text: m.content }],
          })),
        });

        for await (const event of events) {
          if (request.signal.aborted) break;
          if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
            controller.enqueue(encoder.encode(event.delta.text));
            wrote = true;
          } else if (event.event_type === 'error') {
            throw new Error(JSON.stringify(event));
          }
        }
        if (!wrote) throw new Error('empty reply');
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('[chat]', error);
          controller.enqueue(encoder.encode(lang === 'en'
            ? `${wrote ? '\n' : ''}(I can't reply right now: the free AI may be busy. Try again in a minute, or message me on WhatsApp.)`
            : `${wrote ? '\n' : ''}(No puedo responder ahora: la IA gratuita puede estar saturada. Probá en un minuto o escribime por WhatsApp.)`));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
