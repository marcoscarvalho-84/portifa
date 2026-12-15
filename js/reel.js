/* ============================================================
   CASE REELS — product.html and craft.html
   ============================================================
   Each case is a band: number, title and a short line on top, then a row of
   up to five pictures in frames of one fixed size that runs sideways, and a
   last frame that opens the full case (projeto.html). The three divisions
   (Product, Craft, Solutions) stay as they are; this only changes how a
   division lays out its cases.

   Pictures come from data/reels.json (picked per case, with each one's
   width/height ratio); a case missing there falls back to the first pictures
   of its own blocks. The frame never changes size: how a picture sits in it
   depends on its shape —
     cover   landscape close to the frame: fills it, drifts a little (parallax)
     frame   square, portrait or very wide: whole picture on a tone, with air
     window  a long page: shown through a window that scrolls down by itself
   ============================================================ */
'use strict';

const PT = window.__lang === 'pt';
const L = PT
  ? { full: 'Ver case completo', drag: 'Arraste', prev: 'Anterior', next: 'Próximo', video: 'Vídeo case', soundOn: 'Ligar o som', soundOff: 'Desligar o som' }
  : { full: 'See full case', drag: 'Drag', prev: 'Previous', next: 'Next', video: 'Video case', soundOn: 'Sound on', soundOff: 'Sound off' };

/* where a solution lives, shown right under its line (projects.json "links") */
const LINK = PT
  ? { download: () => 'Baixar o app', github: () => 'Código no GitHub', open: (t) => `Abrir o ${t}`, waitlist: () => 'Pedir teste', site: () => 'Ver o site' }
  : { download: () => 'Download the app', github: () => 'Code on GitHub', open: (t) => `Open ${t}`, waitlist: () => 'Request a test', site: () => 'See the site' };
