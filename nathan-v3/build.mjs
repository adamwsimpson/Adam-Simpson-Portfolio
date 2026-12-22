// Turns site.json into the finished pages. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const site = JSON.parse(readFileSync(new URL('site.json', here)));
const logo = readFileSync(new URL('assets/img/logo.svg', here), 'utf8').match(/ d="([^"]+)"/)[1];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const items = site.groups.flatMap(g => g.items);
const numbers = new Map(items.map((p, i) => [p.slug, i + 1]));
const roles = `${site.roles[0]}, ${site.roles.slice(1, -1).map(r => r.toLowerCase()).join(', ')} and ${site.roles.at(-1).toLowerCase()}`;
const contact = site.email ? { href: `mailto:${site.email}`, text: site.email } : { href: site.link, text: new URL(site.link).host.replace('www.', '') };

const vars = c => `--bg:${c.bg};--fg:${c.fg};--light:${c.light};--pop:${c.pop}`;
const ticker = text => `<div class="ticker" aria-hidden="true"><div class="ticker__inner"><span>${esc(text)}&nbsp;*&nbsp;</span></div></div>`;
// Roughens the torn top edge of the end card.
const torn = '<filter id="torn" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".017 .024" numOctaves="2" seed="18"/><feDisplacementMap in="SourceGraphic" scale="4.6" xChannelSelector="R" yChannelSelector="G"/></filter>';
const mood = bg => ({ '#0B0B0B': 'night', '#FFFFFF': 'day' })[bg] || '';
const mark = cls => `<svg class="${cls}" viewBox="-10 -10 1235 1100" aria-hidden="true"><use href="#logo"/></svg>`;
// Each project gets its own arrangement, so the drawings land at different heights down the list.
const spots = new Map(['pair', 'solo'].flatMap(k => items.filter(p => !!p.juice === (k === 'pair')).map((p, i) => [p.slug, `${k}-${i % 4 + 1}`])));
const popups = (p, root) => `<span class="popups popups--${spots.get(p.slug)}" aria-hidden="true"><img class="popup popup--wizard" src="${root}/assets/img/wizard.webp" width="1020" height="675" alt="">${p.juice ? `<img class="popup popup--juice" src="${root}/assets/img/juice.webp" width="482" height="813" alt="">` : ''}</span>`;
const row = (p, i, root) => `<a class="row" href="${root}/works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg};--i:${i}">
  <span class="row__tint"></span>
  <span class="row__lead"><span class="row__num">${numbers.get(p.slug)}</span><span class="row__emoji" aria-hidden="true">${p.emoji}</span></span>
  <span class="row__title">${esc(p.title)}</span>
  <span class="row__tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</span>
  <svg class="row__chevron" viewBox="0 0 8 13" aria-hidden="true"><path d="M1 1l5.5 5.5L1 12"/></svg>
  ${popups(p, root)}
</a>`;

// The film strip: one frame per project, tilted a little more each time so it reads as animation.
// A project can show its own still here: put "still": "name.jpg" in site.json and the file in assets/img.
const tilts = [-9, -4, 2, 8, 3, -3, -8, -2, 5];
const film = root => items.map((p, i) => `<a class="film__cell" tabindex="-1" href="${root}/works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg}"><span>${p.still ? `<img class="film__still" src="${root}/assets/img/${esc(p.still)}" alt="">` : `<img src="${root}/assets/img/${p.juice ? 'juice' : 'wizard'}.webp" style="rotate:${tilts[i % tilts.length]}deg" alt="">`}</span></a>`).join('');

