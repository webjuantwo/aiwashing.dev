const $ = id => document.getElementById(id);
const root = document.documentElement;
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
try { dark = (localStorage.getItem('theme') ?? (dark ? 'dark' : 'light')) === 'dark'; } catch {}
root.classList.toggle('dark', dark);
$('theme').onclick = () => {
  const enabled = root.classList.toggle('dark');
  try { localStorage.setItem('theme', enabled ? 'dark' : 'light'); } catch {}
};

export async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    $('status').textContent = message;
    return true;
  } catch {
    const field = $('manual').querySelector('textarea');
    field.value = text;
    $('manual').showModal();
    field.select();
  }
}

for (const button of document.querySelectorAll('.command')) {
  const label = document.createElement('span');
  label.textContent = 'Copy';
  label.setAttribute('aria-live', 'polite');
  button.append(label);
  let reset;
  button.onclick = async () => {
    const command = button.querySelector('code').textContent;
    if (await copy(command, 'Command copied.')) {
      clearTimeout(reset);
      label.textContent = 'Copied';
      reset = setTimeout(() => label.textContent = 'Copy', 1500);
    }
  };
}
