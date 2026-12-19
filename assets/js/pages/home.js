import { mountLayout } from '../layout.js';
import { getList } from '../api.js';
import { SITE } from '../site.js';
import { filmTitle } from '../scenes.js';
import { esc, icons, href, tmdbImg, igdbImg, imgFallbacks } from '../util.js';
import { t, L, locale } from '../i18n.js';

mountLayout('');

const $ = (s) => document.querySelector(s);

$('#links').innerHTML = SITE.links
  .map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ${icons.arrowUpRight}</a>`)
  .join('');

// Açılış resmi ziyaretçinin saatine göre (Zamanın Radyosu'ndaki dilimler). Denemek için ?saat=23
const asked = new URLSearchParams(location.search).get('saat');
const hour = asked === null ? new Date().getHours() : parseInt(asked, 10);
const time = hour >= 22 || hour < 5 ? 'gece' : hour < 8 ? 'safak' : hour < 17 ? 'gunduz' : 'aksam';
const photo = new Image();
photo.onload = () => document.querySelector('.view').style.setProperty('--photo', `url("${photo.src}")`);
// Gündüz için ayrı resim yok; ilk manzara (akşam) gösterilir.
photo.src = href(`/assets/img/yol-${time === 'gunduz' ? 'aksam' : time}.jpg`);
$('.view__lead').textContent = t(`road.hello.${time}`);

// Perdede yüksek puan verdiğim filmler karışık sırayla döner; yorum yazdıysam altyazı olur.
function showScreen(films) {
  if (!films.length) return;
  let i = 0;
  let timer = null;
  const show = (n) => {
    i = (n + films.length) % films.length;
    const f = films[i];
    $('#shot').src = tmdbImg(f.backdrop_path, 'w1280');
    $('#quote').textContent = f.review && f.review.length < 160 ? f.review : filmTitle(f);
    $('#cite').textContent = f.review && f.review.length < 160 ? `${filmTitle(f)}, ${f.year}` : String(f.year || '');
  };
  const stop = () => { clearInterval(timer); timer = null; };
  let manual = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => { if (!manual && !timer) timer = setInterval(() => show(i + 1), 6000); };
  const step = (d) => { manual = true; stop(); show(i + d); };
  $('#prev').onclick = () => step(-1);
  $('#next').onclick = () => step(1);
  const box = $('.cinema');
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') stop(); });
  box.addEventListener('pointerleave', play);
  show(0);
  play();
}

const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

function render(films, games, projects) {
  $('#c-films').textContent = films.length;
  $('#c-games').textContent = games.length;
  $('#c-projects').textContent = projects.length;

  showScreen(shuffle(films.filter((f) => f.rating >= 9 && f.backdrop_path)).slice(0, 30));

  const ranked = [...games].sort((a, b) => (b.favorite - a.favorite) || ((b.rating || 0) - (a.rating || 0))).slice(0, 7);
  $('#posters').innerHTML = ranked.map((g) => `
    <li>${g.cover_url ? `<img loading="lazy" src="${esc(igdbImg(g.cover_url, 'cover_big_2x'))}" alt="">` : '<span class="posters__none" aria-hidden="true">?</span>'}<b>${esc(g.title)}</b></li>`).join('');

  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  $('#bench').innerHTML = [...projects].sort((a, b) => String(b.date).localeCompare(String(a.date))).map((p) => `
    <li><a href="${esc(p.video_url || p.live_url || p.github_url || href('/projeler/'))}">
      <span class="bench__pic">${esc(p.title)}${p.image_url ? `<img data-fallback loading="lazy" src="${esc(p.image_url)}" class="${/icon/.test(p.image_url) ? 'is-icon' : ''}" alt="">` : ''}</span>
      <div><b>${esc(p.title)}</b><p>${esc(L(p, 'summary'))}</p>${p.date ? `<time datetime="${esc(p.date)}">${esc(month.format(new Date(p.date)))}</time>` : ''}</div>
    </a></li>`).join('');
  imgFallbacks(document);
}

const safe = (type) => getList(type, { onUpdate: () => {} }).catch(() => []);
Promise.all([safe('films'), safe('games'), safe('projects')]).then(([f, g, p]) => render(f, g, p));
