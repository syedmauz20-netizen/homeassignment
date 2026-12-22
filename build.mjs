// Writes every .html page. Run: node build.mjs
import {writeFileSync} from 'node:fs';
import {site, services, subjects, faqs} from './content.mjs';

const arrow = '<svg class="arrow" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const btn = (href, text) => `<a class="btn" href="${href}">${text}${arrow}</a>`;
const ask = (key, value) => `request.html?${key}=${encodeURIComponent(value)}`;
const img = (id, alt, lazy = true) => `<img src="assets/img/${id}.webp" alt="${alt}" width="1200" height="900"${lazy ? ' loading="lazy"' : ''}>`;
const list = (items, kind = '') => `<ul class="ticks${kind}">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const nav = [['services.html', 'Services'], ['subjects.html', 'Subjects'], ['examples.html', 'Examples'], ['how-it-works.html', 'How it works'], ['pricing.html', 'Pricing']];
const logo = `<a class="logo" href="index.html">${site}</a>`;

// head = the coloured block that also holds the site header
function page(file, {title, desc, color, tone, head, body, folder}) {
  const links = nav.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  writeFileSync(new URL(file, import.meta.url), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="icon" href="assets/favicon.svg">
<link rel="preload" href="assets/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/style.css">
<link rel="expect" href="#end" blocking="render">
<script src="assets/transitions.js"></script>
<script src="assets/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="head ${color} ${tone}"${folder ? ` data-folder="${file}"` : ''}>
<header class="wrap top">
  ${logo}
  <nav class="links" aria-label="Main">${links}</nav>
  <a class="btn small" href="request.html">Get a quote</a>
  <button class="menu-btn" type="button" popovertarget="menu" aria-label="Open menu"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 8h18M3 16h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button>
</header>
<nav class="menu" id="menu" popover aria-label="Menu">
  <button type="button" popovertarget="menu" popovertargetaction="hide">Close</button>
  ${links}<a href="faq.html">FAQ</a><a href="request.html">Get a quote</a>
</nav>
${head.trim()}
</div>
<main id="main">
${(body ?? '').trim()}
</main>
<footer class="foot ink dark">
  <div class="wrap">
    <div class="foot-ask">
      <h2>Ready to get started?</h2>
      ${askForm('foot')}
    </div>
    <div class="foot-links">
      <div>${logo}<p>Academic support for school, college and university students worldwide.</p></div>
      <div><h3>Services</h3>${services.map(s => `<a href="service-${s.id}.html">${s.name}</a>`).join('')}</div>
      <div><h3>Subjects</h3>${subjects.map(s => `<a href="subject-${s.id}.html">${s.name}</a>`).join('')}</div>
      <div><h3>More</h3><a href="examples.html">Worked examples</a><a href="how-it-works.html">How it works</a><a href="pricing.html">Pricing</a><a href="faq.html">FAQ</a><a href="integrity.html">Academic integrity</a></div>
    </div>
    <div class="motion-ask" hidden><p></p><button class="btn small" type="button"></button></div>
  </div>
</footer>
<span id="end"></span>
</body>
</html>
`);
}

const askForm = id => `<form class="ask" action="request.html"><label class="sr" for="ask-${id}">Subject or topic</label><input id="ask-${id}" name="subject" placeholder="Enter a subject, e.g. Calculus" required><button class="btn">Get a quote${arrow}</button></form>`;
const intro = (h1, lead, extra = '') => `<div class="wrap intro"><div><h1>${h1}</h1><p class="lead">${lead}</p>${extra}</div></div>`;
const introPhoto = (h1, lead, id, alt, extra = '') => `<div class="wrap intro has-photo"><div><h1>${h1}</h1><p class="lead">${lead}</p>${extra}</div><div class="photo-sheet">${img(id, alt, false)}</div></div>`;

const folder = s => `<a class="folder ${s.color} ${s.tone}" href="subject-${s.id}.html" data-folder="subject-${s.id}.html">
  <span class="f-back"></span>${img(s.id, '')}
  <span class="f-front"><strong>${s.name}</strong><span>${s.topics.length} topics</span></span></a>`;

