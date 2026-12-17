/* ==========================================================
   ZONIC CUSTOM GAMES: add your own games here. No other file
   needs to change.

   HOW TO ADD A GAME
   1. Copy one block below and paste it at the end of the list.
   2. Set `url` to the game's address (must start with https://).
   3. Save. The game appears on the home page, in search and
      in its own Zonic player automatically.

   Only `url` is required. Everything else is optional:
     id     short unique name for the Zonic link (auto-made from the URL)
     title  name shown on cards (auto-made from the URL)
     cat    category chip, e.g. '3d', 'racing', 'open-world'
     desc   one or two sentences shown on the game page
     cover  image address for the card (a colour tile shows if empty)
     by     credit shown in the player ("Game by ...")
     emoji  icon used on the colour tile when there is no cover
     orient 'all' (wide) or 'portrait' (tall phone-style game)
     keys   short controls hint shown on the start screen
     latest true = also listed in the "Latest worlds" row on the home page

   NOTE: a game can only be shown inside Zonic if its own website
   allows embedding. If one stays blank, Zonic shows an "Open original"
   link under the player. Only add games you have permission to show.
   ========================================================== */
window.ZONIC_CUSTOM = [
  {
    id: 'meridian-drive',
    title: 'Meridian: Kitano Drive',
    url: 'https://meridian-drive.basicdough1.chatgpt.site/',
    cat: 'racing', emoji: '🏎️', by: 'MORAX', latest: true,
    cover: 'https://meridian-drive.basicdough1.chatgpt.site/meridian.jpg',
    desc: 'Take a BMW M8 through the streets of Kitano and the Kasumi valley. Hit the nitro, change the weather and pick your own route in a free-roam 3D drive.',
    keys: 'Drive with arrow keys or WASD'
  },
  {
    id: 'gali-gali-market',
    title: 'Gali Gali: Market Rush',
    url: 'https://gali-gali-market.vercel.app/',
    cat: 'racing', emoji: '🛵', by: 'Gali Gali', latest: true,
    desc: 'Weave a scooter through narrow market lanes. Beat the 120 second rush, ride endless laps or play it safe with three lives. Honk to clear the way.',
    keys: '← → steer · ↑ gas · ↓ brake · Space horn'
  },
  {
    id: 'vice-86',
    title: "VICE '86",
    url: 'https://heat.pplx.app/',
    cat: 'open-world', emoji: '🌴', by: 'Perplexity Computer', latest: true,
    desc: "Cruise Paloma Drive in a neon-lit 1986. A free-roam drive built entirely from code.",
    keys: 'Drive with arrow keys or WASD'
  },
  {
    id: 'earth-games',
    title: 'Earth Games: Real World 3D',
    url: 'https://playearth.games/',
    cat: 'open-world', emoji: '🌍', by: 'Earth Games', latest: true,
    cover: 'https://playearth.games/og/default.png?v=d1',
    desc: 'Walk, drive and fly through real towns built 1:1 from map data, together with other players. Free in the browser with no download.',
    keys: 'Mouse to look · WASD to move'
  },
  {
    id: 'crosstown-nyc',
    title: 'Crosstown: Manhattan',
    url: 'https://nyc.somethingbig.ai/',
    cat: 'open-world', emoji: '🗽', by: 'Something Big', latest: true,
    cover: 'https://nyc.somethingbig.ai/og.jpg',
    desc: 'Drive, fly a helicopter and walk a 3D Manhattan around the Flatiron. An early preview, so expect rough edges.',
    keys: 'WASD move · Mouse look · F get in/out · V fly'
  }
  /* ---- add new games above this line, copy this template ----
  ,{
    id: 'my-game', title: 'My Game', url: 'https://example.com/',
    cat: 'arcade', emoji: '🎮', by: 'Creator name', latest: false,
    cover: '', desc: 'What the game is about.', keys: ''
  }
  */
];

/* Turns the list above into Zonic game objects. app.js calls this. */
window.ZonicCustom = (function () {
  'use strict';
  function slug(s) { return String(s).toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48); }
  function nice(host) { var h = host.replace(/^www\./, '').split('.')[0].replace(/-/g, ' '); return h.charAt(0).toUpperCase() + h.slice(1); }
  function build() {
    var out = [], seen = {};
    (window.ZONIC_CUSTOM || []).forEach(function (r) {
      var u;
      try { u = new URL(r.url); } catch (e) { return; }
      if (u.protocol !== 'https:') return;                       /* https only */
      var id = 'zx-' + slug(r.id || u.host + u.pathname);
      if (seen[id]) return; seen[id] = 1;
      out.push({
        title: r.title || nice(u.host), ns: id, cat: r.cat || 'live', orient: r.orient || 'all',
        desc: r.desc || '', img: r.cover || '', embed: u.href, source: 'zonic', by: r.by || u.host,
        emoji: r.emoji || '🎮', keys: r.keys || '', latest: !!r.latest, host: u.host
      });
    });
    return out;
  }
  return { build: build };
})();
