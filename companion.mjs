// Local Easter egg. A visitor can put the cat to sleep for this page visit.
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
  ['play', 'I found a bug. I ate it.'],
  ['love', 'Matthew handles the code. I handle the mouse.'],
  ['love', 'My résumé? Four paws. Nine lives.']
];
// While scrolling, keep the paws on the current shelf. Pick a new one
// only after the page settles. Idle actions use a separate timer.
let pets = 0, resting = false, travelling = false, atDesk = false;
let drawn, grab, placed, hop, frame, stopTimer, closeTimer, idleTimer;
let suppressClick = false, scrolling = false, lastIdle = '', deskPose = 'sleep';
let deskPause, deskSleep, lastLook = -6000, surface, anchorFrame;
const clamp = (min, value, max) => Math.min(max, Math.max(min, value));
const random = (a,b) => a + Math.random() * (b-a);
const bounds = () => ({
  width: document.documentElement.clientWidth,
  height: Math.min(innerHeight, window.visualViewport?.height || innerHeight)
});
const divider = document.querySelector('.work-title');
const monitor = document.querySelector('.monitor');
const ledges = [...document.querySelectorAll('.project,.bio')];
const modal = () => document.querySelector('dialog[open]');
const still = () => calm.matches || resting || document.hidden || modal();

function pose(name, bounce = false) {
  cat.dataset.pose = name;
  if (!bounce || calm.matches || !cat.animate) return;
  hop?.cancel();
  hop = cat.animate([
    {transform:'none'}, {transform:'scale(1.03,.96) rotate(-4deg)',offset:.34},
    {transform:'scale(.98,1.02)',offset:.77}, {transform:'none'}
  ], {duration:320,easing:'ease-out'});
}
function settle() {
  if (grab || !bubble.hidden) return;
  pose(resting || calm.matches ? 'sleep' : travelling ? 'walk' : atDesk ? deskPose : 'alert');
}
function dismiss() {
  if (bubble.hidden) return;
  clearTimeout(closeTimer);
  bubble.hidden = true;
  pet.setAttribute('aria-expanded','false');
  settle();
  schedule();
}
function interrupt() {
  cancelAnimationFrame(frame);
  clearTimeout(idleTimer);
  dock.classList.remove('jumping');
  travelling = false;
}
function scene() {
  const {width,height} = bounds();
  const head = bar.offsetHeight;
  const narrow = width < 930;
  const left = logo.getBoundingClientRect().right + 6;
  const right = nav.getBoundingClientRect().left - 6;
  const gap = Math.max(0,right-left);
  const size = Math.min(narrow ? 43 : 52, gap);
  const header = {id:'nav',base:head-1,size,min:left,max:right-size};
  const task = desk.getBoundingClientRect();
  const form = request.getBoundingClientRect();
  const contact = form.top < height*.74 && form.bottom > head;
  const surfaces = [header];
  function shelf(id,anchor,edge,size) {
    const box = anchor.getBoundingClientRect();
    const base = box[edge];
    if (base - size < head + 3 || base > height - 4 || box.width < size + 6) return;
    surfaces.push({id,anchor,edge,base,size,min:box.left+3,max:box.right-size-3});
  }
  shelf('monitor',monitor,'top',narrow ? 53 : 70);
  const normal = narrow ? 45 : 56;
  shelf('work',divider,'top',normal);
  for (const el of ledges) shelf(el.id,el,'bottom',normal);
  for (const print of document.querySelectorAll('.print,.turn-example')) {
    if (!narrow) shelf('print',print,'top',49);
    // The left corner inside an illustration stays clear of the phone,
    // its counter and the announcement. Skip it when the margin is tight.
    const content = print.querySelector('.device,.paper-post');
    if (!content) continue;
    const box = print.getBoundingClientRect();
    const room = content.getBoundingClientRect().left - box.left;
    const size = narrow ? 40 : 49;
    if (room >= size+12 && box.bottom <= height-4 && box.bottom-size > head+4)
      surfaces.push({id:'corner',anchor:print,edge:'bottom',base:box.bottom,
        size,min:box.left+5,max:box.left+room-size-6});
  }
  const deskSize = narrow ? 61 : 73;
  const deskVisible = task.top >= head + 2 && task.bottom < height;
  const x = task.left + (task.width - deskSize)/2;
  const office = deskVisible ? {id:'office',anchor:desk,edge:'bottom',base:task.bottom,size:deskSize,min:x,max:x,desk:true}
    : {...header,desk:true};
  return {width,height,head,surfaces,office,contact:contact || (deskVisible && narrow),form};
}
function point(s, ratio) {
  return {...s, x:s.min + Math.max(0,s.max-s.min)*ratio};
}
function destination(view) {
  const {surfaces,office,contact} = view;
  if (contact) return point(office,.5);
  const first = surfaces.find(s => s.id === 'monitor');
  const same = surfaces.find(s => s.anchor && s.anchor === surface?.anchor && s.id === surface.id);
  if (same && !(first && scrollY < 2 && same !== first)) {
    return {...same,x:clamp(same.min,drawn.x,same.max)};
  }
  if (first) return point(first,.56);
  const line = surfaces.find(s => s.id !== 'nav');
  if (line) return point(line,line.id === 'print' ? .78 : .86);
  // Give each long section a different resting spot along the header.
  const i = ledges.findIndex(el => el.getBoundingClientRect().bottom > view.height*.45);
  return point(surfaces[0],i % 2 ? .75 : .24);
}

