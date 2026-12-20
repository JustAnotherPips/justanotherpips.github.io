// Local Easter egg. A visitor can put the cat to sleep for this page visit.
const home = document.querySelector('#work');
const dock = document.querySelector('.cat-place');
const pet = dock.querySelector('.cat-pet');
const cat = pet.querySelector('.cat');
const bubble = document.getElementById('cat-reply');
const message = bubble.querySelector('p');
const nap = bubble.querySelector('[data-nap]');
const treat = bubble.querySelector('[data-treat]');
const logo = document.querySelector('header .logo');
const nav = document.querySelector('header .navlinks');
const bar = document.querySelector('header');
const desk = document.querySelector('.task-perch');
const request = document.getElementById('task-request');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const replies = [
  ['alert', 'Mrrp? You found me.'],
  ['love', 'Prrrr. One more?'],
  ['laptop', 'I found a bug. I ate it.'],
  ['laptop', 'Matthew handles the code. I handle the mouse.'],
  ['love', 'My résumé? Four paws. Nine lives.']
];
let pets = 0, resting = false, following = false, moving = false;
let previousY = window.scrollY, frame, stopTimer, closeTimer, hop;
const clamp = (min, value, max) => Math.min(max, Math.max(min, value));

function pose(name, bounce = false) {
  if (cat.dataset.pose !== name) cat.dataset.pose = name;
  if (!bounce || calm.matches || !cat.animate) return;
  hop?.cancel();
  hop = cat.animate([
    {transform:'none'}, {transform:'scale(1.03,.96) rotate(-4deg)',offset:.34},
    {transform:'scale(.98,1.02)',offset:.77}, {transform:'none'}
  ], {duration:320,easing:'ease-out'});
}
function settle() {
  if (!bubble.hidden || grab) return;
  if (placed) return pose('alert');
  if (travelling) return pose('walk');
  if (atDesk) return pose(deskPose);
  pose(!following ? 'sleep' : moving ? 'walk' : 'alert');
}
function dismiss() {
  clearTimeout(closeTimer);
  bubble.hidden = true;
  pet.setAttribute('aria-expanded','false');
  settle();
}
const edges = [
  [home,'top'],
  ...['marketplace','drafts','game','about'].map(id => [document.getElementById(id),'bottom'])
];
let drawn, lastFrame, travelling = false, atDesk = false, deskPose = 'sleep', idleTimer, sleepTimer;

// React to activity only. The cat never reads the visitor's text.
function workAlongside(event) {
  if (resting || grab || !event.target.matches('input:not([hidden]),textarea,select')) return;
  clearTimeout(idleTimer);
  clearTimeout(sleepTimer);
  if (event.type === 'input') {
    placed = null;
    deskPose = 'laptop';
    idleTimer = setTimeout(() => { deskPose = 'alert'; settle(); }, 2400);
  } else deskPose = 'alert';
  sleepTimer = setTimeout(() => { deskPose = 'sleep'; settle(); }, 9500);
  queuePosition();
}
request.addEventListener('focusin', workAlongside);
request.addEventListener('input', workAlongside);
request.addEventListener('focusout', queuePosition);