function linksHTML(p) {
  const list = (Array.isArray(p.links) ? p.links : [])
    .filter(l => l && LINK[l.kind] && /^https:\/\//.test(l.url || ''));
  if (!list.length) return '';
  return `<p class="reel-links">` + list.map(l =>
    `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(LINK[l.kind](p.title))}`
    + ` <span class="arrow" aria-hidden="true">↗</span></a>`).join('') + `</p>`;
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;

const mounts = [...document.querySelectorAll('[data-reels]')];

/* ---------- which pictures ---------- */
function blocksOf(p) {
  const out = [];
  (p.blocks || []).forEach(b => b && b.type === 'image' && b.src && out.push(b));
  (p.subprojects || []).forEach(s => (s.blocks || []).forEach(b => b && b.type === 'image' && b.src && out.push(b)));
  return out;
}
function picksOf(p, reels) {
  const own = reels && reels.cases && reels.cases[p.id];
  if (Array.isArray(own) && own.length) return own.slice(0, 5);
  return blocksOf(p)
    .map(b => ({ src: b.src, r: b.w && b.h ? b.w / b.h : 1.6, video: b.video, poster: b.poster }))
    .filter(x => x.video || (x.r >= 0.5 && x.r <= 2.6))
    .slice(0, 5);
}
/* ---------- markup ---------- */
function mediaHTML(it) {
  const alt = '';
  /* a picture can say where to hold the crop ("pos", e.g. "50% 48%") */
  const pos = it.pos && /^[\d.]+% [\d.]+%$/.test(it.pos) ? ` style="object-position:${it.pos}"` : '';
  if (it.video) {
    return `<video muted loop playsinline preload="none" data-src="${esc(it.video)}"`
      + `${it.poster ? ` poster="${esc(it.poster)}"` : ''}${pos} aria-hidden="true"></video>`;
  }
  return `<img src="${esc(it.src)}" alt="${alt}" loading="lazy" decoding="async" draggable="false"${pos}>`;
}
function cardHTML(it, i) {
  /* every picture fills its frame, always (his rule, 30/11/2026: "preencher
     fill, sempre"). data/reels.json can still force another fit or say where
     to hold the crop ("pos"). A portrait is held a little above the middle,
     where the people are; a long page fills too and pans from top to bottom
     while it is in view, so the whole page still passes through the frame. */
  const r = it.r || 1.6;
  const fit = ['cover', 'frame', 'window'].includes(it.fit) ? it.fit : 'cover';
  if (fit === 'cover') {
    if (!it.pos && r < 0.6) {
      const secs = Math.min(18, Math.max(6, 2.2 / r)).toFixed(1);
      return `<figure class="rc rc-cover rc-pan" style="--i:${i};--pan:${secs}s"><span class="rc-in">${mediaHTML(it)}</span></figure>`;
    }
    if (!it.pos && r < 1.2) it = Object.assign({}, it, { pos: '50% 38%' });
  }
  /* a long page scrolls through its window at a pace set by its length */
  const pan = fit === 'window' ? ` style="--i:${i};--pan:${Math.min(16, Math.max(5, 1.6 / (it.r || .3))).toFixed(1)}s"` : ` style="--i:${i}"`;
  const inner = fit === 'window'
    ? `<span class="rc-win">${mediaHTML(it)}</span>`
    : `<span class="rc-in">${mediaHTML(it)}</span>`;
  return `<figure class="rc rc-${fit}"${pan}>${inner}</figure>`;
}
/* the case's video case, when it has one on YouTube, opens the row: the
   YouTube still first, then the film muted and looping once it is in view */
function ytId(v) {
  const s = String((v && (v.youtube || v.url)) || '').trim();
  const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(s) ? s : '');
}
function filmHTML(id, i) {
  return `<figure class="rc rc-film" style="--i:${i}" data-yt="${esc(id)}">`
    + `<img class="film-still" src="https://i.ytimg.com/vi/${esc(id)}/maxresdefault.jpg" alt="" decoding="async" draggable="false">`
    + `<button type="button" class="film-sound" aria-pressed="false">${esc(L.soundOn)}</button>`
    + `<span class="film-k">${esc(L.video)}</span></figure>`;
}
function reelHTML(p, n, reels) {
  const yt = ytId(p.videoCase);
  /* with a film first, the row still shows five frames in all */
  const picks = picksOf(p, reels).slice(0, yt ? 4 : 5);
  const href = `projeto.html?id=${encodeURIComponent(p.id)}`;
  const total = picks.length + (yt ? 1 : 0) + 1;
  const cards = (yt ? filmHTML(yt, 0) : '') + picks.map((it, i) => cardHTML(it, i + (yt ? 1 : 0))).join('');
  /* the way into the full case: just the words and the arrow, on the page */
  const cta = `<a class="rc rc-cta" href="${href}" data-transition style="--i:${total - 1}">`
    + `<span class="cta-t">${esc(L.full)}</span>`
    + `<span class="cta-ar" aria-hidden="true">↗</span></a>`;
  return `<article class="reel" id="case-${esc(p.id)}" data-total="${total}">`
    + `<header class="reel-head pad"><div class="max reel-grid">`
    + `<span class="reel-no rv">${pad2(n)}</span>`
    + `<h2 class="reel-title rv-line"><span><a href="${href}" data-transition>${esc(p.title)}</a></span></h2>`
    + `<div class="reel-copy rv">`
    + (p.summary ? `<p class="reel-sum">${esc(p.summary)}</p>` : '')
    + (p.meta ? `<p class="reel-meta">${esc(p.meta)}</p>` : '')
    + linksHTML(p)
    + `</div></div></header>`
    + `<div class="reel-track" tabindex="0" role="region" aria-label="${esc(p.title)}">`
    + cards + cta + `</div>`
    + `<div class="reel-foot pad"><div class="max reel-foot-in">`
    + `<span class="reel-count" aria-live="polite"><b>01</b> / ${pad2(total)}</span>`
    + `<span class="reel-bar" aria-hidden="true"><i></i></span>`
    + `<span class="reel-nav"><button type="button" class="reel-btn reel-prev" aria-label="${esc(L.prev)}">←</button>`
    + `<button type="button" class="reel-btn reel-next" aria-label="${esc(L.next)}">→</button></span>`
    + `</div></div></article>`;
}

/* ---------- behaviour ---------- */
function startOf(track) {
  return parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
}
function cardsOf(track) { return [...track.querySelectorAll('.rc')]; }
function nearestIndex(track, left = track.scrollLeft) {
  const cards = cardsOf(track), s = startOf(track);
  let best = 0, d = Infinity;
  cards.forEach((c, i) => { const x = Math.abs(c.offsetLeft - s - left); if (x < d) { d = x; best = i; } });
  return best;
}
function goTo(track, i) {
  const cards = cardsOf(track);
  const k = Math.max(0, Math.min(cards.length - 1, i));
  const max = track.scrollWidth - track.clientWidth;
  track.scrollTo({ left: Math.min(max, cards[k].offsetLeft - startOf(track)), behavior: reduce ? 'auto' : 'smooth' });
}

function wire(reel) {
  const track = reel.querySelector('.reel-track');
  const count = reel.querySelector('.reel-count b');
  const bar = reel.querySelector('.reel-bar i');
  const prev = reel.querySelector('.reel-prev');
  const next = reel.querySelector('.reel-next');
  const covers = [...track.querySelectorAll('.rc-cover img, .rc-cover video')];

  /* counter, progress and parallax follow the row */
  let ticking = false;
  const paint = () => {
    ticking = false;
    const max = Math.max(1, track.scrollWidth - track.clientWidth);
    const p = Math.min(1, Math.max(0, track.scrollLeft / max));
    bar.style.transform = `scaleX(${(0.08 + p * 0.92).toFixed(4)})`;
    const idx = p > 0.995 ? cardsOf(track).length - 1 : nearestIndex(track);
    count.textContent = pad2(idx + 1);
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft > max - 4;
    if (!reduce) {
      /* distance of each frame from the start of the row, in frames: the one
         at the start shows at its true size, the next ones a touch closer */
      const t = track.getBoundingClientRect(), s = startOf(track);
      covers.forEach(m => {
        const r = m.parentElement.getBoundingClientRect();
        if (r.right < t.left - 50 || r.left > t.right + 50) return;
        const d = Math.min(1, Math.abs(r.left - (t.left + s)) / r.width);
        m.style.setProperty('--zs', (1 + d * 0.07).toFixed(4));
      });
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
  track.addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  paint();

  prev.addEventListener('click', () => goTo(track, nearestIndex(track) - 1));
  next.addEventListener('click', () => goTo(track, nearestIndex(track) + 1));

  /* a sideways swipe on the trackpad belongs to the row: keep it from the
     page's smooth scroll (Lenis), which would turn it into a vertical one */
  track.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
  }, { passive: true });

  /* drag with the mouse, with a glide that settles on a frame */
  if (!touch) {
    let down = false, moved = false, x0 = 0, l0 = 0, i0 = 0, lastX = 0, lastT = 0, v = 0, pid = null;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; x0 = lastX = e.clientX; l0 = track.scrollLeft; i0 = nearestIndex(track);
      lastT = performance.now(); v = 0; pid = e.pointerId;
    });
    track.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        track.classList.add('dragging');
        try { track.setPointerCapture(pid); } catch (_) {}
      }
      if (!moved) return;
      const now = performance.now();
      v = (e.clientX - lastX) / Math.max(1, now - lastT);    /* px per ms */
      lastX = e.clientX; lastT = now;
      track.scrollLeft = l0 - dx;
    });
    const up = () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      try { track.releasePointerCapture(pid); } catch (_) {}
      /* a flick carries on a little, but never more than two frames away */
      const glide = track.scrollLeft - Math.max(-3, Math.min(3, v)) * 200;
      const target = Math.max(i0 - 2, Math.min(i0 + 2, nearestIndex(track, glide)));
      track.classList.add('settling');
      track.classList.remove('dragging');
      goTo(track, target);
      setTimeout(() => track.classList.remove('settling'), 650);
    };
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
    /* a drag that ends on the last frame is not a click on it */
    track.addEventListener('click', e => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  }

  /* films play while they are in sight, and only load once they are near */
  const vids = [...track.querySelectorAll('video')];
  if (vids.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.src && v.dataset.src) v.src = v.dataset.src;
        if (!reduce) v.play().catch(() => {});
      } else v.pause();
    }), { threshold: 0.35 });
    vids.forEach(v => io.observe(v));
  }

  track.querySelectorAll('.rc-film').forEach(wireFilm);

  /* a long page scrolls down inside its window once the frame is in view */
  const wins = [...track.querySelectorAll('.rc-window, .rc-pan')];
  if (wins.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      en.target.classList.toggle('is-panning', en.intersectionRatio > 0.6);
    }), { threshold: [0, 0.6, 1] });
    wins.forEach(w => io.observe(w));
  }
}

