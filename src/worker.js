import { jokes } from '../public/jokes.js';
import { formatJoke, randomJoke, wash, withTemplate } from '../public/wash.js';

const allow = 'GET, HEAD, OPTIONS';

const docs = '<https://aiwashing.dev/docs>; rel="service-doc"';
const help = `aiwashing.dev — AI Washing as a Service

Usage:
  curl https://aiwashing.dev                  Random joke (text)
  curl https://aiwashing.dev/wash/<product>   Wash your own (text)
  curl https://aiwashing.dev/random           Random joke (JSON)
  curl https://aiwashing.dev/all              Full catalog (JSON)
  curl https://aiwashing.dev/health           Health check (JSON)
  curl https://aiwashing.dev/models           Imaginary models (JSON)
  curl https://aiwashing.dev/status           Imaginary telemetry (JSON)
  curl https://aiwashing.dev/help             You are here

Examples:
  curl https://aiwashing.dev/v1/wash/toaster
  curl 'https://aiwashing.dev/wash/Garden%20hose?template=agent'
  curl -H 'Accept: application/json' https://aiwashing.dev/wash/pencil
  curl https://aiwashing.dev/random | jq

The /v1 prefix is optional. Limit: 60 requests/minute per IP per location.
Documentation: https://aiwashing.dev/docs
Source: https://github.com/webjuantwo/aiwashing.dev

No API key required. No intelligence provided.`;

export default {
  async fetch(request, env) {
    const { method, headers } = request;
    const { pathname, searchParams } = new URL(request.url);
    const path = pathname.replace(/^\/v1(?=\/|$)/, '') || '/';
    const accept = headers.get('Accept') ?? '';
    const responseHeaders = {
      'Link': docs,
      'Access-Control-Expose-Headers': 'Link, Retry-After',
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

    if (pathname === '/' && accept.includes('text/html')) {
      const page = await env.ASSETS.fetch(request);
      const response = new Response(page.body, page);
      response.headers.append('Vary', 'Accept');
      response.headers.set('Link', docs);
      return response;
    }

    if (env.RATE_LIMITER) {
      const key = headers.get('CF-Connecting-IP') ?? 'unknown';
      const { success } = await env.RATE_LIMITER.limit({key});
      if (!success) return reply({error: 'rate limit exceeded'}, 429, {'Retry-After': '60'});
    }

    if (path === '/help') return reply(help);
    if (path === '/models') return reply({
      models: ['if-else-4o', 'regex-3.5-turbo', 'math-random-pro', 'intern-70b', 'spreadsheet-mini'],
    });
    if (path === '/status') return reply({
      operational: true,
      intelligence: false,
      hype: 'maximum',
      funding: 'seeking',
      gpu_utilization: '0%',
      human_supervision: 'unfortunately',
    });
    if (path === '/health') return reply({ok: true});
    if (path === '/all') return reply(jokes);
    if (path === '/random') return reply(randomJoke());

    let joke;
    if (path === '/') {
      joke = randomJoke();
    } else if (path === '/wash' || path.startsWith('/wash/')) {
      let product;
      try {
        product = path === '/wash' ? searchParams.get('product') : decodeURIComponent(path.slice('/wash/'.length));
      } catch {
        return reply({error: 'invalid URL encoding'}, 400);
      }
      if (searchParams.has('template')) {
        joke = withTemplate(searchParams.get('template'), product);
        if (!joke) return reply({error: 'invalid product or template; see /docs'}, 400);
      } else {
        joke = wash(product);
      }
      if (!joke) return reply({error: 'expected a product name of 1–55 printable characters'}, 400);
    } else {
      return reply({error: 'not found'}, 404);
    }
    return reply(accept.includes('application/json') ? joke : formatJoke(joke));
  },
};
