const byId = id => document.getElementById(id);

for (const trigger of document.querySelectorAll('[data-modal]')) {
  const panel = byId(trigger.dataset.modal);
  trigger.addEventListener('click', () => {
    if (panel.id === 'viewer') showScreen(current, true);
    panel.showModal();
    panel.scrollTop = 0;
  });
  panel.querySelectorAll('.close, [data-close]').forEach(btn => {
    btn.addEventListener('click', () => panel.close());
  });
  panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
}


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
const gallery = document.querySelector('.gallery');
const viewer = byId('viewer');
const screens = all('.phone img');
const phone = gallery.querySelector('.phone');
const tabs = all('[data-tab]');
let current = 0;

function showScreen(index, inViewer = viewer.open) {
  const i = (index + screens.length) % screens.length;
  const image = screens[i];
  const title = image.dataset.title;
  const reverse = (i - current + screens.length) % screens.length === 2;
  current = i;
  gallery.nextElementSibling.querySelectorAll('.beat').forEach((beat,n) => beat.classList.toggle('active',n === i));
  gallery.querySelector('[data-caption]').textContent = title;
  gallery.querySelector('.plate-count').textContent = '0' + (i + 1) + ' / 03';
  phone.setAttribute('aria-label','Enlarge ' + title + ' screenshot');
  phone.style.setProperty('--from', reverse ? '-6%' : '6%');
  screens.forEach((img,n) => {
    img.setAttribute('aria-hidden',String(n !== i));
    tabs[n].setAttribute('aria-pressed',String(n === i));
  });
  if (inViewer) {
    const zoom = byId('enlarged');
    zoom.src = image.src;
    zoom.alt = image.alt;
    viewer.querySelector('[data-caption]').textContent = title;
  }
}
showScreen(0);
tabs.forEach((tab,i) => tab.addEventListener('click', () => showScreen(i)));
all('[data-shift]').forEach(btn => btn.addEventListener('click', () => showScreen(current + Number(btn.dataset.shift))));
for (const region of [gallery,viewer]) {
  region.addEventListener('keydown', e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      showScreen(current + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let start, suppress = false;
  region.addEventListener('pointerdown', e => {
    suppress = false;
    if (e.isPrimary) {
      start = [e.clientX, e.clientY];
      if (e.target.tagName === 'IMG' && e.pointerType === 'mouse') e.target.setPointerCapture(e.pointerId);
    }
  });
  region.addEventListener('pointercancel', () => { start = undefined; });
  region.addEventListener('pointerup', e => {
    if (!start || !e.isPrimary) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = undefined;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      showScreen(current + (dx < 0 ? 1 : -1));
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

// Each paragraph owns one illustration. Leave a manual choice alone until
// the reading line reaches a different paragraph.
const stories = all('.story').map(story => ({
  beats: [...story.querySelectorAll('.beat')],
  stage: story.previousElementSibling,
  index: -1
}));
const stacked = matchMedia('(max-width:820px)');
function followStory(story) {
  const {beats,stage} = story;
  const edge = stacked.matches ? stage.getBoundingClientRect().bottom : 0;
  const line = stacked.matches && innerHeight > 540
    ? edge + Math.min(108,Math.max(56,(innerHeight-edge)*.34))
    : Math.min(innerHeight*.55,610);
  const index = Math.max(0,beats.findLastIndex(beat => beat.getBoundingClientRect().top < line));
  if (index === story.index) return;
  story.index = index;
  if (stage === gallery) showScreen(index);
  else stage.dispatchEvent(new CustomEvent('scene',{detail:index}));
}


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

const email = document.querySelector('.email');
byId('copy-email').hidden = false;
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

// Batch the reading line and project updates in a single frame.
const topBar = document.querySelector('header');
const links = all('.navlinks a[href^="#"]');
const chapters = links.map(link => byId(link.hash.slice(1)));
let pending = false;
function updatePosition() {
  pending = false;
  if (!document.querySelector('dialog[open]')) stories.forEach(followStory);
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