const solve = (s, tag = 'h2') => `<div class="solve" id="ex-${s.id}">
  <${tag}>${s.ex.q}</${tag}>
  <ol>${s.ex.steps.map(([line, why]) => `<li>${s.ex.code ? `<pre><code>${line}</code></pre>` : `<p class="work">${line}</p>`}<p class="why">${why}</p></li>`).join('')}</ol>
  <p class="tip"><strong>Key point.</strong> ${s.ex.tip}</p>
  <div class="solve-nav" hidden><button class="btn small" type="button" data-next>Reveal next step</button><button class="text-btn" type="button" data-all>Show all</button></div>
</div>`;

const stack = `<div class="stack">
${services.map((s, i) => `<article class="card" style="--i:${i}" data-folder="service-${s.id}.html">
  <div class="tab ${s.color} ${s.tone}">${s.name}</div>
  <div class="card-body ${s.color} ${s.tone}">
    <div><h3>${s.line}</h3><p>${s.lead}</p>${btn(`service-${s.id}.html`, 'Learn more')}</div>
    ${img(s.id, s.alt)}
  </div>
</article>`).join('\n')}
</div>`;

const steps = [
  ['Send the task', 'Tell us the subject, your level and the deadline. Add the brief or your draft if you have one.'],
  ['Get a price', 'We read the task and reply with a price and a delivery time. You decide whether to go ahead.'],
  ['Work through it', 'You get the explanation, feedback or live session, and can ask about anything that isn’t clear.'],
];
const faqItem = ([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`;

const sheet = (id, i) => {
  const s = subjects.find(x => x.id === id);
  return `<div class="sheet" id="sheet-${id}" data-pos="${i}"><p class="sheet-q">${s.ex.q}</p>${s.ex.steps.slice(-3).map(([l, w]) => `<div>${s.ex.code ? `<pre><code>${l}</code></pre>` : `<p class="work">${l}</p>`}<p class="why">${w}</p></div>`).join('')}</div>`;
};
const heroSheets = [['maths', 'Maths'], ['computing', 'Code'], ['humanities', 'Essay']];

page('index.html', {
  title: `${site}: homework and assignment help in any subject`,
  desc: 'Tutoring, worked solutions, editing and code review for school, college and university students worldwide. Send your task and get a price first.',
  color: 'cobalt', tone: 'dark',
  head: `<div class="wrap hero">
  <div>
    <h1>Expert academic support for every assignment.</h1>
    <p class="lead">Work with subject specialists who explain methods, review drafts and guide you through complex coursework at every level.</p>
    ${askForm('hero')}
    <p>Transparent pricing. You receive a quote before any work begins.</p>
  </div>
  <div class="binder">
    <div class="b-back"></div>
    ${heroSheets.map(([id], i) => sheet(id, i)).join('\n    ')}
    <div class="b-front"><p>Sample worked solutions</p><div role="group" aria-label="Choose an example">${heroSheets.map(([id, t], i) => `<button type="button" aria-pressed="${i === 0}" data-sheet="sheet-${id}">${t}</button>`).join('')}</div></div>
  </div>
</div>`,
  body: `
<section class="section wrap">
  <div class="title-row"><h2>Our services</h2><p>Choose the service that best fits your needs. We tailor the support once we have reviewed your task.</p></div>
  ${stack}
</section>
<section class="section mist"><div class="wrap">
  <div class="title-row"><h2>Subjects we cover</h2><p>Each subject page outlines the topics we cover, common challenges and a worked example.</p></div>
  <div class="cabinet">${subjects.map(folder).join('\n')}</div>
</div></section>
<section class="section wrap how">
  <div class="how-photo">${img('group', 'Three students laughing and working around a table with laptops')}</div>
  <div><h2>How it works</h2><ol class="steps">${steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>${btn('how-it-works.html', 'Learn more')}</div>
</section>
<section class="section yellow light"><div class="wrap faq-row">
  <div><h2>Frequently asked questions</h2>${btn('faq.html', 'View all questions')}</div>
  <div>${[faqs[1][1][0], faqs[0][1][0], faqs[2][1][0]].map(faqItem).join('')}</div>
</div></section>`});

page('services.html', {
  title: `Services | ${site}`, desc: 'Assignment guidance, one-to-one tutoring, worked solutions, editing and code review for students at every level.',
  color: 'yellow', tone: 'light',
  head: intro('Our services', 'Academic support tailored to your course, level and deadline.'),
  body: `<section class="section wrap">${stack.replaceAll('h3>', 'h2>')}</section>`});

services.forEach((s, i) => {
  const next = services[(i + 1) % services.length];
  page(`service-${s.id}.html`, {
    title: `${s.name} | ${site}`, desc: `${s.line} ${s.lead}`, color: s.color, tone: s.tone, folder: true,
    head: introPhoto(s.name, s.lead, s.id, s.alt, btn(ask('service', s.name), 'Get a quote')),
    body: `
<section class="section wrap two">
  <div><h2>What you get</h2>${list(s.get)}</div>
  <div><h2>What to send us</h2>${list(s.send)}</div>
</section>
<section class="section mist"><div class="wrap narrow"><h2>Academic integrity</h2><p class="lead">We support your learning; we do not complete work on your behalf. <a href="integrity.html">Read our academic integrity policy</a>.</p></div></section>
<a class="next ${next.color} ${next.tone}" href="service-${next.id}.html" data-folder="service-${next.id}.html"><span class="wrap"><span>Next service</span><strong>${next.name}${arrow}</strong></span></a>`});
});

page('subjects.html', {
  title: `Subjects | ${site}`, desc: 'Search homework and assignment help by subject: maths, science, computing, engineering, business, humanities, law and health.',
  color: 'pink', tone: 'light',
  head: intro('Subjects', 'Search for a topic or browse our subject areas.', `<div class="ask search"><label class="sr" for="subject-search">Search topics</label><input type="search" id="subject-search" placeholder="e.g. Statistics or Java" autocomplete="off"></div>`),
  body: `
<section class="section wrap">
  <p id="no-match" class="lead" role="status" hidden>No matching topics. <a href="request.html">Request a quote</a> and we will confirm whether we can help.</p>
  <div class="cabinet with-topics">${subjects.map(s => `<section data-group="${s.name.toLowerCase()}">${folder(s)}<ul>${s.topics.map(t => `<li><a href="${ask('subject', t)}">${t}</a></li>`).join('')}</ul></section>`).join('\n')}</div>
</section>`});

subjects.forEach((s, i) => {
  const next = subjects[(i + 1) % subjects.length];
  page(`subject-${s.id}.html`, {
    title: `${s.name} help | ${site}`, desc: `${s.lead} Topics include ${s.topics.slice(0, 4).join(', ')}.`, color: s.color, tone: s.tone, folder: true,
    head: introPhoto(s.name, s.lead, s.id, s.alt, btn(ask('subject', s.name), 'Get a quote')),
    body: `
<section class="section wrap two">
  <div><h2>Topics we cover</h2><ul class="topics">${s.topics.map(t => `<li><a href="${ask('subject', t)}">${t}</a></li>`).join('')}</ul></div>
  <div><h2>Common challenges</h2>${list(s.stuck, ' dots')}</div>
</section>
<section class="section mist"><div class="wrap solve-row"><p class="solve-intro">Attempt the problem first, then reveal each step.</p>${solve(s)}</div></section>
<a class="next ${next.color} ${next.tone}" href="subject-${next.id}.html" data-folder="subject-${next.id}.html"><span class="wrap"><span>Next subject</span><strong>${next.name}${arrow}</strong></span></a>`});
});

page('examples.html', {
  title: `Worked examples | ${site}`, desc: 'Eight worked examples, one per subject, with the reason for every step.',
  color: 'orange', tone: 'light',
  head: intro('Worked examples', 'Eight sample problems, one from each subject area. Attempt each one, then reveal the solution step by step.', `<div class="jump">${subjects.map(s => `<a href="#ex-${s.id}">${s.name}</a>`).join('')}</div>`),
  body: subjects.map(s => `<section class="example"><div class="wrap solve-row"><a class="badge ${s.color} ${s.tone}" href="subject-${s.id}.html">${s.name}</a>${solve(s)}</div></section>`).join('\n')});

page('how-it-works.html', {
  title: `How it works | ${site}`, desc: 'Send the task, get a price, then work through it with a tutor.',
  color: 'aqua', tone: 'light',
  head: introPhoto('How it works', 'A clear three-step process. You know the price and delivery time before you commit.', 'stuck', 'A student with headphones thinking in front of a laptop', btn('request.html', 'Request a quote')),
  body: `
<section class="section wrap"><ol class="steps big">
  <li><h2>Send the task</h2><div><p>${steps[0][1]}</p>${list(['The exact question or brief', 'What you’ve tried so far', 'The specific area you need help with'])}</div></li>
  <li><h2>Get a price</h2><div><p>${steps[1][1]}</p>${list(['One price for the whole task', 'A delivery time in your time zone', 'A clear answer if the task is outside our scope'])}</div></li>
  <li><h2>Work through it</h2><div><p>${steps[2][1]}</p>${list(['Explanations matched to your level', 'The reason behind each step', 'Practice to reinforce the method'])}</div></li>
</ol></section>`});

page('pricing.html', {
  title: `Pricing | ${site}`, desc: 'How we price help: what changes the cost and what to send for an accurate quote.',
  color: 'green', tone: 'dark',
  head: intro('Transparent pricing', 'Every task is priced individually after review. Requesting a quote is free and without obligation.', btn('request.html', 'Get a quote')),
  body: `
<section class="section wrap">
  <h2>What changes the price</h2>
  <table class="price"><thead><tr><th scope="col">What we look at</th><th scope="col">Costs less</th><th scope="col">Costs more</th></tr></thead><tbody>
    <tr><th scope="row">Level</th><td>School</td><td>Postgraduate</td></tr>
    <tr><th scope="row">Length</th><td>One question or page</td><td>A full chapter or project</td></tr>
    <tr><th scope="row">Deadline</th><td>Plenty of time</td><td>Very soon</td></tr>
    <tr><th scope="row">Kind of help</th><td>Written comments</td><td>Live sessions</td></tr>
  </tbody></table>
</section>
<section class="section mist"><div class="wrap two"><div><h2>Get an accurate quote</h2><p class="lead">Detailed information helps us provide an accurate quote.</p></div><div>${list(['Attach the full brief', 'Say which part you need help with', 'Give the real deadline', 'Include your draft if you have one'])}</div></div></section>`});

page('faq.html', {
  title: `FAQ | ${site}`, desc: 'Answers about price, academic integrity, levels, deadlines and time zones.',
  color: 'plum', tone: 'dark',
  head: intro('Frequently asked questions', 'If your question isn’t answered here, include it when you <a href="request.html">request a quote</a>.'),
  body: `<section class="section wrap">${faqs.map(([h, items]) => `<div class="faq-row"><h2>${h}</h2><div>${items.map(faqItem).join('')}</div></div>`).join('')}</section>`});

page('integrity.html', {
  title: `Academic integrity | ${site}`, desc: 'What we help with, what we refuse, and how to use our help within your school’s rules.',
  color: 'ink', tone: 'dark',
  head: intro('Academic integrity', 'Our support is designed to build your understanding. The work you submit remains your own.'),
  body: `
<section class="section wrap two">
  <div><h2>What we do</h2>${list(['Explain a topic, a method or a brief', 'Solve similar problems and show each step', 'Comment on drafts you’ve written', 'Help you find the fault in your own code'])}</div>
  <div><h2>What we don’t do</h2><ul class="ticks no"><li>Write work for you to submit as your own</li><li>Sit or help with live exams, tests or quizzes</li><li>Log in to a course or account as you</li></ul></div>
</section>
<section class="section yellow light"><div class="wrap narrow"><h2>Check your institution’s policy</h2><p class="lead">Institutions differ on what external support is permitted, particularly editing. If you are unsure, consult your teacher or course leader first, and acknowledge any support your institution requires you to declare.</p></div></section>`});

const field = (id, label, control, hint = '') => `<div><label for="${id}">${label}${hint && ` <span class="hint">${hint}</span>`}</label>${control}</div>`;
const options = o => `<option value="">Choose one</option>${o.map(x => `<option>${x}</option>`).join('')}`;
page('request.html', {
  title: `Get a quote | ${site}`, desc: 'Tell us the subject, level and deadline, and get a price before any work starts.',
  color: 'cobalt', tone: 'dark',
  head: intro('Request a quote', 'Three short steps. Including the full brief helps us provide an accurate quote.'),
  body: `
<section class="section wrap form-row">
  <form id="request-form" method="post">
    <p class="notice"><strong>Requests aren’t open yet.</strong> You can look through the form, but it won’t send anything.</p>
    <ol class="progress" hidden><li aria-current="step">Task</li><li>Details</li><li>You</li></ol>
    <fieldset><legend>Task details</legend>
      ${field('subject', 'Subject or topic', '<input id="subject" name="subject" required>')}
      <div class="pair">${field('service', 'Type of help', `<select id="service" name="service" required>${options([...services.map(s => s.name), 'Not sure yet'])}</select>`)}
      ${field('level', 'Level', `<select id="level" name="level" required>${options(['School', 'College', 'Undergraduate', 'Postgraduate'])}</select>`)}</div>
    </fieldset>
    <fieldset><legend>Requirements</legend>
      ${field('details', 'What do you need help with?', '<textarea id="details" name="details" required></textarea>', 'Include the question and the specific area you need help with.')}
      ${field('files', 'Brief or draft (optional)', '<input id="files" name="files" type="file" multiple accept=".pdf,.doc,.docx,.txt,image/*">', 'PDF, Word, image or text files.')}
      <div class="pair">${field('deadline', 'Deadline', '<input id="deadline" name="deadline" type="date" required>')}
      ${field('country', 'Country', '<input id="country" name="country" autocomplete="country-name" required>')}</div>
    </fieldset>
    <fieldset><legend>Contact details</legend>
      ${field('name', 'Name', '<input id="name" name="name" autocomplete="name" required>')}
      ${field('email', 'Email', '<input id="email" name="email" type="email" autocomplete="email" required>')}
      <label class="check"><input type="checkbox" name="integrity" required><span>I confirm that I will use this support for learning and that the work I submit will be my own. <a href="integrity.html">Academic integrity policy</a></span></label>
    </fieldset>
    <div class="form-nav"><button class="text-btn" type="button" data-back hidden>Back</button><button class="btn" id="submit" disabled>Request a quote</button></div>
    <noscript><p class="notice">This form needs JavaScript turned on.</p></noscript>
    <p class="notice" id="form-status" role="status" tabindex="-1" hidden><strong>Your request was not sent.</strong> Everything is filled in correctly, but online requests aren’t open yet.</p>
  </form>
  <aside class="summary" aria-label="Your request so far"><div class="summary-sheet"><h2>Your request</h2><dl>
    ${[['subject', 'Subject'], ['service', 'Help'], ['level', 'Level'], ['deadline', 'Deadline']].map(([k, t]) => `<div><dt>${t}</dt><dd data-show="${k}">Not added yet</dd></div>`).join('')}
  </dl></div><div class="summary-front"></div></aside>
</section>`});

page('404.html', {
  title: `Page not found | ${site}`, desc: 'This page doesn’t exist.', color: 'orange', tone: 'light',
  head: intro('Page not found', 'The page you are looking for may have moved or no longer exists.', btn('subjects.html', 'Browse subjects'))});
