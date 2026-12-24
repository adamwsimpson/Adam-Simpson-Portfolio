// Turns site.json into the finished pages. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const site = JSON.parse(readFileSync(new URL('site.json', here)));
const logo = readFileSync(new URL('assets/img/logo.svg', here), 'utf8').match(/ d="([^"]+)"/)[1];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Sections list projects by name, and a project can be in more than one.
const rows = site.groups.flatMap(g => g.items).map((slug, i) => ({ slug, number: i + 1 }));
const spotlight = site.projects[site.spotlight];
const items = [...new Set([...rows.map(r => r.slug), ...Object.keys(site.projects)])].map(slug => ({ ...site.projects[slug], group: site.groups.filter(g => g.items.includes(slug)).map(g => g.id).join(' ') }));
const roles = `${site.roles[0]}, ${site.roles.slice(1, -1).map(r => r.toLowerCase()).join(', ')} and ${site.roles.at(-1).toLowerCase()}`;
// Put the address in "email" in site.json and it appears at the bottom of every page and on Contact.

const vars = c => `--bg:${c.bg};--fg:${c.fg};--light:${c.light};--pop:${c.pop}`;
const ticker = text => `<div class="ticker" aria-hidden="true"><div class="ticker__inner"><span>${esc(text)}&nbsp;*&nbsp;</span></div></div>`;
// Roughens the torn top edge of the end card.
const torn = '<filter id="torn" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".017 .024" numOctaves="2" seed="18"/><feDisplacementMap in="SourceGraphic" scale="4.6" xChannelSelector="R" yChannelSelector="G"/></filter>';
const mood = bg => ({ '#0B0B0B': 'night', '#FFFFFF': 'day' })[bg] || '';
const mark = cls => `<svg class="${cls}" viewBox="-10 -10 1235 1100" aria-hidden="true"><use href="#logo"/></svg>`;
// Drawings that pop up. Films get three, scattered at different heights; an artwork gets itself.
// The arrangement goes by row, so a project listed twice looks different the second time.
const picture = (name, root, cls, alt = '') => { const d = site.drawings[name]; return `<img class="${cls}" src="${root}/assets/img/${d.file}" width="${d.size[0]}" height="${d.size[1]}" style="--w:${d.width}px" alt="${esc(alt)}">`; };
const popups = (p, root, n = 1) => `<span class="popups popups--${p.drawings.length > 1 ? 'trio' : 'solo'}-${(n - 1) % 4 + 1}" aria-hidden="true">${p.drawings.map((d, i) => picture(d, root, `popup popup--${p.drawings.length > 1 ? 'lcr'[i] : 'c'}`)).join('')}</span>`;
const row = (p, i, root, n = rows.find(r => r.slug === p.slug)?.number ?? 1) => `<a class="row" href="${root}/works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg};--i:${i}">
  <span class="row__tint"></span>
  <span class="row__lead"><span class="row__num">${n}</span><span class="row__emoji" aria-hidden="true">${p.emoji}</span></span>
  <span class="row__title">${esc(p.title)}</span>
  <span class="row__tags">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</span>
  <svg class="row__chevron" viewBox="0 0 8 13" aria-hidden="true"><path d="M1 1l5.5 5.5L1 12"/></svg>
  ${popups(p, root, n)}
</a>`;

// The film strip: one frame per project, color drawings only, tilted a little more each time so it reads as animation.
// A project can show its own still here: put "still": "name.jpg" in site.json and the file in assets/img.
const tilts = [-7, -3, 2, 6, 3, -3, -6, -2, 4];
const inColor = Object.keys(site.drawings).filter(k => site.drawings[k].color);
const film = root => items.map((p, i) => `<a class="film__cell" tabindex="-1" href="${root}/works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg}"><span>${p.still ? `<img class="film__still" src="${root}/assets/img/${esc(p.still)}" alt="">` : `<img src="${root}/assets/img/${site.drawings[inColor[i % inColor.length]].file}" style="rotate:${tilts[i % tilts.length]}deg" alt="">`}</span></a>`).join('');
// Every menu button opens a page of its own.
const menu = root => [...site.groups.map(g => [`${root}/${g.file}`, g.title, g.id, g.bg ? g : site.projects[g.items[0]]]), [`${root}/about.html`, 'About', 'about', site.about], [`${root}/contact.html`, 'Contact', 'contact', site.contact]];

