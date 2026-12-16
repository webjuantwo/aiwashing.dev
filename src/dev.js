// Small localhost adapter for platforms where workerd isn't available (Termux).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import worker from './worker.js';

const types = {
  '/': 'text/html',
  '/docs': 'text/html',
  '/ui.js': 'text/javascript',
  '/app.js': 'text/javascript',
  '/wash.js': 'text/javascript',
  '/jokes.js': 'text/javascript',
  '/style.css': 'text/css',
  '/favicon.svg': 'image/svg+xml',
};
const assets = new URL('../public/', import.meta.url);
const rules = await readFile(new URL('_headers', assets), 'utf8');
const headers = new Headers({'Cache-Control': 'no-store'});
for (const [,key,value] of rules.matchAll(/^  ([\w-]+): (.+)$/gm)) headers.set(key, value);

async function asset(request) {
  const {pathname} = new URL(request.url);
  const file = new URL(pathname === '/docs' ? 'docs.html' : pathname.slice(1) || 'index.html', assets);
  const response = new Response(request.method === 'HEAD' ? null : await readFile(file), {headers});
  response.headers.set('Content-Type', types[pathname] + '; charset=utf-8');
  return response;
}

const port = Number(process.env.PORT ?? 8787);
const origin = `http://127.0.0.1:${port}`;
createServer(async (req, res) => {
  try {
    const request = new Request(origin + req.url, {method: req.method, headers: req.headers});
    const {pathname} = new URL(request.url);
    const response = pathname !== '/' && Object.hasOwn(types, pathname)
      ? await asset(request)
      : await worker.fetch(request, {ASSETS: {fetch: asset}});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(err);
    res.writeHead(500).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`aiwashing.dev: ${origin}`));
