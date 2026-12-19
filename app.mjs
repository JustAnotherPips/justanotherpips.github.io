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
function renderDrafts() {
  const state = form.elements.state.value;
  byId('price').disabled = state === 'sold';
  try {
    const drafts = listingDrafts({
      state, title: byId('item').value, price: byId('price').valueAsNumber
    });
    byId('fb').textContent = drafts.facebook;
    byId('dc').textContent = drafts.discord;
    byId('results').hidden = false;
    byId('invalid').hidden = true;
  } catch (e) {
    byId('results').hidden = true;
    byId('invalid').textContent = e.message;
    byId('invalid').hidden = false;
  }
}
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', renderDrafts);
form.addEventListener('reset', () => setTimeout(renderDrafts, 0));
renderDrafts();

// Local example with fixed data and predicates. No arbitrary SQL is executed.
const comparisons = {
  '>': score => score > 80,
  '>=': score => score >= 80,
  '=': score => score === 80,
  '<=': score => score <= 80
};
const choices = [...byId('choices').querySelectorAll('button')];
function check(op) {
  byId('op').textContent = op;
  choices.forEach(button => button.setAttribute('aria-pressed', button.textContent === op));
  for (const row of document.querySelectorAll('#game-demo tbody tr')) {
    const included = comparisons[op](Number(row.cells[1].textContent));
    row.cells[2].textContent = included ? 'Included' : 'Skipped';
    row.cells[2].classList.toggle('positive', included);
  }
  byId('feedback').textContent = {
    '>': 'Bea is missing because 80 is equal to the cutoff.',
    '>=': 'Correct! Bea and Sam both qualify. The query includes the cutoff and higher scores.',
    '=': 'Bea qualifies, but this excludes Sam even though 91 is above the cutoff.',
    '<=': 'This includes Kai with 79 points and leaves out Sam with 91.'
  }[op];
  byId('feedback').classList.toggle('positive', op === '>=');
}
choices.forEach(button => button.addEventListener('click', () => check(button.textContent)));
byId('retry').addEventListener('click', () => check('>'));
check('>');

const all = selector => [...document.querySelectorAll(selector)];
const phones = all('.phone');
const viewer = byId('viewer');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
  all('.bar div').forEach((bar, i) => bar.style.width = [oldMs, newMs][i] * 100 / maximum + '%');
}
settings.forEach((button, i) => button.addEventListener('click', () => compare(i)));
compare(0);

const clock = new Intl.DateTimeFormat('en-US', { timeZone:'Asia/Manila', hour:'numeric', minute:'2-digit' });
const tick = () => { byId('local').textContent = clock.format(new Date()); };
tick();
setInterval(tick, 15000);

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
  if (!compact.matches && !reduced.matches && canFollow && !viewer.open && offset.top < h && offset.bottom > 0) {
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
const arrivals = all('.project > .copy, .editor, .perf, .bio, .contact');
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
