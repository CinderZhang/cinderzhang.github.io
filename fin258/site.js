/* FIN 25800 student site. Progress is kept in this browser only. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* when the browser will not store anything, the open page keeps the place itself */
  var mem = {};
  function load(week) {
    try { var v = JSON.parse(localStorage.getItem('fin258:' + week)); if (v) return v; } catch (e) { /* storage is off */ }
    return mem[week] || { done: [], answers: {} };
  }
  function save(week, st) {
    mem[week] = st;
    try { localStorage.setItem('fin258:' + week, JSON.stringify(st)); } catch (e) { /* private window: keep going */ }
  }

  /* popup windows: each quiz, lab and reading opens in one, so the week page stays open */
  var INPOP = /^fin258-/.test(window.name || '');
  /* a week page or the home page is never a popup, even when it lands in a window that was one */
  if (INPOP && $('.frame, .home')) { try { window.name = ''; } catch (e) { /* keep going */ } INPOP = false; }
  var SIZE = { quiz: [720, 780], lab: [1000, 880], read: [1100, 880], test: [480, 340] };
  var syncs = [];
  function flag(v) {
    try { if (v) localStorage.setItem('fin258:popups', v); return localStorage.getItem('fin258:popups'); } catch (e) { return null; }
  }
  function note() {
    var f = flag();
    $$('.popnote').forEach(function (n) { n.hidden = f === 'ok'; n.classList.toggle('warn', f === 'blocked'); });
  }
  function sync() { note(); syncs.forEach(function (f) { f(); }); }
  /* a popup tells the week page what was finished, so the page moves on even when nothing can be stored */
  function tell(week, id) {
    try { if (window.opener) window.opener.postMessage(id ? { fin258: 'done', week: week, id: id } : 'fin258-sync', '*'); } catch (e) { /* the page also looks when it gets the focus */ }
  }
  var blockedDlg = null;
  function blocked(url, kind, label) {
    flag('blocked'); note();
    if (!blockedDlg) {
      blockedDlg = document.createElement('dialog');
      blockedDlg.className = 'blocked';
      blockedDlg.innerHTML = '<h2>Your browser blocked the popup</h2><p class="what"></p>' +
        '<p>Turn off the popup blocker for this site, then try again:</p><ul>' +
        '<li><strong>Chrome, Edge:</strong> click the blocked popup icon at the right end of the address bar, choose "Always allow pop-ups and redirects", then Done.</li>' +
        '<li><strong>Firefox:</strong> in the bar under the address bar, click Options (Preferences on a Mac), then "Allow pop-ups for" this site.</li>' +
        '<li><strong>Safari:</strong> Safari menu, Settings, Websites, Pop-up Windows. Set this site to Allow.</li></ul>' +
        '<div class="acts"><button class="btn" type="button" data-retry>Try again</button>' +
        '<a class="btn quiet" target="_blank" rel="noopener">Open it in a new tab</a>' +
        '<button class="btn quiet" type="button" data-x>Close</button></div>';
      document.body.appendChild(blockedDlg);
      $('[data-x]', blockedDlg).addEventListener('click', function () { blockedDlg.close(); });
      $('a', blockedDlg).addEventListener('click', function () { blockedDlg.close(); });
    }
    $('.what', blockedDlg).textContent = (label || 'The window') + ' did not open. This page is still here, and your place is kept.';
    $('a', blockedDlg).href = url;
    $('[data-retry]', blockedDlg).onclick = function () { blockedDlg.close(); pop(url, kind, label); };
    if (!blockedDlg.open) blockedDlg.showModal();
  }
  function pop(url, kind, label) {
    var s = SIZE[kind] || SIZE.read, sw = screen.availWidth || 1280, sh = screen.availHeight || 800;
    var w = Math.min(s[0], sw - 40), h = Math.min(s[1], sh - 80);
    var left = (screen.availLeft || 0) + Math.max(0, sw - w - 24), top = (screen.availTop || 0) + 24;
    var win = null;
    /* another site's page gets no handle on the course page: open empty, cut the tie, then go there */
    var ext = /^https?:/i.test(url) && url.indexOf(location.origin + '/') !== 0;
    try { win = window.open(ext ? '' : url, ext ? '_blank' : 'fin258-' + kind, 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',resizable=yes,scrollbars=yes'); } catch (e) { win = null; }
    if (!win || win.closed || typeof win.closed === 'undefined') { blocked(url, kind, label); return null; }
    if (ext) { try { win.opener = null; } catch (e) { /* it opens all the same */ } try { win.location.href = url; } catch (e) { blocked(url, kind, label); return null; } }
    try { win.focus(); } catch (e) { /* the window is open all the same */ }
    /* another site may cut the tie itself, and then its window reads as closed: only the site's own pages are checked */
    if (ext) return win;
    /* some blockers open the window and close it at once */
    setTimeout(function () {
      var gone = true; try { gone = win.closed; } catch (e) { gone = false; }
      if (gone && flag() !== 'ok') { blocked(url, kind, label); return; }
      /* the window opened and stayed open: popups work, so the warning goes away */
      flag('ok'); note();
    }, 700);
    return win;
  }
  function leave(btn, saved, week, id) {
    /* close this popup; a page that was not opened as a popup cannot close itself */
    tell(week, id);
    window.close();
    setTimeout(function () { if (btn) { btn.textContent = saved; btn.disabled = true; } }, 300);
  }
  if (INPOP) {
    flag('ok'); tell();
    document.documentElement.classList.add('pop');
    var nav = $('.bar nav');
    if (nav) {
      $$('.brand, .crumb a').forEach(function (a) { a.tabIndex = -1; });
      nav.innerHTML = '<button class="btn quiet" type="button">Close this window</button>';
      nav.firstChild.addEventListener('click', function () { leave(null, ''); });
    }
  } else {
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('pageshow', function (e) { if (e.persisted) sync(); });
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (e.origin !== location.origin || !(d === 'fin258-sync' || (d && d.fin258 === 'done'))) return;
      if (d.fin258) { var s = load(d.week); if (s.done.indexOf(d.id) < 0) { s.done.push(d.id); save(d.week, s); } }
      flag('ok'); sync();
    });
    note();
    $$('[data-poptest]').forEach(function (b) {
      b.addEventListener('click', function () { pop(b.closest('.popnote').dataset.test, 'test', 'The test window'); });
    });
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.closest('dialog.blocked') || a.hasAttribute('download')) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^(mailto|tel):/.test(raw)) return;
    var toPage = !/^[a-z]+:/i.test(raw) && /(^|\/)index\.html(#.*)?$/.test(raw);
    if (INPOP) {
      /* a link back to the week page: show it in the page that is still open, not in this popup */
      if (!toPage) return;
      var op = null; try { op = window.opener && !window.opener.closed ? window.opener : null; } catch (x) { op = null; }
      if (!op) return;
      e.preventDefault();
      try { op.location.href = a.href; op.focus(); } catch (x) { /* the student goes back by hand */ }
      return;
    }
    if (toPage) return;
    e.preventDefault();
    var kind = /lab-\d\d-/.test(raw) ? 'lab' : (/quiz-\d/.test(raw) ? 'quiz' : 'read');
    pop(a.href, kind, a.textContent.replace(/\s+/g, ' ').trim().replace(/^Open /, '').slice(0, 70));
  });

  /* copy buttons on prompts and code */
  $$('.prose blockquote, .prose pre').forEach(function (box) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
    b.addEventListener('click', function () {
      /* the box's own words only: the button's label is taken out while they are read */
      b.textContent = ''; var text = box.innerText.trim(); b.textContent = 'Copy';
      var back = function () { b.textContent = 'Copy'; b.classList.remove('ok'); };
      var done = function () { b.textContent = 'Copied'; b.classList.add('ok'); setTimeout(back, 1600); };
      /* no clipboard in this browser: select the words, so one keystroke copies them */
      var byHand = function () {
        var r = document.createRange(); r.selectNodeContents(box);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        b.textContent = 'Selected. Now copy it'; setTimeout(back, 4000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, byHand); } else { byHand(); }
    });
    box.appendChild(b);
  });

  /* side menu: mark the section in view */
  var sideLinks = $$('.side a');
  if (sideLinks.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) sideLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-140px 0px -70% 0px' });
    $$('.main > section[id]').forEach(function (s) { io.observe(s); });
  }

  /* the video player */
  var dlg = $('dialog.player');
  var afterWatch = null;
  function openPlayer(o) {
    if (!dlg) return;
    $('.p-top h2', dlg).textContent = o.title;
    var box = $('.p-v', dlg);
    box.innerHTML = '';
    var hint = $('.p-bot p', dlg), ok = $('.p-bot .btn', dlg);
    ytEnd = null;
    ok.classList.remove('pulse');
    if (o.yt) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + o.yt + '?autoplay=1&rel=0&enablejsapi=1&cc_load_policy=1&playsinline=1';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = o.title;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      /* ask YouTube to report its state, so the end of the video is known here too */
      f.addEventListener('load', function () {
        try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) { /* no report: the button still works */ }
      });
      ytEnd = function () { ok.classList.add('pulse'); hint.textContent = o.after || 'The video is over.'; if (o.onEnd) o.onEnd(); };
      box.appendChild(f);
    } else {
      var v = document.createElement('video');
      v.controls = true; v.autoplay = true; v.playsInline = true; v.src = o.src;
      if (o.vtt) {
        var t = document.createElement('track');
        t.kind = 'captions'; t.srclang = 'en'; t.label = 'English'; t.default = true;
        var embedded = $('#local-captions');
        var local = location.protocol === 'file:' && embedded && JSON.parse(embedded.textContent)[o.vtt];
        t.src = local ? 'data:text/vtt;charset=utf-8,' + encodeURIComponent(local) : o.vtt;
        v.appendChild(t);
      }
      v.addEventListener('ended', function () { ok.classList.add('pulse'); hint.textContent = o.after || 'The video is over.'; if (o.onEnd) o.onEnd(); });
      box.appendChild(v);
    }
    hint.textContent = o.hint || '';
    ok.textContent = o.okText || 'Close';
    afterWatch = o.onOk || null;
    dlg.showModal();
  }
  var ytEnd = null;
  window.addEventListener('message', function (e) {
    if (!ytEnd || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    if (d && d.info && d.info.playerState === 0) ytEnd();
  });
  if (dlg) {
    dlg.addEventListener('close', function () { $('.p-v', dlg).innerHTML = ''; ytEnd = null; });
    $('.p-x', dlg).addEventListener('click', function () { dlg.close(); });
    $('.p-bot .btn', dlg).addEventListener('click', function () { var f = afterWatch; dlg.close(); if (f) f(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
  $$('[data-play]').forEach(function (b) {
    if (b.closest('.stn')) return;
    b.addEventListener('click', function () {
      openPlayer({ title: b.dataset.title, src: b.dataset.src, yt: b.dataset.yt, vtt: b.dataset.vtt, hint: b.dataset.hint || '', okText: 'Close' });
    });
  });

  /* the path */
  var rail = $('.rail');
  if (rail) {
    var week = rail.dataset.week;
    var st = load(week);
    var stns = $$('.stn', rail);
    var ids = stns.map(function (s) { return s.dataset.id; });
    var opened = null;

    var paint = function (scroll) {
      var cur = null;
      stns.forEach(function (s) {
        var done = st.done.indexOf(s.dataset.id) >= 0;
        if (!done && !cur) cur = s;
        s.classList.toggle('done', done);
        s.classList.toggle('now', s === cur);
        s.classList.toggle('locked', !done && s !== cur);
        s.classList.toggle('open', s === cur || s === opened);
        $('.s', s).textContent = done ? 'Done' : (s === cur ? 'You are here' : '');
        $('.head', s).setAttribute('aria-expanded', s.classList.contains('open') ? 'true' : 'false');
        if (!done && s !== cur) $('.head', s).setAttribute('aria-disabled', 'true'); else $('.head', s).removeAttribute('aria-disabled');
      });
      var n = stns.filter(function (s) { return s.classList.contains('done'); }).length;
      var bar = $('.meter i'); if (bar) bar.style.width = (100 * n / stns.length) + '%';
      var count = $('.strip .count'); if (count) count.textContent = n + ' of ' + stns.length + ' steps done';
      var go = $('.strip .btn');
      if (go) {
        go.textContent = cur ? (n ? 'Continue: ' : 'Start: ') + cur.dataset.name : 'Path done: what is next';
        go.onclick = function () { (cur || $('.finish')).scrollIntoView({ block: 'center' }); if (cur) { var f = $('.body .btn, .body textarea', cur); if (f) f.focus({ preventScroll: true }); } };
      }
      $('.finish').classList.toggle('show', !cur);
      if (scroll && cur) cur.scrollIntoView({ block: 'center' });
      return cur;
    };
    syncs.push(function () { st = load(week); paint(false); });
    var finish = function (id, scroll) {
      st = load(week);
      if (st.done.indexOf(id) < 0) st.done.push(id);
      save(week, st); opened = null;
      /* the keyboard goes where the eye goes: to the next step, or to what follows the path */
      var cur = paint(scroll), f = scroll ? (cur ? $('.body .btn', cur) : $('.finish .btn')) : null;
      if (f) f.focus({ preventScroll: true });
    };

    stns.forEach(function (s) {
      var id = s.dataset.id, kind = s.dataset.kind;
      $('.head', s).addEventListener('click', function () {
        if (s.classList.contains('locked') || s.classList.contains('now')) return;
        opened = (opened === s) ? null : s; paint(false);
      });
      if (kind === 'video') {
        var play = $('[data-play]', s), next = stns[ids.indexOf(id) + 1];
        if (play) play.addEventListener('click', function () {
          openPlayer({
            title: play.dataset.title, src: play.dataset.src, yt: play.dataset.yt, vtt: play.dataset.vtt,
            hint: next ? 'When it ends, go on to ' + next.dataset.name + '.' : 'This is the last part.',
            after: next ? 'Watched. Next: ' + next.dataset.name + '.' : 'Watched. That is the last part.',
            okText: next ? 'I watched it. Go to ' + next.dataset.name : 'I watched it',
            onEnd: function () { finish(id, false); },
            onOk: function () { finish(id, true); }
          });
        });
        var mark = $('[data-mark]', s); if (mark) mark.addEventListener('click', function () { finish(id, true); });
      }
      if (kind === 'lab') {
        $('[data-done]', s).addEventListener('click', function () { finish(id, true); });
      }
      var skip = $('[data-skip]', s);
      if (skip) skip.addEventListener('click', function () { finish(id, true); });
    });
    var reset = $('.reset button');
    if (reset) reset.addEventListener('click', function () { st = { done: [], answers: {} }; save(week, st); opened = null; paint(true); });
    paint(location.hash === '#path' && st.done.length > 0);
  }

  /* lab popup: "I finished Lab 1-1" marks the step and closes the popup; the week page shows it */
  $$('[data-labdone]').forEach(function (b) {
    b.addEventListener('click', function () {
      var st2 = load(b.dataset.week);
      if (st2.done.indexOf(b.dataset.labdone) < 0) st2.done.push(b.dataset.labdone);
      save(b.dataset.week, st2);
      leave(b, 'Saved. Close this tab and go back to the week page.', b.dataset.week, b.dataset.labdone);
    });
  });

  /* quiz popup: write the answer, see ours, close */
  var qz = $('[data-quiz]');
  if (qz) {
    var qw = qz.dataset.week, qid = qz.dataset.quiz, qs = load(qw);
    var ta = $('textarea', qz), show = $('[data-show]', qz), ans = $('.ans', qz), fin = $('[data-quizdone]', qz);
    ta.value = qs.answers[qid] || '';
    var ready = function () { show.disabled = !ta.value.trim(); };
    ta.addEventListener('input', function () { qs = load(qw); qs.answers[qid] = ta.value; save(qw, qs); ready(); });
    ready();
    if (qs.done.indexOf(qid) >= 0) { ans.classList.add('show'); show.hidden = true; fin.hidden = false; }
    show.addEventListener('click', function () {
      /* the answer takes the focus, so a screen reader reads it before the button after it */
      ans.classList.add('show'); show.hidden = true; fin.hidden = false; ans.tabIndex = -1; ans.focus();
      /* the answer is seen: the quiz counts, however the window is closed */
      qs = load(qw); qs.answers[qid] = ta.value;
      if (qs.done.indexOf(qid) < 0) qs.done.push(qid);
      save(qw, qs); tell(qw, qid);
    });
    fin.addEventListener('click', function () {
      qs = load(qw); qs.answers[qid] = ta.value;
      if (qs.done.indexOf(qid) < 0) qs.done.push(qid);
      save(qw, qs);
      leave(fin, 'Saved. Close this tab and go back to the week page.', qw, qid);
    });
  }

  /* home: progress on each week, and where to pick up */
  var home = $('[data-totals]');
  if (home) {
    var totals = JSON.parse(home.dataset.totals);
    var homeProg = function () {
      var pick = null;
      Object.keys(totals).forEach(function (w) {
        var n = load(w).done.length, el = $('[data-prog="' + w + '"]');
        if (!el) return;
        if (n >= totals[w]) { el.textContent = 'Path done'; el.className = 'all'; }
        else if (n > 0) { el.textContent = n + ' of ' + totals[w] + ' steps done'; el.className = 'some'; if (!pick) pick = w; }
      });
      var cta = $('.home-hero .btn');
      if (cta && pick) { cta.textContent = 'Continue Week ' + parseInt(pick.slice(1), 10); cta.href = 'week-' + pick.slice(1) + '/index.html#path'; }
    };
    syncs.push(homeProg);
    homeProg();
  }
})();
