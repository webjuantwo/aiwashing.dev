import test from 'node:test';
import assert from 'node:assert/strict';
import { jokes, templates } from '../public/jokes.js';
import { wash, randomJoke, formatJoke, shareHash, sharedJoke } from '../public/wash.js';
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