// Each rule has a visible travel interval. Between rules, use the outside
// margin on large screens and the clear space beside the logo on small ones.
function route(y, width, height, line, formBox) {
  const narrow = width < 930;
  const limit = Math.max(0, document.documentElement.scrollHeight - height);
  const levels = edges.map(([el,edge]) => el.getBoundingClientRect()[edge] + y);
  const middle = height * .55;
  const startSize = narrow ? 54 : 64;
  const first = {x:line.right - startSize - 5, base:line.top + 1, size:startSize};
  if (calm.matches || resting || y <= 3 || height < 245) return first;

  const perch = desk.getBoundingClientRect();
  const visibleBottom = window.visualViewport?.height || height;
  // Walk to the middle of the last divider before descending through
  // the empty column between the introduction and the form.
  const aboveDesk = levels.at(-1) - y;
  const turn = height * .38;
  const editing = request.contains(document.activeElement);
  if (perch.top >= bar.offsetHeight + 3 && perch.bottom <= visibleBottom &&
      (narrow || editing || aboveDesk <= turn || y >= limit - 1)) {
    const size = narrow ? 64 : 80;
    return {desk:true,x:perch.left + (perch.width-size)/2,base:perch.bottom,size};
  }
  // When the keyboard leaves too little room, use the safe navigation gap.
  if (perch.top < bar.offsetHeight + 3 ||
      (editing && formBox.bottom > bar.offsetHeight && formBox.top < visibleBottom)) {
    return {desk:true,header:true,fraction:.5};
  }

  const size = narrow ? 38 : Math.min(60, Math.floor(line.left - 4));
  const pad = Math.min(21, (line.left - size) / 2);
  const left = narrow ? line.left : line.left - size - pad;
  const right = narrow ? line.right - size : line.right + pad;
  const floor = Math.max(middle, bar.offsetHeight + size + 10);
  const spans = [];
  for (const [i,level] of levels.entries()) {
    const before = i ? (level - levels[i-1]) * .4 : height;
    const after = i+1 < levels.length ? (levels[i+1] - level) * .4 : height;
    const start = Math.max(4,level - Math.min(height * .91, floor + before));
    const last = !narrow && i === levels.length - 1;
    const end = Math.min(limit,level - (last ? turn : Math.max(bar.offsetHeight + size + 12,floor - after)));
    if (end - start < 64) continue;
    const backwards = spans.length % 2 === 0;
    spans.push({level,start,end,last,from:spans.length ? (backwards ? right : left) : first.x,
      to:last ? perch.left + (perch.width-size)/2 : backwards ? left : right});
  }
  let prev;
  for (const span of spans) {
    if (y < span.start) {
      if (!prev) return first;
      const f = (y-prev.end)/(span.start-prev.end);
      if (narrow) return {header:true, fraction:prev.to === left ? f : 1-f};
      const from = prev.level - prev.end, to = span.level - span.start;
      return {x:prev.to, base:from + (to - from) * f, size};
    }
    if (y <= span.end) {
      const fraction = (y-span.start)/(span.end-span.start);
      const t = span.last ? 1 - (1-fraction)**3 : fraction;
      return {x:span.from + (span.to-span.from)*t, base:span.level - y + 1,
        size:prev ? size : startSize + (size-startSize)*Math.min(1,t*5)};
    }
    prev = span;
  }
  if (!prev) return first;
  if (narrow) return {header:true,fraction:.5};
  return {x:prev.to,base:Math.max(prev.level-y,bar.offsetHeight+size+12),size};
}

function paint(x,base,size,width) {
  drawn = {x,base,size};
  // The tabby can be anywhere along a divider. Keep its reply on the page.
  const spaceRight = width - x - size;
  const centered = Math.max(spaceRight,x) < 253;
  dock.classList.toggle('middle', centered);
  dock.classList.toggle('other-side', !centered && spaceRight > x);
  dock.classList.toggle('under', base < bar.offsetHeight + 165);
  dock.style.setProperty('--reply-x', Math.round(clamp(10, x + size/2 - 119, width - 248) - x) + 'px');
  dock.style.setProperty('--size', Math.round(size) + 'px');
  dock.style.setProperty('--x', Math.round(x) + 'px');
  dock.style.setProperty('--y', Math.round(base - size) + 'px');
}

// Use the last drawn position, including the end of a drag. Re-aim on
// each frame so a reversing scroll never restarts a preset animation.
function approach(x,base,size,now) {
  const dt = clamp(0,now - lastFrame,travelling ? 32 : 17);
  lastFrame = now;
  if (!drawn || calm.matches || resting) return {x,base,size};
  const dx = x - drawn.x, dy = base - drawn.base, ds = size - drawn.size;
  const distance = Math.max(Math.hypot(dx,dy), Math.abs(ds)*3);
  if (Math.abs(dx + ds/2) > 1) dock.classList.toggle('rightward', dx + ds/2 > 0);
  const stride = Math.min(1.48, .24 + distance / 65) * dt;
  if (distance <= Math.max(1,stride)) return {x,base,size};
  const t = stride / distance;
  return {
    x:drawn.x + dx*t,
    base:drawn.base + dy*t,
    size:drawn.size + ds*t,
    inTransit:true
  };
}

