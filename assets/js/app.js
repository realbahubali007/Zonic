/* ==========================================================
   ZONIC APP v2: home, infinite library, ranked search, player.
   Settings: config.js. Converters: sources.js. Your own games:
   games-custom.js.
   ========================================================== */
(function () {
  'use strict';
  const C = window.ZONIC_CONFIG, S = window.ZonicSources, CU = window.ZonicCustom;
  const GP = C.gamepix, PG = C.playgama, PER = C.perPage;
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };

  let games = [], gp = [], pg = [], custom = [], byNs = {};
  let nextUrl = null, cat = 'all', query = '', shown = PER, ori = 'all', sort = 'mix';
  let pgDone = !PG.enabled, current = null, savedY = 0, lastList = [], rendered = 0, busy = false, searchT = 0;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const hashIdx = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 5; };
  const add = (g, list) => { if (!g.ns || byNs[g.ns]) return; byNs[g.ns] = g; list.push(g); };

  /* Zonic games first, then both networks mixed so every page shows both */
  function rebuild() {
    games = custom.slice();
    const n = Math.max(gp.length, pg.length);
    for (let i = 0; i < n; i++) { if (gp[i]) games.push(gp[i]); if (pg[i]) games.push(pg[i]); }
  }
  function transition(fn) {
    if (document.startViewTransition && !reduce) document.startViewTransition(fn); else fn();
  }
  const warm = {};
  function preconnect(host) {
    if (!host || warm[host]) return; warm[host] = 1;
    const l = mk('link'); l.rel = 'preconnect'; l.href = 'https://' + host; l.crossOrigin = ''; document.head.appendChild(l);
  }

  /* ---- cards ---- */
  function cover(g, cls) {
    const c = mk('div', cls + ' g' + hashIdx(g.ns));
    if (g.source === 'zonic') { const e = mk('span', 'emo'); e.textContent = g.emoji; e.setAttribute('aria-hidden', 'true'); c.appendChild(e); }
    if (g.img) {
      const im = mk('img'); im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.src = g.img;
      im.referrerPolicy = 'no-referrer'; im.onerror = () => im.remove(); c.appendChild(im);
    }
    return c;
  }
  function card(g) {
    const a = mk('a', 'card'); a.href = '#/play/' + g.ns;
    const c = cover(g, 'cover');
    if (g.source === 'zonic') { const p = mk('span', 'pill sm'); p.textContent = 'Live'; c.appendChild(p); }
    const h = mk('h3'); h.textContent = g.title;
    const s = mk('small'); s.textContent = S.pretty(g.cat);
    a.append(c, h, s);
    return a;
  }
  function world(g) {
    const a = mk('a', 'world g' + hashIdx(g.ns)); a.href = '#/play/' + g.ns;
    if (g.source === 'zonic') { const e = mk('span', 'emo'); e.textContent = g.emoji; e.setAttribute('aria-hidden', 'true'); a.appendChild(e); }
    if (g.img) { const im = mk('img'); im.decoding = 'async'; im.alt = ''; im.src = g.img; im.referrerPolicy = 'no-referrer'; im.onerror = () => im.remove(); a.appendChild(im); }
    const p = mk('span', 'pill'); p.textContent = 'Live now';
    const b = mk('div', 'wbody'), h = mk('h3'), d = mk('p');
    h.textContent = g.title; d.textContent = g.desc;
    b.append(h, d); a.append(p, b);
    a.addEventListener('pointerenter', () => preconnect(g.host), { once: true, passive: true });
    a.addEventListener('touchstart', () => preconnect(g.host), { once: true, passive: true });
    return a;
  }

  /* ---- search + filters ---- */
  const hay = (g) => g._h || (g._h = (g.title + ' ' + g.cat.replace(/-/g, ' ') + ' ' + (g.by || '') + ' ' + (g.desc || '').slice(0, 240)).toLowerCase());
  const noFilters = () => cat === 'all' && ori === 'all' && sort === 'mix' && !query.trim();
  const activeCount = () => (cat !== 'all' ? 1 : 0) + (ori !== 'all' ? 1 : 0) + (sort !== 'mix' ? 1 : 0);

  function filtered() {
    const q = query.trim().toLowerCase(), toks = q.split(/\s+/).filter(Boolean);
    let list = games.filter((g) =>
      (cat === 'all' || g.cat === cat) &&
      (ori === 'all' || (ori === 'portrait' ? g.orient === 'portrait' : g.orient !== 'portrait')) &&
      (!toks.length || toks.every((t) => hay(g).indexOf(t) > -1)));
    if (noFilters()) list = list.filter((g) => !g.latest);       /* latest worlds already have their own row */
    if (sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'za') list.sort((a, b) => b.title.localeCompare(a.title));
    else if (toks.length) {
      const sc = (g) => { const t = g.title.toLowerCase(); return t === q ? 5 : t.indexOf(q) === 0 ? 4 : t.indexOf(q) > -1 ? 3 : g.cat.replace(/-/g, ' ').indexOf(q) > -1 ? 2 : 1; };
      list = list.map((g) => [sc(g), g]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    }
    return list;
  }

  function renderChips() {
    const counts = {}; games.forEach((g) => { counts[g.cat] = (counts[g.cat] || 0) + 1; });
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 16);
    const box = $('chips'), frag = document.createDocumentFragment();
    ['all'].concat(keys).forEach((k) => {
      const b = mk('button', 'chip'); b.type = 'button'; b.dataset.k = k;
      b.textContent = k === 'all' ? 'All games' : S.pretty(k);
      b.setAttribute('aria-pressed', String(k === cat)); frag.appendChild(b);
    });
    box.replaceChildren(frag);
  }
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    cat = b.dataset.k; shown = PER;
    Array.prototype.forEach.call($('chips').children, (x) => x.setAttribute('aria-pressed', String(x === b)));
    renderGrid();
  });

  /* Renders the grid. append=true only adds the next batch (no flicker, no re-layout) */
  function renderGrid(append) {
    const grid = $('grid');
    if (!append) { lastList = filtered(); rendered = 0; grid.textContent = ''; }
    const frag = document.createDocumentFragment(), next = lastList.slice(rendered, shown);
    next.forEach((g) => frag.appendChild(card(g)));
    grid.appendChild(frag); rendered += next.length;
    const q = query.trim(), n = activeCount();
    $('homeView').classList.toggle('searching', !!q);
    $('lh').textContent = q ? 'Results for “' + q + '”' : 'Best games';
    $('status').textContent = lastList.length ? '' : (games.length > custom.length ? 'No games found. Try another word or category.' : 'Loading games…');
    $('more').hidden = !('IntersectionObserver' in window ? false : (lastList.length > rendered || (nextUrl && noFilters())));
    $('fbadge').textContent = n; $('fbadge').hidden = !n; $('clearBtn').hidden = !(n || q);
    $('count').textContent = games.length > custom.length
      ? lastList.length.toLocaleString() + (q ? ' games found' : n ? ' games match' : ' games, best first') : 'Loading games…';
    watch();
  }
  function skeleton() {
    const f = document.createDocumentFragment();
    for (let i = 0; i < 12; i++) { const a = mk('div', 'card skel'); a.appendChild(mk('div', 'cover')); const h = mk('h3'); h.innerHTML = '&nbsp;'; a.appendChild(h); f.appendChild(a); }
    $('grid').appendChild(f);
  }

  /* Home rail and hero counter (display only) */
  function renderExtras() {
    const r = $('rail'); r.textContent = '';
    const f = document.createDocumentFragment();
    custom.filter((g) => g.latest).forEach((g) => f.appendChild(world(g)));
    r.appendChild(f); $('worlds').hidden = !r.children.length;
    if (games.length > custom.length) $('statGames').textContent = games.length.toLocaleString() + '+';
  }
  function refresh() { rebuild(); renderChips(); renderGrid(); }

  /* ---- infinite scroll: next batch loads before you reach the end ---- */
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => { if (es[0].isIntersecting) more(); }, { rootMargin: '900px 0px' });
  }
  function watch() { if (io) { io.unobserve($('sentinel')); io.observe($('sentinel')); } }
  function more() {
    if (busy || !$('playView').hidden) return;
    if (rendered < lastList.length) { shown += PER; renderGrid(true); }
    else if (nextUrl && noFilters()) { shown += PER; loadGamepixFeed(nextUrl); }
  }

  const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });

  /* ---- GamePix: built-in list first, then the live feed ---- */
  function loadGamepixFeed(url) {
    busy = true; $('more').disabled = true;
    return getJson(url).then((j) => {
      (j.items || []).forEach((it) => add(S.fromGpFeed(it), gp));
      nextUrl = j.next_url || null;
    }).catch(() => {}).then(() => { busy = false; $('more').disabled = false; refresh(); route(); });
  }
  function loadGamepix() {
    return getJson(GP.fallbackFile).then((rows) => rows.forEach((r) => add(S.fromGpRow(r), gp)))
      .catch(() => {}).then(() => { refresh(); return loadGamepixFeed(S.gpFeedStart()); });
  }
  /* ---- Playgama: local data file (parsed off the critical path) ---- */
  function loadPlaygama() {
    return getJson(PG.dataFile).then((rows) => rows.forEach((r) => add(S.fromPgRow(r), pg)))
      .catch(() => {}).then(() => { pgDone = true; refresh(); renderExtras(); route(); });
  }

  /* ---- Player ---- */
  const SANDBOX = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-orientation-lock allow-presentation allow-downloads'; /* no top-navigation: games can never redirect Zonic */
  const ALLOW_ZX = 'fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write; web-share';
  const ALLOW_PG = 'fullscreen; accelerometer; camera; clipboard-read; clipboard-write; screen-wake-lock; speaker-selection; web-share; geolocation; gyroscope; microphone; xr-spatial-tracking; autoplay; encrypted-media; picture-in-picture; payment; publickey-credentials-get; publickey-credentials-create; storage-access; attribution-reporting; browsing-topics';

  function mountFrame(g, st) {
    const f = mk('iframe'); f.title = g.title; f.setAttribute('allowfullscreen', '');
    if (g.source === 'zonic') { f.allow = ALLOW_ZX; f.setAttribute('sandbox', SANDBOX); f.referrerPolicy = 'strict-origin-when-cross-origin'; }
    else f.allow = g.source === 'playgama' ? ALLOW_PG : 'fullscreen; autoplay; gamepad; accelerometer; gyroscope';
    const sp = mk('div', 'spin'); sp.textContent = 'Loading ' + g.title + '…'; st.appendChild(sp);
    f.addEventListener('load', () => { sp.remove(); try { f.focus(); } catch (e) {} }, { once: true });
    f.src = g.embed; st.appendChild(f);
  }

  function showPlay(ns) {
    const g0 = byNs[ns];
    const g = g0 || { title: S.pretty(ns.replace(/^(pg|zx)-/, '')), ns: ns, cat: 'games', orient: 'all', desc: '', embed: (/^(pg|zx)-/.test(ns) ? '' : (GP.enabled ? S.gpEmbed(ns) : '')), source: 'gamepix' };
    if ($('homeView').hidden === false) savedY = window.scrollY;
    $('homeView').hidden = true; $('playView').hidden = false;
    current = ns; document.title = g.title + ' | ' + C.siteName;
    $('pTitle').textContent = g.title; $('pCat').textContent = S.pretty(g.cat);
    $('pLive').hidden = g.source !== 'zonic';
    $('pDesc').textContent = g.desc || '';
    const st = $('stage'); st.textContent = '';
    st.className = 'stage' + (g.orient === 'portrait' ? ' portrait' : '');
    const hint = $('pHint'); hint.hidden = true;
    const ok = g.source === 'zonic' ? /^https:\/\//.test(g.embed || '') : S.allowedEmbed(g.embed);
    if (!ok) { const p = mk('p', 'status'); p.textContent = 'This game is not available.'; st.appendChild(p); }
    else if (g.source === 'zonic') {
      /* start screen: the click is also the keyboard/audio permission the game needs */
      const L = mk('div', 'launch'); preconnect(g.host);
      if (g.img) { const im = mk('img'); im.alt = ''; im.src = g.img; im.referrerPolicy = 'no-referrer'; im.onerror = () => im.remove(); L.appendChild(im); }
      const b = mk('div', 'lbox'), pl = mk('span', 'pill sm'), h = mk('h2'), p = mk('p'), btn = mk('button', 'btn primary');
      pl.style.position = 'static'; pl.textContent = 'Zonic Live'; h.textContent = g.title;
      p.textContent = g.keys || 'Tap play to start. Works best in fullscreen.';
      btn.type = 'button'; btn.textContent = 'Play now';
      btn.addEventListener('click', () => { L.remove(); mountFrame(g, st); });
      b.append(pl, h, p, btn); L.appendChild(b); st.appendChild(L);
      hint.textContent = ''; hint.append('Game by ' + g.by + '. Blank screen? ');
      const a = mk('a'); a.href = g.embed; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Open the original';
      hint.append(a, ' in a new tab.'); hint.hidden = false;
      setTimeout(() => btn.focus({ preventScroll: true }), 60);
    } else mountFrame(g, st);

    let rel = games.filter((x) => x.ns !== ns && (g.source === 'zonic' ? x.source === 'zonic' : x.cat === g.cat));
    if (rel.length < 8) rel = rel.concat(games.filter((x) => x.ns !== ns && rel.indexOf(x) < 0));
    const f = document.createDocumentFragment(); rel.slice(0, 8).forEach((x) => f.appendChild(card(x)));
    $('related').replaceChildren(f);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function showHome() {
    $('playView').hidden = true; $('homeView').hidden = false;
    $('stage').textContent = ''; current = null;
    document.title = C.siteName + ': Free Online Games';
    window.scrollTo({ top: savedY, behavior: 'instant' });
  }
  function route() {
    const m = /^#\/play\/([a-z0-9._-]+)$/i.exec(location.hash);
    if (m && /^pg-/.test(m[1]) && !pgDone) return;
    if (m && current === m[1] && !$('playView').hidden) return;
    if (!m && $('playView').hidden) return;
    transition(() => { m ? showPlay(m[1]) : showHome(); });
  }
  function toHome() { history.pushState(null, '', location.pathname + location.search); route(); }
  function reset() { query = ''; $('q').value = ''; cat = 'all'; ori = 'all'; sort = 'mix'; shown = PER; savedY = 0; syncPanel(); renderChips(); renderGrid(); }

  $('home').addEventListener('click', (e) => { e.preventDefault(); const was = !$('playView').hidden; reset(); if (was) toHome(); else window.scrollTo({ top: 0 }); });
  $('back').addEventListener('click', (e) => { e.preventDefault(); toHome(); });
  $('q').addEventListener('input', function () {
    clearTimeout(searchT);
    searchT = setTimeout(() => {
      query = this.value; shown = PER;
      if (!$('playView').hidden) { savedY = 0; toHome(); }
      renderGrid();
      if (query.trim() && window.scrollY > 260) window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
    }, 110);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); $('q').focus(); }
  });
  $('more').addEventListener('click', more);
  $('fs').addEventListener('click', () => {
    const s = $('stage'); try { (s.requestFullscreen || s.webkitRequestFullscreen).call(s); } catch (e) {}
  });
  window.addEventListener('hashchange', route);

  function syncPanel() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), (b) => b.setAttribute('aria-pressed', String(ori === b.dataset.value)));
    $('sort').value = sort;
  }
  $('filterBtn').addEventListener('click', function () { const p = $('fpanel'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', String(!p.hidden)); });
  $('fpanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    ori = b.dataset.value; shown = PER; syncPanel(); renderGrid();
  });
  $('sort').addEventListener('change', function () { sort = this.value; shown = PER; renderGrid(); });
  $('clearBtn').addEventListener('click', () => { cat = 'all'; ori = 'all'; sort = 'mix'; query = ''; $('q').value = ''; shown = PER; syncPanel(); renderChips(); renderGrid(); });
  function randomGame(e) {
    if (e) e.preventDefault(); if (!games.length) return;
    location.hash = '#/play/' + games[Math.floor(Math.random() * games.length)].ns;
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-random]'), (el) => el.addEventListener('click', randomGame));
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), (el) => el.addEventListener('click', function (e) {
    e.preventDefault();
    const id = this.dataset.go, wasPlay = !$('playView').hidden;
    if (wasPlay) { savedY = 0; toHome(); }
    if (query) { query = ''; $('q').value = ''; shown = PER; renderGrid(); }
    setTimeout(() => { const t = $(id); if (t) t.scrollIntoView({ behavior: reduce || wasPlay ? 'auto' : 'smooth', block: 'start' }); }, wasPlay ? 60 : 0);
  }));

  /* ---- start: custom games show instantly, networks stream in ---- */
  custom = CU.build(); custom.forEach((g) => { byNs[g.ns] = g; });
  syncPanel(); rebuild(); renderExtras(); renderChips(); skeleton();
  route();
  if (GP.enabled) loadGamepix();
  if (PG.enabled) loadPlaygama();
  if (!GP.enabled && !PG.enabled && !custom.length) $('status').textContent = 'No game sources are turned on. Open assets/js/config.js.';
})();