function obstacles(height) {
  return [...document.querySelectorAll(
    'header a, main a, main p, main h1, main h2, main h3, main h4, .stage, .turn-example, form, summary, .study, footer'
  )].filter(el => !dock.contains(el) && (!el.closest('details:not([open])') || el.matches('summary'))).map(el=>el.getBoundingClientRect())
    .filter(r=>r.width && r.height && r.bottom>0 && r.top<height);
}
const overlaps = (x,y,size,r) => x + size+3 > r.left && x-3 < r.right &&
  y > r.top && y-size < r.bottom;
function shield(passive) {
  dock.classList.toggle('passive',passive);
}
function arrive(target) {
  surface = target;
  travelling = false;
  atDesk = Boolean(target.desk);
  dock.classList.toggle('at-desk',atDesk);
  shield(scrolling);
  dock.hidden = false;
  pet.tabIndex = 0;
  settle();
  schedule();
}
function walk(target,view,wander=false) {
  interrupt();
  const {width,head,height,form} = view;
  if (!drawn || calm.matches) {
    paint(target.x,target.base,target.size,width);
    arrive(target);
    return;
  }
  const distance = Math.hypot(target.x-drawn.x,target.base-drawn.base);
  if (distance < 2 && Math.abs(target.size-drawn.size)<2) {
    paint(target.x,target.base,target.size,width);
    return arrive(target);
  }
  const path = [];
  const corner = (x,base,size) => path.push({x,base,size});
  // Approach the desk along the clear column to its left. When leaving,
  // stay in that column until the form has been cleared.
  if (width >= 930 && form.width && form.top < height && form.bottom > head) {
    const lane = view.office.id === 'office' ? view.office.min : form.left-82;
    const top = Math.max(head-1,form.top-10);
    if (target.id === 'office' && drawn.x + drawn.size > form.left && drawn.base <= top+10)
      corner(lane,top,50);
    else if (target.id === 'office' && drawn.x + drawn.size > form.left && drawn.base > top)
      corner(lane,drawn.base,50);
    else if (surface?.id === 'office' && target.x+target.size > form.left)
      corner(lane,Math.min(top,drawn.base),50);
  }
  if (width < 930 && Math.abs(target.base-drawn.base)>155 &&
      (target.desk || surface?.desk || target.id === 'nav')) {
    // Travel along the edge of a narrow screen, outside the form.
    const rail = Math.max(1,Math.round(width*.055)-33);
    corner(rail,drawn.base,31);
    corner(rail,target.base,31);
  }
  path.push(target);
  surface = null;
  travelling = true;
  atDesk = false;
  dock.classList.remove('at-desk');
  shield(true);
  pose('walk');
  function leg() {
    const from = drawn, to = path.shift();
    const dx = to.x-from.x, dy = to.base-from.base;
    const length = Math.hypot(dx,dy);
    const jumping = Math.abs(dy)>26;
    const ms = jumping ? clamp(335,280 + length*.48,670) :
      clamp(115,length / (wander ? .15 : .74),wander ? 1550 : 980);
    if (Math.abs(dx) > 3) dock.classList.toggle('rightward',dx>0);
    dock.classList.toggle('jumping',jumping);
    // A short push off, then gravity brings the paws down to the new ledge.
    const apex = Math.min(from.base,to.base) - clamp(0,Math.min(from.base-from.size,to.base-to.size)-4,27);
    const up = Math.sqrt(from.base-apex), down = Math.sqrt(to.base-apex);
    let elapsed = 0, previous;
    function tick(now) {
      const dt = Math.min(36,now - (previous ?? now));
      previous = now;
      elapsed += dt;
      const t = Math.min(1,elapsed/ms);
      const f = t * t * (3-2*t);
      const x = from.x+dx*f;
      const base = jumping ? apex + ((up+down)*t-up)**2 : from.base+dy*f;
      const size = from.size + (to.size-from.size)*f;
      paint(x,base,size,width);
      if (t < 1) frame = requestAnimationFrame(tick);
      else if (path.length) leg();
      else {
        dock.classList.remove('jumping');
        arrive(target);
        if (jumping && !scrolling) {
          hop?.cancel();
          hop = cat.animate?.([{transform:'scale(1.08,.88)'},{transform:'none'}],
            {duration:155,easing:'ease-out'});
        }
      }
    }
    frame = requestAnimationFrame(tick);
  }
  leg();
}
function schedule(delay) {
  clearTimeout(idleTimer);
  if (still() || scrolling || travelling || grab || !bubble.hidden || atDesk) return;
  idleTimer = setTimeout(idle,delay ?? random(3700,8500));
}
function idle() {
  if (still() || scrolling || travelling || grab || !bubble.hidden || atDesk) return;
  if (pet.matches(':focus-visible') || (matchMedia('(hover:hover)').matches && pet.matches(':hover'))) return schedule();
  const view = scene();
  const options = ['walk','walk','look','groom','stretch','sleep','play'].filter(v=>v!==lastIdle);
  lastIdle = options[Math.floor(random(0,options.length))];
  if (placed || lastIdle === 'walk') {
    placed = null;
    const ledge = view.surfaces.find(s=>s.id === surface?.id && s.anchor === surface.anchor);
    const others = view.surfaces.filter(s=>s!==ledge && s.id!=='nav' &&
      Math.abs(s.base-drawn.base)<240);
    const spot = !ledge ? destination(view) : others.length && Math.random()<.32 ?
      others[0] : ledge;
    const dx = drawn.x - spot.min > (spot.max-spot.min)/2 ? -1 : 1;
    const x = clamp(spot.min,drawn.x+dx*random(58,162),spot.max);
    if (Math.abs(x-drawn.x)>9 || Math.abs(spot.base-drawn.base)>5)
      return walk({...spot,x},view,true);
    lastIdle = 'stretch';
  }
  dock.classList.toggle('rightward',Math.random()>.5);
  pose(lastIdle);
  idleTimer = setTimeout(()=>{
    if (grab || !bubble.hidden) return;
    settle();
    schedule();
  },lastIdle==='sleep' ? random(10500,25500) : random(1800,3100));
}
function position() {
  clearTimeout(stopTimer);
  cancelAnimationFrame(anchorFrame);
  anchorFrame = null;
  scrolling = false;
  if (grab || document.hidden || modal()) return;
  const view = scene();
  if (calm.matches) {
    // A fixed quiet spot. No scroll tracking, travel, bobbing or idle timers.
    walk(point(view.surfaces[0],.4),view);
    return;
  }
  const target = resting ? point(view.surfaces[0],.48) : destination(view);
  walk(target,view);
}
function stayOnShelf() {
  anchorFrame = null;
  if (!surface?.anchor || grab || travelling || placed || !scrolling) return;
  const base = surface.anchor.getBoundingClientRect()[surface.edge];
  const {width,height} = bounds();
  const top = bar.offsetHeight + drawn.size + 3;
  // Hold at the edge if the perch goes out of view. A fast page jump
  // must never carry the cat offscreen or snap it to the opposite edge.
  if (Math.abs(base-drawn.base) > 72) return;
  const y = clamp(top,base,height-4);
  if (Math.abs(y-drawn.base) >= .5) paint(drawn.x,y,drawn.size,width);
}
function queuePosition() {
  if (grab || document.hidden || modal()) return;
  if (!scrolling) {
    scrolling = true;
    interrupt();
    placed = null;
    dismiss();
    settle();
    shield(true);
  }
  if (surface?.anchor && anchorFrame == null) anchorFrame = requestAnimationFrame(stayOnShelf);
  clearTimeout(stopTimer);
  stopTimer = setTimeout(position,185);
}
function onScroll() {
  if ((calm.matches || resting) && !placed && surface?.id==='nav' && !travelling) {
    dismiss();
    return;
  }
  queuePosition();
}
// Event types only. Never read, retain or forward field values.
function workAlongside(event) {
  if (resting || grab || calm.matches || !event.target.matches('input:not([hidden]),textarea,select')) return;
  clearTimeout(deskPause);
  clearTimeout(deskSleep);
  deskPose = event.type === 'input' ? 'laptop' : 'alert';
  if (deskPose === 'laptop') deskPause = setTimeout(()=>{
    deskPose = 'alert';
    if (atDesk) settle();
  },2900);
  deskSleep = setTimeout(()=>{deskPose='sleep'; if (atDesk) settle();},9700);
  if (placed) placed = null;
  if (!atDesk && !scrolling && !travelling) position();
  if (atDesk) settle();
}
request.addEventListener('focusin',workAlongside);
request.addEventListener('input',workAlongside);
document.addEventListener('pointermove',event=>{
  if (event.pointerType!=='mouse' || travelling || scrolling || grab || !bubble.hidden ||
      atDesk || !drawn || performance.now()-lastLook<6000 || still()) return;
  const dx = event.clientX - (drawn.x+drawn.size/2);
  if (Math.hypot(dx,event.clientY-drawn.base+drawn.size/2)>94) return;
  lastLook = performance.now();
  dock.classList.toggle('rightward',dx>0);
  pose('look');
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{settle();schedule();},1650);
},{passive:true});

