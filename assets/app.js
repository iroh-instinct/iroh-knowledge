/* موقع إيروه — منطق مشترك لكل الصفحات. البيانات كلها من data.js */
(function () {
  'use strict';

  var D = window.IROH_DATA;
  if (!D) {
    document.body.insertAdjacentHTML('afterbegin',
      '<p style="padding:24px;color:#f0685c">تعذّر تحميل ملف البيانات data.js</p>');
    return;
  }

  var VERDICT = D.verdicts;                       // {ok:'صح', mixed:'فيه خلاف'}
  var videoById = {};
  D.videos.forEach(function (v) { videoById[v.id] = v; });
  var channelByName = {};
  D.channels.forEach(function (c) { channelByName[c.name] = c; });

  /* لوجو القناة كصورة صغيرة جنب اسمها */
  function avHtml(name) {
    var c = channelByName[name];
    if (!c || !c.logo) return '';
    return '<img class="av" src="' + esc(c.logo) + '" alt="" width="18" height="18" loading="lazy" decoding="async">';
  }

  /* الأرقام اللي في العناوين بتتحدّث من البيانات نفسها */
  (function fillCounts() {
    var map = { 's-points': D.meta.points, 's-points2': D.meta.points, 's-videos': D.meta.videos,
      's-videos2': D.meta.videos, 's-channels': D.meta.channels, 's-laws': D.meta.laws,
      's-laws2': D.meta.laws, 'h-laws': D.meta.laws, 'h-videos': D.meta.videos,
      'h-channels': D.meta.channels };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
  })();

  /* ---------------- أدوات ---------------- */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CHAR_MAP = {
    'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ٲ': 'ا', 'ٳ': 'ا',
    'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه', 'ک': 'ك', 'ی': 'ي',
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
  };
  var DROP = /[\u064B-\u0655\u0670\u0640\u06D6-\u06ED\u0610-\u061A\uFEFF]/;

  function normChar(ch) {
    if (ch.length > 1) return ch.toLowerCase();   // محارف خارج النطاق الأساسي
    if (DROP.test(ch)) return '';
    var m = CHAR_MAP[ch];
    if (m) return m;
    return ch.toLowerCase();
  }

  /* يعيد النص المطبَّع + خريطة من فهرس مطبَّع إلى فهرس في النص الأصلي */
  function normWithMap(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var n = normChar(s.charAt(i));
      for (var k = 0; k < n.length; k++) { out += n.charAt(k); map.push(i); }
    }
    map.push(s.length);
    return { s: out, m: map };
  }

  function norm(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) out += normChar(s.charAt(i));
    return out;
  }

  function highlight(text, terms) {
    if (!terms.length) return esc(text);
    var nm = normWithMap(text), s = nm.s, ranges = [], i, idx, from;
    for (i = 0; i < terms.length; i++) {
      from = 0;
      while ((idx = s.indexOf(terms[i], from)) !== -1) {
        ranges.push([nm.m[idx], nm.m[idx + terms[i].length - 1] + 1]);
        from = idx + terms[i].length;
      }
    }
    if (!ranges.length) return esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [ranges[0].slice()];
    for (i = 1; i < ranges.length; i++) {
      var last = merged[merged.length - 1];
      if (ranges[i][0] <= last[1]) last[1] = Math.max(last[1], ranges[i][1]);
      else merged.push(ranges[i].slice());
    }
    var html = '', pos = 0;
    merged.forEach(function (r) {
      html += esc(text.slice(pos, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>';
      pos = r[1];
    });
    return html + esc(text.slice(pos));
  }

  function terms(q) {
    var n = norm(q).trim();
    if (!n) return [];
    return n.split(/\s+/).filter(function (t) { return t.length > 0; });
  }

  function num(n) { return String(n); }

  /* ---------------- الحالة والرابط ---------------- */

  function readState() {
    var st = { q: '', s: ['ok', 'mixed'], v: null, c: null };
    var qs = location.search.replace(/^\?/, '');
    if (!qs) return st;
    qs.split('&').forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf('=');
      var k = decodeURIComponent((i < 0 ? pair : pair.slice(0, i)).replace(/\+/g, ' '));
      var val = i < 0 ? '' : decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
      if (k === 'q') st.q = val;
      else if (k === 's') {
        var list = val.split(',').filter(function (x) { return VERDICT[x]; });
        if (list.length) st.s = list;
      } else if (k === 'v' && videoById[val]) st.v = val;
      else if (k === 'c') st.c = val;
    });
    return st;
  }

  function writeState(st) {
    var parts = [];
    if (st.q) parts.push('q=' + encodeURIComponent(st.q));
    if (st.s.length !== 2) parts.push('s=' + st.s.join(','));
    if (st.v) parts.push('v=' + encodeURIComponent(st.v));
    if (st.c) parts.push('c=' + encodeURIComponent(st.c));
    var url = location.pathname.split('/').pop() + (parts.length ? '?' + parts.join('&') : '');
    try { history.replaceState(null, '', url); } catch (e) { /* file:// */ }
  }

  /* ---------------- الصفحة الرئيسية ---------------- */

  function initHome() {
    var st = readState();
    var qIn = document.getElementById('q');
    var chipsBox = document.getElementById('chips');
    var sel = document.getElementById('video');
    var pillBox = document.getElementById('active');
    var list = document.getElementById('list');
    var countEl = document.getElementById('count');
    var moreBtn = document.getElementById('more');
    var emptyEl = document.getElementById('empty');
    var clearBtn = document.getElementById('clear');

    /* عدّادات الأحكام */
    var counts = { ok: 0, mixed: 0 };
    D.points.forEach(function (p) { counts[p.s]++; });

    /* شرائح الفلترة */
    var chipHtml = '';
    ['ok', 'mixed'].forEach(function (k) {
      chipHtml += '<button class="chip v-' + k + '" type="button" data-v="' + k +
        '" aria-pressed="true">' + VERDICT[k] + '<span class="num">' + counts[k] + '</span></button>';
    });
    chipHtml += '<button class="chip v-all" type="button" data-all="1" aria-pressed="false">الكل</button>';
    chipsBox.innerHTML = chipHtml;

    /* فلتر الفيديو */
    var optHtml = '<option value="">كل الفيديوهات (' + D.videos.length + ')</option>';
    D.videos.forEach(function (v) {
      optHtml += '<option value="' + esc(v.id) + '">#' + (v.n < 10 ? '0' + v.n : v.n) +
        ' · ' + esc(v.title) + ' (' + v.count + ')</option>';
    });
    sel.innerHTML = optHtml;

    /* فهرس البحث المطبَّع */
    D.points.forEach(function (p) { p._n = norm(p.t + ' ' + p.r); });

    var PER = 40, filtered = [], shown = 0, tmr = null;

    function matches(p, ts) {
      if (st.s.indexOf(p.s) === -1) return false;
      if (st.v && p.v !== st.v) return false;
      if (st.c && videoById[p.v].channel !== st.c) return false;
      if (ts.length) {
        for (var i = 0; i < ts.length; i++) if (p._n.indexOf(ts[i]) === -1) return false;
      }
      return true;
    }

    function cardHtml(p, ts) {
      var v = videoById[p.v];
      return '<article class="card" data-s="' + p.s + '">' +
        '<div class="top"><span class="badge ' + p.s + '">' + VERDICT[p.s] + '</span>' +
        '<span class="ch" title="' + esc(v.channel) + '">' + avHtml(v.channel) +
        '<span class="ch-n">' + esc(v.channel) + '</span></span></div>' +
        '<p class="t">' + highlight(p.t, ts) + '</p>' +
        (p.r ? '<p class="r">' + highlight(p.r, ts) + '</p>' : '') +
        '<div class="foot"><a class="vlink" href="' + esc(v.url) + '" target="_blank" rel="noopener" dir="ltr">' +
        '<span class="no">#' + (v.n < 10 ? '0' + v.n : v.n) + '</span>' +
        '<span class="vt">' + esc(v.title) + '</span><span class="ext">↗</span></a></div>' +
        '</article>';
    }

    function appendChunk() {
      var ts = terms(st.q);
      var end = Math.min(shown + PER, filtered.length);
      if (end <= shown) return;
      var html = '';
      for (var i = shown; i < end; i++) html += cardHtml(filtered[i], ts);
      list.insertAdjacentHTML('beforeend', html);
      shown = end;
      var left = filtered.length - shown;
      moreBtn.style.display = left > 0 ? 'block' : 'none';
      moreBtn.textContent = 'عرض المزيد (' + left + ' متبقّي)';
    }

    function render(reset) {
      var ts = terms(st.q);
      if (reset) {
        filtered = D.points.filter(function (p) { return matches(p, ts); });
        shown = 0;
        list.innerHTML = '';
      }
      appendChunk();
      var total = D.points.length;
      countEl.innerHTML = filtered.length === total
        ? '<b>' + total + '</b> نقطة'
        : '<b>' + filtered.length + '</b> من ' + total + ' نقطة';
      emptyEl.hidden = filtered.length !== 0;
      moreBtn.style.display = (filtered.length - shown) > 0 ? 'block' : 'none';
      clearBtn.hidden = !(st.q || st.v || st.c || st.s.length !== 2);
      renderActive();
    }

    function renderActive() {
      var html = '';
      if (st.v) {
        var v = videoById[st.v];
        html += '<span class="pill"><span class="pl-txt">#' + (v.n < 10 ? '0' + v.n : v.n) + ' · ' +
          esc(v.channel) + '</span>' +
          '<button type="button" data-clear="v" aria-label="إزالة فلتر الفيديو">×</button></span>';
      }
      if (st.c) {
        html += '<span class="pill"><span class="pl-txt">قناة: ' + esc(st.c) + '</span>' +
          '<button type="button" data-clear="c" aria-label="إزالة فلتر القناة">×</button></span>';
      }
      pillBox.innerHTML = html;
      pillBox.hidden = !html;
    }

    function syncChips() {
      Array.prototype.forEach.call(chipsBox.querySelectorAll('.chip'), function (b) {
        if (b.dataset.all) {
          b.setAttribute('aria-pressed', st.s.length === 2 ? 'true' : 'false');
          return;
        }
        b.setAttribute('aria-pressed', st.s.indexOf(b.dataset.v) !== -1 ? 'true' : 'false');
      });
      sel.value = st.v || '';
    }

    /* أحداث */
    qIn.value = st.q;
    syncChips();

    qIn.addEventListener('input', function () {
      clearTimeout(tmr);
      tmr = setTimeout(function () {
        st.q = qIn.value;
        writeState(st);
        render(true);
      }, 90);
    });

    chipsBox.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      if (b.dataset.all) {
        st.s = ['ok', 'mixed'];
      } else {
        var k = b.dataset.v, i = st.s.indexOf(k);
        if (i === -1) st.s.push(k);
        else if (st.s.length > 1) st.s.splice(i, 1);
        else st.s = ['ok', 'mixed'];   // لا تسمح بتصفير كل الأحكام
      }
      syncChips(); writeState(st); render(true);
    });

    sel.addEventListener('change', function () {
      st.v = sel.value || null;
      st.c = null;
      writeState(st); render(true);
    });

    pillBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-clear]');
      if (!b) return;
      st[b.dataset.clear] = null;
      syncChips(); writeState(st); render(true);
    });

    clearBtn.addEventListener('click', function () {
      st.q = ''; st.v = null; st.c = null; st.s = ['ok', 'mixed'];
      qIn.value = '';
      syncChips(); writeState(st); render(true);
      qIn.focus();
    });

    moreBtn.addEventListener('click', appendChunk);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (rows) {
        if (rows[0].isIntersecting && shown < filtered.length) appendChunk();
      }, { rootMargin: '600px 0px' });
      io.observe(moreBtn);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== qIn) { e.preventDefault(); qIn.focus(); }
      if (e.key === 'Escape' && document.activeElement === qIn) { qIn.value = ''; st.q = ''; writeState(st); render(true); }
    });

    /* زر الرجوع لأعلى */
    var top = document.getElementById('totop');
    if (top) {
      window.addEventListener('scroll', function () {
        top.classList.toggle('show', window.scrollY > 700);
      }, { passive: true });
      top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }

    render(true);
  }

  /* ---------------- صفحة القوانين ---------------- */

  function initLaws() {
    var list = document.getElementById('laws');
    var box = document.getElementById('tiers');
    var countEl = document.getElementById('lcount');

    function tierOf(n) { return n <= 15 ? 1 : (n <= 45 ? 2 : 3); }

    var html = '';
    D.laws.forEach(function (l) {
      var t = tierOf(l.n);
      html += '<li class="law t' + t + '" data-t="' + t + '"><span class="n">' + l.n + '</span>' +
        '<p>' + esc(l.text) + '</p></li>';
    });
    list.innerHTML = html;

    box.innerHTML =
      '<button class="chip v-all" type="button" data-tier="0" aria-pressed="true">كل الـ93</button>' +
      '<button class="chip" type="button" data-tier="1" aria-pressed="false"><span dir="ltr">1–15</span></button>' +
      '<button class="chip" type="button" data-tier="2" aria-pressed="false"><span dir="ltr">16–45</span></button>' +
      '<button class="chip" type="button" data-tier="3" aria-pressed="false"><span dir="ltr">46–93</span></button>';

    var active = 0;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      active = Number(b.dataset.tier);
      Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (x) {
        x.setAttribute('aria-pressed', String(Number(x.dataset.tier) === active));
      });
      var shown = 0;
      Array.prototype.forEach.call(list.children, function (li) {
        var ok = active === 0 || Number(li.dataset.t) === active;
        li.hidden = !ok;
        if (ok) shown++;
      });
      countEl.textContent = shown + ' قانون';
    });

    if (countEl) countEl.textContent = D.laws.length + ' قانون';
  }

  /* ---------------- صفحة الفيديوهات ---------------- */

  function initVideos() {
    var grid = document.getElementById('vgrid');
    var qIn = document.getElementById('vq');
    var countEl = document.getElementById('vcount');

    function rowHtml(v) {
      return '<article class="vcard" data-name="' + esc(norm(v.title + ' ' + v.channel)) + '">' +
        '<a class="thumb" href="' + esc(v.url) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' +
        '<img src="' + esc(v.img) + '" alt="" width="640" height="360" loading="lazy" decoding="async"></a>' +
        '<span class="idx">#' + (v.n < 10 ? '0' + v.n : v.n) + '</span>' +
        '<h3><a href="index.html?v=' + encodeURIComponent(v.id) + '">' + esc(v.title) + '</a></h3>' +
        '<span class="ch">' + avHtml(v.channel) + '<span class="ch-n">' + esc(v.channel) + '</span></span>' +
        '<div class="meta"><span class="pts">' + v.count + ' نقطة</span>' +
        '<a class="yt" href="' + esc(v.url) + '" target="_blank" rel="noopener">يوتيوب ↗</a></div>' +
        '</article>';
    }

    grid.innerHTML = D.videos.map(rowHtml).join('');

    if (countEl) countEl.textContent = D.videos.length + ' فيديو';

    if (qIn) {
      qIn.addEventListener('input', function () {
        var t = norm(qIn.value).trim();
        var shown = 0;
        Array.prototype.forEach.call(grid.children, function (el) {
          var ok = !t || el.dataset.name.indexOf(t) !== -1;
          el.hidden = !ok;
          if (ok) shown++;
        });
        if (countEl) countEl.textContent = shown + ' من ' + D.videos.length + ' فيديو';
      });
    }
  }

  /* ---------------- صفحة القنوات ---------------- */

  function initChannels() {
    var grid = document.getElementById('cgrid');
    var countEl = document.getElementById('ccount');

    grid.innerHTML = D.channels.map(function (c) {
      var vids = c.videos.map(function (id) {
        var v = videoById[id];
        return '<li><a href="' + esc(v.url) + '" target="_blank" rel="noopener" dir="auto">' +
          '<span class="no">#' + (v.n < 10 ? '0' + v.n : v.n) + '</span> ' + esc(v.title) + '</a></li>';
      }).join('');
      return '<article class="ccard"><details>' +
        '<summary>' + (c.logo ? '<img class="logo" src="' + esc(c.logo) + '" alt="" width="40" height="40" loading="lazy" decoding="async">' : '') +
        '<h3>' + esc(c.name) + '</h3>' +
        '<span class="cnt">' + c.videos.length + ' فيديو · ' + c.count + ' نقطة</span></summary>' +
        '<ul>' + vids + '</ul></details></article>';
    }).join('');

    if (countEl) countEl.textContent = D.channels.length + ' قناة';
  }

  var page = document.body.dataset.page;
  if (page === 'home') initHome();
  else if (page === 'laws') initLaws();
  else if (page === 'videos') initVideos();
  else if (page === 'channels') initChannels();
})();
