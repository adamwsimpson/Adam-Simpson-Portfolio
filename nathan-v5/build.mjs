// Turns site.json into the finished pages. Run: node build.mjs
// The home page has three designs: "wall", "store", and "quiet" (the store with white tapes that color in on hover).
// Pick one with "home" in site.json, or try one with: node build.mjs quiet
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const site = JSON.parse(readFileSync(new URL('site.json', here)));
const logo = readFileSync(new URL('assets/img/logo.svg', here), 'utf8').match(/ d="([^"]+)"/)[1];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const items = [...new Set([...site.groups.flatMap(g => g.parts.flatMap(x => x.items)), ...Object.keys(site.projects)])].map((slug, i) => ({ ...site.projects[slug], number: i + 1, group: site.groups.find(g => g.parts.some(x => x.items.includes(slug)))?.id || '' }));
const find = slug => items.find(p => p.slug === slug);
// Photos and Drawings live on their menu pages; everything else has a page in works/.
const link = (p, root) => `${root}/${p.file || `works/${p.slug}.html`}`;
const look = p => `--row-bg:${p.bg};--row-fg:${p.fg};--row-light:${p.light};--row-pop:${p.pop}`;
const roles = `${site.roles[0]}, ${site.roles.slice(1, -1).map(r => r.toLowerCase()).join(', ')} and ${site.roles.at(-1).toLowerCase()}`;
// Put the address in "email" in site.json and it appears at the bottom of every page and on Contact.

const vars = c => `--bg:${c.bg};--fg:${c.fg};--light:${c.light};--pop:${c.pop}`;
// Roughens the torn top edge of the end card.
const torn = '<filter id="torn" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".017 .024" numOctaves="2" seed="18"/><feDisplacementMap in="SourceGraphic" scale="4.6" xChannelSelector="R" yChannelSelector="G"/></filter>';
const mood = bg => ({ '#0B0B0B': 'night', '#FFFFFF': 'day' })[bg] || '';
const mark = cls => `<svg class="${cls}" viewBox="-10 -10 1235 1100" aria-hidden="true"><use href="#logo"/></svg>`;
// Drawings that pop up. Films get three, scattered at different heights; an artwork gets itself.
// The arrangement goes by row, so a project listed twice looks different the second time.
const picture = (name, root, cls, alt = '') => { const d = site.drawings[name]; return `<img class="${cls}" src="${root}/assets/img/${d.file}" width="${d.size[0]}" height="${d.size[1]}" style="--w:${d.width}px" alt="${esc(alt)}">`; };
const popups = (p, root, n = 1) => `<span class="popups popups--${p.drawings.length > 1 ? 'trio' : 'solo'}-${(n - 1) % 4 + 1}" aria-hidden="true">${p.drawings.map((d, i) => picture(d, root, `popup popup--${p.drawings.length > 1 ? 'lcr'[i] : 'c'}`)).join('')}</span>`;
const row = (p, i, root, n = p.number) => `<a class="row" href="${link(p, root)}" style="${look(p)};--i:${i}">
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
const film = root => items.map((p, i) => `<a class="film__cell" tabindex="-1" href="${link(p, root)}" style="${look(p)}"><span>${p.still ? `<img class="film__still" src="${root}/assets/img/${esc(p.still)}" alt="">` : `<img src="${root}/assets/img/${site.drawings[inColor[i % inColor.length]].file}" style="rotate:${tilts[i % tilts.length]}deg" alt="">`}</span></a>`).join('');
// Every menu button opens a page of its own.
const menu = root => [...site.groups.map(g => [`${root}/${g.file}`, g.title, g.id, g]), [`${root}/about.html`, 'About', 'about', site.about]];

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

// Email and "social" in site.json become the round buttons at the top right and the links at the bottom.
const icons = {
  email: '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M3 5.5h18v13H3zM3 6l9 7 9-7"/>',
  instagram: '<g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17" cy="7" r="1.2" fill="currentColor"/>',
  vimeo: '<path fill="currentColor" d="M23.977 6.417c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.401C4.603 8.817 3.834 7.523 3.01 7.523c-.179 0-.806.378-1.881 1.132L0 7.198a315.06 315.06 0 0 0 3.501-3.128C5.08 2.702 6.266 1.985 7.055 1.911c1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.507.539 2.45 1.131 3.674 1.776 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.868 3.434-5.757 6.762-5.637 2.473.06 3.628 1.664 3.493 4.797z"/>',
};
const reach = [...(site.email ? [{ name: 'Email', url: `mailto:${site.email}`, icon: 'email', bg: '#DFFAEF', fg: '#00704F' }] : []), ...site.social];
const away = x => x.url.startsWith('http') ? ' target="_blank" rel="noopener"' : '';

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
<link rel="stylesheet" href="${root}/assets/css/home.css">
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
    <div class="top__social">
${reach.map(x => `      <span class="magnet"><a class="pill magnet__in" href="${esc(x.url)}"${away(x)} aria-label="${esc(x.name)}" title="${esc(x.name)}" style="--row-bg:${x.bg};--row-fg:${x.fg}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[x.icon]}</svg></a></span>`).join('\n')}
    </div>
  </header>

  <main id="page" tabindex="-1" data-nav="${nav}" data-bg="${colors.bg}" data-fg="${colors.fg}" data-light="${colors.light}" data-pop="${colors.pop}">
