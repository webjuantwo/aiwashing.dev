import { jokes, templates } from './jokes.js';

// This module runs both in the browser and in the Worker.
function pick(entries, previousId) {
  const choices = previousId && entries.length > 1
    ? entries.filter(entry => entry.id !== previousId)
    : entries;
  return choices[Math.floor(Math.random() * choices.length)];
}

export function randomJoke(previousId) {
  return pick(jokes, previousId);
}

export function cleanProduct(input) {
  // Keep control characters out of terminal output as well as shared links.
  if (!input || input.length > 55 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(input)) return '';
  return input.trim().replace(/\s+/g, ' ');
}

export function wash(input, previousId) {
  const product = cleanProduct(input);
  if (!product) return null;
  const key = product.toLowerCase();
  const known = jokes.find(j => j.id === key || j.product.toLowerCase() === key);
  return known ?? { ...pick(templates, previousId), product };
}

export function formatJoke({product, pitch, reality}) {
  return `AI-Powered ${product}\n${pitch}\nActually: ${reality}`;
}

function isCustom(joke) {
  return templates.some(t => t.id === joke.id);
}

export function curlCommand(joke) {
  const base = 'https://aiwashing.dev/wash';
  if (!isCustom(joke)) return `curl ${base}/${joke.id}`;
  // Quote the URL for the shell, including apostrophes in the product itself.
  const name = encodeURIComponent(joke.product).replaceAll("'", '%27');
  // A path consisting of . or .. would be normalized away by URL parsers.
  const path = name === '.' || name === '..' ? `?product=${name}&` : `/${name}?`;
  return `curl '${base}${path}template=${joke.id}'`;
}

export function shareHash(joke) {
  const params = new URLSearchParams({j: joke.id});
  if (isCustom(joke)) params.set('item', joke.product);
  return '#' + params;
}

export function sharedJoke(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const id = params.get('j');
  return jokes.find(j => j.id === id) ?? withTemplate(id, params.get('item'));
}

export function withTemplate(id, input) {
  const template = templates.find(t => t.id === id);
  if (!template) return null;
  const product = cleanProduct(input);
  return product ? { ...template, product } : null;
}
