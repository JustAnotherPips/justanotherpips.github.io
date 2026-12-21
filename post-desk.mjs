// One fictional announcement. There is no connection to a posting service.
const desk = document.querySelector('#pd-demo');
const next = desk.querySelector('.pd-next');
const scenes = [
  ['Listing approved', 'Available for ₱2,500', 'Lower the price'],
  ['Price updated', 'Available for ₱2,250', 'Mark as sold'],
  ['Listing closed', 'Sold', 'Try an older update'],
  ['Older update ignored', 'Sold', 'Start again']
];
let current = 0;
function show(index, announce = false) {
  current = index;
  desk.nextElementSibling.querySelectorAll('.beat').forEach((beat,n) => beat.classList.toggle('active',n === index));
  const [event, offer, action] = scenes[index];
  const sold = offer === 'Sold';
  desk.dataset.sold = String(sold);
  desk.querySelector('.pd-offer').textContent = offer;
  desk.querySelector('.pd-event').textContent = event;
  desk.querySelector('.pd-links span').hidden = sold;
  next.querySelector('span').textContent = action;
  if (announce) desk.querySelector('.pd-status').textContent = 'Message M-07. ' + event + '. ' + offer;
}
next.addEventListener('click', () => show((current + 1) % scenes.length,true));
desk.addEventListener('scene', e => show(e.detail));
show(0);
desk.hidden = false;
