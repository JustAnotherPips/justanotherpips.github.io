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

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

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

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila', hour:'numeric', minute:'2-digit'
});
function tick() { byId('local').textContent = clock.format(new Date()); }
tick();
setInterval(tick, 30000);

// Only a deliberate inquiry changes the contact prompt. No information is sent here.
const email = document.querySelector('.email');
const heading = byId('contact-heading');
const lead = heading.querySelector('span');
const promptEnd = heading.querySelector('em');
const promptCopy = heading.nextElementSibling;
const address = email.getAttribute('href');
const topics = {
  general: [lead.textContent, promptEnd.textContent, promptCopy.textContent, ''],
  app: ['What should your', 'app do?', 'Tell me who will use it and the first thing they should be able to do. If you already have a website or app, you can include a link.', 'Web or Android app'],
  workflow: ['Which task takes', 'too much time?', 'Tell me what starts the task, which tools you use and what you copy or check by hand. A made-up example is fine.', 'Workflow automation'],
  bug: ['What went', 'wrong?', 'Tell me what you tried, what you expected and what happened instead. Mention the device or browser where you saw it.', 'Testing and debugging']
};
for (const link of all('a[href="#contact"]')) {
  link.addEventListener('click', () => {
    const [start, end, body, subject] = topics[link.dataset.topic || 'general'];
    lead.textContent = start;
    promptEnd.textContent = end;
    promptCopy.textContent = body;
    email.href = subject ? address + '?subject=' + encodeURIComponent(subject) : address;
  });
}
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

// Position hints only. Scrolling never changes a demo or chooses a screen.
const topBar = document.querySelector('header');
const links = all('.navlinks a[href^="#"]');
const chapters = links.map(link => byId(link.hash.slice(1)));
let pending = false;
function updatePosition() {
  pending = false;
  const y = Math.max(0, window.scrollY);
  const range = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const pct = Math.min(1, y / range);
  const selected = chapters.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .35);
  const about = location.hash === '#about' && byId('about').getBoundingClientRect().top > -20;
  const active = pct > .985 && !about ? links.length - 1 : selected;
  topBar.classList.toggle('scrolled', y > 10);
  topBar.style.setProperty('--read', String(pct));
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function requestUpdate() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(updatePosition);
  }
}
window.addEventListener('scroll', requestUpdate, {passive:true});
window.addEventListener('resize', requestUpdate);
window.addEventListener('hashchange', requestUpdate);
window.addEventListener('load', requestUpdate);
if ('ResizeObserver' in window) new ResizeObserver(requestUpdate).observe(document.body);
requestUpdate();
