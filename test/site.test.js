import test from 'node:test';
import assert from 'node:assert/strict';
import { jokes, templates } from '../public/jokes.js';
import { curlCommand, wash, randomJoke, formatJoke, shareHash, sharedJoke } from '../public/wash.js';
import worker from '../src/worker.js';

const get = (path, init, env = {}) => worker.fetch(new Request('https://aiwashing.dev' + path, init), env);

test('catalog entries have unique link IDs, complete text and working product names', () => {
  const ids = new Set();
  assert.ok(jokes.length && templates.length);
  for (const entry of [...jokes, ...templates]) {
    assert.match(entry.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(!ids.has(entry.id), `duplicate ID: ${entry.id}`);
    ids.add(entry.id);
    for (const key of ['pitch', 'reality']) assert.ok(entry[key]?.trim(), `${entry.id}: missing ${key}`);
  }
  for (const joke of jokes) {
    assert.equal(wash(joke.product), joke);
    assert.equal(wash(joke.id), joke);
    assert.equal(sharedJoke(shareHash(joke)), joke);
    if (jokes.length > 1) assert.notEqual(randomJoke(joke.id), joke);
  }
});

test('custom names and template IDs round-trip without relying on array order', () => {
  for (const template of templates) {
    const joke = {...template, product: 'Spork #2 & <b> / 🍴'};
    assert.deepEqual(sharedJoke(shareHash(joke)), joke);
  }
  assert.ok(!sharedJoke('#j=missing-id'));
  assert.ok(!sharedJoke('#j=' + templates[0].id));
});

test('the browser and curl get different content at the root', async () => {
  const page = await get('/', {headers:{Accept:'text/html'}}, {ASSETS:{fetch: () => new Response('<html>')}});
  assert.match(page.headers.get('vary'), /Accept/);
  assert.equal(await page.text(), '<html>');
  assert.match(await (await get('/')).text(), /^AI-Powered /);
  assert.deepEqual(await (await get('/all')).json(), jokes);
  const random = await (await get("/random")).json();
  assert.ok(jokes.some(j => j.id === random.id));
});

test('the API matches every product in plain text and JSON', async () => {
  for (const joke of jokes) {
    const path = '/wash/' + encodeURIComponent(joke.product.toLowerCase());
    const text = await get(path);
    assert.equal(await text.text(), formatJoke(joke) + '\n');
    const json = await get(path, {headers:{Accept:'application/json'}});
    assert.deepEqual(await json.json(), joke);
  }
  const custom = await get('/wash/Cup%20%26%20plate');
  assert.match(await custom.text(), /^AI-Powered Cup & plate\n/);
});

test('reject malformed names and serve arbitrary markup only as plain text', async () => {
  for (const path of ['/wash', '/wash/', '/wash/%', '/wash/%20', '/wash/%1b[0m', '/wash/'+'a'.repeat(56)]) {
    assert.equal((await get(path)).status, 400, path);
  }
  const response = await get('/wash/%3Cb%3E');
  assert.match(response.headers.get('content-type'), /^text\/plain/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
});

test('methods, health and rate limiting', async () => {
  assert.deepEqual(await (await get('/health')).json(), {ok:true});
  assert.equal((await get('/unknown')).status, 404);
  assert.equal((await get('/random', {method:'OPTIONS'})).status, 204);
  assert.equal((await get('/random', {method:'POST'})).status, 405);
  assert.equal(await (await get('/random', {method:'HEAD'})).text(), '');
  const denied = await get('/random', {}, {RATE_LIMITER:{limit: () => ({success:false})}});
  assert.equal(denied.status, 429);
  assert.equal(denied.headers.get('retry-after'), '60');
});

test('terminal help, discovery headers and pipe-friendly responses', async () => {
  const help = await get('/help');
  assert.match(help.headers.get('content-type'), /^text\/plain/);
  const text = await help.text();
  for (const path of ['wash/', 'random', 'all', 'models', 'status', 'health', 'docs', 'help']) {
    assert.ok(text.includes('https://aiwashing.dev/' + path), path);
  }
  for (const path of ['/', '/help', '/random', '/wash/toaster', '/missing']) {
    const res = await get(path);
    assert.equal(res.headers.get('link'), '<https://aiwashing.dev/docs>; rel="service-doc"');
    assert.match(res.headers.get('access-control-expose-headers'), /Link/);
    if (path !== '/help') assert.doesNotMatch(await res.text(), /https:\/\/aiwashing.dev\/docs/);
  }
});

test('novelty routes and versioned API aliases keep health separate from satire', async () => {
  for (const prefix of ['', '/v1']) {
    const models = await (await get(prefix + '/models')).json();
    assert.ok(models.models.includes('if-else-4o'));
    const status = await (await get(prefix + '/status')).json();
    assert.equal(status.intelligence, false);
    assert.equal(status.gpu_utilization, '0%');
    assert.deepEqual(await (await get(prefix + '/health')).json(), {ok:true});
    assert.deepEqual(await (await get(prefix + '/all')).json(), jokes);
    assert.match(await (await get(prefix + '/')).text(), /^AI-Powered /);
    assert.match(await (await get(prefix + '/help')).text(), /Usage:/);
    assert.equal((await get(prefix + '/random')).status, 200);
    const json = await get(prefix + '/wash/toaster', {headers:{Accept:'application/json'}});
    assert.deepEqual(await json.json(), wash('toaster'));
  }
  assert.equal((await get('/v10/status')).status, 404);
  assert.equal((await get('/v1/v1/models')).status, 404);
});

test('copied commands preserve every catalog entry and quote custom URLs for the shell', async () => {
  for (const joke of jokes) {
    assert.equal(curlCommand(joke), `curl https://aiwashing.dev/wash/${joke.id}`);
    const url = new URL(curlCommand(joke).slice(5));
    assert.equal(await (await get(url.pathname)).text(), formatJoke(joke) + '\n');
  }
  for (const product of ["Ann's #2 & + $? 🚀", '$(text); * `hi`', 'a/b', '.', '..', 'toaster']) {
    for (const template of templates) {
      const joke = {...template, product};
      const command = curlCommand(joke);
      assert.match(command, /^curl 'https:\/\/aiwashing\.dev\/wash[^'\s]+'$/);
      const url = new URL(command.slice(6,-1));
      const res = await get(url.pathname + url.search, {headers:{Accept:'application/json'}});
      assert.deepEqual(await res.json(), joke);
    }
  }
  for (const path of ['/wash/a?template=unknown', '/wash/%20?template=agent', '/v1/wash/foo?template=']) {
    assert.equal((await get(path)).status, 400);
  }
});
