/* ============================================================
   coria.world shared script
   - Kindle-style reader controls (light/dark + text size)
   - Soundtrack playback (shared audio instance across pages)
   ============================================================ */

// ========== Kindle-style reader controls (scene pages only) ==========
(function () {
  var reader = document.getElementById('readerBody');
  if (!reader) return;  // not a scene page; skip

  // reader light/dark mode — persists in localStorage
  try {
    var savedMode = localStorage.getItem('coria-reader-mode');
    if (savedMode === 'dark' || savedMode === 'light') {
      reader.setAttribute('data-reader', savedMode);
      document.body.setAttribute('data-current-reader', savedMode);
    } else {
      document.body.setAttribute('data-current-reader', 'light');
    }
  } catch (e) { document.body.setAttribute('data-current-reader', 'light'); }

  var modeBtn = document.getElementById('readerMode');
  if (modeBtn) {
    modeBtn.addEventListener('click', function () {
      var cur = reader.getAttribute('data-reader') === 'dark' ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      reader.setAttribute('data-reader', next);
      document.body.setAttribute('data-current-reader', next);
      try { localStorage.setItem('coria-reader-mode', next); } catch (e) {}
    });
  }

  // text size — persists per-reader, scoped to .reader
  var MIN = 0.95, MAX = 1.55, STEP = 0.09;
  var size = 1.15;
  try {
    var s = parseFloat(localStorage.getItem('coria-reader-size'));
    if (!isNaN(s)) size = Math.min(MAX, Math.max(MIN, s));
  } catch (e) {}
  function apply() {
    reader.style.setProperty('--r-size', size.toFixed(2) + 'rem');
    try { localStorage.setItem('coria-reader-size', size.toFixed(2)); } catch (e) {}
  }
  apply();
  var up = document.getElementById('fontUp');
  var dn = document.getElementById('fontDown');
  if (up) up.addEventListener('click', function () { size = Math.min(MAX, size + STEP); apply(); });
  if (dn) dn.addEventListener('click', function () { size = Math.max(MIN, size - STEP); apply(); });
})();


// ========== soundtrack playback ==========
// Any button with data-track="<id>" gets wired up.
// Add a new track by dropping its mp3 under /audio/ and extending the
// TRACKS map below. That's it.
(function () {
  var TRACKS = {
    'blood-reigns': '/audio/blood-reigns.mp3'
    // add future scene soundtracks here, e.g.:
    // 'mighty-familiar': '/audio/mighty-familiar.mp3',
  };
  var audio = null, activeBtn = null;

  function stop() {
    if (audio) { try { audio.pause(); } catch (e) {} audio = null; }
    if (activeBtn) activeBtn.classList.remove('playing');
    activeBtn = null;
  }

  document.querySelectorAll('[data-track]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var id = btn.getAttribute('data-track');
      var src = TRACKS[id];
      if (!src) return;

      if (activeBtn === btn && audio && !audio.paused) { stop(); return; }

      stop();
      audio = new Audio(src);
      audio.play().catch(function () { stop(); });
      audio.addEventListener('ended', stop);
      activeBtn = btn;
      btn.classList.add('playing');
    });
  });
})();
