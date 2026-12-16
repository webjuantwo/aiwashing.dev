# aiwashing.dev

[aiwashing.dev](https://aiwashing.dev/) — Same product. Bigger claims. Absolutely no new features.

Spin Cycle is served from `public/`. The page and Cloudflare Worker
share the same joke catalog and generator. No AI, database or keys are needed.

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

## API

```sh
curl http://127.0.0.1:8787/                       # random joke, plain text
curl http://127.0.0.1:8787/wash/toaster          # known product
curl http://127.0.0.1:8787/wash/Garden%20hose    # custom product
curl -H 'Accept: application/json' http://127.0.0.1:8787/wash/toaster
```

`/` serves the page for `Accept: text/html`. `/random` returns a JSON joke,
`/all` lists the catalog, and `/health` returns `{"ok":true}`. Use HTTPS with
`aiwashing.dev` in place of the local origin after deployment. API requests have
a Cloudflare limit of 60 per minute per IP per location. A 429 means retry later.

The page generates jokes in the browser without calling the API. Copy link uses a
URL fragment containing a stable ID and, for custom jokes, the entered product.
Anyone with that link can read the product. Links to localhost only work locally.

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