${body}
  </main>

  <footer class="foot">
    ${picture("wolf", root, "foot__rider")}
    <p class="foot__lead">Say hey!</p>
${site.email ? `    <p class="foot__row"><a class="foot__mail" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
      <button class="side__copy" type="button" data-copy="${esc(site.email)}">copy<span class="side__tip" role="status"></span></button></p>
` : '    <p class="foot__row foot__soon">Email coming soon</p>\n'}    <ul class="foot__links">
${menu(root).map(([href, text]) => `      <li><a href="${href}">${esc(text)}</a></li>`).join('\n')}
${site.social.map(x => `      <li><a href="${esc(x.url)}"${away(x)}>${esc(x.name)}</a></li>`).join('\n')}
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

/* ---------- home page ---------- */
const shot = (p, root, x = {}) => x.photo ? `${root}/assets/photos/${x.photo}` : p.poster ? `${root}/assets/stills/${p.poster}` : p.frame ? `${root}/assets/photos/${p.frame.file}` : '';
const cast = names => `<span class="cast" aria-hidden="true">${names.map((d, i) => picture(d, '.', `cast__${'lcr'[i]}`)).join('')}</span>`;
const name = `<h1 class="name">${site.name.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</h1>
  <p class="name__roles">${esc(roles.toLowerCase())}</p>`;
const doors = `<nav class="doors" aria-label="Everything">${site.groups.map((g, i) => `<a class="door enter" href="./${g.file}" style="${look(g)}"><i class="star"></i>${cast(g.drawings)}<b>${esc(g.title)}</b></a>`).join('')}</nav>`;

