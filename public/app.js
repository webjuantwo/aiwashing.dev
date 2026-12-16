import { randomJoke, wash, formatJoke, sharedJoke, shareHash } from './wash.js';

const $ = id => document.getElementById(id);
const root = document.documentElement;
const controls = document.querySelectorAll('#another, #copy, #share, #wash button');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let dark = matchMedia('(prefers-color-scheme: dark)').matches;
try { dark = (localStorage.getItem('theme') ?? (dark ? 'dark' : 'light')) === 'dark'; } catch {}
root.classList.toggle('dark', dark);
$('theme').onclick = () => {
  const enabled = root.classList.toggle('dark');
  try { localStorage.setItem('theme', enabled ? 'dark' : 'light'); } catch {}
};
$('define').onclick = () => $('definition').showModal();
$('custom').onclick = () => {
  $('wash').hidden = !$('wash').hidden;
  $('custom').setAttribute('aria-expanded', !$('wash').hidden);
  if (!$('wash').hidden) $('item').focus();
};

let current;
function render(joke) {
  current = joke;
  $('product').textContent = joke.product;
  $('pitch').textContent = joke.pitch;
  $('reality').textContent = joke.reality;
  $('status').textContent = '';
}

function openLink() {
  const linked = sharedJoke(location.hash);
  render(linked ?? randomJoke());
  if (!linked && location.hash) $('status').textContent = 'Joke not found. Here’s another one.';
}
openLink();
window.addEventListener('hashchange', openLink);

async function generate(joke) {
  if (!joke) {
    $('status').textContent = 'Enter a product name of 1–55 printable characters.';
    return;
  }
  if (!motion.matches) {
    controls.forEach(el => el.disabled = true);
    document.body.classList.add('busy');
    $('status').textContent = 'Removing technical accuracy…';
    await new Promise(resolve => setTimeout(resolve, 350));
    $('status').textContent = 'Applying AI sticker…';
    await new Promise(resolve => setTimeout(resolve, 400));
    document.body.classList.remove('busy');
    controls.forEach(el => el.disabled = false);
  }
  if (location.hash) history.replaceState(null, '', location.pathname);
  render(joke);
}
$('another').onclick = () => generate(randomJoke(current.id));
$('wash').onsubmit = event => {
  event.preventDefault();
  generate(wash($('item').value, current.id));
};

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    $('status').textContent = message;
  } catch {
    const field = $('manual').querySelector('textarea');
    field.value = text;
    $('manual').showModal();
    field.select();
  }
}
$('copy').onclick = () => copy(formatJoke(current), 'Joke copied.');
$('share').onclick = () => copy(location.origin + '/' + shareHash(current), 'Link copied.');
