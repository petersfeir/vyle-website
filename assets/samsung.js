// Samsung's browser only. Its dark mode repaints every page colour (cream turns black, navy shifts) and ignores the page's own
// "dark" setting. Here each coloured part is painted in plain black or white, and a filter sets VYLE's exact colour after the
// browser is done with it. Every other browser never loads this file. Used by vylelb.com, the client portal and the shop.
(function () {
  if (window.vyleLock) return;
  var D = document, H = D.documentElement, NS = 'http://www.w3.org/2000/svg';
  var react = !!window.vyleReact; // on the shop, text can't be wrapped
  var MEDIA = 'img,video,iframe,canvas,picture,object,embed,audio';
  var SKIP = MEDIA + ',script,style,noscript,template,option,source,br,sb-l,link,meta';
  var FIELD = 'input,textarea,select';
  // Classes that only move or fade things. No colour changes with them, so nothing to redo.
  var MOTION = /^(in|is-in|dealt|flip|past-hero|at-foot|menu-on|bounce|is-on|go|vyle-anim|dragging|drag|loaded|playing|open|is-visible|out|show)$/;
  var defs, sheet, made = {}, rules = {}, n = 0, ro;

  function parse(c) {
    if (!c) return null;
    var m = c.match(/^rgba?\(([^)]+)\)/), v;
    if (m) { v = m[1].split(/[\s,\/]+/).map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
    m = c.match(/^color\(srgb ([^)]+)\)/);
    if (m) { v = m[1].split(/[\s\/]+/).map(parseFloat); return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1].map(function (x, i) { return i < 3 ? Math.round(x) : x; }); }
    m = c.match(/^oklab\(([^)]+)\)/); // the shop's see-through lines are written this way
    if (m) {
      v = m[1].split(/[\s\/]+/).map(parseFloat);
      var l = Math.pow(v[0] + .3963377774 * v[1] + .2158037573 * v[2], 3), q = Math.pow(v[0] - .1055613458 * v[1] - .0638541728 * v[2], 3), z = Math.pow(v[0] - .0894841775 * v[1] - 1.291485548 * v[2], 3);
      return [4.0767416621 * l - 3.3077115913 * q + .2309699292 * z, -1.2684380046 * l + 2.6097574011 * q - .3413193965 * z, -.0041960863 * l - .7034186147 * q + 1.707614701 * z].map(function (x) {
        x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055));
      }).concat(v.length > 3 ? v[3] : 1);
    }
    return null;
  }
  function same(a, b) { return a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 7; }
  function f4(v) { return +(v / 255).toFixed(4); }
  function flat(x, a) { return 'rgba(' + x + ',' + x + ',' + x + ',' + +a.toFixed(3) + ')'; }

  // ---- filters
  function filter(id, region, body) {
    if (!made[id]) { made[id] = 1; var t = D.createElementNS(NS, 'g'); t.innerHTML = '<filter id="' + id + '" ' + region + ' color-interpolation-filters="sRGB">' + body + '</filter>'; defs.appendChild(t.firstChild); }
    return 'url(#' + id + ')';
  }
  var BOX = 'x="0" y="0" width="1" height="1"', WIDE = 'x="-3%" y="-25%" width="106%" height="150%"', SMALL = 'x="-60%" y="-60%" width="220%" height="220%"';
  function mono(c, kind) { // whatever is there takes this colour
    var id = 'sb1' + (kind || 'w') + c.slice(0, 3).join('-');
    return filter(id, kind === 'b' ? BOX : kind === 's' ? SMALL : WIDE, '<feColorMatrix values="0 0 0 0 ' + f4(c[0]) + ' 0 0 0 0 ' + f4(c[1]) + ' 0 0 0 0 ' + f4(c[2]) + ' 0 0 0 1 0"/>');
  }
  function row(a, b, on) { return on === 'b' ? '0 0 ' + (f4(b) - f4(a)).toFixed(4) + ' 0 ' + f4(a) : (f4(b) - f4(a)).toFixed(4) + ' 0 0 0 ' + f4(a); }
  function duo(k, w, kind) { // black takes colour k, white takes colour w
    var g = '.45 .45 .45 0 -.17 ';
    return filter('sb2' + (kind || 'b') + k.slice(0, 3).join('-') + '_' + w.slice(0, 3).join('-'), kind === 's' ? SMALL : 'x="-1%" y="-4%" width="102%" height="108%"',
      '<feColorMatrix values="' + g + g + g + '0 0 0 1 0"/><feColorMatrix values="' + row(k[0], w[0]) + ' ' + row(k[1], w[1]) + ' ' + row(k[2], w[2]) + ' 0 0 0 1 0"/>');
  }
  function pair(w, y) { // two text colours in one line: white takes w, yellow takes y
    return filter('sb3' + w.slice(0, 3).join('-') + '_' + y.slice(0, 3).join('-'), WIDE,
      '<feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 4 0 -.4 0 0 0 1 0"/><feColorMatrix values="' + row(y[0], w[0], 'b') + ' ' + row(y[1], w[1], 'b') + ' ' + row(y[2], w[2], 'b') + ' 0 0 0 1 0"/>');
  }

  // ---- one rule per look
  function put(el, main, before, after, kids) {
    var key = main + '|' + (before || '') + '|' + (after || '') + '|' + (kids || ''), id = rules[key];
    if (!id) {
      id = rules[key] = 's' + (++n);
      var S = '[data-sb~="' + id + '"]';
      [[S, main], [S + '::before', before], [S + '::after', after], [S + ' *', kids]].forEach(function (r) {
        if (r[1]) sheet.insertRule('html ' + r[0] + '{' + r[1].replace(/;/g, '!important;') + '}', sheet.cssRules.length);
      });
    }
    var had = el.getAttribute('data-sb');
    el.setAttribute('data-sb', had ? had + ' ' + id : id);
  }

  // ---- what is painted
  function borders(s) {
    var o = null;
    ['Top', 'Right', 'Bottom', 'Left'].forEach(function (k) { var w = parseFloat(s['border' + k + 'Width']); if (w > 0 && s['border' + k + 'Style'] !== 'none') { var c = parse(s['border' + k + 'Color']); if (c && c[3] > 0) { o = o || { c: c, w: [0, 0, 0, 0] }; o.w[['Top', 'Right', 'Bottom', 'Left'].indexOf(k)] = w; } } });
    return o;
  }
  // The background as one colour with its see-through steps: {c, css} or null
  function paint(s) {
    var c = parse(s.backgroundColor), g = s.backgroundImage, has = c && c[3] > 0, grad = g && g !== 'none' && /gradient/.test(g) && !/url\(/.test(g), pic = g && /url\(/.test(g);
    if (!has && !grad) return pic ? { pic: 1 } : null;
    if (pic) return { pic: 1 };
    var base = has ? c : null, mixed = false, css = '';
    if (grad) {
      css = g.replace(/rgba?\([^)]+\)|color\(srgb [^)]+\)|oklab\([^)]+\)/g, function (m) { var p = parse(m); if (p[3] > 0) { if (!base) base = p; else if (!same(base, p)) mixed = true; } return flat(0, p[3]); });
    }
    if (!base) return null;
    return { c: base, css: (css ? css + (has ? ',' : '') : '') + (has ? flat(0, c[3]) : ''), a: has ? c[3] : 1, mixed: mixed, grad: grad, size: s.backgroundSize, pos: s.backgroundPosition, rep: s.backgroundRepeat };
  }
  function bgCss(p) { return 'background:' + p.css + ';' + (p.grad ? 'background-size:' + p.size + ';background-position:' + p.pos + ';background-repeat:' + p.rep + ';' : ''); }
  function ownText(el) { for (var k = el.firstChild; k; k = k.nextSibling) if (k.nodeType === 3 && /\S/.test(k.nodeValue)) return true; return false; }
  function emoji(el) { return /\p{Emoji_Presentation}|\uFE0F/u.test(el.textContent); }
  function pseudo(el, w) { var s = getComputedStyle(el, w); return s.content && s.content !== 'none' && s.content !== 'normal' && s.display !== 'none' ? s : null; }
  function words(s) { return s && /[^"'\s]/.test(s.content.replace(/^(["'])([\s\S]*)\1$/, '$2')) && !/^url|^counter\(\s*\)/.test(s.content); }

  // One svg colour, or null
  function ink(svg, s) {
    var c = null, ok = true;
    svg.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse,text,use').forEach(function (e) {
      var t = getComputedStyle(e), line = t.stroke !== 'none' && t.fill === 'rgb(0, 0, 0)' && !e.closest('[fill]'); // a drawn line has no filling
      [line ? 'none' : t.fill, t.stroke].forEach(function (v, i) { if (v === 'none' || (i && parseFloat(t.strokeWidth) === 0)) return; var p = parse(v); if (!p) { ok = false; return; } if (!p[3]) return; if (!c) c = p; else if (!same(c, p)) ok = false; });
    });
    return ok ? c || parse(s.color) : null;
  }
  // Every word and icon inside in one colour, with no boxes or pictures among them?  -> {c} or null
  function plain(el, s) {
    var c = null, bad = false, others = [];
    function take(v) { if (!v || !v[3]) return; if (!c) c = v; else if (!same(c, v)) bad = true; }
    if (ownText(el)) take(parse(s.color));
    ['::before', '::after'].forEach(function (w) { var p = pseudo(el, w); if (!p) return; var b = paint(p), d = borders(p); if (b) { if (b.pic || b.mixed) bad = true; else take(b.c); } if (d) take(d.c); if (words(p)) take(parse(p.color)); });
    (function go(e) {
      for (var k = e.firstElementChild; k && !bad; k = k.nextElementSibling) {
        if (k.matches(MEDIA + ',' + FIELD)) { bad = true; return; }
        if (k.matches(SKIP)) continue;
        var t = getComputedStyle(k);
        if (k.tagName.toLowerCase() === 'svg') { var i = ink(k, t); if (!i) bad = true; else { take(i); others.push(k); } continue; }
        if (paint(t) || borders(t) || t.position === 'fixed' || t.backdropFilter && t.backdropFilter !== 'none') { bad = true; return; }
        var b = pseudo(k, '::before'), a = pseudo(k, '::after');
        if ([b, a].some(function (p) { return p && (paint(p) || borders(p) || (words(p) && !same(parse(p.color), c || parse(p.color)))); })) { bad = true; return; }
        if (ownText(k)) take(parse(t.color));
        go(k);
      }
    })(el);
    return bad ? null : { c: c };
  }
  // A soft shadow must not take the element's colour: it is drawn after the filter instead
  function shade(s, c) {
    var m = s.boxShadow && s.boxShadow !== 'none' && s.animationName === 'none' && s.boxShadow.match(/^(rgba?\([^)]+\)|color\(srgb [^)]+\)) (-?[\d.]+px -?[\d.]+px [\d.]+px) 0px$/), k = m && parse(m[1]);
    return k && !same(k, c) ? ['box-shadow:none;', ' drop-shadow(' + m[2] + ' ' + m[1] + ')'] : ['', ''];
  }
  function glow(s) { // the same for a shadow under words
    var m = s.textShadow && s.textShadow !== 'none' && s.textShadow.match(/^(rgba?\([^)]+\)) (-?[\d.]+px -?[\d.]+px [\d.]+px)$/);
    return m ? ['text-shadow:none;', ' drop-shadow(' + m[2] + ' ' + m[1] + ')'] : ['', ''];
  }
  function small(el) { return el.offsetWidth && el.offsetWidth < 130 ? 's' : ''; }

  // ---- lock one element, then what is inside it
  function visit(el) {
    if (el.nodeType !== 1 || el.matches(SKIP) || el.id === 'sb-defs') return;
    var s = getComputedStyle(el), tag = el.tagName.toLowerCase();
    if (s.filter !== 'none' && /url\(/.test(s.filter)) return;
    if (tag === 'svg') { var i = ink(el, s); if (i) put(el, 'filter:' + mono(i, 's') + ';'); return; }
    if (el.matches(FIELD)) return field(el, s);
    var bg = paint(s), bd = borders(s), text = ownText(el), p = plain(el, s);
    var B = pseudo(el, '::before'), A = pseudo(el, '::after');
    // Glass: the blurred page behind must not go through the colour filter
    var glass = s.backdropFilter && s.backdropFilter !== 'none', still = glass ? '-webkit-backdrop-filter:none;backdrop-filter:none;' : '';
    var paintable = bg && !bg.pic && !bg.mixed;

    // Nothing inside: a line, a dot, a shade
    if (!text && !el.firstElementChild && !B && !A) {
      if (paintable && !bd) put(el, bgCss(bg) + 'filter:' + mono(bg.c, small(el) || 'b') + ';');
      else if (!bg && bd) put(el, 'border-color:' + flat(255, bd.c[3]) + ';filter:' + mono(bd.c, small(el) || 'b') + ';');
      else if (paintable && bd) put(el, bgCss(bg) + 'border-color:' + (same(bg.c, bd.c) ? flat(0, bd.c[3]) : flat(255, bd.c[3])) + ';filter:' + duo(bg.c, same(bg.c, bd.c) ? [255, 255, 255] : bd.c, small(el)) + ';');
      return;
    }
    // Words (and icons) in one colour, on nothing, or on one colour
    if (p && p.c && !emoji(el) && !el.matches('body,main,section,header,footer,nav,dialog,form')) {
      if (!bg && (!bd || same(bd.c, p.c))) { var gl = glow(s); put(el, edge(bd) + gl[0] + 'filter:' + mono(p.c, small(el)) + gl[1] + ';'); return; }
      if (paintable && !bg.grad && (!glass || react || !text) && (!bd || (same(bd.c, p.c) && bd.c[3] > .75) || same(bd.c, bg.c))) {
        var t = parse(s.color), white = 'color:' + flat(255, t ? t[3] : 1) + ';';
        var sh = shade(s, bg.c);
        put(el, still + bgCss(bg) + (bd ? same(bd.c, bg.c) ? 'border-color:transparent;' : edge(bd) : '') + white + (bg.c[0] + bg.c[1] + bg.c[2] > 380 ? 'outline-color:transparent;' : '') + sh[0] + 'filter:' + duo(bg.c, p.c, small(el)) + sh[1] + ';',
          B && twoTone(B, bg.c), A && twoTone(A, bg.c), 'color:#fff;');
        return;
      }
    }
    // A box with different things in it: its colour moves to a layer behind them
    if (paintable || (bd && !bg)) box(el, s, paintable ? bg : null, bd, B, A);
    if (B) shape(el, B, 0); if (A) shape(el, A, 1);
    if (text && !emoji(el)) loose(el, s);
    for (var k = el.firstElementChild, next; k; k = next) { next = k.nextElementSibling; if (!k.hasAttribute('data-sb2')) visit(k); }
  }
  function edge(bd) { return bd ? 'border-color:' + flat(255, bd.c[3]) + ';' : ''; }
  function twoTone(s, bg) { var b = paint(s), d = borders(s), c = ''; if (b && !b.pic) c += b.grad ? 'background:' + b.css.replace(/rgba\(0,0,0,/g, 'rgba(255,255,255,') + ';' : 'background:' + flat(same(b.c, bg) ? 0 : 255, b.a) + ';'; if (d) c += 'border-color:' + flat(same(d.c, bg) ? 0 : 255, d.c[3]) + ';'; if (words(s)) c += 'color:#fff;'; return c; }

  // ::before and ::after that draw something
  function shape(el, s, after) {
    var b = paint(s), d = borders(s), w = words(s), t = parse(s.color), css = '';
    if (b && (b.pic || b.mixed)) return;
    if (b && !d && !w) css = bgCss(b) + 'filter:' + mono(b.c, parseFloat(s.width) < 130 ? 's' : 'b') + ';';
    else if (d && !b && (!w || same(t, d.c))) css = 'border-color:' + flat(255, d.c[3]) + ';filter:' + mono(d.c, 's') + ';';
    else if (w && !b && !d) css = 'filter:' + mono(t, 's') + ';';
    else if (b) { var x = w ? t : d.c; css = bgCss(b) + (d ? 'border-color:' + flat(same(d.c, b.c) ? 0 : 255, d.c[3]) + ';' : '') + (w ? 'color:#fff;' : '') + 'filter:' + duo(b.c, x, 's') + ';'; }
    if (css) put(el, '', after ? '' : css, after ? css : '');
  }

  function box(el, s, bg, bd, B, A) {
    if (el === D.body || el === H) return;
    var scrolls = /(auto|scroll)/.test(s.overflowY), clips = s.overflowX !== 'visible' || s.overflowY !== 'visible', css = '', w = bd ? bd.w : [0, 0, 0, 0];
    var ring = bg && !bd && s.boxShadow.match(/(rgba?\([^)]+\)) 0px 0px 0px ([\d.]+)px inset/); // a thin line drawn as an inner shadow
    if (ring) { ring = [parse(ring[1]), +ring[2]]; css += 'outline:' + ring[1] + 'px solid rgba(' + ring[0].slice(0, 3).map(function (x) { return Math.round(x * .8); }) + ',' + Math.min(1, ring[0][3] / .8).toFixed(3) + ');outline-offset:-' + ring[1] + 'px;'; }
    if (bg) css += 'background:none;isolation:isolate;' + (s.position === 'static' ? 'position:relative;' : '');
    if (bd) {
      // Borders get darker there. An outline in a slightly softer shade, a little stronger, does not.
      var all = w[0] && w[1] && w[2] && w[3];
      if (bg && same(bg.c, bd.c)) { // the edge has the card's own colour: let the layer reach under it
        css += 'border-color:transparent;'; bd = null;
        if (s.overflowX === 'hidden' && s.overflowY === 'hidden') { css += 'overflow:clip;overflow-clip-margin:' + Math.max.apply(0, w) + 'px;'; clips = false; }
      }
      else if (all && (clips || bd.c[3] < .75)) { var k = .8, a = Math.min(1, bd.c[3] / k), soft = bd.c[3] < .75; css += 'border-color:transparent;outline:' + w[0] + 'px solid ' + (soft ? 'rgba(' + [0, 1, 2].map(function (i) { return Math.round(bd.c[i] * k); }) + ',' + a.toFixed(3) + ')' : 'rgba(' + bd.c + ')') + ';outline-offset:-' + w[0] + 'px;'; bd = null; }
      else css += 'border-color:transparent;' + (bg ? '' : 'isolation:isolate;' + (s.position === 'static' ? 'position:relative;' : ''));
    }
    var L = '';
    if (bg || bd) {
      L = 'content:"";position:absolute;pointer-events:none;z-index:-1;box-sizing:border-box;margin:0;opacity:1;transform:none;width:auto;height:auto;display:block;border-radius:inherit;inset:' + (clips ? '0' : w.map(function (x) { return -x + 'px'; }).join(' ')) + ';';
      if (bg) L += bgCss(bg);
      if (bd) L += 'border-style:solid;border-width:' + w.join('px ') + 'px;border-color:' + flat(255, bd.c[3]) + ';';
      L += 'filter:' + (bg && bd ? duo(bg.c, bd.c) : mono(bg ? bg.c : bd.c, 'b')) + ';';
    }
    if (!L) { if (css) put(el, css); return; }
    if (scrolls) { put(el, css); layer(el, s, L, true); }
    else if (!B && !react) put(el, css, L);
    else if (!B) put(el, css, L);
    else if (!A) put(el, css, '', L);
    else { put(el, css); layer(el, s, L, false); }
  }
  // A real element for the layer, where ::before and ::after are taken or the box scrolls
  function layer(el, s, L, scrolls) {
    var o = D.createElement('sb-l'); o.setAttribute('aria-hidden', 'true');
    if (!scrolls) { o.style.cssText = L.replace('content:"";', '').replace(/;/g, '!important;'); el.appendChild(o); return; }
    var i = D.createElement('sb-l'); o.appendChild(i);
    o.style.cssText = 'display:block;position:sticky;top:0;left:0;width:0;height:0;margin:0;padding:0;z-index:-1;pointer-events:none;float:none;grid-area:auto';
    i.style.cssText = L.replace('content:"";', '').replace(/inset:[^;]+;/, '').replace(/width:auto;height:auto;/, '');
    i.style.left = -parseFloat(s.paddingLeft) + 'px'; i.style.top = -parseFloat(s.paddingTop) + 'px'; i.style.right = 'auto';
    if (s.direction === 'rtl') { i.style.left = 'auto'; i.style.right = -parseFloat(s.paddingRight) + 'px'; }
    function fit() { i.style.width = el.clientWidth + 'px'; i.style.height = el.clientHeight + 'px'; }
    el.insertBefore(o, el.firstChild); fit(); if (ro) { ro.observe(el); el._sbFit = fit; }
  }

  // Loose words next to things in other colours
  function loose(el, s) {
    var c = parse(s.color); if (!c || !c[3]) return;
    if (!react) {
      Array.prototype.slice.call(el.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S/.test(t.nodeValue)) return; var w = D.createElement('sb-t'); w.setAttribute('data-sb2', ''); w.className = 'sb-t'; el.replaceChild(w, t); w.appendChild(t); put(w, 'filter:' + mono(c) + ';'); });
      return;
    }
    // On the shop: two colours in one line, told apart by white and yellow
    var y = null, ok = true, list = [];
    el.querySelectorAll('*').forEach(function (k) { if (k.matches(SKIP)) { if (k.matches(MEDIA)) ok = false; return; } var t = getComputedStyle(k); if (paint(t) || borders(t)) ok = false; if (!ownText(k)) return; var x = parse(t.color); if (same(x, c)) return; if (!y) y = x; else if (!same(y, x)) ok = false; list.push(k); });
    if (ok && y) { put(el, 'color:' + flat(255, c[3]) + ';filter:' + pair(c, y) + ';'); list.forEach(function (k) { put(k, 'color:#ff0;'); }); el.setAttribute('data-sb3', ''); }
    else (window.vyleLockMiss = window.vyleLockMiss || []).push(el.className + ' ' + el.textContent.slice(0, 40));
  }

  function field(el, s) {
    var bg = paint(s), bd = borders(s), c = parse(s.color), t = (el.type || '').toLowerCase();
    if (!c || /^(checkbox|radio|range|file|hidden|image)$/.test(t) || (bg && bg.pic)) return;
    var base = bg && bg.a > .5 ? bg.c : [12, 41, 82];
    function mix(x) { return Math.max(0, Math.min(1, (x[1] - base[1]) / ((c[1] - base[1]) || 1))); }
    var ps = getComputedStyle(el, '::placeholder'), ph = parse(ps.color); if (ph) ph[3] *= parseFloat(ps.opacity); var red = !bg && bd && bd.c[3] > .75 && !same(bd.c, c), id = 'p' + (ph ? Math.round(mix(ph) * ph[3] * 100) : 0);
    if (!rules[id]) { rules[id] = 1; sheet.insertRule('html [data-sbp="' + id + '"]::placeholder{color:' + flat(255, ph ? mix(ph) * ph[3] : .7) + '!important;opacity:1!important}', sheet.cssRules.length); }
    el.setAttribute('data-sbp', id);
    put(el, (bg ? 'background:' + flat(0, bg.a) + ';' : '') + 'color:' + flat(255, c[3]) + ';caret-color:#fff;' + (bd ? 'border-color:' + (red ? '#ff0' : flat(255, bg ? Math.min(1, (bd.c[3] * mix(bd.c) + .17) / 1.35 / .62) : bd.c[3] * mix(bd.c))) + ';' : '') + 'filter:' + (bg ? duo(bg.c, c) : red ? pair(c, bd.c) : mono(c)) + ';');
  }

  // ---- run
  function clean(root) {
    [root].concat(Array.prototype.slice.call(root.querySelectorAll('[data-sb],[data-sbp],[data-sb3]'))).forEach(function (e) { e.removeAttribute('data-sb'); e.removeAttribute('data-sbp'); e.removeAttribute('data-sb3'); });
    root.querySelectorAll('sb-l').forEach(function (e) { if (e.parentNode) e.remove(); });
    if (!react) root.querySelectorAll('.sb-t').forEach(function (w) { while (w.firstChild) w.parentNode.insertBefore(w.firstChild, w); w.remove(); });
  }
  var busy = false, obs;
  function run(roots) {
    busy = true; H.classList.add('sb-read');
    roots.forEach(clean); roots.forEach(visit);
    void H.offsetHeight; H.classList.remove('sb-read');
    if (obs) obs.takeRecords(); busy = false;
  }
  function rootOf(e) { // redo from the outermost locked piece that holds this one
    var r = e, k = e; while ((k = k.parentElement) && k !== D.body) if (k.hasAttribute('data-sb') && /url\(/.test(getComputedStyle(k).filter)) r = k; return r;
  }
  function words2(l) { for (var i = 0; i < l.length; i++) if (l[i].nodeType !== 3 && l[i].nodeType !== 8) return false; return true; }
  function onChange(list) {
    if (busy) return; var set = [];
    list.forEach(function (m) {
      var t = m.target; if (t.nodeType !== 1 || !t.isConnected || t.closest('#sb-defs,sb-l')) return;
      if (m.type === 'childList') {
        if (words2(m.addedNodes) && (t.closest('[data-sb]') === t || t.classList.contains('sb-t'))) return;
        if (!m.addedNodes.length) return;
      } else if (m.attributeName === 'class') {
        var a = (m.oldValue || '').split(/\s+/), b = (t.getAttribute('class') || '').split(/\s+/);
        if (a.filter(function (x) { return b.indexOf(x) < 0; }).concat(b.filter(function (x) { return a.indexOf(x) < 0; })).every(function (x) { return !x || MOTION.test(x); })) return;
      }
      var r = t === D.body ? null : rootOf(t);
      if (!r) { m.addedNodes.forEach(function (k) { if (k.nodeType === 1 && set.indexOf(k) < 0) set.push(k); }); return; }
      if (set.indexOf(r) < 0) set.push(r);
    });
    set = set.filter(function (e) { return !set.some(function (o) { return o !== e && o.contains(e); }); });
    if (set.length) run(set);
  }
  window.vyleLock = function () {
    if (defs) return;
    H.classList.add('sb');
    defs = D.createElementNS(NS, 'svg'); defs.id = 'sb-defs'; defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.cssText = 'position:absolute;width:0;height:0;visibility:visible!important'; D.body.appendChild(defs);
    var st = D.createElement('style'); D.head.appendChild(st); sheet = st.sheet;
    sheet.insertRule('html.sb-read *,html.sb-read *::before,html.sb-read *::after{transition:none!important}', 0);
    sheet.insertRule('.sb-t{font:inherit;letter-spacing:inherit;color:inherit}', 1);
    if (window.ResizeObserver) ro = new ResizeObserver(function (l) { l.forEach(function (e) { if (e.target._sbFit) e.target._sbFit(); }); });
    // The dark behind pop-ups
    D.querySelectorAll('dialog').forEach(function (d) {
      var had = d.classList.contains('glass');
      [0, 1].forEach(function (g) { // the same window is used with a light and a full shade
        d.classList.toggle('glass', !!g);
        var b = paint(getComputedStyle(d, '::backdrop'));
        if (b && b.c) sheet.insertRule((d.id ? '#' + d.id : 'dialog') + (g ? '.glass' : ':not(.glass)') + '::backdrop{background:none!important;box-shadow:inset 0 0 0 100vmax rgba(' + b.c.slice(0, 3) + ',' + b.a + ')!important}', sheet.cssRules.length);
      });
      d.classList.toggle('glass', had);
    });
    run([D.body]);
    obs = new MutationObserver(onChange);
    obs.observe(D.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'open', 'hidden', 'disabled', 'aria-pressed', 'aria-selected', 'aria-current', 'aria-expanded', 'aria-invalid', 'data-state', 'dir'] });
  };
  if (!react) window.vyleLock();
})();