// "video" in site.json is the normal YouTube or Vimeo address. The player is added by site.js;
// this link sits underneath, so the film can still be opened wherever players are blocked.
function player(url) {
  const u = new URL(url), youtube = /youtu/.test(u.host);
  const id = youtube ? u.searchParams.get('v') || u.pathname.split('/').pop() : u.pathname.split('/').filter(Boolean)[0];
  return youtube ? { on: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` } : { on: 'Vimeo', src: `https://player.vimeo.com/video/${id}?dnt=1` };
}
// A film without a video yet can show a still: "frame": {"file", "alt"}, with the file in assets/photos.
const screen = (p, root) => `<section class="frame enter"${p.video ? ` data-player="${player(p.video).src}" data-title="${esc(p.title)}"` : ''}>${p.poster ? `<img src="${root}/assets/stills/${p.poster}" alt="">` : ''}${p.video ? playLink(p) : `${p.frame ? `<img src="${root}/assets/photos/${p.frame.file}" alt="${esc(p.frame.alt)}">` : ''}<p>coming soon</p>`}</section>`;
const gallery = (names, root) => `<section class="gallery enter">${names.map(d => `<figure class="gallery__${d}">${picture(d, root, '', site.drawings[d].alt)}</figure>`).join('')}</section>`;
const playLink = p => `<a class="play" href="${esc(p.video)}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37"/><path d="M32 24l26 16-26 16z"/></svg><span>Watch on ${player(p.video).on}</span></a>`;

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
${menu(root).map(([href, text, id, look]) => `      <span class="magnet"><a class="pill magnet__in" href="${href}" data-nav="${id}" style="--row-bg:${look.bg};--row-fg:${look.fg}">${esc(text)}</a></span>`).join('\n')}
    </nav>
  </header>

  <main id="page" tabindex="-1" data-nav="${nav}" data-bg="${colors.bg}" data-fg="${colors.fg}" data-light="${colors.light}" data-pop="${colors.pop}">
${body}
  </main>

  <footer class="foot">
    ${picture("wolf", root, "foot__rider")}
    <p class="foot__lead">Say hey!</p>
${site.email ? `    <p class="foot__row"><a class="foot__mail" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
      <button class="side__copy" type="button" data-copy="${esc(site.email)}">copy<span class="side__tip" role="status"></span></button></p>
` : ''}    <ul class="foot__links">
${menu(root).map(([href, text]) => `      <li><a href="${href}">${esc(text)}</a></li>`).join('\n')}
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

mkdirSync(new URL('works/', here), { recursive: true });

page({
  file: 'index.html', root: '.', colors: site.colors, description: `${site.name}. ${roles}.`,
  body: `${ticker([site.name, ...site.roles].join(' * '))}
<h1 class="sr">${esc(site.name)}: ${esc(roles.toLowerCase())}</h1>
${site.groups.map((g, n) => `<section class="works" id="${g.id}">
  <div class="works__top enter"><div><h2 class="works__title"><a href="./${g.file}">${esc(g.title)}</a>${g.items.length > 1 ? `<a class="pill" href="./${g.file}" aria-label="See all of ${esc(g.title)}">See all ${g.items.length}</a>` : ''}</h2><p>${esc(g.text)}</p></div>${n ? '' : `<a class="ticket" href="./works/${spotlight.slug}.html"><span class="ticket__stub">now showing</span><span class="ticket__name">${esc(spotlight.title)}</span></a>`}</div>
${g.items.map((slug, i) => row(site.projects[slug], i, '.', site.groups.slice(0, n).reduce((t, x) => t + x.items.length, 0) + i + 1)).join('\n')}
</section>`).join('\n')}`,
});

page({
  file: 'about.html', root: '.', title: 'About', nav: 'about', colors: site.about, description: `About ${site.name}. ${roles}.`,
  body: `<section class="about enter">
  <h1><span class="emoji" aria-hidden="true">👋</span> I’m <u>${esc(site.name)}</u>, a ${esc(roles.toLowerCase())}.</h1>
  <img src="./assets/img/${site.portrait.file}" width="${site.portrait.size[0]}" height="${site.portrait.size[1]}" alt="${esc(site.portrait.alt)}">
</section>
<section class="skills enter">
  <h2 class="label">Things I’ve made</h2>
  <p class="chips chips--big">${items.map(p => `<a href="./works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg}">${esc(p.title)}</a>`).join(' ')}</p>
</section>`,
});

// Section pages: the films themselves, or all the artwork, on one page.
const filmBlock = slug => {
  const p = site.projects[slug];
  return `<article class="reel__item">
  <div class="reel__screen">${screen(p, '.')}${picture(p.drawings[1], '.', 'reel__drawing')}</div>
  <div class="reel__about enter">
    <h2><a href="./works/${p.slug}.html">${esc(p.title)}</a></h2>
    ${p.text ? `<p>${esc(p.text)}</p>` : ''}
    <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
  </div>
</article>`;
};
// Graphic design: every piece on one page. Pieces of the same project share a card and a page.
const pieces = (p, root) => p.drawings.map((d, i) => `<figure>${picture(d, root, '', site.drawings[d].alt)}${p.captions ? `<figcaption>${esc(p.captions[i])}</figcaption>` : ''}</figure>`).join('');
const designs = g => `<section class="designs enter">${g.items.map(slug => site.projects[slug]).map(p => `<a class="design${p.drawings.length > 1 ? ' design--wide' : ''}" href="./works/${p.slug}.html" style="--row-bg:${p.bg};--row-fg:${p.fg}"><span class="design__art">${p.drawings.map(d => picture(d, '.', '', site.drawings[d].alt)).join('')}</span><strong>${esc(p.title)}</strong><span>${esc(p.text)}</span></a>`).join('')}</section>`;
const own = site.groups.filter(g => !g.file.startsWith('works/'));
for (const g of own) {
  page({
    file: g.file, root: '.', title: g.title, nav: g.id, colors: g, description: `${g.title} by ${site.name}. ${g.text}`,
    body: `<section class="case case--title enter"><div class="case__intro"><h1><span class="emoji" aria-hidden="true">${g.emoji}</span> ${esc(g.title)}</h1><p>${esc(g.text)}</p></div></section>
${g.id === 'design' ? designs(g) : `<section class="reel">${g.items.map(filmBlock).join('\n')}</section>`}`,
  });
}

page({
  file: 'contact.html', root: '.', title: 'Contact', nav: 'contact', colors: site.contact, description: `Contact ${site.name}.`,
  body: `<section class="case enter">
  <div class="case__art">${popups({ drawings: ['juice', 'wizard', 'wolf'] }, '.', 3)}</div>
  <div class="case__intro">
    <h1><span class="emoji" aria-hidden="true">👋</span> Say hey!</h1>
    <p class="hello">${site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : 'Email coming soon'}</p>
  </div>
</section>`,
});

items.forEach((p, i) => {
  const next = items[(i + 1) % items.length];
  const grouped = p.kind === 'art' && p.drawings.length > 1;
  const media = grouped ? `<section class="pieces enter">${pieces(p, '..')}</section>` : p.kind === 'art' ? '' : p.kind === 'drawings'
    ? gallery(p.gallery, '..')
    : p.kind === 'photos'
    ? `<section class="photos enter">${p.photos.map(x => `<figure><img src="../assets/photos/${x.file}" width="${x.size[0]}" height="${x.size[1]}" alt="${esc(x.alt)}"><figcaption>${esc(x.title).replace(/\*(.+?)\*/g, '<em>$1</em>')}${x.note ? ` <span>${esc(x.note)}</span>` : ''}</figcaption></figure>`).join('')}</section>`
    : screen(p, '..');
  page({
    file: `works/${p.slug}.html`, root: '..', title: p.title, nav: p.group, colors: p, description: `${p.title}, by ${site.name}. ${p.text}`,
    body: `<section class="case ${p.kind === 'art' && !grouped ? 'case--art' : p.kind ? 'case--title' : 'case--film'} enter">
  ${grouped || p.kind && p.kind !== 'art' ? '' : `<div class="case__art">${p.kind === 'art' ? picture(p.drawings[0], '..', 'case__piece', site.drawings[p.drawings[0]].alt) : popups(p, '..')}</div>`}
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
console.log(`Built ${items.length + own.length + 3} pages, ${rows.length} rows`);
