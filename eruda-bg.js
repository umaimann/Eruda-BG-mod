(function () {
  if (window.__ebgLoaded) return;
  if (!window.eruda) { alert('eruda is not loaded'); return; }
  window.__ebgLoaded = 1;

  var IMG_BASE = 'https://cdn.jsdelivr.net/gh/umaimann/Eruda-BG-mod@main/';
  var DEFAULTS = [
    'IMG_4360.jpeg',
    'IMG_4361.jpeg',
    'IMG_4362.jpeg',
    'IMG_4418.jpeg',
    'IMG_4420.jpeg',
    'IMG_4573.jpeg',
    'IMG_5096.jpeg',
    'IMG_5271.jpeg',
    'IMG_5408.jpeg',
    'IMG_5422.jpeg',
    'IMG_5604.jpeg',
    'IMG_5861.jpeg',
    'IMG_5932.webp',
    'IMG_5933.webp',
    'IMG_5936.webp',
    'IMG_6475.jpeg',
    'IMG_7060.jpeg'
  ];

  var fix = function (u) { return /^(https?:|data:|\/\/)/.test(u) ? u : IMG_BASE + u; };
  var DL = DEFAULTS.map(function (x) {
    if (typeof x == 'string') x = { d: x };
    return { d: fix(x.d), t: fix(x.t || x.d) };
  });

  var K = 'ebg4', PK = 'ebgp';
  var T = ['console', 'elements', 'network', 'resources', 'sources', 'info', 'snippets', 'settings'];
  var def = function () {
    return { t: { console: 1 }, bri: 100, op: 100, fit: 'cover', pos: 'center',
             rep: 0, row: 1, rc: 'w', ra: 60, tx: '', cur: 0,
             pw: 1, po: 50, pm: 'light' };
  };
  var D2 = function () {
    return { cur: 0, bri: 100, blur: 0, fit: 'cover', pos: 'center', col: '#000000', auto: 0 };
  };
  var S = def(), P2 = D2(), img = '', pimg = '';
  try { S = Object.assign(def(), JSON.parse(localStorage.getItem(K))); } catch (e) {}
  try { P2 = Object.assign(D2(), JSON.parse(localStorage.getItem(PK))); } catch (e) {}
  var sv = function () { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };
  var sv2 = function () { try { localStorage.setItem(PK, JSON.stringify(P2)); } catch (e) {} };

  var st = document.createElement('style');
  document.head.appendChild(st);
  var P = function (n) { return '.eruda-tool.eruda-' + n; };

  var RF = [];
  var rfa = function () { RF.forEach(function (f) { f(); }); };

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
  function addImg(d, t) {
    return q('readwrite', function (s) { return s.add({ d: d, t: t }); });
  }
  function del(id) {
    return q('readwrite', function (s) { return s.delete(id); }).then(function () {
      if (String(S.cur) == String(id)) { S.cur = 0; img = ''; sv(); ap(); }
      if (String(P2.cur) == String(id)) { P2.cur = 0; sv2(); }
      rfa();
    });
  }
  function tiles(cur) {
    return q('readonly', function (s) { return s.getAll(); }).then(function (a) {
      var items = DL.map(function (x, i) { return { id: 'd' + i, t: x.t, def: 1 }; })
        .concat(a.map(function (x) { return { id: x.id, t: x.t }; }));
      return items.map(function (x) {
        return '<div data-i=' + x.id + ' style="position:relative;display:inline-block;width:72px;height:72px;margin:4px;' +
          'border:2px solid ' + (String(x.id) == String(cur) ? '#09f' : '#999') + ';' +
          'background:url(\'' + x.t + '\') center/cover">' +
          (x.def ? '' : '<span data-d=' + x.id + ' style="position:absolute;top:0;right:0;background:#000a;color:#fff;padding:0 7px;line-height:1.5">x</span>') +
          '</div>';
      }).join('') || '(empty)';
    });
  }
  function tc(ev, pickFn) {
    var d = ev.target.dataset.d, raw = d || ev.target.dataset.i;
    if (!raw) return;
    var id = isDef(raw) ? raw : +raw;
    if (d) del(id); else pickFn(id);
  }
  function rz(im, m, Q) {
    var k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = im.width * k; c.height = im.height * k;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', Q);
  }
  function pick(files, cb) {
    files.forEach(function (f) {
      var fr = new FileReader();
      fr.onload = function () {
        var m = new Image();
        m.onload = function () { cb(rz(m, 1600, .85), rz(m, 140, .7)); };
        m.src = fr.result;
      };
      fr.readAsDataURL(f);
    });
  }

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

  var EX = '#eruda,[class*="eruda"],#ebgp-layer';
  var C = [], lay = null, CL = null;
  var pst = document.createElement('style');
  pst.textContent = '[data-pbg]{background:transparent !important;background-image:none !important}';
  document.head.appendChild(pst);

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function nm(el) {
    var s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    var c = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (c.length) s += '.' + c.join('.');
    return s;
  }
  function alpha(s) {
    var m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,\/]+([\d.]+)(%?))?/.exec(s);
    return m ? (m[4] == null ? 1 : (m[5] ? m[4] / 100 : +m[4])) : 0;
  }
  function clm() {
    document.querySelectorAll('[data-pbg]').forEach(function (e) { e.removeAttribute('data-pbg'); });
  }
  function scan() {
    clm();
    var vw = innerWidth, vh = innerHeight, va = vw * vh, H = document.documentElement, Bd = document.body, res = [];
    var all = [H, Bd].concat([].slice.call(Bd.querySelectorAll('*')).slice(0, 6000));
    all.forEach(function (el) {
      if (el.closest(EX)) return;
      var cs = getComputedStyle(el), rt = el == H || el == Bd;
      if (!rt && (cs.display == 'none' || cs.visibility == 'hidden')) return;
      var hc = alpha(cs.backgroundColor) > .02, hi = cs.backgroundImage != 'none';
      if (!rt && !(hc || hi)) return;
      var r = el.getBoundingClientRect();
      var w = Math.min(r.right, vw) - Math.max(r.left, 0), h = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      var cv = w > 0 && h > 0 ? w * h / va : 0;
      if (!rt && cv < .6) return;
      res.push({ el: el, on: hc || hi,
        t: nm(el) + ' ' + Math.round(cv * 100) + '% ' + (hi ? 'img ' : '') + (hc ? cs.backgroundColor : '') });
    });
    return res;
  }
  function mk() {
    C.forEach(function (c) {
      if (c.on && lay) c.el.setAttribute('data-pbg', '1'); else c.el.removeAttribute('data-pbg');
    });
  }
  function bl() {
    if (!pimg) {
      if (lay) { lay.parentNode && lay.parentNode.removeChild(lay); lay = null; }
      mk();
      return;
    }
    if (!lay) {
      lay = document.createElement('div');
      lay.id = 'ebgp-layer';
      document.documentElement.appendChild(lay);
    }
    var b = P2.bri;
    var c = b < 100 ? '0,0,0,' + (100 - b) / 100 : '255,255,255,' + (b - 100) / 125;
    var g = 'linear-gradient(rgba(' + c + '),rgba(' + c + '))';
    var z = { cover: 'cover', contain: 'contain', stretch: '100% 100%', auto: 'auto' }[P2.fit] || 'cover';
    lay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;width:100%;height:100%;' +
      'z-index:-2147483647;pointer-events:none;background-color:' + P2.col + ';' +
      'background-image:' + g + ',url("' + pimg + '");background-size:auto,' + z + ';' +
      'background-position:0 0,' + P2.pos + ';background-repeat:no-repeat;' +
      (P2.blur ? 'filter:blur(' + P2.blur + 'px);transform:scale(1.1);' : '');
    mk();
  }
  function rc() {
    if (!CL) return;
    CL.innerHTML = C.length ? C.map(function (c, i) {
      return '<div style="line-height:1.5;margin:6px 0"><label><input type=checkbox data-c=' + i + (c.on ? ' checked' : '') +
        '></label> <span data-f=' + i + ' style="word-break:break-all">' + esc(c.t) + '</span></div>';
    }).join('') : '(not scanned)';
  }
  function hl(el) {
    var o = el.style.getPropertyValue('outline'), p = el.style.getPropertyPriority('outline');
    el.style.setProperty('outline', '4px solid #f0f', 'important');
    setTimeout(function () {
      if (o) el.style.setProperty('outline', o, p); else el.style.removeProperty('outline');
    }, 1200);
  }
  function go(id) {
    getImg(id).then(function (u) {
      if (!u) return;
      pimg = u; P2.cur = id; sv2();
      if (!C.length) C = scan();
      rc(); bl(); rfa();
    });
  }

  ap();
  ob();
  if (S.cur) getImg(S.cur).then(function (d) { if (d) { img = d; ap(); } }).catch(function () {});
  if (P2.auto && P2.cur) getImg(P2.cur).then(function (u) {
    if (u) { pimg = u; C = scan(); bl(); }
  }).catch(function () {});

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

  var h2 = '<div style="padding:12px 12px 80px;line-height:2.2">' +
    '<b>Page background (beta)</b><br>' +
    '<button class=sc>Scan page</button> <button class=rm>Remove</button><br>' +
    '<span style="font-size:12px;line-height:1.4;display:block">Checked items are large backgrounds that get made transparent so the image shows through. Tap a name to flash that element.</span>' +
    '<div class=C></div><hr>' +
    '<b>Add image</b><br><input type=file accept="image/*" multiple class=f><br>' +
    '<input class=u placeholder=URL style="width:50%"> <button class=ub>Add URL</button><hr>' +
    '<b>Library</b> (tap to apply)<div class=L></div><hr>' +
    'Brightness <input type=range min=0 max=200 data-k=bri> <span data-v=bri></span>' +
    '<br>Blur <input type=range min=0 max=20 data-k=blur> <span data-v=blur></span>' +
    '<br>Fit <select data-k=fit><option>cover<option>contain<option>stretch<option>auto</select>' +
    ' Pos <select data-k=pos><option>center<option>top<option>bottom<option>left<option>right</select>' +
    '<br>Backdrop color <input type=color data-k=col>' +
    '<br><label><input type=checkbox data-k=auto>auto apply at start</label></div>';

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
      tiles(S.cur).then(function (t) { L.innerHTML = t; })
        .catch(function (err) { L.textContent = 'DB error: ' + err; });
    }
    RF.push(rl);

    function add(d, t) {
      addImg(d, t).then(function (id) {
        img = d; S.cur = id; sv(); ap(); rfa();
      }).catch(function (err) { alert('save failed: ' + err); });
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
      pick(fs, add);
    };

    r.querySelector('.ub').onclick = function () {
      var i = r.querySelector('.u'), v = i.value.trim();
      if (v) { add(v, v); i.value = ''; }
    };

    r.querySelector('.no').onclick = function () { img = ''; S.cur = 0; sv(); ap(); rl(); };

    L.onclick = function (ev) {
      tc(ev, function (id) {
        getImg(id).then(function (u) {
          if (u) { img = u; S.cur = id; sv(); ap(); rl(); }
        });
      });
    };

    r.querySelector('.rs').onclick = function () {
      var c = S.cur; S = def(); S.cur = c; sv(); ap(); sy();
    };
  };

  var B2 = new eruda.Tool();
  B2.name = 'PageBG';
  B2.init = function (e) {
    this._$el = e;
    e.html(h2);
    var r = e[0], L = r.querySelector('.L');
    CL = r.querySelector('.C');
    r.style.cssText += ';overflow-y:auto;-webkit-overflow-scrolling:touch;height:100%;box-sizing:border-box;touch-action:pan-y';

    function sy2() {
      r.querySelectorAll('[data-k]').forEach(function (x) {
        var v = P2[x.dataset.k];
        if (x.type == 'checkbox') x.checked = !!v; else x.value = v;
      });
      r.querySelectorAll('[data-v]').forEach(function (x) { x.textContent = P2[x.dataset.v]; });
    }

    function rl2() {
      tiles(P2.cur).then(function (t) { L.innerHTML = t; })
        .catch(function (err) { L.textContent = 'DB error: ' + err; });
    }
    RF.push(rl2);

    sy2(); rl2(); rc();

    r.oninput = r.onchange = function (ev) {
      var x = ev.target, k = x.dataset.k, c = x.dataset.c;
      if (c != null) { C[c].on = x.checked; mk(); return; }
      if (!k) return;
      P2[k] = x.type == 'checkbox' ? (x.checked ? 1 : 0) : x.type == 'range' ? +x.value : x.value;
      sv2(); bl(); sy2();
    };

    r.addEventListener('click', function (ev) {
      var f = ev.target.dataset.f;
      if (f != null && C[f]) hl(C[f].el);
    });

    r.querySelector('.sc').onclick = function () { C = scan(); rc(); bl(); };

    r.querySelector('.rm').onclick = function () {
      pimg = ''; P2.cur = 0; sv2();
      clm(); C = []; bl(); rc(); rfa();
    };

    r.querySelector('.f').onchange = function () {
      var fs = [].slice.call(this.files); this.value = '';
      pick(fs, function (d, t) {
        addImg(d, t).then(go).catch(function (err) { alert('save failed: ' + err); });
      });
    };

    r.querySelector('.ub').onclick = function () {
      var i = r.querySelector('.u'), v = i.value.trim();
      if (v) { addImg(v, v).then(go); i.value = ''; }
    };

    L.onclick = function (ev) { tc(ev, go); };
  };

  try { eruda.add(B); eruda.add(B2); } catch (e) { alert('BG error: ' + e); }
})();
