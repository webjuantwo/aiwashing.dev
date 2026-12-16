# aiwashing.dev

**AI Washing as a Service.** Same product. Bigger claims. Absolutely no new features.

```sh
curl https://aiwashing.dev
```

[Website](https://aiwashing.dev/) · [API documentation](https://aiwashing.dev/docs) · [Terminal help](https://aiwashing.dev/help)

[![AI-Powered Toaster and its copyable curl command](assets/aiwashing-dev.png)](https://aiwashing.dev/#j=toaster)

Spin Cycle is served from `public/`. The page and Cloudflare Worker share the
same joke catalog and generator. No AI, database or keys are needed.

## API

```sh
curl https://aiwashing.dev/help
curl https://aiwashing.dev/wash/toaster
curl 'https://aiwashing.dev/wash/Garden%20hose?template=agent'
curl -H 'Accept: application/json' https://aiwashing.dev/v1/wash/toaster
```

Click the command below any joke to copy it. Custom commands pin a template so
the terminal gets the same punchline. Without `?template=`, unfamiliar products
get a random pitch. Use `/v1` before any API path for the versioned alias.

| GET | Response |
| --- | --- |
| `/` | Random joke as text, or the generator for browsers |
| `/wash/:product` | Wash a product by name or ID |
| `/random`, `/all` | A random joke or the entire catalog as JSON |
| `/models`, `/status` | Fictional models and operational statistics |
| `/health` | Actual health check, `{"ok":true}` |
| `/help`, `/docs` | Terminal help and browser documentation |

The API limit is 60 requests per minute per IP per Cloudflare location. A `429`
means retry later. The page generates jokes in the browser, without API calls.
Shared links put the ID and any custom name in a URL fragment. Anyone with that
link can read the name. Running a curl command sends the product to the server.

### Optional shell greeting

Want a new pitch in each interactive terminal? Add this line to `~/.bashrc` or
`~/.zshrc`. It makes one request per shell and waits at most two seconds.

```sh
curl -fsS --max-time 2 https://aiwashing.dev
```

## Add a joke

Edit **`public/jokes.js`**. Paste an object like this inside the `jokes` array,
before its closing `];`:

```js
  {
    id: 'bookmark',
    product: 'Bookmark',
    pitch: 'Resumes your reading session exactly where you left off, even offline.',
    reality: 'A strip of cardboard.',
  },
```

- Choose a unique, permanent ID using lowercase letters, digits and hyphens.
  Reordering entries is fine. Changing or deleting an ID breaks existing links.
- Use a unique product name (up to 55 characters). The input and `/wash/` match
  both the name and the ID, ignoring case. Use double quotes for text with apostrophes.
- To add a generic joke for unrecognized products, add an object to `templates`
  in the same file, omitting `product`. The visitor supplies that part.
- Run `npm test`, then open `http://127.0.0.1:8787/#j=bookmark` with the local
  server running. Redeploy when ready for the change to go live.

## Local development

Node.js 22+ and npm. No install or build step required.

```sh
npm test
npm run dev
# In Termux, from another shell:
termux-open-url http://127.0.0.1:8787/
```

The loopback server watches the API and catalog for changes. Refresh the browser
for page edits. Use `PORT=8788 npm run dev` to change ports. The server runs the
Worker handler with a local assets adapter, not Cloudflare's rate limiter.

Open `http://127.0.0.1:8787/docs` for the local docs. The copy buttons use
production HTTPS URLs; substitute `http://127.0.0.1:8787` to test local edits.

## Cloudflare Workers

`wrangler.jsonc` routes `aiwashing.dev/*` to the `aiwashing-dev` Worker. The
route needs a proxied apex DNS record. It leaves DNS and subdomains alone.
Removing the route may expose the previous redirect at the origin. Use a
supported desktop or CI environment for Wrangler; its local runtime does not
support Android/Termux.

```sh
npx wrangler@4 login
npx wrangler@4 deploy --dry-run
npm run deploy
```

Cloudflare automatically injects the Web Analytics beacon on the live page.
Do not add a second snippet. Check Web Analytics for page views and Workers
metrics for Worker requests, which include the homepage and API. Generating
another joke happens locally and is not counted as a page view.
