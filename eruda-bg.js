/* eruda-bg.js : Eruda に「BG」タブ(背景画像ライブラリ)を追加するプラグイン
   ブックマークレット側で eruda.init() を呼んだあとに読み込まれる前提です。 */
(function () {
  if (window.__ebgLoaded) return;
  if (!window.eruda) { alert('eruda is not loaded'); return; }
  window.__ebgLoaded = 1;

  /* ===== デフォルト画像の設定 ===================================
     このファイルと同じ場所の images/ フォルダを基準にします。
     'ファイル名.jpg' か、サムネ付きなら {d:'大きい画像', t:'小さい画像'}。
     https:// から始まるURLも書けます。 */
  var DEFAULTS = [
    'https://cdn.jsdelivr.net/gh/umaimann/Eruda-BG-mod@main/IMG_5932.webp',
    'https://cdn.jsdelivr.net/gh/umaimann/Eruda-BG-mod@main/IMG_5933.webp',
    'https://cdn.jsdelivr.net/gh/umaimann/Eruda-BG-mod@main/IMG_7060.jpeg'
  ];
  /* ============================================================= */

  var SRC = (document.currentScript && document.currentScript.src) || '';
  var BASE = SRC.replace(/[^\/]*$/, '') + 'images/';
  var fix = function (u) { return /^(https?:|data:|\/\/)/.test(u) ? u : BASE + u; };
  var DL = DEFAULTS.map(function (x) {
    if (typeof x == 'string') x = { d: x };
    return { d: fix(x.d), t: fix(x.t || x.d) };
  });

  var K = 'ebg4';
  var T = ['console', 'elements', 'network', 'resources', 'sources', 'info', 'snippets', 'settings'];
  var def = function () {
    return { t: { console: 1 }, bri: 100, op: 100, fit: 'cover', pos: 'center',
             rep: 0, row: 1, rc: 'w', ra: 60, tx: '', cur: 0,
             pw: 1, po: 50, pm: 'light' };
  };
  var S = def(), img = '';
  try { S = Object.assign(def(), JSON.parse(localStorage.getItem(K))); } catch (e) {}
  var sv = function () { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };

  var st = document.createElement('style');
  document.head.appendChild(st);
  var P = function (n) { return '.eruda-tool.eruda-' + n; };

  /* IndexedDB(端末から追加した画像の保存先) */
  function q(mode, f) {
    return new Promise(function (res, rej) {
      var o = indexedDB.open('ebg4', 1);
      o.onupgradeneeded = function () {
        o.result.createObjectStore('i', { keyPath: 'id', autoIncrement: true });
      };
      o.onerror = function () { rej(o.error); };
      o.onsuccess = function () {
        var t = o.result.transaction('i', mode), r = f(t.objectStore('i'));
        t.oncomplete = function () { res(r.result); };
        t.onerror = function () { rej(t.error); };
      };
    });
  }

  var isDef = function (id) { return typeof id == 'string' && id.charAt(0) == 'd'; };
  function getImg(id) {
    if (isDef(id)) return Promise.resolve((DL[+id.slice(1)] || {}).d);
    return q('readonly', function (s) { return s.get(id); }).then(function (x) { return x && x.d; });
  }

  /* 背景CSSを組み立てて反映 */
  function ap() {
    var a = T.filter(function (n) { return S.t && S.t[n]; }), o = '';
    if (img && a.length) {
      var b = S.bri;
      var c = b < 100 ? '0,0,0,' + (100 - b) / 100 : '255,255,255,' + (b - 100) / 125;
      var g = 'linear-gradient(rgba(' + c + '),rgba(' + c + '))';
      var z = { cover: 'cover', contain: 'contain', stretch: '100% 100%', auto: 'auto' }[S.fit] || 'cover';
      o += a.map(P).join(',') + '{background-image:' + g + ',url("' + img + '") !important;' +
           'background-size:auto,' + z + ' !important;' +
           'background-position:0 0,' + S.pos + ' !important;' +
           'background-repeat:no-repeat,' + (S.rep ? 'repeat' : 'no-repeat') + ' !important}';
      o += a.map(function (n) { return P(n) + '>div,' + P(n) + '>div>div'; }).join(',') +
           '{background-color:transparent !important}';
      if (S.t.console) {
        var X = P('console') + ' .eruda-log-item:not(.eruda-error):not(.eruda-warn)';
        if (S.row) o += X + '{background:rgba(' + (S.rc == 'w' ? '255,255,255' : '0,0,0') + ',' + S.ra / 100 + ') !important}';
        if (S.tx) o += X + ',' + X + ' *{color:' + (S.tx == 'w' ? '#fff' : '#000') + ' !important}';
      }
    }
    if (S.op < 100) o += '.eruda-dev-tools{opacity:' + S.op / 100 + ' !important}';
    st.textContent = o;
    tr();
  }

  /* ===== 白いパーツの半透明化 ===================================
     各タブの中の要素の背景色を調べて、明るい色なら不透明度を下げます。
     (上のタブ列は対象外。Consoleのログ行は別設定) */
  var SG = '', Q = new Map(), sch = 0;
  var root = function () { return document.querySelector('.eruda-dev-tools'); };
  var active = function () { return !!(img && S.pw); };
  function tabOf(el) {
    var t = el.closest('.eruda-tool');
    if (!t) return '';
    for (var i = 0; i < T.length; i++) if (t.classList.contains('eruda-' + T[i])) return T[i];
    return '';
  }
  function rs0(el) {
    var iv = el.getAttribute('data-ebgi');
    if (iv) el.style.backgroundColor = iv; else el.style.removeProperty('background-color');
  }
  function un(el) { rs0(el); el.removeAttribute('data-ebgo'); el.removeAttribute('data-ebgi'); }
  function pr(el, fresh) {
    if (el.nodeType != 1 || el.classList.contains('eruda-tool')) return;
    var n = tabOf(el), o = el.getAttribute('data-ebgo');
    var ok = active() && n && S.t[n] &&
      !(n == 'console' && S.row && el.closest('.eruda-log-item:not(.eruda-error):not(.eruda-warn)'));
    if (!ok) { if (o != null) un(el); return; }
    if (fresh || o == null) {
      if (o != null) rs0(el);
      var m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,\/]+([\d.]+)(%?))?/.exec(getComputedStyle(el).backgroundColor);
      var a = m ? (m[4] == null ? 1 : (m[5] ? m[4] / 100 : +m[4])) : 0;
      var L = m ? (.299 * m[1] + .587 * m[2] + .114 * m[3]) / 255 : 0;
      if (!m || a < .01 || (S.pm != 'all' && L < .72)) { if (o != null) un(el); return; }
      if (o == null) el.setAttribute('data-ebgi', el.style.backgroundColor);
      o = [m[1], m[2], m[3], a].join(',');
      el.setAttribute('data-ebgo', o);
    }
    var p = o.split(',');
    el.style.setProperty('background-color',
      'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (p[3] * S.po / 100).toFixed(3) + ')', 'important');
  }
  function tr() {
    var d = root();
    if (!d) return;
    var sg = [active(), S.pm, S.row, JSON.stringify(S.t)].join('|');
    if (sg != SG) {
      SG = sg;
      d.querySelectorAll('.eruda-tool *').forEach(function (el) { pr(el, 1); });
    } else {
      d.querySelectorAll('[data-ebgo]').forEach(function (el) { pr(el, 0); });
    }
  }
  function fl() {
    sch = 0;
    Q.forEach(function (deep, el) {
      if (!el.isConnected) return;
      pr(el, 1);
      if (deep) el.querySelectorAll('*').forEach(function (c) { pr(c, 0); });
    });
    Q.clear();
  }
  var mo = new MutationObserver(function (ms) {
    if (!active()) return;
    ms.forEach(function (m) {
      if (m.type == 'attributes') { if (!Q.has(m.target)) Q.set(m.target, 0); }
      else m.addedNodes.forEach(function (n) { if (n.nodeType == 1) Q.set(n, 1); });
    });
    if (!sch && Q.size) { sch = 1; requestAnimationFrame(fl); }
  });
  function ob() {
    var d = root();
    if (d) mo.observe(d, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    else setTimeout(ob, 500);
  }
  /* ============================================================= */

  ap();
  ob();
  if (S.cur) getImg(S.cur).then(function (d) { if (d) { img = d; ap(); } }).catch(function () {});

  var h = '<div style="padding:12px 12px 80px;line-height:2.2">' +
    '<b>Add image</b><br><input type=file accept="image/*" multiple class=f><br>' +
    '<input class=u placeholder=URL style="width:50%"> <button class=ub>Add URL</button><hr>' +
    '<b>Library</b> <button class=no>No background</button><div class=L></div><hr>' +
    '<b>Apply to</b><br>' +
    T.map(function (n) {
      return '<label style="margin-right:10px"><input type=checkbox data-t=' + n + '>' + n + '</label>';
    }).join('') +
    '<hr>Brightness <input type=range min=0 max=200 data-k=bri> <span data-v=bri></span>' +
    '<br>DevTools opacity <input type=range min=20 max=100 data-k=op> <span data-v=op></span>' +
    '<br>Fit <select data-k=fit><option>cover<option>contain<option>stretch<option>auto</select>' +
    ' Pos <select data-k=pos><option>center<option>top<option>bottom<option>left<option>right</select>' +
    ' <label><input type=checkbox data-k=rep>repeat</label><hr>' +
    '<b>White panels</b><br><label><input type=checkbox data-k=pw>translucent</label>' +
    ' opacity <input type=range min=0 max=100 data-k=po> <span data-v=po></span>' +
    '<br>Target <select data-k=pm><option value=light>light colors<option value=all>all colors</select><hr>' +
    '<b>Console rows</b><br><label><input type=checkbox data-k=row>row bg</label>' +
    ' <select data-k=rc><option value=w>white<option value=b>black</select>' +
    ' <input type=range min=0 max=100 data-k=ra> <span data-v=ra></span>' +
    '<br>Text <select data-k=tx><option value="">default<option value=w>white<option value=b>black</select><hr>' +
    '<button class=rs>Reset settings</button></div>';

  var B = new eruda.Tool();
  B.name = 'BG';
  B.init = function (e) {
    this._$el = e;
    e.html(h);
    var r = e[0], L = r.querySelector('.L');
    r.style.cssText += ';overflow-y:auto;-webkit-overflow-scrolling:touch;height:100%;box-sizing:border-box;touch-action:pan-y';

    function sy() {
      r.querySelectorAll('[data-t]').forEach(function (x) { x.checked = !!S.t[x.dataset.t]; });
      r.querySelectorAll('[data-k]').forEach(function (x) {
        var v = S[x.dataset.k];
        if (x.type == 'checkbox') x.checked = !!v; else x.value = v;
      });
      r.querySelectorAll('[data-v]').forEach(function (x) { x.textContent = S[x.dataset.v]; });
    }

    function rl() {
      q('readonly', function (s) { return s.getAll(); }).then(function (a) {
        var items = DL.map(function (x, i) { return { id: 'd' + i, t: x.t, def: 1 }; })
          .concat(a.map(function (x) { return { id: x.id, t: x.t }; }));
        L.innerHTML = items.map(function (x) {
          return '<div data-i=' + x.id + ' style="position:relative;display:inline-block;width:72px;height:72px;margin:4px;' +
            'border:2px solid ' + (String(x.id) == String(S.cur) ? '#09f' : '#999') + ';' +
            'background:url(\'' + x.t + '\') center/cover">' +
            (x.def ? '' : '<span data-d=' + x.id + ' style="position:absolute;top:0;right:0;background:#000a;color:#fff;padding:0 7px;line-height:1.5">x</span>') +
            '</div>';
        }).join('') || '(empty)';
      }).catch(function (err) { L.textContent = 'DB error: ' + err; });
    }

    function add(d, t) {
      q('readwrite', function (s) { return s.add({ d: d, t: t }); }).then(function (id) {
        img = d; S.cur = id; sv(); ap(); rl();
      }).catch(function (err) { alert('save failed: ' + err); });
    }

    function rz(im, m, Q) {
      var k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = im.width * k; c.height = im.height * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', Q);
    }

    sy(); rl();

    r.oninput = r.onchange = function (ev) {
      var x = ev.target, k = x.dataset.k;
      if (x.dataset.t) { S.t[x.dataset.t] = x.checked ? 1 : 0; }
      else if (k) { S[k] = x.type == 'checkbox' ? (x.checked ? 1 : 0) : x.type == 'range' ? +x.value : x.value; }
      else return;
      sv(); ap(); sy();
    };

    r.querySelector('.f').onchange = function () {
      var fs = [].slice.call(this.files); this.value = '';
      fs.forEach(function (f) {
        var fr = new FileReader();
        fr.onload = function () {
          var m = new Image();
          m.onload = function () { add(rz(m, 1600, .85), rz(m, 140, .7)); };
          m.src = fr.result;
        };
        fr.readAsDataURL(f);
      });
    };

    r.querySelector('.ub').onclick = function () {
      var i = r.querySelector('.u'), v = i.value.trim();
      if (v) { add(v, v); i.value = ''; }
    };

    r.querySelector('.no').onclick = function () { img = ''; S.cur = 0; sv(); ap(); rl(); };

    L.onclick = function (ev) {
      var d = ev.target.dataset.d, raw = d || ev.target.dataset.i;
      if (!raw) return;
      var id = isDef(raw) ? raw : +raw;
      if (d) {
        q('readwrite', function (s) { return s.delete(id); }).then(function () {
          if (String(S.cur) == String(id)) { S.cur = 0; img = ''; sv(); ap(); }
          rl();
        });
      } else {
        getImg(id).then(function (u) {
          if (u) { img = u; S.cur = id; sv(); ap(); rl(); }
        });
      }
    };

    r.querySelector('.rs').onclick = function () {
      var c = S.cur; S = def(); S.cur = c; sv(); ap(); sy();
    };
  };

  try { eruda.add(B); } catch (e) { alert('BG error: ' + e); }
})();