function position(now = performance.now()) {
  frame = null;
  const y = Math.max(0, window.scrollY);
  const width = document.documentElement.clientWidth;
  const height = innerHeight;
  if (grab) return;
  if (placed && Math.abs(y-previousY) < .2 && placed.x + placed.size <= width && placed.top + placed.size <= height) return;
  placed = null;
  const line = home.getBoundingClientRect();
  const formBox = request.getBoundingClientRect();
  const pos = route(y,width,height,line,formBox);
  following = !resting && !calm.matches && (pos.header || Math.abs(pos.base-line.top-1) > 1 ||
    Math.abs(pos.x - line.right + pos.size + 5) > 1);
  // Keep the navigation stable when switching between two dividers.
  document.body.classList.toggle('cat-room', width < 930 && !calm.matches && !resting);
  let {x,base,size} = pos;
  if (pos.header) {
    const start = logo.getBoundingClientRect().right;
    const gap = nav.getBoundingClientRect().left - start;
    size = Math.max(28, Math.min(48, gap - 6));
    x = start + 3 + (gap - size - 6) * pos.fraction;
    base = bar.offsetHeight - 1;
  }
  // Take the corner at the desk instead of cutting across the inputs.
  // Going back up, clear the form before turning onto the divider.
  let corner = false;
  if (drawn && width >= 930 && !calm.matches && !resting && formBox.width) {
    const rail = formBox.top - 36;
    if (pos.desk && !pos.header && x + size <= formBox.left - 4 && drawn.x + drawn.size > formBox.left - 4) {
      base = drawn.base - drawn.size > formBox.bottom ? formBox.bottom + size + 8 : rail;
      corner = true;
    } else if (!pos.desk && drawn.x + drawn.size <= formBox.left && drawn.base > rail &&
        x + size > formBox.left && base < rail) {
      x = drawn.x;
      size = drawn.size;
      corner = true;
    }
  }
  const next = approach(x,base,size,now);
  const far = drawn && Math.hypot(x-drawn.x,base-drawn.base) > 60;
  if (far && !travelling && next.inTransit && cat.animate && !dock.hidden) {
    // A small lift over breaks in the path. The actual button travels too.
    hop?.cancel();
    hop = cat.animate([
      {transform:'none'}, {transform:'translateY(-12px)',offset:.4}, {transform:'none'}
    ], {duration:260,easing:'ease-in-out'});
  }
  travelling = corner || Boolean(next.inTransit);
  // A fast page jump can put a field under the moving cat for a few frames.
  const crossesForm = travelling && next.x + next.size > formBox.left - 8 && next.x < formBox.right + 8 &&
    next.base > formBox.top - 80 && next.base - next.size < formBox.bottom + 80;
  pet.style.pointerEvents = crossesForm ? 'none' : '';
  atDesk = Boolean(pos.desk) && !travelling;
  dock.classList.toggle('at-desk', atDesk);
  paint(next.x,next.base,next.size,width);
  if (Math.abs(y-previousY) > .2) {
    moving = following;
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => { moving = false; settle(); }, 190);
    if (!bubble.hidden) dismiss();
  }
  previousY = y;
  settle();
  dock.hidden = false;
  pet.tabIndex = next.base <= bar.offsetHeight || next.base-next.size >= height ? -1 : 0;
  if (travelling) queuePosition();
}
function queuePosition() {
  if (frame == null) frame = requestAnimationFrame(position);
}
function react(name, text) {
  clearTimeout(closeTimer);
  pose(name, true);
  bubble.hidden = false;
  message.textContent = text;
  pet.setAttribute('aria-expanded','true');
  nap.textContent = resting ? 'Follow me' : 'Let me nap';
  nap.hidden = calm.matches;
  closeTimer = setTimeout(() => {
    if (!bubble.contains(document.activeElement)) dismiss();
  }, 6500);
}
// Move the same button, including its hit area. Ignore tiny finger movements.
let grab, placed, suppressClick = false;
const bounds = () => ({width:document.documentElement.clientWidth, height:window.innerHeight});
function place(x, top, size) {
  const {width,height} = bounds();
  x = clamp(4, x, width - size - 4);
  top = clamp(4, top, height - size - 6);
  travelling = false;
  pet.style.pointerEvents = '';
  placed = {x,top,size};
  paint(x,top+size,size,width);
}
function drop() {
  if (!placed) return;
  // Avoid parking on top of navigation, links or demo controls.
  const {width, height} = bounds();
  const {x,top,size} = placed;
  const targets = [...document.querySelectorAll('a,button,summary,input,textarea,select,label,form small')].filter(el =>
    !dock.contains(el) && !el.hidden).map(el => el.getBoundingClientRect()).filter(rect =>
    rect.width && rect.height && rect.bottom > 0 && rect.top < height);
  const clear = (a,b) => a>=4 && b>=bar.offsetHeight+4 &&
    a+size<=width-4 && b+size<=height-6 && !targets.some(r =>
      a+size+3>r.left && a-3<r.right && b+size>r.top && b-5<r.bottom);
  // Prefer an empty spot near the drop. If space is tight, prioritize
  // keeping links accessible over moving the cat far from the pointer.
  const textRects = [];
  const range = document.createRange();
  for (const el of document.querySelectorAll('main p, main h1, main h2, main h3, main h4')) {
    const box = el.getBoundingClientRect();
    if (!box.height || box.bottom < top-140 || box.top > top+size+140 ||
        dock.contains(el) || getComputedStyle(el).visibility === 'hidden') continue;
    range.selectNodeContents(el);
    textRects.push(...range.getClientRects());
  }
  const open = (a,b) => clear(a,b) && !textRects.some(r =>
    a+size>r.left && a<r.right && b+size>r.top && b<r.bottom);
  if (!open(x,top)) {
    let fallback = clear(x,top) ? [x,top] : null;
    let best;
    for (let d=8;d<=Math.max(width,height);d+=8) {
      const near = [[x,top-d],[x,top+d],[x-d,top],[x+d,top],
        [x-d,top-d],[x+d,top-d],[x-d,top+d],[x+d,top+d]];
      fallback ??= near.find(([a,b]) => clear(a,b));
      best = near.find(([a,b]) => open(a,b));
      if (best || (fallback && d>=128)) break;
    }
    const point = best || fallback || [x,Math.max(top,bar.offsetHeight+4)];
    place(point[0],point[1],size);
  }
  moving = false;
  pose('alert');
  if (!calm.matches && cat.animate) {
    hop?.cancel();
    hop = cat.animate([
      {transform:'scale(.93,1.06)'}, {transform:'scale(1.10,.86)',offset:.28},
      {transform:'translateY(-3px)',offset:.63}, {transform:'none'}
    ],{duration:290,easing:'ease-out'});
  }
}
// Keep the pickup point just between the ears. The body trails sideways
// changes in velocity and settles vertically when the pointer stops.
function carry(x,y) {
  const {width,height} = bounds();
  const size = grab.size;
  grab.left = clamp(4,x-size/2,width-size-4);
  grab.top = clamp(4,y-size*.18,height-2*size-4);
  paint(grab.left, grab.top+size, size, width);
}
function swing(now) {
  if (!grab || calm.matches) return;
  const g = grab;
  const dt = clamp(.004,(now-g.last)/1000,.035);
  g.last = now;
  const velocity = (g.left-g.oldX)/dt;
  g.oldX = g.left;
  const target = clamp(-24,velocity*.021,24);
  g.speed += ((target-g.angle)*195 - g.speed*17)*dt;
  g.angle = clamp(-26,g.angle+g.speed*dt,26);
  const maxLeft = Math.max(0,g.left/g.size*31);
  const maxRight = Math.max(0,(document.documentElement.clientWidth-g.left-g.size)/g.size*31);
  const tilt = clamp(-maxRight,g.angle,maxLeft);
  cat.style.setProperty('--swing',tilt.toFixed(2)+'deg');
  g.raf = requestAnimationFrame(swing);
}
function endGrab(event, cancelled) {
  if (!grab || grab.id !== event.pointerId) return;
  // Some browsers coalesce the last few movement events on a fast release.
  if (grab.dragged && !cancelled) carry(event.clientX,event.clientY);
  const g = grab;
  grab = null;
  if (pet.hasPointerCapture(g.id)) pet.releasePointerCapture(g.id);
  suppressClick = g.dragged || cancelled;
  if (!g.dragged) {
    if (travelling || window.scrollY !== previousY) queuePosition();
    else if (bubble.hidden && cat.dataset.pose === 'walk' && !moving) settle();
    return;
  }
  cancelAnimationFrame(g.raf);
  cat.style.removeProperty('--swing');
  dock.classList.remove('dragging');
  moving = false;
  if (!cancelled) {
    // Preserve the paws' landing point as the long pose becomes a seated cat.
    place(g.left + (g.size-g.box.width)/2, g.top + g.size*1.76 - g.box.width, g.box.width);
    drop();
  } else if (placed) {
    place(placed.x,placed.top,placed.size);
    settle();
  } else position();
}
// Capture the pointer immediately, but leave the cat on the ground until
// the pointer crosses the original hit area. Never move this boundary.
pet.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || grab) return;
  suppressClick = false;
  const box = dock.getBoundingClientRect();
  const {left,right,top,bottom} = pet.getBoundingClientRect();
  const pad = event.pointerType === 'touch' ? 9 : 4;
  grab = {
    id:event.pointerId, box, dragged:false, size:clamp(52,box.width,66),
    leftEdge:left-pad, rightEdge:right+pad, topEdge:top-pad, bottomEdge:bottom+pad
  };
  pet.setPointerCapture(grab.id);
});
pet.addEventListener('pointermove', event => {
  if (!grab || event.pointerId !== grab.id) return;
  const {clientX:x,clientY:y} = event;
  if (!grab.dragged) {
    if (x >= grab.leftEdge && x <= grab.rightEdge &&
        y >= grab.topEdge && y <= grab.bottomEdge) return;
    grab.dragged = true;
    travelling = false;
    clearTimeout(stopTimer);
    hop?.cancel();
    dismiss();
    dock.classList.add('dragging');
    pose('held');
    carry(x,y);
    Object.assign(grab, {oldX:grab.left,last:performance.now(),speed:0,angle:0});
    if (!calm.matches) grab.raf = requestAnimationFrame(swing);
    return;
  }
  carry(x,y);
});
pet.addEventListener('contextmenu', event => { if (grab) event.preventDefault(); });
window.addEventListener('blur', () => { if (grab) endGrab({pointerId:grab.id},true); });
pet.addEventListener('pointerup', event => endGrab(event,false));
for (const name of ['pointercancel','lostpointercapture']) {
  pet.addEventListener(name,event => endGrab(event,true));
}
pet.addEventListener('keydown',event => {
  const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const dir = directions[event.key];
  if (!dir || grab || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const box = dock.getBoundingClientRect();
  const unit = event.shiftKey ? 64 : 20;
  dismiss();
  place(box.left + dir[0]*unit,box.top + dir[1]*unit,box.width);
  pose('alert');
});
pet.addEventListener('keyup',event => {
  if (event.key.startsWith('Arrow') && placed && !grab) drop();
});
pet.addEventListener('click', event => {
  if (suppressClick && event.detail > 0) {
    suppressClick = false;
    return;
  }
  react(...replies[pets++ % replies.length]);
});

treat.addEventListener('click', () => react('love', 'Crunch. That was worth the walk.'));
nap.addEventListener('click', () => {
  placed = null;
  resting = !resting;
  dismiss();
  position();
  if (following || home.getBoundingClientRect().top > bar.offsetHeight) pet.focus({preventScroll:true});
  else nap.blur();
});
dock.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (grab) endGrab({pointerId:grab.id},true);
    if (placed && bubble.hidden) { placed = null; position(); }
    dismiss();
    pet.focus({preventScroll:true});
  }
});
dock.addEventListener('focusout', event => {
  if (event.relatedTarget && !dock.contains(event.relatedTarget)) dismiss();
});
document.addEventListener('pointerdown', event => { if (!dock.contains(event.target)) dismiss(); });
for (const event of ['load','scroll','resize']) window.addEventListener(event, queuePosition, {passive:true});
window.visualViewport?.addEventListener('resize', queuePosition, {passive:true});
calm.addEventListener('change', () => { hop?.cancel(); placed = null; dismiss(); queuePosition(); });
if ('ResizeObserver' in window) new ResizeObserver(queuePosition).observe(document.body);
position();
