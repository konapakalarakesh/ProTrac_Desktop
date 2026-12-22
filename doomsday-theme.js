/* ============================================================================
   doomsday-theme.js  ·  AVENGERS: DOOMSDAY theme add-on   (one self-contained file)

   INSTALL : index.html → replace  <script src="spider-web.js"></script>
                          with     <script src="doomsday-theme.js"></script>
             (keep it ABOVE jailer-theme.js)

   YOUR FILES (all optional, put them next to index.html - same names, same letter case)
     doomsday-theme.mp3   theme music
     doomsday-logo.png    the film logo, transparent PNG  -> replaces the text title in the intro
     doomsday-hero.png    a cut-out picture (e.g. Doom)   -> sits softly behind the dashboard

   REMOVE  : delete this file + its script line. Nothing else depends on it.

   toggleWebVis / toggleWebSnd + the 'spiderWebOn' key keep the names spider-web.js used,
   so jailer-theme.js's "one theme at a time" switch works without any edit.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------- CONFIG ---------- */
  const AUDIO_SRC  = 'doomsday-theme.mp3';
  const LOGO_SRC   = 'doomsday-logo.png';
  const HERO_SRC   = 'doomsday-hero.png';
  const MAX_VOLUME = 0.4;
  const K_ON  = 'spiderWebOn';            // shared with jailer-theme.js (do not rename)
  const K_SND = 'doomsday_music_on';

  const $ = id => document.getElementById(id);
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = localStorage.getItem(K_ON) !== '0';            // default ON, like Spider was
  let musicOn = localStorage.getItem(K_SND) !== '0';

  let logoOK = false;                                     // is your logo file there?
  const logoProbe = new Image(); logoProbe.onload = () => { logoOK = true; }; logoProbe.src = LOGO_SRC;

  /* ---------- 1. STYLES (all scoped to body.doomsday) ---------- */
  const css = `
  /* LIGHT mode: mint-white + emerald        DARK mode: black + Doom green */
  body.doomsday{--amz:#0E9F6E;--bg:#F2F8F5;--card:rgba(255,255,255,.72);--text:#0A1A13;--border:rgba(14,159,110,.25);
    --slate:#557366;--dot:rgba(14,159,110,.28);--dm-amber:#E39A0B;--dm-on:#fff}
  body.doomsday.dark-mode{--amz:#2EE59D;--bg:#040807;--card:rgba(9,17,14,.72);--text:#E4F3EC;--border:rgba(46,229,157,.2);
    --slate:#86A196;--dot:rgba(46,229,157,.12);--dm-on:#02130c}

  body.doomsday::before{background:radial-gradient(circle at 15% 12%,rgba(46,229,157,.14),transparent 42%),
                                   radial-gradient(circle at 88% 90%,rgba(20,120,90,.12),transparent 42%)}
  body.doomsday header{background:linear-gradient(90deg,#050a08,#0c1a14 50%,#050a08);border-bottom:2px solid var(--amz)}
  body.doomsday header::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px;pointer-events:none;
    background:linear-gradient(90deg,transparent,#c9ffe9,transparent) no-repeat;background-size:28% 100%;animation:dm-shine 5s linear infinite}
  @keyframes dm-shine{from{background-position:-40% 0}to{background-position:140% 0}}

  /* small accents only */
  body.doomsday .tab.active{background:linear-gradient(135deg,#2EE59D,#9AF7CF)!important;color:#02130c!important}
  body.doomsday .chip.a-active{background:var(--amz);border-color:var(--amz);color:var(--dm-on)}
  body.doomsday .chip.v-active{background:var(--dm-amber);border-color:var(--dm-amber);color:#1a1000}
  body.doomsday .card,body.doomsday .magic-score{transition:border-color .3s}
  body.doomsday .card:hover{border-color:var(--amz)}
  body.doomsday.dark-mode .prod-val{text-shadow:0 0 28px rgba(46,229,157,.35)}
  body.doomsday .prod-val[style*="255, 153, 0"]{color:var(--amz)!important}            /* app's 100% orange → accent */
  body.doomsday .magic-score[style*="255, 153, 0"]{border-color:var(--amz)!important}
  body.doomsday [style*="#FF9900"]{color:var(--amz)!important}                         /* AUDITS / VERIFICATIONS labels */
  body.doomsday #week-picker-btn:not(.viewing-history){background:linear-gradient(135deg,var(--amz),#13805A);color:var(--dm-on)}

  /* score card: one thin light slowly circling the border */
  @property --dm-a{syntax:'<angle>';inherits:false;initial-value:0deg}
  @keyframes dm-orbit{to{--dm-a:360deg}}
  body.doomsday .magic-score{position:relative}
  body.doomsday .magic-score::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:2px;pointer-events:none;
    background:conic-gradient(from var(--dm-a),transparent 0 62%,var(--amz) 90%,transparent);
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;
    animation:dm-orbit 7s linear infinite}

  /* background (always behind the UI): green smoke · your picture · the stained-glass ring */
  #dm-fx{position:fixed;inset:0;z-index:-1;pointer-events:none;display:none;overflow:hidden}
  body.doomsday #dm-fx{display:block}
  .dm-smoke{position:absolute;left:-10%;right:-10%;bottom:-22vh;height:60vh;filter:blur(34px);opacity:.9;animation:dm-smoke 16s ease-in-out infinite alternate;
    background:radial-gradient(ellipse at 28% 100%,rgba(46,229,157,.2),transparent 60%),radial-gradient(ellipse at 76% 100%,rgba(46,229,157,.13),transparent 60%)}
  body.doomsday:not(.dark-mode) .dm-smoke{opacity:.45}
  @keyframes dm-smoke{to{transform:translateX(5vw) scaleY(1.15)}}

  #dm-hero{position:absolute;left:2vw;bottom:0;height:min(78vh,820px)}
  #dm-hero img{height:100%;width:auto;display:block;opacity:.4;filter:drop-shadow(0 0 40px rgba(46,229,157,.25));
    -webkit-mask-image:linear-gradient(to top,#000 62%,transparent);mask-image:linear-gradient(to top,#000 62%,transparent)}
  body.doomsday:not(.dark-mode) #dm-hero img{opacity:.3}
  #dm-hero img.gone{display:none}
  @media (max-width:900px){#dm-hero{left:50%;transform:translateX(-50%);height:55vh}}

  #dm-crest{position:absolute;right:-8vmin;bottom:-8vmin;width:min(62vmin,560px);aspect-ratio:1;opacity:.7}
  body.doomsday:not(.dark-mode) #dm-crest{opacity:.9}
  #dm-crest svg{width:100%;height:100%;overflow:visible}
  /* ten stained-glass panes = ten heroes. Productivity lights them, 10% each */
  .dm-seg{fill:color-mix(in srgb,var(--amz) 7%,transparent);stroke:var(--amz);stroke-width:1.2;stroke-opacity:.35;stroke-linejoin:round;
    transition:fill .8s,stroke-opacity .8s,filter .8s}
  .dm-seg.lit{fill:url(#dmGlass);stroke-opacity:1;filter:drop-shadow(0 0 8px var(--amz))}
  .dm-facet{fill:none;stroke:var(--amz);stroke-width:.8;opacity:.3}
  .dm-thin{fill:none;stroke:var(--amz);stroke-width:1.2;opacity:.35}
  .dm-rn path,.dm-irn path{fill:none;stroke:var(--amz);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  .dm-rn{opacity:.5;animation:dm-spin 120s linear infinite}
  #dm-crest.full svg{animation:dm-breathe 3.2s ease-in-out infinite}
  @keyframes dm-spin{to{transform:rotate(360deg)}}
  @keyframes dm-breathe{50%{transform:scale(1.035)}}

  /* ============ INTRO ============ */
  #dm-intro{--dm-noise:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 -5.0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
    --dm-noise2:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 9 -5.6'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
    position:fixed;inset:0;z-index:60000;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;opacity:1;transition:opacity .7s}
  #dm-intro.out{opacity:0;pointer-events:none}
  #dm-intro .stage{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:dm-shake .5s 2.8s linear}
  @keyframes dm-shake{0%,100%{translate:0 0}20%{translate:-5px 3px}40%{translate:4px -4px}60%{translate:-3px -2px}80%{translate:3px 3px}}

  /* 1 · green smoke + two eyes opening in the dark */
  .dm-ismoke{position:absolute;inset:-10%;opacity:0;filter:blur(40px);animation:dm-fade .9s .3s forwards,dm-smoke 12s ease-in-out infinite alternate;
    background:radial-gradient(ellipse at 50% 85%,rgba(46,229,157,.35),transparent 60%),radial-gradient(ellipse at 20% 100%,rgba(46,229,157,.2),transparent 55%),radial-gradient(ellipse at 85% 100%,rgba(46,229,157,.18),transparent 55%)}
  .dm-eyes{position:absolute;top:38%;display:flex;gap:7vmin}
  .dm-eyes i{display:block;width:6.5vmin;height:.7vmin;border-radius:50%;background:#7dffc8;box-shadow:0 0 22px 6px #2EE59D,0 0 60px 14px rgba(46,229,157,.5);
    opacity:0;transform:scaleX(0) rotate(var(--r));animation:dm-eye 1.5s .1s ease both}
  .dm-eyes i:first-child{--r:7deg}.dm-eyes i:last-child{--r:-7deg}
  @keyframes dm-eye{0%{opacity:0;transform:scaleX(0) rotate(var(--r))}30%{opacity:1;transform:scaleX(1) rotate(var(--r))}80%{opacity:1}100%{opacity:0;transform:scaleX(1.2) rotate(var(--r))}}

  /* 2 · ten colours fly in as glass panes, lock together, turn Doom-green */
  #dm-intro svg{position:absolute;width:min(80vmin,580px);height:min(80vmin,580px);overflow:visible;animation:dm-pop .6s 2.8s ease-out}
  @keyframes dm-pop{50%{transform:scale(1.07)}}
  .dm-iseg{fill:var(--c);stroke:rgba(255,255,255,.55);stroke-width:1.2;stroke-linejoin:round;opacity:0;
    animation:dm-in .9s var(--d) cubic-bezier(.2,.9,.2,1) both,dm-tint .8s 2.8s ease forwards}
  @keyframes dm-in{0%{opacity:0;transform:translate(var(--tx),var(--ty)) rotate(35deg) scale(.6)}60%{opacity:.95}100%{opacity:.95;transform:none}}
  @keyframes dm-tint{to{fill:#1fbf84;stroke:#b8ffe3;filter:drop-shadow(0 0 10px #2EE59D)}}
  .dm-iring{fill:none;stroke:#2EE59D;stroke-width:1.4;opacity:.7;stroke-dasharray:1206;stroke-dashoffset:1206;animation:dm-draw 1.2s 2.4s ease forwards}
  .dm-irn{opacity:0;animation:dm-fade .8s 2.9s forwards,dm-spin 60s linear infinite}
  @keyframes dm-draw{to{stroke-dashoffset:0}}
  @keyframes dm-fade{to{opacity:.55}}

  .dm-flash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle,#d8fff0,rgba(46,229,157,.45) 30%,transparent 65%);animation:dm-flash .9s 2.8s ease-out both}
  @keyframes dm-flash{0%{opacity:0}12%{opacity:.75}100%{opacity:0}}
  .dm-wave{position:absolute;width:30vmin;aspect-ratio:1;border-radius:50%;border:2px solid #2EE59D;opacity:0;box-shadow:0 0 24px #2EE59D;animation:dm-wave 1.4s 2.8s ease-out forwards}
  @keyframes dm-wave{from{opacity:.9;transform:scale(.2)}to{opacity:0;transform:scale(5)}}

  /* 3 · title: scuffed battle metal + green glow  (or YOUR logo image if the file exists) */
  .dm-title{position:relative;text-align:center;font-family:Montserrat,sans-serif;font-weight:900}
  .dm-av{display:flex;justify-content:center;gap:.6em;font-size:clamp(11px,2.5vmin,22px);letter-spacing:.35em;margin-bottom:1.2em;padding-left:.35em}
  .dm-av span{opacity:0;transform:translateY(22px);animation:dm-letter .7s calc(3.1s + var(--i) * .06s) cubic-bezier(.2,.9,.2,1) both;
    background:var(--dm-noise),linear-gradient(180deg,#f4f8f6,#8fa39b 55%,#dbe6e1);-webkit-background-clip:text;background-clip:text;color:transparent}
  @keyframes dm-letter{to{opacity:1;transform:none}}
  .dm-doom{font-size:clamp(26px,7vmin,76px);letter-spacing:.12em;padding-left:.12em;opacity:0;
    background:var(--dm-noise2),linear-gradient(180deg,#fff,#7dffc8 55%,#1fbf84);-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 0 22px rgba(46,229,157,.55));animation:dm-slam .9s 3.9s cubic-bezier(.2,.9,.2,1) both}
  @keyframes dm-slam{from{opacity:0;transform:scale(1.4);filter:blur(10px) drop-shadow(0 0 22px rgba(46,229,157,.55));letter-spacing:.5em}to{opacity:1;transform:none}}
  .dm-logo{display:block;margin:0 auto;max-width:min(44vmin,380px);max-height:30vmin;opacity:0;filter:drop-shadow(0 0 26px rgba(46,229,157,.6));
    animation:dm-logo 1.1s 3.2s cubic-bezier(.2,.9,.2,1) both}
  @keyframes dm-logo{from{opacity:0;transform:scale(1.25);filter:blur(10px)}to{opacity:1;transform:none}}
  .dm-sub{margin-top:14px;font:600 clamp(9px,1.6vmin,12px) "Plus Jakarta Sans",sans-serif;letter-spacing:.5em;padding-left:.5em;color:#8fd6b9;opacity:0;animation:dm-fade2 1s 4.8s forwards}
  .dm-credit{position:absolute;left:0;right:0;bottom:9vh;text-align:center;font:500 12px Montserrat,"Plus Jakarta Sans",sans-serif;font-style:normal;
    letter-spacing:.4em;text-transform:uppercase;color:#7fd8b3;opacity:0;animation:dm-fade2 1.2s 5.2s forwards}
  .dm-credit::before{content:"";display:block;width:46px;height:1px;margin:0 auto 14px;background:#7fd8b3;opacity:.7}
  @keyframes dm-fade2{to{opacity:1}}

  @media (prefers-reduced-motion:reduce){body.doomsday header::after,body.doomsday .magic-score::before,.dm-rn,.dm-smoke,#dm-crest.full svg{animation:none}}

  /* header menu bits */
  #dm-panel.show{display:block!important}#dm-icon-btn:hover{transform:scale(1.12)}
  body.doomsday #dm-icon-btn{box-shadow:0 0 0 2px rgba(46,229,157,.45)}`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  /* ---------- 2. THE STAINED-GLASS RING (10 panes) + RUNES ---------- */
  const SLOT = 36, GAP = 5, R1 = 126, R2 = 168;
  const pt = (deg, r) => `${(r * Math.cos(deg * Math.PI / 180)).toFixed(1)} ${(r * Math.sin(deg * Math.PI / 180)).toFixed(1)}`;
  function pane(i) {                                        // annular sector i, from 12 o'clock, clockwise
    const a0 = -90 + i * SLOT + GAP / 2, a1 = -90 + (i + 1) * SLOT - GAP / 2;
    return `M${pt(a0, R2)}A${R2} ${R2} 0 0 1 ${pt(a1, R2)}L${pt(a1, R1)}A${R1} ${R1} 0 0 0 ${pt(a0, R1)}Z`;
  }
  const facet = i => `M${pt(-90 + i * SLOT + GAP / 2, R2)}L${pt(-90 + (i + 1) * SLOT - GAP / 2, R1)}`;   // one diagonal "lead line" per pane
  function runes(cls, n, r) {                               // procedural angular runes, no font needed
    const shapes = ['M0 -5L4 -1', 'M0 -5L4 -1M0 0L4 4', 'M-4 -3L4 3', 'M0 -5L-4 -1M0 1L4 5', 'M-3 3L0 -1L3 3'];
    let d = '';
    for (let k = 0; k < n; k++) d += `<path transform="rotate(${k * 360 / n}) translate(0 ${-r})" d="M0 -5L0 5${shapes[(k * 7 + 3) % 5]}"/>`;
    return `<g class="${cls}">${d}</g>`;
  }
  const crestSVG = () => '<svg viewBox="-200 -200 400 400"><defs><linearGradient id="dmGlass" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#2EE59D" stop-opacity=".85"/><stop offset=".5" stop-color="#2EE59D" stop-opacity=".35"/><stop offset="1" stop-color="#0b6b48" stop-opacity=".8"/></linearGradient></defs>' +
    '<circle class="dm-thin" r="192"/>' + runes('dm-rn', 36, 180) +
    Array.from({ length: 10 }, (_, i) => `<path class="dm-seg" style="transition-delay:${i * 70}ms" d="${pane(i)}"/><path class="dm-facet" d="${facet(i)}"/>`).join('') + '</svg>';

  const fx = document.createElement('div');
  fx.id = 'dm-fx';
  fx.innerHTML = '<div class="dm-smoke"></div><div id="dm-hero"><img alt="" src="' + HERO_SRC + '"></div><div id="dm-crest"></div>';
  body.appendChild(fx);
  const crest = $('dm-crest');
  fx.querySelector('#dm-hero img').addEventListener('error', function () { this.classList.add('gone'); });   // no picture → nothing shows

  let lit = -1, poll = 0;
  const readProd = () => {
    const wk = $('summary-ui') && !$('summary-ui').classList.contains('hidden');
    return parseInt(($(wk ? 'week-prod-out' : 'prod-out') || {}).textContent) || 0;
  };
  function syncCrest() {
    const n = Math.floor(Math.min(readProd(), 100) / 10);
    if (n === lit) return; lit = n;
    crest.querySelectorAll('.dm-seg').forEach((s, i) => s.classList.toggle('lit', i < n));
    crest.classList.toggle('full', n >= 10);
  }

  /* ---------- 3. MUSIC (fade in/out, retries on first click) ---------- */
  const audio = new Audio(AUDIO_SRC);
  audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
  let fadeId = 0;
  function fadeTo(target, done) {
    clearInterval(fadeId);
    fadeId = setInterval(() => {
      const v = audio.volume;
      audio.volume = Math.max(0, Math.min(1, v + (target > v ? .03 : -.03)));
      if (Math.abs(audio.volume - target) < .03) { audio.volume = target; clearInterval(fadeId); done && done(); }
    }, 60);
  }
  const shouldPlay = () => body.classList.contains('doomsday') && musicOn && !document.hidden;
  function syncMusic() {
    if (shouldPlay()) {
      if (audio.paused) { audio.volume = 0; const p = audio.play(); p && p.then(() => fadeTo(MAX_VOLUME)).catch(() => {}); }
      else if (audio.volume < MAX_VOLUME) fadeTo(MAX_VOLUME);
    } else if (!audio.paused) fadeTo(0, () => audio.pause());
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(e =>
    document.addEventListener(e, () => { if (shouldPlay() && audio.paused) syncMusic(); }, { passive: true }));
  document.addEventListener('visibilitychange', syncMusic);

  /* ---------- 4. INTRO (only when you switch it on by hand · click to skip) ---------- */
  const HUES = ['#E5384A', '#3B82F6', '#F5B301', '#E5E7EB', '#8B5CF6', '#F97316', '#06B6D4', '#EC4899', '#84CC16', '#94A3B8'];
  function playIntro() {
    if (reduce) return;
    const segs = HUES.map((c, i) => {
      const m = (-90 + (i + .5) * SLOT) * Math.PI / 180;
      return `<path class="dm-iseg" d="${pane(i)}" style="--c:${c};--d:${(.8 + i * .12).toFixed(2)}s;--tx:${(Math.cos(m) * 420).toFixed(0)}px;--ty:${(Math.sin(m) * 420).toFixed(0)}px"/>`;
    }).join('');
    const title = logoOK
      ? `<img class="dm-logo" alt="" src="${LOGO_SRC}">`
      : '<div class="dm-av">' + 'AVENGERS'.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') + '</div><div class="dm-doom">DOOMSDAY</div>';
    const el = document.createElement('div');
    el.id = 'dm-intro';
    el.innerHTML = '<div class="dm-ismoke"></div><div class="stage">' +
      '<div class="dm-eyes"><i></i><i></i></div>' +
      `<svg viewBox="-200 -200 400 400"><circle class="dm-iring" r="192"/>${runes('dm-irn', 36, 180)}${segs}</svg>` +
      '<div class="dm-wave"></div>' +
      `<div class="dm-title">${title}<div class="dm-sub">THE HOUR IS NEAR</div></div>` +
      '<em class="dm-credit">A Rakesh Konapakala creation</em></div><div class="dm-flash"></div>';
    body.appendChild(el);
    let closed = false;
    const close = () => { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => el.remove(), 800); };
    setTimeout(close, 7000);
    el.onclick = close;
  }

  /* ---------- 5. ON / OFF ---------- */
  function apply(withIntro) {
    body.classList.add('doomsday');
    crest.innerHTML = crestSVG(); lit = -1;
    syncCrest(); clearInterval(poll); poll = setInterval(() => !document.hidden && syncCrest(), 500);
    syncMusic();
    if (withIntro) playIntro();
    refreshMenu();
  }
  function remove() {
    body.classList.remove('doomsday');
    clearInterval(poll); crest.innerHTML = '';
    if ($('dm-intro')) $('dm-intro').remove();
    syncMusic(); refreshMenu();
  }
  /* global on purpose: the panel, and jailer-theme.js's "one theme at a time" switch, call these by name */
  window.toggleWebVis = function () { on = !on; localStorage.setItem(K_ON, on ? '1' : '0'); on ? apply(true) : remove(); };
  window.toggleWebSnd = function () { musicOn = !musicOn; localStorage.setItem(K_SND, musicOn ? '1' : '0'); syncMusic(); refreshMenu(); };

  /* ---------- 6. HEADER ICON (takes the Spider icon's place) ---------- */
  const MENU =
    '<div id="spider-menu" style="position:relative;display:inline-block;padding-left:10px;border-left:1px solid rgba(255,255,255,0.2);margin-left:10px;">' +
      '<div id="dm-icon-btn" title="Doomsday Theme" style="cursor:pointer;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;background:linear-gradient(135deg,#2EE59D,#0b3d2a);border:1.5px solid rgba(255,255,255,.65);transition:transform .15s ease;">☠️</div>' +
      '<div id="dm-panel" style="display:none;position:absolute;top:34px;right:-10px;background:var(--card,#1a1a2e);border:1px solid rgba(46,229,157,.25);border-radius:10px;padding:10px 14px;z-index:999;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:nowrap;">' +
        '<div id="dm-row-vis" style="cursor:pointer;padding:4px 0;font-size:12px;color:var(--text,#fff);"></div>' +
        '<div id="dm-row-snd" style="cursor:pointer;margin-top:4px;padding-top:8px;border-top:1px solid rgba(127,127,127,.2);font-size:12px;color:var(--text,#fff);"></div>' +
      '</div>' +
    '</div>';
  const anchor = $('truck-menu');
  if (anchor) anchor.insertAdjacentHTML('afterend', MENU);
  else (document.querySelector('header') || body).insertAdjacentHTML('beforeend', MENU);

  $('dm-icon-btn').onclick = () => $('dm-panel').classList.toggle('show');
  $('dm-row-vis').onclick = () => window.toggleWebVis();      // looked up at click time → jailer's wrapper applies
  $('dm-row-snd').onclick = () => window.toggleWebSnd();
  document.addEventListener('click', e => { if (!$('spider-menu').contains(e.target)) $('dm-panel').classList.remove('show'); });

  function refreshMenu() {
    $('dm-row-vis').textContent = on ? '☠️ Doomsday ON' : '⏹️ Doomsday OFF';
    $('dm-row-snd').textContent = musicOn ? '🔊 Music ON' : '🔇 Music OFF';
  }
  refreshMenu();

  /* ---------- 7. RESTORE LAST CHOICE (no intro on refresh) ---------- */
  if (on) apply(false);
})();
