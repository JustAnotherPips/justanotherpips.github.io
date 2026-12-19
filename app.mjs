import { listingDrafts } from './listing-drafts/drafts.mjs';

const byId = id => document.getElementById(id);

for (const trigger of document.querySelectorAll('[data-modal]')) {
  const panel = byId(trigger.dataset.modal);
  trigger.addEventListener('click', () => {
    if (panel.id === 'viewer') showScreen(detailIndex, true);
    panel.showModal();
    panel.scrollTop = 0;
  });
  panel.querySelectorAll('.close, [data-close]').forEach(btn => {
    btn.addEventListener('click', () => panel.close());
  });
  panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
}

const form = byId('listing');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let feedbackTimer;
function writeDraft(id, text, highlight) {
  const output = byId(id);
  const price = text.match(/₱[\d,]+/g)?.at(-1);
  if (!highlight || reduced.matches || !price) {
    output.textContent = text;
    return;
  }
  const start = text.lastIndexOf(price);
  const updated = document.createElement('span');
  updated.textContent = price;
  updated.className = 'price-change';
  output.replaceChildren(text.slice(0, start), updated, text.slice(start + price.length));
}
function renderDrafts(event) {
  const state = form.elements.state.value;
  byId('price').disabled = state === 'sold';
  clearTimeout(feedbackTimer);
  byId('draft-status').textContent = '';
  for (const input of [byId('item'), byId('price')]) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
  try {
    const drafts = listingDrafts({
      state, title: byId('item').value, price: byId('price').valueAsNumber
    });
    writeDraft('fb', drafts.facebook, event?.target === byId('price'));
    writeDraft('dc', drafts.discord, event?.target === byId('price'));
    byId('results').hidden = false;
    byId('invalid').hidden = true;
    if (event) feedbackTimer = setTimeout(() => {
      byId('draft-status').textContent = state === 'sold'
        ? 'Both drafts now show sold notices.'
        : 'Both drafts updated. ' + drafts.facebook;
    }, 450);
  } catch (e) {
    byId('results').hidden = true;
    const input = byId('item').value.trim() ? byId('price') : byId('item');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'invalid');
    if (byId('invalid').textContent !== e.message) byId('invalid').textContent = e.message;
    byId('invalid').hidden = false;
  }
}
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', renderDrafts);
form.addEventListener('reset', event => setTimeout(() => renderDrafts(event), 0));
renderDrafts();

// A single SELECT over the displayed rows. Never evaluate input as JS or send it to a database.
const query = byId('query');
const feedback = byId('feedback');
const scoreRows = [...document.querySelectorAll('#game-demo tbody tr')];
function scoreFilter(source) {
  const sql = source.trim().replace(/;$/, '').trim();
  if (!sql || sql.includes(';')) throw Error('Enter one SELECT statement.');
  const select = /^select\s+player\s+from\s+scores\s+where\s+(.+)$/is.exec(sql);
  if (!select) throw Error('Use SELECT player FROM scores followed by WHERE and a condition.');
  const condition = select[1].trim().replace(/^\(([^()]*)\)$/, '$1').trim();
  const parts = /^(points|[+-]?\d+)\s*(>=|<=|<>|!=|=|<|>)\s*(points|[+-]?\d+)$/i.exec(condition);
  if (!parts || isNaN(parts[1]) === isNaN(parts[3])) {
    throw Error('This exercise supports one comparison between points and a whole number.');
  }
  const reversed = /^points$/i.test(parts[3]);
  const limit = Number(reversed ? parts[1] : parts[3]);
  if (!Number.isSafeInteger(limit)) throw Error('Use a smaller whole number for the score.');
  return score => {
    const [a, b] = reversed ? [limit, score] : [score, limit];
    switch (parts[2]) {
      case '>': return a > b;
      case '>=': return a >= b;
      case '<': return a < b;
      case '<=': return a <= b;
      case '=': return a === b;
      case '!=': case '<>': return a !== b;
    }
  };
}
function clearCheck() {
  query.removeAttribute('aria-invalid');
  feedback.textContent = '';
  feedback.className = '';
  byId('query-state').textContent = 'Edited · Run to check';
  for (const row of scoreRows) {
    row.cells[2].textContent = '—';
    row.cells[2].className = '';
  }
}
function runQuery(starter = false) {
  clearCheck();
  let includes;
  try {
    includes = scoreFilter(query.value);
  } catch (error) {
    query.setAttribute('aria-invalid', 'true');
    byId('query-state').textContent = 'Check the query';
    feedback.textContent = error.message;
    return;
  }
  const issues = [];
  const names = [];
  for (const row of scoreRows) {
    const name = row.cells[0].textContent;
    const points = Number(row.cells[1].textContent);
    const returned = includes(points);
    const mismatch = returned !== (points >= 80);
    if (returned) names.push(name);
    row.cells[2].textContent = returned ? 'Included' : 'Skipped';
    row.cells[2].classList.toggle('mismatch', mismatch);
    if (mismatch) issues.push(returned
      ? name + ' scored ' + points + ', below the cutoff. Exclude this row.'
      : name + ' scored ' + points + ' and should qualify. ' +
        (points === 80 ? 'Include the cutoff itself.' : 'Include scores above 80, too.'));
  }
  // A filter excluding just 79 would otherwise pass this particular sample.
  if (!issues.length && includes(78)) issues.push('The sample matches, but a player with 78 would also qualify. Exclude every score below 80.');
  byId('query-state').textContent = starter ? 'Starter result' : names.length + (names.length === 1 ? ' row returned' : ' rows returned');
  feedback.classList.toggle('positive', !issues.length);
  feedback.textContent = issues.length ? issues.join(' ') : 'Correct! ' + names.join(' and ') + ' qualify. You keep tile 7.';
}
byId('run-query').addEventListener('click', () => runQuery());
query.addEventListener('input', clearCheck);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    runQuery();
  }
});
byId('retry').addEventListener('click', () => {
  query.value = query.defaultValue;
  runQuery(true);
  query.focus();
});
runQuery(true);

