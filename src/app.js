import { initial, hex, contrast, readable, improve, generate, colorName, exportPalette } from './color.js';

const $ = id => document.getElementById(id);
const paths = {
  undo:'M9 4 3 10l6 6M3 10h12a5 5 0 0 1 0 10h-4',
  redo:'m15 4 6 6-6 6M21 10H9a5 5 0 0 0 0 10h4',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.4 0 2.7-1.1 4-3M14 9c1.4-2 2.5-3 4-3h3m-3-3 3 3-3 3',
  harmony:'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0Zm8 0a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
  down:'m6 9 6 6 6-6',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3',
  edit:'m4 16 12-12 4 4L8 20l-5 1 1-5Zm9-9 4 4',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  swap:'M3 8h18l-4-4m4 12H3l4 4',
  arrow:'M5 19 19 5M6 5h13v13',
  close:'M5 5l14 14M19 5 5 19'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon); });

const storage = 'chroma-deck:colors:v1';
function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(data) && data.length === 5) return data.map(hex);
  } catch { /* Opening a private window must not prevent generation. */ }
  return [...initial];
}
let colors = restore();
const locks = colors.map(() => false);
const past = [], future = [];
let editing, timer;
function notify(message) {
  clearTimeout(timer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  timer = setTimeout(() => { $('notice').hidden = true; }, 2600);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    const active = document.activeElement;
    (document.querySelector('dialog[open]') || document.body).append(tmp);
    let copied = false;
    try {
      tmp.select();
      copied = document.execCommand('copy');
    } catch { /* Use a manual selection when clipboard permission is denied. */ }
    tmp.remove();
    active?.focus({preventScroll:true});
    if (!copied) {
      if ($('exporter').open) {
        $('code').select();
        $('copy-code').textContent = 'Press Ctrl/Cmd+C';
      } else window.prompt('Copy this hex value', text);
      return;
    }
  }
  if ($('exporter').open) $('copy-code').textContent = 'Copied';
  else notify('Copied ' + text);
}

function record(next) {
  if (next.every((value, i) => value === colors[i])) return;
  past.push(colors);
  if (past.length > 60) past.shift();
  future.length = 0;
  colors = next;
  paint();
}

function travel(from, to) {
  if (!from.length) return;
  to.push(colors);
  colors = from.pop();
  paint();
}
$('undo').onclick = () => travel(past, future);
$('redo').onclick = () => travel(future, past);

function shuffle() {
  if (locks.every(Boolean)) return notify('Unlock a color to generate a new palette.');
  record(generate(colors, locks, $('mode').value));
  notify('Palette generated');
}
$('generate').onclick = shuffle;
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select') || event.repeat) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) travel(future, past);
    else travel(past, future);
  } else if (event.code === 'Space' && !event.target.closest('button,a,summary')) {
    event.preventDefault();
    shuffle();
  }
});

