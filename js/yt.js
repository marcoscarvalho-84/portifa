/* ============================================================
   YOUTUBE FILMS — no automatic captions
   ============================================================
   The video cases have no speech, so YouTube's automatic captions only print
   "[music]" over them. cc_load_policy=0 does not stop them for a viewer whose
   account says "always show captions"; the player has to be told to unload
   its captions module. The hand-rolled postMessage handshake in the pages got
   no answer, so that order never arrived. This attaches YouTube's own IFrame
   API to an iframe the page already made and unloads the captions whenever
   the player could have loaded them (ready, module change, play, loop).

   window.__ytAttach(iframe, { onPlaying, onReady }) → Promise<player>
   The iframe must be an /embed/ URL with enablejsapi=1 and origin set.
   ============================================================ */
(function () {
  'use strict';
  let apiP = null;
  function api() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    return apiP || (apiP = new Promise(resolve => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') prev();
        resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      document.head.appendChild(s);
    }));
  }
  const noCaptions = (p) => {
    try { p.unloadModule('captions'); } catch (_) {}
    try { p.unloadModule('cc'); } catch (_) {}
  };
  window.__ytAttach = function (iframe, opts) {
    opts = opts || {};
    if (!iframe.id) iframe.id = 'yt-' + Math.random().toString(36).slice(2, 10);
    let host = 'https://www.youtube.com';
    try { host = new URL(iframe.src).origin; } catch (_) {}
    return api().then(YT => new Promise(resolve => {
      new YT.Player(iframe.id, {
        host,
        events: {
          onReady: e => { noCaptions(e.target); if (opts.onReady) opts.onReady(e.target); resolve(e.target); },
          onApiChange: e => noCaptions(e.target),
          onStateChange: e => {
            if (e.data === 1 || e.data === 3) noCaptions(e.target);
            if (e.data === 1 && opts.onPlaying) opts.onPlaying(e.target);
          },
        },
      });
    }));
  };
})();
