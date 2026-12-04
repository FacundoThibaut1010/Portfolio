import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Runs the Vercel functions in /api during `npm run dev`, so the chat works locally too.
 * Put GEMINI_API_KEY in a `.env.local` file (it's gitignored). In production Vercel runs /api itself.
 */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const abort = new AbortController();
          res.on('close', () => { if (!res.writableEnded) abort.abort(); });
          const request = new Request(`http://localhost${req.originalUrl ?? req.url}`, {
            method: req.method,
            headers: { 'content-type': String(req.headers['content-type'] ?? 'application/json') },
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
            signal: abort.signal,
          });
          const mod = await server.ssrLoadModule('/api/chat.ts');
          const response: Response = await mod.POST(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          if (response.body) {
            const reader = response.body.getReader();
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(value);
            }
          }
          res.end();
        } catch (e) {
          console.error('[local-api]', e);
          res.statusCode = 500;
          res.end('Local API error');
        }
      });
    },
  };
}

/**
 * Fills %SITE_URL% in index.html (canonical, Open Graph image...). Link previews need absolute URLs.
 * Uses SITE_URL if set (e.g. a custom domain), otherwise the production domain Vercel gives every build.
 */
function siteUrl(env: Record<string, string>): Plugin {
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = (env.SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:5173')).replace(/\/+$/, '');
  return {
    name: 'site-url',
    // 'pre': before Vite parses the HTML's URLs (it can't decode the placeholder)
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', url) },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  return { plugins: [react(), localApi(), siteUrl(env)] };
})
