// A reader-controlled illustration only. Nothing is sent to Discord or to a model.
const desk = document.querySelector('.pd');
const find = selector => desk.querySelector(selector);
const steps = Array.from(desk.querySelectorAll('.pd-steps li'));
const next = find('.pd-next');
const back = find('.pd-back');
const track = find('.pd-track');
const scenes = [
  {name: 'Posted', price: '₱2,500', action: 'Lower the price'},
  {name: 'Price drop', price: '₱2,250', action: 'Mark as sold'},
  {name: 'Sold', price: 'Sold', action: 'Try an older update'},
  {name: 'Late update', price: 'Sold', action: 'Start again'}
];
let current = 0;

function show(index, announce = true) {
  current = index;
  const scene = scenes[current];
  const sold = scene.price === 'Sold';
  const result = sold ? 'Sold' : 'Available for ' + scene.price;
  find('.pd-price').textContent = scene.price;
  find('.pd-offer').textContent = result;
  find('.pd-links span').hidden = sold;
  desk.dataset.sold = String(sold);
  next.querySelector('span').textContent = scene.action;
  if (index === 0 && document.activeElement === back) next.focus({preventScroll: true});
  back.disabled = index === 0;
  for (const [i, item] of steps.entries()) {
    item.setAttribute('aria-hidden', String(i !== index));
    track.children[i].setAttribute('aria-pressed', String(i === index));
  }
  if (announce) {
    find('.pd-status').textContent = 'Step ' + (index + 1) + ' of ' + steps.length +
      '. Message M-07. ' + result + '. ' + steps[index].querySelector('p').textContent;
  }
}

scenes.forEach(({name}, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => show(i));
  track.append(button);
});
next.addEventListener('click', () => show((current + 1) % scenes.length));
back.addEventListener('click', () => { if (current > 0) show(current - 1); });
show(0, false);
desk.classList.add('pd-ready');
for (const part of [track, find('.pd-screen'), find('.pd-controls')]) part.hidden = false;