const all = selector => [...document.querySelectorAll(selector)];
const phones = all('.phone');
const viewer = byId('viewer');
let current = 0;
let detailIndex = 0;
let zoomed = 0;

function switchImage(target, i) {
  const original = phones[i].querySelector('img');
  target.src = original.src;
  target.alt = original.alt;
  if (!reduced.matches) target.animate([
    {opacity: .5, transform: 'translateY(3px)'}, {opacity: 1, transform: 'translateY(0)'}
  ], {duration: 240, easing:'ease-out'});
}
function showScreen(index, inViewer = viewer.open) {
  const selected = (index + phones.length) % phones.length;
  const parent = inViewer ? viewer : document.querySelector('.gallery');
  parent.querySelector('[data-caption]').textContent = phones[selected].dataset.title;
  if (inViewer) {
    zoomed = selected;
    switchImage(byId('enlarged'), selected);
    return;
  }
  current = selected;
  phones.forEach((phone, i) => {
    const slot = (i - current + phones.length) % phones.length;
    phone.dataset.position = ['center', 'right', 'left'][slot];
    phone.setAttribute('aria-label', (slot === 0 ? 'Enlarge ' : 'Show ') + phone.dataset.title + ' screenshot');
  });
}
function shift(step) {
  showScreen((viewer.open ? zoomed : current) + step);
}
phones.forEach((phone, i) => phone.addEventListener('click', () => {
  if (current !== i) return showScreen(i);
  showScreen(i, true);
  viewer.showModal();
}));
all('[data-shift]').forEach(btn => btn.addEventListener('click', () => shift(Number(btn.dataset.shift))));
for (const region of [document.querySelector('.gallery'), viewer]) {
  region.addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      shift(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let start, suppress = false;
  region.addEventListener('pointerdown', e => {
    suppress = false;
    if (e.isPrimary) start = [e.clientX, e.clientY];
  });
  region.addEventListener('pointercancel', () => { start = undefined; });
  region.addEventListener('pointerup', e => {
    if (!start || !e.isPrimary) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = undefined;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      shift(dx < 0 ? 1 : -1);
      suppress = true;
    }
  });
  region.addEventListener('click', e => {
    if (suppress && e.detail > 0) {
      e.preventDefault();
      e.stopPropagation();
      suppress = false;
    }
  },true);
}
const steps = all('[data-show]');
const compact = matchMedia('(max-width: 750px)');
let manualPosition;
function focusScreen(index) {
  const changed = detailIndex !== index;
  detailIndex = index;
  steps.forEach((node, i) => {
    node.setAttribute('aria-pressed', i === index);
    node.nextElementSibling.hidden = compact.matches && i !== index;
  });
  if (changed) switchImage(byId('detail-img'), index);
}
steps.forEach((btn, i) => btn.addEventListener('click', () => {
  manualPosition = window.scrollY;
  focusScreen(i);
}));
compact.addEventListener('change', () => focusScreen(detailIndex));
focusScreen(detailIndex);

// Use the visible results table as the single source for the timing graph.
const timings = all('.perf tbody tr').map(row =>
  [...row.cells].slice(1).map(cell => Number(cell.textContent.replaceAll(',', ''))));