function page({ file, root, title, nav = '', colors, description, body }) {
  const heading = title ? `${title} · ${site.name}` : site.name;
  const html = `<!DOCTYPE html>
<html lang="en" class="${mood(colors.bg)}" style="${vars(colors)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(heading)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(heading)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="${colors.bg}">
<link rel="icon" href="${root}/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}/assets/fonts/bagel-fat-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}/assets/fonts/belleza.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}/assets/css/site.css">
<link rel="stylesheet" href="${root}/assets/css/drawn.css">
<link rel="stylesheet" href="${root}/assets/css/film.css">
<script>
  // Runs before first paint: turn on the animated version, and the intro once per visit.
  (function (d) {
    d.classList.add('js');
    try {
      if (!sessionStorage.getItem('intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        d.classList.add('intro');
        sessionStorage.setItem('intro', '1');
      }
    } catch (e) {}
  })(document.documentElement);
</script>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${torn}<path id="logo" fill-rule="evenodd" d="${logo}"/></svg>
<a class="skip" href="#page">Skip to content</a>
<div class="intro-screen" aria-hidden="true">${mark('logo intro-screen__logo')}<span class="intro-screen__hey">hey</span></div>
<div class="progress" aria-hidden="true"><i></i></div>
<canvas class="burst" aria-hidden="true"></canvas>

<aside class="film" aria-hidden="true"><div class="film__roll">${film(root)}</div></aside>

<div class="shell">
  <header class="top">
    <a class="top__logo magnet" href="${root}/index.html" aria-label="${esc(site.name)}, home"><span class="magnet__in">${mark('logo')}</span></a>
    <nav class="top__nav" aria-label="Main">
      <span class="magnet"><a class="pill magnet__in" href="${root}/index.html" data-nav="works">Works</a></span>
      <span class="magnet"><a class="pill magnet__in" href="${root}/works/photos.html" data-nav="photos">Photos</a></span>
      <span class="magnet"><a class="pill magnet__in" href="${root}/works/graphic-design-art.html" data-nav="graphic-design-art">Art</a></span>
      <span class="magnet"><a class="pill magnet__in" href="${root}/about.html" data-nav="about">About</a></span>
      <span class="magnet"><a class="pill magnet__in" href="#contact">Contact</a></span>
    </nav>
    <a class="ticket" href="${root}/works/${items[0].slug}.html"><span class="ticket__stub">now showing</span><span class="ticket__name">${esc(items[0].title)}</span></a>
  </header>

  <main id="page" tabindex="-1" data-nav="${nav}" data-bg="${colors.bg}" data-fg="${colors.fg}" data-light="${colors.light}" data-pop="${colors.pop}">
${body}
  </main>

  <footer class="foot" id="contact">
    <img class="foot__wizard" src="${root}/assets/img/wizard.webp" width="1020" height="675" alt="">
    <p class="foot__lead">Say hey!</p>
    <p class="foot__row"><a class="foot__mail" href="${contact.href}">${esc(contact.text)}</a>
      <button class="side__copy" type="button" data-copy="${esc(site.email || site.link)}">copy<span class="side__tip" role="status"></span></button></p>
    <ul class="foot__links">
      <li><a href="${root}/index.html">Works</a></li>
      <li><a href="${root}/works/photos.html">Photos</a></li>
      <li><a href="${root}/works/graphic-design-art.html">Art</a></li>
      <li><a href="${root}/about.html">About</a></li>
    </ul>
    <p class="foot__end">© ${new Date().getFullYear()} ${esc(site.name)}</p>
  </footer>
</div>

<div class="cursor" aria-hidden="true"><i></i></div>
<script src="${root}/assets/js/site.js"></script>
</body>
</html>
`;
  writeFileSync(new URL(file, here), html);
}

rmSync(new URL('works/', here), { recursive: true, force: true });
mkdirSync(new URL('works/', here));

page({
  file: 'index.html', root: '.', nav: 'works', colors: site.colors, description: `${site.name}. ${roles}.`,
  body: `${ticker([site.name, ...site.roles].join(' * '))}
<h1 class="sr">${esc(site.name)}: ${esc(roles.toLowerCase())}</h1>
${site.groups.map(g => `<section class="works">
  <h2 class="label enter">${esc(g.title)}</h2>
${g.items.map((p, i) => row(p, i, '.')).join('\n')}
</section>`).join('\n')}`,
});

page({
  file: 'about.html', root: '.', title: 'About', nav: 'about', colors: site.about, description: `About ${site.name}. ${roles}.`,
  body: `${ticker([site.name, ...site.roles].join(' * '))}
<section class="about enter">
  <h1><span class="emoji" aria-hidden="true">👋</span> I’m <u>${esc(site.name)}</u>, a ${esc(roles.toLowerCase())}.</h1>
  <img src="./assets/img/wizard.webp" width="1020" height="675" alt="Marker drawing of a shouting wizard in a blue starry robe, casting lightning from one hand">
</section>
<section class="skills enter">
  <h2 class="label">Things I’ve made</h2>
  <p class="chips chips--big">${items.map(p => `<a href="./works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg}">${esc(p.title)}</a>`).join(' ')}</p>
</section>`,
});

items.forEach((p, i) => {
  const next = items[(i + 1) % items.length];
  const folder = `assets/${p.kind}/`;
  const files = p.pictures || [];
  const media = p.kind
    ? `<section class="stills enter">${files.length ? files.map(f => `<img src="../${folder}${esc(f)}" alt="" loading="lazy">`).join('') : Array(6).fill(`<div>${p.kind} go here</div>`).join('')}</section>`
    : `<section class="frame enter">${p.video ? `<iframe src="${esc(p.video)}" title="${esc(p.title)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>` : '<p>video goes here</p>'}</section>`;
  page({
    file: `works/${p.slug}.html`, root: '..', title: p.title, nav: p.kind ? p.slug : '', colors: p, description: `${p.title}, by ${site.name}.`,
    body: `${ticker(p.title)}
<section class="case enter">
  <div class="case__art">${popups(p, '..')}</div>
  <div class="case__intro">
    <h1><span class="emoji" aria-hidden="true">${p.emoji}</span> ${esc(p.title)}</h1>
    ${p.text ? `<p>${esc(p.text)}</p>` : ''}
    <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
  </div>
</section>
${media}
<section class="next enter">
  <h2 class="label">Next up</h2>
  ${row(next, 0, '..')}
</section>`,
  });
});
console.log(`Built ${items.length + 2} pages`);