function paint(x,base,size,width) {
  drawn = {x,base,size};
  // The tabby can be anywhere along a divider. Keep its reply on the page.
  const spaceRight = width - x - size;
  const centered = Math.max(spaceRight,x) < 253;
  dock.classList.toggle('middle', centered);
  dock.classList.toggle('other-side', !centered && spaceRight > x);
  dock.classList.toggle('under', base < 245);
  dock.style.setProperty('--reply-x', Math.round(clamp(10, x + size/2 - 119, width - 248) - x) + 'px');
  dock.style.setProperty('--size', Math.round(size) + 'px');
  dock.style.setProperty('--x', Math.round(x) + 'px');
  dock.style.setProperty('--y', Math.round(base - size) + 'px');
}

function react(name, text) {
  clearTimeout(closeTimer);
  interrupt();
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
function place(x, top, size) {
  const {width,height} = bounds();
  x = clamp(4, x, width - size - 4);
  top = clamp(4, top, height - size - 6);
  interrupt();
  surface = null;
  atDesk = false;
  shield(false);
  placed = {x,top,size};
  paint(x,top+size,size,width);
}
function drop() {
  if (!placed) return;
  // Avoid parking on top of navigation, links or demo controls.
  const {width, height} = bounds();
  const {x,top,size} = placed;
  const targets = obstacles(height);
  function clear(a,b) {
    return a>=5 && b>=bar.offsetHeight+5 && a+size<=width-5 && b+size<=height-6 &&
      !targets.some(r=>overlaps(a,b+size,size,r));
  }
  let best;
  for (let d=0;d<=128 && !best;d+=8) {
    best = [[x,top-d],[x,top+d],[x-d,top],[x+d,top],
      [x-d,top-d],[x+d,top-d],[x-d,top+d],[x+d,top+d]].find(p=>clear(...p));
  }
  if (!best) {
    placed = null;
    position();
    return;
  }
  place(best[0],best[1],size);
  pose('alert');
  schedule(random(5500,9500));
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
    if (cancelled || scrolling) queuePosition();
    else { settle(); schedule(); }
    return;
  }
  cancelAnimationFrame(g.raf);
  cat.style.removeProperty('--swing');
  dock.classList.remove('dragging');

  if (!cancelled) {
    // Preserve the paws' landing point as the long pose becomes a seated cat.
    place(g.left + (g.size-g.box.width)/2, g.top + g.size*1.76 - g.box.width, g.box.width);
    drop();
  } else { placed = null; position(); }
}
// Capture the pointer immediately, but leave the cat on the ground until
// the pointer crosses the original hit area. Never move this boundary.
pet.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || grab) return;
  interrupt();
  clearTimeout(stopTimer);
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
    scrolling = false;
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
  if (resting) return react('alert','Another five minutes?');
  react(...replies[pets++ % replies.length]);
});

treat.addEventListener('click', () => react('treat', 'Crunch. That was worth the walk.'));
nap.addEventListener('click', () => {
  placed = null;
  resting = !resting;
  dismiss();
  position();
  pet.focus({preventScroll:true});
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
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',queuePosition,{passive:true});
window.visualViewport?.addEventListener('resize',queuePosition,{passive:true});
calm.addEventListener('change', () => { hop?.cancel(); placed = null; dismiss(); position(); });
const pause = () => {
  interrupt();
  clearTimeout(stopTimer);
  scrolling = false;
  if (!grab) settle();
};
document.addEventListener('visibilitychange',()=>document.hidden ? pause() : position());
for (const panel of document.querySelectorAll('dialog')) {
  new MutationObserver(()=>panel.open ? pause() : position()).observe(panel,{attributes:true,attributeFilter:['open']});
}
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(queuePosition);
  observer.observe(document.body);
  observer.observe(request);
}
position();