const homes = {
  // Stills, photos and stickers taped up around his name.
  wall: () => `<section class="wall">
  <div class="wall__name enter">${name}</div>
${site.wall.map((x, i) => { const p = find(x.slug), src = shot(p, '.', x), title = x.title || p.title, note = x.note || p.tags[p.kind === 'art' ? 1 : 0];
    return `  <a class="print${src ? x.wide ? ' print--wide' : '' : ' print--sticker'}" href="${link(p, '.')}" style="${look(p)};--x:${x.x}%;--y:${x.y}%;--w:${x.w}%;--r:${x.r}deg;--d:${x.d}px;--i:${i}"><i class="star"></i>${cast(x.cast)}<span class="print__card">${src ? `<span class="print__shot"><img src="${src}" alt="" style="scale:${x.photo ? 1 : x.zoom || p.zoom || 1}"></span>` : picture(p.drawings.at(-1), '.', 'print__piece')}<span class="print__title">${esc(title)}<small>${esc(note)}</small></span></span></a>`; }).join('\n')}
</section>
${doors}`,

  // An old TV and a shelf of tapes. The TV only shows a project while you point at its tape.
  // "shelf" in site.json lists projects, or a whole menu page such as "art" (its "tape" says how it looks on the shelf).
  store: () => { const tapes = site.shelf.map(slug => { const g = site.groups.find(g => g.id === slug && g.tape); return g ? { ...g, ...g.tape } : find(slug); }), pic = p => p.screen ? '' : shot(p, '.', p.kind === 'photos' ? { photo: 'valet.webp' } : {});
    return `<section class="store">
  <div class="tv enter">
    <i class="star"></i>
    ${tapes.map((p, i) => `<span class="tv__cast" data-i="${i}">${cast(p.drawings)}</span>`).join('')}
    <svg class="tv__antenna" viewBox="0 0 200 90" aria-hidden="true"><path d="M96 88L44 12M104 88L160 6"/><circle cx="44" cy="12" r="7"/><circle cx="160" cy="6" r="6"/></svg>
    <a class="tv__set" href="./${site.groups[0].file}" tabindex="-1" aria-hidden="true">
      <span class="tv__screen"><span class="tv__show tv__idle on" data-i="-1"><i></i>${picture('logo', '.', 'tv__logo')}</span>${tapes.map((p, i) => `<span class="tv__show" data-i="${i}" style="${look(p)}">${p.screen ? p.screen.map((d, n) => picture(d, '.', `tv__bit tv__bit--${n + 1}`)).join('') : pic(p) ? `<img src="${pic(p)}" alt="" style="${p.tv === 'fit' ? 'object-fit:contain' : `scale:${p.kind ? 1 : p.tv || p.zoom || 1}`}">` : picture(p.drawings.at(-1), '.', 'tv__piece')}</span>`).join('')}<span class="tv__snow"></span></span>
      <span class="tv__knobs"><i></i><i></i><u></u></span>
      <span class="tv__slot">${tapes.map((p, i) => `<b data-i="${i}">${esc(p.title)}</b>`).join('')}</span>
    </a>
  </div>
  <div class="store__side enter">
    ${name}
    <div class="store__shows"><p class="store__show store__hint on" data-i="-1">Pick a tape</p>${tapes.map((p, i) => `<div class="store__show" data-i="${i}" style="${look(p)}"><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p></div>`).join('')}</div>
  </div>
  <div class="shelf">${tapes.map((p, i) => `<a class="tape" data-i="${i}" href="${link(p, '.')}" style="${look(p)};--i:${i}"><span class="tape__label">${esc(p.title)}</span></a>`).join('')}</div>
</section>
${doors}`; },

  quiet: () => homes.store().replace('class="store"', 'class="store store--quiet"'),
};
page({ file: 'index.html', root: '.', colors: site.colors, description: `${site.name}. ${roles}.`, body: homes[process.argv[2] || site.home]() });

/* ---------- menu pages ---------- */
page({
  file: 'about.html', root: '.', title: 'About', nav: 'about', colors: site.about, description: `About ${site.name}. ${roles}.`,
  body: `<section class="about enter">
  <h1><span class="emoji" aria-hidden="true">👋</span> I’m <u>${esc(site.name)}</u>, a ${esc(roles.toLowerCase())}.</h1>
  <img src="./assets/img/${site.portrait.file}" width="${site.portrait.size[0]}" height="${site.portrait.size[1]}" alt="${esc(site.portrait.alt)}">
</section>
<section class="skills enter">
  <h2 class="label">Things I’ve made</h2>
  <p class="chips chips--big">${items.map(p => `<a href="${link(p, '.')}" style="${look(p)}">${esc(p.title)}</a>`).join(' ')}</p>
</section>`,
});