function edit(index) {
  editing = index;
  $('edit-title').textContent = 'Edit color ' + (index + 1);
  $('picker').value = $('hex').value = colors[index];
  $('error').textContent = '';
  $('editor').showModal();
  $('hex').select();
}
$('picker').oninput = () => {
  $('hex').value = hex($('picker').value);
  $('error').textContent = '';
};
$('hex').oninput = () => {
  $('error').textContent = '';
  try { $('picker').value = hex($('hex').value); } catch { /* Wait for a complete value. */ }
};
$('edit-form').onsubmit = event => {
  event.preventDefault();
  const next = [...colors];
  try { next[editing] = hex($('hex').value); }
  catch (error) {
    $('error').textContent = error.message;
    $('hex').focus();
    return;
  }
  record(next);
  $('editor').close();
};
document.querySelectorAll('button.close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });

const cards = colors.map((_, i) => {
  const card = document.createElement('article');
  card.className = 'swatch';
  card.innerHTML = `<div class="card-head">
    <button class="bare lock" aria-label="Lock color ${i+1}"></button>
    <button class="bare edit" title="Edit color" aria-label="Edit color ${i+1}">${icon('edit')}</button>
    </div><div><p class="chip-name"></p><button class="hex" title="Copy hex code"><span></span>${icon('copy')}</button></div>`;
  card.querySelector('.lock').onclick = () => {
    locks[i] = !locks[i];
    paint();
    if (locks.every(Boolean)) notify('All colors locked. Unlock one to generate.');
  };
  card.querySelector('.edit').onclick = () => edit(i);
  card.querySelector('.hex').onclick = () => copy(colors[i]);
  $('deck').append(card);
  return card;
});

function paint() {
  colors.forEach((color, i) => {
    const card = cards[i], lock = card.querySelector('.lock');
    card.style.backgroundColor = color;
    card.style.color = readable(color);
    card.style.setProperty('--chip', color);
    card.style.setProperty('--on-chip', readable(color));
    lock.innerHTML = icon(locks[i] ? 'lock' : 'unlock');
    lock.setAttribute('aria-pressed', String(locks[i]));
    lock.title = locks[i] ? 'Unlock for generation' : 'Keep this color when generating';
    card.querySelector('.chip-name').textContent = colorName(color);
    card.querySelector('.hex span').textContent = color;
    card.querySelector('.hex').setAttribute('aria-label', 'Copy ' + color);
  });
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('generate').disabled = locks.every(Boolean);
  for (const id of ['ink', 'surface']) {
    const select = $(id);
    const value = select.value || (id === 'ink' ? '0' : '4');
    select.replaceChildren(...colors.map((color, i) => new Option(color, String(i))));
    select.value = value;
  }
  checkPair();
  try { localStorage.setItem(storage, JSON.stringify(colors)); } catch { /* Storage is optional. */ }
}

function checkPair() {
  const a = Number($('ink').value), b = Number($('surface').value);
  const ink = colors[a], surface = colors[b];
  $('ink').previousElementSibling.style.background = ink;
  $('surface').previousElementSibling.style.background = surface;
  $('sample').style.background = surface;
  $('sample').style.color = ink;
  const ratio = contrast(ink, surface);
  $('ratio').textContent = ratio.toFixed(2) + ':1';
  const levels = [['AA large', 3], ['AA normal', 4.5], ['AAA normal', 7]];
  $('levels').replaceChildren(...levels.map(([label, threshold]) => {
    const result = document.createElement('span');
    result.classList.toggle('pass', ratio >= threshold);
    result.textContent = label + (ratio >= threshold ? ' ✓' : ' ×');
    result.setAttribute('aria-label', label + (ratio >= threshold ? ' passes' : ' fails'));
    return result;
  }));
  $('suggestion').hidden = ratio >= 4.5;
  if (ratio < 4.5) {
    const candidate = improve(ink, surface);
    const replace = a === b ? (a + 1) % colors.length : a;
    $('improve').textContent = 'Use ' + candidate + ' for AA';
    $('suggestion-help').textContent = 'Replaces color ' + (replace + 1) + ' in the deck and selects it for text.';
    $('improve').onclick = () => {
      const next = [...colors];
      next[replace] = candidate;
      $('ink').value = String(replace);
      record(next);
      checkPair();
      $('ink').focus();
    };
  }
}
$('ink').onchange = $('surface').onchange = checkPair;
$('swap').onclick = () => {
  const old = $('ink').value;
  $('ink').value = $('surface').value;
  $('surface').value = old;
  checkPair();
};
function formatExport() {
  $('code').value = exportPalette(colors, $('format').value);
  $('download').textContent = 'Download ' + $('format').value.toUpperCase();
  $('copy-code').textContent = 'Copy code';
}
$('export').onclick = () => {
  formatExport();
  $('exporter').showModal();
};
$('format').onchange = formatExport;
$('copy-code').onclick = () => copy($('code').value);
$('download').onclick = () => {
  const ext = $('format').value;
  const mime = ext === 'css' ? 'text/css' : 'application/json';
  const file = new Blob([$('code').value], { type:mime + ';charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'chroma-deck.' + ext;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
paint();
