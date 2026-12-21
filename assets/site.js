const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const calm = lessMotion && localStorage.getItem('motion') !== 'on';

// Footer switch, shown only when the device asks for less motion
const motionAsk = document.querySelector('.motion-ask');
motionAsk.hidden = !lessMotion;
motionAsk.querySelector('p').textContent = calm ? 'Your device has animations turned off.' : 'Animations are on for this site.';
motionAsk.querySelector('button').textContent = calm ? 'Turn on animations' : 'Turn off animations';
motionAsk.querySelector('button').addEventListener('click', () => {
  localStorage.setItem('motion', calm ? 'on' : 'off');
  location.reload();
});

// Home: pull a sheet out of the folder and put it on top
const picks = [...document.querySelectorAll('[data-sheet]')];
picks.forEach(b => b.addEventListener('click', () => {
  const chosen = document.getElementById(b.dataset.sheet);
  const was = +chosen.dataset.pos;
  if (!was) return;
  picks.forEach(p => p.setAttribute('aria-pressed', p === b));
  const restack = () => document.querySelectorAll('.sheet').forEach(s => {
    if (s === chosen) s.dataset.pos = 0;
    else if (+s.dataset.pos < was) s.dataset.pos++;
  });
  if (!calm) chosen.animate([{translate: '0 0'}, {translate: '0 -38%', offset: .45}, {translate: '0 0'}], {duration: 700, easing: 'cubic-bezier(.3,0,.2,1)'});
  setTimeout(restack, calm ? 0 : 300);
}));

// Worked examples: open one step at a time
document.querySelectorAll('.solve').forEach(box => {
  const rest = [...box.querySelectorAll('li')].slice(1).concat(box.querySelector('.tip'));
  const bar = box.querySelector('.solve-nav');
  rest.forEach(el => el.hidden = true);
  bar.hidden = false;
  const open = n => {
    rest.splice(0, n).forEach(el => { el.hidden = false; el.classList.add('opened'); });
    if (rest.length === 1) bar.querySelector('[data-next]').textContent = 'Show the tutor’s note';
    bar.hidden = !rest.length;
  };
  bar.querySelector('[data-next]').addEventListener('click', () => open(1));
  bar.querySelector('[data-all]').addEventListener('click', () => open(rest.length));
});

// Subjects: filter topics; a group-name match shows the whole group
const search = document.getElementById('subject-search');
search?.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  let found = 0;
  document.querySelectorAll('[data-group]').forEach(group => {
    const all = group.dataset.group.includes(q);
    let shown = 0;
    group.querySelectorAll('li').forEach(li => {
      li.hidden = !all && !li.textContent.toLowerCase().includes(q);
      if (!li.hidden) shown++;
    });
    group.hidden = !shown;
    found += shown;
  });
  document.getElementById('no-match').hidden = found > 0;
});

// Request: three steps, one fieldset at a time
const form = document.getElementById('request-form');
if (form) {
  const f = form.elements;
  const params = new URLSearchParams(location.search);
  if (params.has('subject')) f.subject.value = params.get('subject');
  if ([...f.service.options].some(o => o.value && o.value === params.get('service'))) f.service.value = params.get('service');

  const now = new Date();
  f.deadline.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  const summary = () => document.querySelectorAll('[data-show]').forEach(el => {
    el.textContent = f[el.dataset.show].value || 'Not added yet';
    el.classList.toggle('filled', !!f[el.dataset.show].value);
  });
  form.addEventListener('input', summary);
  summary();

  const parts = [...form.querySelectorAll('fieldset')];
  const marks = [...form.querySelectorAll('.progress li')];
  const submit = document.getElementById('submit');
  const back = form.querySelector('[data-back]');
  const status = document.getElementById('form-status');
  let at = 0;
  const show = n => {
    parts.forEach((p, i) => p.hidden = i !== n);
    marks.forEach((m, i) => { i === n ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'); m.classList.toggle('done', i < n); });
    back.hidden = n === 0;
    submit.textContent = n < parts.length - 1 ? 'Continue' : 'Request a quote';
    status.hidden = true;
    parts[n].classList.toggle('from-left', n < at);
    at = n;
  };
  form.noValidate = true; // hidden steps can't show the browser's messages, so each step is checked on its own
  form.querySelector('.progress').hidden = false;
  submit.disabled = false;
  show(0);
  back.addEventListener('click', () => show(at - 1));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...parts[at].elements].find(el => !el.checkValidity());
    if (bad) return bad.reportValidity();
    if (at < parts.length - 1) {
      show(at + 1);
      return parts[at].querySelector('input, textarea').focus();
    }
    // shortcut: nothing is sent yet, connect email delivery here before launch
    status.hidden = false;
    status.focus();
  });
}
