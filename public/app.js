import { copy } from './ui.js';
import { randomJoke, wash, formatJoke, sharedJoke, shareHash, curlCommand } from './wash.js';

const $ = id => document.getElementById(id);
const controls = document.querySelectorAll('#another, #copy, #share, #wash button, .command');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

$('define').onclick = () => $('definition').showModal();
$('custom').onclick = () => {
  $('wash').hidden = !$('wash').hidden;
  $('custom').setAttribute('aria-expanded', !$('wash').hidden);
  if (!$('wash').hidden) $('item').focus();
};

let current;
function render(joke) {
  current = joke;
  $('curl').textContent = curlCommand(joke);
  $('product').textContent = joke.product;
  $('claim').textContent = joke.pitch;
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

$('copy').onclick = () => copy(formatJoke(current), 'Joke copied.');
$('share').onclick = () => copy(location.origin + '/' + shareHash(current), 'Link copied.');
