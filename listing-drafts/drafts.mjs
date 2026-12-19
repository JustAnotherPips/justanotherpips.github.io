// Rules decide whether an item can still be advertised. Drafts never send messages.
const pesos = new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', maximumFractionDigits: 0
});

export function listingDrafts({ title, price, state }) {
  if (typeof title !== 'string') throw new TypeError('Enter an item name.');
  const item = title.replace(/\s+/g, ' ').trim();
  if (!item || item.length > 70) throw new RangeError('Use 1 to 70 characters for the name.');

  if (state === 'sold') {
    return {
      facebook: 'Sold · ' + item + '\nThanks to everyone who reached out!',
      discord: 'SOLD · ' + item + '\nThis listing is closed.'
    };
  }
  if (state !== 'available') throw new RangeError('Choose Available or Sold.');
  if (!Number.isSafeInteger(price) || price < 1 || price > 9999999) {
    throw new RangeError('Enter a whole peso amount from 1 to 9,999,999.');
  }

  const amount = pesos.format(price);
  return {
    facebook: item + ' · Available for ' + amount + '. Message me if you’d like more details or photos.',
    discord: 'FOR SALE · ' + item + '\n' + amount + ' · DM for details.'
  };
}
