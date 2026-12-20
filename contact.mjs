// Local copies never submit. The standalone review file also forces preview mode.
const form = document.getElementById('task-request');
const preview = document.body.hasAttribute('data-preview') ||
  location.origin !== 'https://justanotherpips.github.io';
const fields = form.querySelector('fieldset');
const submit = form.querySelector('[type=submit] span');
const status = document.getElementById('task-status');
const again = document.getElementById('task-again');
const category = form.elements.namedItem('category');
const task = form.elements.namedItem('message');
const sender = form.elements.namedItem('name');
const email = document.querySelector('.email');
const address = email.getAttribute('href');
const heading = document.getElementById('contact-heading');
const lead = heading.querySelector('span');
const end = heading.querySelector('em');
const copy = heading.nextElementSibling;
const prompts = {
  general: [lead.textContent, end.textContent, copy.textContent, task.placeholder],
  app: ['What should', 'your app do?', 'Tell me who will use it and the first thing they need to do. I’ll email you a free outline of how I’d build that feature.', 'Customers need to book a time on their phone and get a confirmation.'],
  workflow: ['What takes', 'too much time?', 'Describe one task you repeat. I’ll email you a free outline of what I’d automate and where I’d keep a human check.', 'When an item sells, I have to update the same announcement in three places.'],
  bug: ['What went', 'wrong?', 'Tell me what you expected and what happened instead. I’ll email you what I’d test first. The initial review is free.', 'On Android, the checkout button stops working after I change the quantity.'],
  ops: ['What slows', 'your team down?', 'Describe a handoff or a daily check that keeps getting missed. I’ll suggest a way to keep the work on track. The initial review is free.', 'Our team loses track of which customer questions still need a reply.']
};

function personalize() {
  const topic = category.selectedOptions[0].dataset.topic;
  [lead.textContent, end.textContent, copy.textContent, task.placeholder] = prompts[topic] || prompts.general;
  email.href = category.value ? address + '?subject=' + encodeURIComponent(category.value) : address;
}
category.addEventListener('change', personalize);
for (const link of document.querySelectorAll('a[href="#contact"]')) {
  link.addEventListener('click', () => {
    if (fields.disabled || fields.hidden) return;
    const option = [...category.options].find(item => item.dataset.topic === link.dataset.topic);
    // Leave any in-progress draft intact when returning through the navigation.
    if (option && (!task.value.trim() || !category.value)) {
      category.value = option.value;
      personalize();
    }
  });
}

if (preview) {
  form.removeAttribute('action');
  document.getElementById('task-mode').textContent = 'Preview only. Nothing will be sent.';
  submit.textContent = 'Test form';
  again.textContent = 'Edit sample task';
}
const label = submit.textContent;
function feedback(text, error = false) {
  status.classList.toggle('error', error);
  status.textContent = text;
}
for (const field of [sender,task]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

async function deliver(data) {
  if (preview) {
    await new Promise(resolve => setTimeout(resolve, 520));
    return;
  }
  const response = await fetch(form.action, {
    method:'POST', headers:{Accept:'application/json'}, body:data,
    signal:AbortSignal.timeout?.(18000)
  });
  if (response.status === 429) return 'Too many requests. Please wait a few minutes or email me directly.';
  if (response.status === 422 || response.status === 400) return 'Please check your email address and task details, then try again.';
  if (!response.ok) return 'The form is unavailable. Your draft is still here. Please try again or email me directly.';
  const receipt = await response.json();
  if (!receipt || typeof receipt !== 'object' || !Object.keys(receipt).length || receipt.ok === false || receipt.error || receipt.errors?.length) {
    return 'I couldn’t confirm your request. Your draft is still here. You can also email me directly.';
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (fields.disabled || fields.hidden) return;
  for (const field of [sender,task]) {
    if (!field.value.trim()) field.setCustomValidity(field === sender ? 'Enter your name.' : 'Describe your task.');
  }
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  data.set('subject', 'Portfolio inquiry — ' + category.value);
  fields.disabled = true;
  form.setAttribute('aria-busy','true');
  submit.textContent = preview ? 'Checking…' : 'Sending…';
  feedback(submit.textContent);
  let error;
  try {
    error = await deliver(data);
  } catch {
    error = 'I couldn’t confirm your request. Your draft is still here. Check your connection or email me directly.';
  } finally {
    fields.disabled = false;
    form.removeAttribute('aria-busy');
    submit.textContent = label;
  }
  if (error) {
    feedback(error, true);
    status.focus();
    return;
  }
  if (!preview) form.reset();
  fields.hidden = true;
  again.hidden = false;
  feedback(preview ? 'Preview complete. Nothing was sent.' : 'Thanks for the task. I’ll reply by email with my suggested first steps.');
  status.focus();
});
again.addEventListener('click', () => {
  fields.hidden = false;
  again.hidden = true;
  feedback('');
  personalize();
  (preview ? task : sender).focus();
});
personalize();
form.hidden = false;