const maximum = Math.max(...timings.flat());
const settings = all('.segment button');
function compare(index) {
  const [oldMs, newMs] = timings.map(row =>
    index === 0 ? [...row].sort((a,b) => a-b)[1] : row[index - 1]);
  settings.forEach((button, i) => button.setAttribute('aria-pressed', index === i));
  byId('before').textContent = oldMs.toLocaleString('en-US') + ' ms';
  byId('after').textContent = newMs.toLocaleString('en-US') + ' ms';
  byId('reduction').textContent = Math.round(100 * (oldMs - newMs) / oldMs) + '%';
  byId('comparison').textContent = [
    'Median of three runs per setting',
    'Run 1 · First incorrect submission',
    'Run 2 · Second incorrect submission',
    'Run 3 · Correct submission'
  ][index];
  all('.bar div').forEach((bar, i) => bar.style.width = [oldMs, newMs][i] * 100 / maximum + '%');
}
settings.forEach((button, i) => button.addEventListener('click', () => compare(i)));
compare(0);

const manila = { timeZone: 'Asia/Manila', hour: 'numeric' };
const clock = new Intl.DateTimeFormat('en-US', { ...manila, minute: '2-digit' });
const hour = new Intl.DateTimeFormat('en-GB', { ...manila, hourCycle: 'h23' });
function tick() {
  const now = new Date();
  const h = Number(hour.format(now));
  byId('local').textContent = clock.format(now);
  document.querySelector('.cat').classList.toggle('asleep', h < 6 || h >= 18);
}
tick();
setInterval(tick, 15000);

const email = document.querySelector('.email');
let copyTimer;
byId('copy-email').addEventListener('click', async () => {
  const status = byId('copy-status');
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = 'Email address copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Address selected. Use your device’s Copy command.';
  }
  copyTimer = setTimeout(() => { status.textContent = ''; }, 5000);
});

// The scroll position drives the tour. Visitors keep native scrolling and can select any screen.
const topBar = document.querySelector('header');
const gal = document.querySelector('.devices');
const guide = document.querySelector('.walk-copy');
const links = all('.navlinks a[href^="#"]');
const chapters = links.map(link => byId(link.hash.slice(1)));
let pending = false;
function updatePosition() {
  pending = false;
  const y = Math.max(0, window.scrollY);
  const h = window.innerHeight;
  const range = Math.max(1, document.documentElement.scrollHeight - h);
  const pct = Math.min(1, y / range);
  const offset = guide.getBoundingClientRect();
  const selected = chapters.findLastIndex(section => section.getBoundingClientRect().top < h * .35);
  const includeAbout = location.hash === '#about' && chapters[1].getBoundingClientRect().top > -20;
  const active = pct > .985 && !includeAbout ? links.length - 1 : selected;
  const canFollow = manualPosition === undefined || Math.abs(manualPosition - y) > 68;
  if (!compact.matches && !reduced.matches && canFollow && !viewer.open && offset.top < h && offset.bottom > 0 && !guide.contains(document.activeElement)) {
    manualPosition = undefined;
    const i = steps.findLastIndex(step => step.getBoundingClientRect().top < h * .54);
    const next = Math.max(0, i);
    if (next !== detailIndex) focusScreen(next);
  }
  topBar.classList.toggle('scrolled', y > 10);
  topBar.style.setProperty('--read', String(pct));
  if (!reduced.matches && !compact.matches) {
    gal.style.setProperty('--drift', Math.min(15, y * .034) + 'px');
  } else gal.style.removeProperty('--drift');
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function requestUpdate(){
  if (!pending) {
    pending = true;
    requestAnimationFrame(updatePosition);
  }
}
window.addEventListener('scroll', requestUpdate, {passive: true});
window.addEventListener('resize', requestUpdate);
window.addEventListener('hashchange', requestUpdate);
window.addEventListener('load', requestUpdate);
if ('ResizeObserver' in window) new ResizeObserver(requestUpdate).observe(document.body);
requestUpdate();

// Only animate content that starts below the viewport. Hash links and keyboard focus stay usable.
const arrivals = all('.project > .copy, .editor, .turn-example, .bio, .contact');
if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.remove('waiting');
      observer.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px -3% 0px'});
  arrivals.forEach(item => {
    if (item.getBoundingClientRect().top > innerHeight) {
      item.classList.add('waiting', 'entering');
      observer.observe(item);
    }
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      observer.disconnect();
      arrivals.forEach(item => item.classList.remove('waiting', 'entering'));
    }
    requestUpdate();
  });
}