const filmBlock = slug => { const p = find(slug);
  return `<article class="reel__item">
  <div class="reel__screen">${screen(p, '.')}${picture(p.drawings[1], '.', 'reel__drawing')}</div>
  <div class="reel__about enter">
    <h2><a href="${link(p, '.')}">${esc(p.title)}</a></h2>
    ${p.text ? `<p>${esc(p.text)}</p>` : ''}
    <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
  </div>
</article>`; };
// Graphic design: pieces of the same project share a card and a page.
const pieces = (p, root) => p.drawings.map((d, i) => `<figure>${picture(d, root, '', site.drawings[d].alt)}${p.captions ? `<figcaption>${esc(p.captions[i])}</figcaption>` : ''}</figure>`).join('');
const designs = slugs => `<section class="designs enter">${slugs.map(find).map(p => `<a class="design${p.drawings.length > 1 ? ' design--wide' : ''}" href="${link(p, '.')}" style="${look(p)}"><span class="design__art">${p.drawings.map(d => picture(d, '.', '', site.drawings[d].alt)).join('')}</span><strong>${esc(p.title)}</strong><span>${esc(p.text)}</span></a>`).join('')}</section>`;
const parts = {
  film: x => `<section class="reel${x.small ? ' reel--small' : ''}">${x.items.map(filmBlock).join('\n')}</section>`,
  art: x => x.items[0] === 'drawings' ? gallery(find('drawings').gallery, '.') : designs(x.items),
};
for (const g of site.groups.filter(g => parts[g.id])) page({
  file: g.file, root: '.', title: g.title, nav: g.id, colors: g, description: `${g.title} by ${site.name}. ${g.text}`,
  body: `<section class="case case--title enter"><div class="case__intro"><h1><span class="emoji" aria-hidden="true">${g.emoji}</span> ${esc(g.title)}</h1><p>${esc(g.text)}</p></div></section>
${g.parts.map(x => `<h2 class="label part enter">${esc(x.title)}</h2>\n${parts[g.id](x)}`).join('\n')}`,
});

/* ---------- one page per project ---------- */
items.forEach((p, i) => {
  if (p.slug === 'drawings') return;
  const root = p.file ? '.' : '..', next = items[(i + 1) % items.length];
  const grouped = p.kind === 'art' && p.drawings.length > 1;
  const media = grouped ? `<section class="pieces enter">${pieces(p, root)}</section>` : p.kind === 'art' ? ''
    : p.kind === 'photos'
    ? `<section class="photos enter">${p.photos.map(x => `<figure><img src="${root}/assets/photos/${x.file}" width="${x.size[0]}" height="${x.size[1]}" alt="${esc(x.alt)}"><figcaption>${esc(x.title).replace(/\*(.+?)\*/g, '<em>$1</em>')}${x.note ? ` <span>${esc(x.note)}</span>` : ''}</figcaption></figure>`).join('')}</section>`
    : screen(p, root);
  page({
    file: p.file || `works/${p.slug}.html`, root, title: p.title, nav: p.group, colors: p, description: `${p.title}, by ${site.name}. ${p.text}`,
    body: `<section class="case ${p.kind === 'art' && !grouped ? 'case--art' : p.kind ? 'case--title' : 'case--film'} enter">
  ${grouped || p.kind && p.kind !== 'art' ? '' : `<div class="case__art">${p.kind === 'art' ? picture(p.drawings[0], root, 'case__piece', site.drawings[p.drawings[0]].alt) : popups(p, root)}</div>`}
  <div class="case__intro">
    <h1><span class="emoji" aria-hidden="true">${p.emoji}</span> ${esc(p.title)}</h1>
    ${p.text ? `<p>${esc(p.text)}</p>` : ''}
    <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
  </div>
</section>
${media}
<section class="next enter">
  <h2 class="label">Next up</h2>
  ${row(next, 0, root)}
</section>`,
  });
});
console.log(`Built the ${process.argv[2] || site.home} home page and ${items.length + 3} more pages`);