/* the video case in the first frame. Same rule as the film on projeto.html:
   the YouTube still stays up until the player says it is really playing, so
   there is never a black frame; it plays muted while in view and pauses when
   it leaves, with YouTube's automatic captions kept off (js/yt.js). The player
   takes no pointer, so the row can still be dragged across it; the small
   button turns the sound on. */
function wireFilm(fig) {
  const id = fig.dataset.yt;
  const still = fig.querySelector('.film-still');
  const btn = fig.querySelector('.film-sound');
  still.addEventListener('load', () => {
    if (still.naturalWidth <= 120 && !still.dataset.fb) { still.dataset.fb = '1'; still.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }
  });
  let iframe = null, player = null, shown = false, inView = false, muted = true;
  const show = () => { if (!shown) { shown = true; fig.classList.add('playing'); } };
  /* commands go through YouTube's own API (js/yt.js), which also keeps the
     automatic captions off: the films have no speech, they only print "[music]" */
  const call = (fn) => { if (player && typeof player[fn] === 'function') player[fn](); };
  const load = () => {
    const q = new URLSearchParams({
      autoplay: '1', mute: '1', playsinline: '1', loop: '1', playlist: id, controls: '0', rel: '0',
      modestbranding: '1', enablejsapi: '1', iv_load_policy: '3', cc_load_policy: '0', disablekb: '1',
      origin: location.origin,
    });
    iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?${q}`;
    iframe.title = L.video;
    iframe.tabIndex = -1;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    fig.insertBefore(iframe, btn);
    iframe.addEventListener('load', () => setTimeout(show, 12000), { once: true });   /* the still never holds longer than this */
    if (window.__ytAttach) {
      window.__ytAttach(iframe, { onPlaying: show }).then(p => {
        player = p;
        if (!muted) p.unMute();
        if (inView) p.playVideo(); else p.pauseVideo();
      });
    }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => entries.forEach(en => {
      inView = en.isIntersecting;
      if (inView) { if (!iframe) load(); else call('playVideo'); }
      else if (iframe) call('pauseVideo');
    }), { threshold: 0.35 }).observe(fig);
  } else load();
  btn.addEventListener('click', e => {
    e.preventDefault();
    if (!iframe) load();
    muted = !muted;
    call(muted ? 'mute' : 'unMute');
    if (!muted) call('playVideo');
    btn.textContent = muted ? L.soundOn : L.soundOff;
    btn.setAttribute('aria-pressed', String(!muted));
  });
}

/* the drawn cursor says what the row does */
function wireCursor() {
  const cursor = document.getElementById('cursor');
  if (!cursor || touch) return;
  let lbl = cursor.querySelector('.cur-lbl');
  if (!lbl) { lbl = document.createElement('span'); lbl.className = 'cur-lbl'; cursor.appendChild(lbl); }
  lbl.textContent = L.drag;
  document.querySelectorAll('.reel-track').forEach(t => {
    t.addEventListener('pointerover', e => {
      const onLink = e.target.closest('a, button');
      cursor.classList.toggle('drag', !onLink);
    });
    t.addEventListener('pointerleave', () => cursor.classList.remove('drag'));
  });
}

/* the frames come in from the right as the band reaches the screen */
function wireEntry(reels) {
  if (reduce || !('IntersectionObserver' in window)) { reels.forEach(r => r.classList.add('is-in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { threshold: 0.18 });
  reels.forEach(r => io.observe(r));
}

/* ---------- go ---------- */
const getProjects = window.__getProjects
  ? window.__getProjects()
  : fetch('data/projects.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null));
const getReels = fetch('data/reels.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);

Promise.all([getProjects, getReels]).then(([d, reels]) => {
  if (!d || !Array.isArray(d.projects) || !mounts.length) return;
  mounts.forEach(mount => {
    /* three divisions: solutions are marked "division":"solutions"; the rest
       split by the CMS's secondary flag (false = product, true = craft) */
    const kind = mount.dataset.reels;
    const list = d.projects.filter(p => p.visible !== false && (kind === 'solutions'
      ? p.division === 'solutions'
      : p.division !== 'solutions' && !!p.secondary === (kind === 'craft')));
    mount.innerHTML = list.map((p, i) => reelHTML(p, i + 1, reels)).join('');
  });
  const all = [...document.querySelectorAll('.reel')];
  all.forEach(wire);
  wireCursor();
  wireEntry(all);
  /* main.js attaches reveals, page transitions and cursor targets to new markup */
  dispatchEvent(new CustomEvent('work:rendered', { detail: { root: document } }));
}).catch(() => {});
