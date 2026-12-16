import { jokes } from '../public/jokes.js';
import { formatJoke, randomJoke, wash } from '../public/wash.js';

const allow = 'GET, HEAD, OPTIONS';

export default {
  async fetch(request, env) {
    const { method, headers } = request;
    const path = new URL(request.url).pathname;
    const accept = headers.get('Accept') ?? '';
    const responseHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': allow,
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Accept',
    };
    function reply(data, status = 200, extra = {}) {
      const text = typeof data === 'string';
      const body = text ? data + '\n' : JSON.stringify(data);
      return new Response(method === 'HEAD' ? null : body, {
        status,
        headers: {
          ...responseHeaders,
          'Content-Type': (text ? 'text/plain' : 'application/json') + '; charset=utf-8',
          ...extra,
        },
      });
    }

    if (method === 'OPTIONS') return new Response(null, {status: 204, headers: responseHeaders});
    if (method !== 'GET' && method !== 'HEAD') return reply({error: 'method not allowed'}, 405, {Allow: allow});

    if (path === '/' && accept.includes('text/html')) {
      const page = await env.ASSETS.fetch(request);
      const response = new Response(page.body, page);
      response.headers.append('Vary', 'Accept');
      return response;
    }

    if (env.RATE_LIMITER) {
      const key = headers.get('CF-Connecting-IP') ?? 'unknown';
      const { success } = await env.RATE_LIMITER.limit({key});
      if (!success) return reply({error: 'rate limit exceeded'}, 429, {'Retry-After': '60'});
    }

    if (path === '/health') return reply({ok: true});
    if (path === '/all') return reply(jokes);
    if (path === '/random') return reply(randomJoke());

    let joke;
    if (path === '/') {
      joke = randomJoke();
    } else if (path === '/wash' || path.startsWith('/wash/')) {
      let product;
      try {
        product = decodeURIComponent(path.slice('/wash/'.length));
      } catch {
        return reply({error: 'invalid URL encoding'}, 400);
      }
      joke = wash(product);
      if (!joke) return reply({error: 'expected a product name of 1–55 printable characters'}, 400);
    } else {
      return reply({error: 'not found'}, 404);
    }
    return reply(accept.includes('application/json') ? joke : formatJoke(joke));
  },
};
