/* =========================================================
   LA PÂTE À MODELER : Gabriel roule des boudins, pétrit,
   découpe des formes, tamponne, ajoute des yeux…
   puis « ÇA VIT ! » : la sculpture prend vie et va sur l'étagère.
   Modèles à copier (bonhomme de neige, escargot…).
   ========================================================= */
(function (G) {
  'use strict';
  var P = G.pate = {};
  var BW = 1000, BH = 640, MS = 0.25;
  var cv, ctx, W = 0, H = 0, dpr = 1, actif = false, t0 = Date.now();
  var tw = 92, pc = 88, sbH = 76, bx = 0, by = 0, bw = 0, bh = 0, k = 1, ox = 0, oy = 0;
  var zones = [], presse = null, geste = null, regard = null, histo = [], sale = true, cache = null;
  var vue = 'planche', choixModele = false, page = 0, ecrase = null, couverture = 0, vignettes = {};
  var outil = 'rouler', taille = 1, couleur = '#FB8C00', forme = 'etoile', tampon = 'points', visage = 'yeux';
  var R_BOUDIN = [13, 22, 36], R_PETRIR = [45, 75, 115], S_FORME = [42, 70, 105], S_VISAGE = [0.7, 1, 1.45];
  var OUTILS = [
    { id: 'rouler', emo: '🖐️', mot: 'rouler', dit: 'Fais glisser ton doigt pour rouler un boudin. Touche pour une boule.' },
    { id: 'petrir', emo: '👆', mot: 'pétrir', dit: 'Frotte la pâte pour la déformer.' },
    { id: 'formes', emo: '🍪', mot: 'formes', dit: 'Choisis un emporte-pièce en bas, puis touche la planche.' },
    { id: 'tampons', emo: '🔘', mot: 'tampons', dit: 'Tamponne sur la pâte pour faire des dessins.' },
    { id: 'visages', emo: '👀', mot: 'visages', dit: 'Ajoute des yeux, une bouche, un nez !' },
    { id: 'annuler', emo: '↩️', mot: 'annuler' },
    { id: 'ecraser', emo: '🗑️', mot: 'écraser' }
  ];
  var FORMES = ['etoile', 'coeur', 'rond', 'carre', 'lune', 'goutte', 'triangle', 'fleur'];
  var TAMPONS = ['points', 'rayures', 'etoiles', 'ecailles'];
  var VISAGES = ['yeux', 'cyclope', 'sourire', 'bouche', 'nez', 'moustache'];

  function E() { return G.etat.pate; }
  function M() { return E().morceaux; }

  /* ---------- couleurs ---------- */
  var teintesCache = {};
  function teintes(c, j) {
    if (c === 'arc') {
      var h = (j * 14) % 360;
      return { base: 'hsl(' + h + ',80%,58%)', fonce: 'hsl(' + h + ',70%,40%)', clair: 'hsl(' + h + ',90%,78%)' };
    }
    if (teintesCache[c]) return teintesCache[c];
    var r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16);
    function m(t, w) { return 'rgb(' + Math.round(r + (t - r) * w) + ',' + Math.round(g + (t - g) * w) + ',' + Math.round(b + (t - b) * w) + ')'; }
    teintesCache[c] = { base: c, fonce: m(0, 0.3), clair: m(255, 0.45) };
    return teintesCache[c];
  }

  /* ---------- formes des emporte-pièces (rayon 1, centrées) ---------- */
  function chemin(c, f) {
    var i, a;
    c.beginPath();
    if (f === 'rond') c.arc(0, 0, 1, 0, 7);
    else if (f === 'carre') {
      var q = 0.82, rr = 0.25;
      c.moveTo(-q + rr, -q); c.lineTo(q - rr, -q); c.quadraticCurveTo(q, -q, q, -q + rr); c.lineTo(q, q - rr); c.quadraticCurveTo(q, q, q - rr, q);
      c.lineTo(-q + rr, q); c.quadraticCurveTo(-q, q, -q, q - rr); c.lineTo(-q, -q + rr); c.quadraticCurveTo(-q, -q, -q + rr, -q);
    } else if (f === 'etoile' || f === 'petite') {
      for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var rr2 = i % 2 ? 0.45 : 1; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    } else if (f === 'coeur') {
      c.moveTo(0, 0.9); c.bezierCurveTo(-1.3, 0.05, -0.75, -1.05, 0, -0.42); c.bezierCurveTo(0.75, -1.05, 1.3, 0.05, 0, 0.9);
    } else if (f === 'lune') {
      c.arc(0, 0, 1, 0.75, 5.53, false); c.arc(0.45, -0.1, 0.78, 4.9, 1.2, true);
    } else if (f === 'goutte') {
      c.moveTo(0, -1); c.bezierCurveTo(0.25, -0.45, 0.8, 0, 0.8, 0.35); c.arc(0, 0.35, 0.8, 0, Math.PI, false); c.bezierCurveTo(-0.8, 0, -0.25, -0.45, 0, -1);
    } else if (f === 'triangle') {
      c.moveTo(0, -0.95); c.quadraticCurveTo(0.1, -1, 0.15, -0.85); c.lineTo(0.95, 0.65); c.quadraticCurveTo(1, 0.8, 0.8, 0.8);
      c.lineTo(-0.8, 0.8); c.quadraticCurveTo(-1, 0.8, -0.95, 0.65); c.lineTo(-0.15, -0.85); c.quadraticCurveTo(-0.1, -1, 0, -0.95);
    } else if (f === 'fleur') {
      for (i = 0; i < 5; i++) { a = -Math.PI / 2 + i * 2 * Math.PI / 5; c.moveTo(Math.cos(a) * 0.55 + 0.45, Math.sin(a) * 0.55); c.arc(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.45, 0, 7); }
      c.moveTo(0.5, 0); c.arc(0, 0, 0.5, 0, 7);
    }
  }

  /* ---------- dessin de la pâte ---------- */
  var PASSES = [
    { dx: 0.14, dy: 0.24, w: 2, ombre: true },
    { dx: 0, dy: 0, w: 2, t: 'fonce' },
    { dx: -0.05, dy: -0.07, w: 1.7, t: 'base' },
    { dx: -0.22, dy: -0.3, w: 0.75, t: 'clair', a: 0.85 },
    { dx: -0.32, dy: -0.42, w: 0.22, blanc: true, a: 0.5 }
  ];
  function boudin(c, m) {
    var p = m.p, n = p.length / 2, r = m.r;
    c.lineCap = 'round'; c.lineJoin = 'round';
    PASSES.forEach(function (ps) {
      c.globalAlpha = ps.a || 1; c.lineWidth = ps.w * r;
      var col = ps.ombre ? 'rgba(70,40,30,0.25)' : (ps.blanc ? '#fff' : null);
      if (m.c !== 'arc' || col) {
        c.strokeStyle = col || teintes(m.c)[ps.t];
        c.beginPath(); c.moveTo(p[0] + ps.dx * r, p[1] + ps.dy * r);
        if (n === 1) c.lineTo(p[0] + ps.dx * r + 0.1, p[1] + ps.dy * r);
        for (var j = 1; j < n; j++) c.lineTo(p[2 * j] + ps.dx * r, p[2 * j + 1] + ps.dy * r);
        c.stroke();
      } else {
        for (var i = 0; i < Math.max(1, n - 1); i++) {
          c.strokeStyle = teintes('arc', i)[ps.t];
          var a = Math.min(i + 1, n - 1);
          c.beginPath(); c.moveTo(p[2 * i] + ps.dx * r, p[2 * i + 1] + ps.dy * r); c.lineTo(p[2 * a] + ps.dx * r + 0.1, p[2 * a + 1] + ps.dy * r); c.stroke();
        }
      }
    });
    c.globalAlpha = 1;
  }
  function formeArgile(c, m) {
    var t = teintes(m.c === 'arc' ? '#FB8C00' : m.c, 0);
    if (m.c === 'arc') t = teintes('arc', Math.round(m.x / 10));
    c.save(); c.translate(m.x, m.y); c.rotate(m.a || 0); c.scale(m.s, m.s);
    c.save(); c.translate(0.1, 0.16); chemin(c, m.f); c.fillStyle = 'rgba(70,40,30,0.25)'; c.fill(); c.restore();
    chemin(c, m.f); c.fillStyle = t.fonce; c.fill();
    c.save(); c.translate(-0.04, -0.06); c.scale(0.9, 0.9); chemin(c, m.f); c.fillStyle = t.base; c.fill(); c.restore();
    c.save(); c.translate(-0.2, -0.25); c.scale(0.55, 0.55); chemin(c, m.f); c.globalAlpha = 0.45; c.fillStyle = t.clair; c.fill(); c.restore();
    c.restore();
  }
  function marque(c, kind, x, y, s, clair) {
    c.beginPath();
    if (kind === 'points') c.arc(x, y, s, 0, 7);
    else if (kind === 'rayures') { c.moveTo(x - s * 1.6, y); c.lineTo(x + s * 1.6, y); }
    else if (kind === 'etoiles') { c.save(); c.translate(x, y); c.scale(s * 1.3, s * 1.3); chemin(c, 'petite'); c.restore(); }
    else c.arc(x, y + s * 0.6, s * 1.3, Math.PI * 1.1, Math.PI * 1.9);
    if (kind === 'rayures' || kind === 'ecailles') { c.lineWidth = s * 0.8; c.lineCap = 'round'; c.strokeStyle = clair ? 'rgba(255,255,255,0.4)' : 'rgba(50,25,15,0.32)'; c.stroke(); }
    else { c.fillStyle = clair ? 'rgba(255,255,255,0.4)' : 'rgba(50,25,15,0.32)'; c.fill(); }
  }
  function tamponArgile(c, m) {
    for (var j = 0; j < m.d.length; j += 2) {
      marque(c, m.s, m.d[j] + m.r * 0.25, m.d[j + 1] + m.r * 0.3, m.r, true);
      marque(c, m.s, m.d[j], m.d[j + 1], m.r, false);
    }
  }
  function oeil(c, x, y, r, opt) {
    c.fillStyle = 'rgba(70,40,30,0.25)'; c.beginPath(); c.arc(x + r * 0.12, y + r * 0.2, r, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.lineWidth = r * 0.14; c.strokeStyle = '#3E2723'; c.stroke();
    if (opt.cligne) { c.beginPath(); c.moveTo(x - r * 0.8, y); c.quadraticCurveTo(x, y + r * 0.6, x + r * 0.8, y); c.lineWidth = r * 0.22; c.stroke(); return; }
    var dx = 0, dy = 0, g = opt.regard;
    if (g) { var d = Math.sqrt((g.x - x) * (g.x - x) + (g.y - y) * (g.y - y)) || 1; dx = (g.x - x) / d * r * 0.42; dy = (g.y - y) / d * r * 0.42; }
    c.fillStyle = '#212121'; c.beginPath(); c.arc(x + dx, y + dy, r * 0.48, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + dx - r * 0.16, y + dy - r * 0.18, r * 0.14, 0, 7); c.fill();
  }
  function visageArgile(c, m, opt) {
    var x = m.x, y = m.y, s = m.s;
    if (m.v === 'yeux') { oeil(c, x - 25 * s, y, 21 * s, opt); oeil(c, x + 25 * s, y, 21 * s, opt); }
    else if (m.v === 'cyclope') oeil(c, x, y, 34 * s, opt);
    else if (m.v === 'nez') boudin(c, { c: m.c || '#F48FB1', r: 15 * s, p: [x, y] });
    else if (m.v === 'sourire') {
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(70,40,30,0.25)'; c.lineWidth = 10 * s; c.beginPath(); c.arc(x + 2 * s, y - 24 * s, 40 * s, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
      c.strokeStyle = '#7B1F1F'; c.lineWidth = 9 * s; c.beginPath(); c.arc(x, y - 27 * s, 40 * s, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
    } else if (m.v === 'bouche') {
      c.fillStyle = '#5D1A1A'; c.beginPath(); c.ellipse(x, y, 20 * s, 25 * s, 0, 0, 7); c.fill();
      c.fillStyle = '#F06292'; c.beginPath(); c.ellipse(x, y + 12 * s, 13 * s, 9 * s, 0, 0, 7); c.fill();
      c.lineWidth = 4 * s; c.strokeStyle = '#3E2723'; c.beginPath(); c.ellipse(x, y, 20 * s, 25 * s, 0, 0, 7); c.stroke();
    } else if (m.v === 'moustache') {
      [-1, 1].forEach(function (sg) {
        boudin(c, { c: '#4E342E', r: 7 * s, p: [x, y, x + sg * 18 * s, y - 6 * s, x + sg * 36 * s, y - 2 * s, x + sg * 48 * s, y - 12 * s, x + sg * 46 * s, y - 22 * s] });
      });
    }
  }
  /* toute une sculpture, en unités de planche */
  function dessinerSculpture(c, liste, opt) {
    opt = opt || {};
    liste.forEach(function (m) {
      if (m.t === 'b') boudin(c, m);
      else if (m.t === 'f') formeArgile(c, m);
      else if (m.t === 'm') tamponArgile(c, m);
      else if (m.t === 'v') visageArgile(c, m, opt);
    });
  }
  function boite(liste) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    function e(x, y, r) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
    liste.forEach(function (m) {
      if (m.t === 'b') for (var j = 0; j < m.p.length; j += 2) e(m.p[j], m.p[j + 1], m.r * 1.2);
      else if (m.t === 'f') e(m.x, m.y, m.s * 1.15);
      else if (m.t === 'm') for (var i = 0; i < m.d.length; i += 2) e(m.d[i], m.d[i + 1], m.r * 2);
      else e(m.x, m.y, 50 * m.s);
    });
    if (x0 > x1) return { x: 0, y: 0, w: BW, h: BH };
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  /* dessine une sculpture centrée dans un rectangle, avec la vie (sautille, s'écrase) */
  P.dessinerDans = function (c, sc, rx, ry, rw, rh, t, vivant) {
    var b = boite(sc.m), s = Math.min(rw / b.w, rh / b.h, 1.6);
    var sy = 1, sx = 1, saut = 0;
    if (vivant) {
      var ph = t * 3.2 + (sc.id || 0);
      saut = Math.max(0, Math.sin(ph)) * rh * 0.06;
      sy = 1 + Math.sin(ph * 2) * 0.06; sx = 1 / sy;
    }
    var cligne = vivant && ((t + (sc.id || 0) * 0.7) % 3.4) < 0.15;
    var g = vivant ? { x: b.x + b.w / 2 + Math.cos(t * 1.3) * b.w, y: b.y + b.h / 2 + Math.sin(t * 0.9) * b.h * 0.4 } : null;
    c.save();
    c.translate(rx + rw / 2, ry + rh - saut);
    c.scale(s * sx, s * sy);
    c.translate(-(b.x + b.w / 2), -(b.y + b.h));
    dessinerSculpture(c, sc.m, { cligne: cligne, regard: g });
    c.restore();
  };

  /* ---------- masques (pour les tampons et les modèles) ---------- */
  var mcv = null, mctx = null;
  function masque(liste, gab) {
    if (!mcv) { mcv = document.createElement('canvas'); mcv.width = BW * MS; mcv.height = BH * MS; mctx = mcv.getContext('2d'); }
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mcv.width, mcv.height);
    mctx.setTransform(MS, 0, 0, MS, 0, 0);
    mctx.fillStyle = '#000'; mctx.strokeStyle = '#000'; mctx.lineCap = 'round'; mctx.lineJoin = 'round';
    if (gab) gab.forEach(function (o) { formeModele(mctx, o); });
    else liste.forEach(function (m) {
      if (m.t === 'b') {
        mctx.lineWidth = m.r * 2; mctx.beginPath(); mctx.moveTo(m.p[0], m.p[1]);
        if (m.p.length === 2) mctx.lineTo(m.p[0] + 0.1, m.p[1]);
        for (var j = 2; j < m.p.length; j += 2) mctx.lineTo(m.p[j], m.p[j + 1]);
        mctx.stroke();
      } else if (m.t === 'f') { mctx.save(); mctx.translate(m.x, m.y); mctx.rotate(m.a || 0); mctx.scale(m.s, m.s); chemin(mctx, m.f); mctx.fill(); mctx.restore(); }
    });
    return mctx.getImageData(0, 0, mcv.width, mcv.height).data;
  }
  function surPate(data, x, y) {
    var i = (Math.floor(y * MS) * (BW * MS) + Math.floor(x * MS)) * 4 + 3;
    return x >= 0 && y >= 0 && x < BW && y < BH && data[i] > 100;
  }
  function formeModele(c, o) {
    c.beginPath();
    if (o.o === 'c') { c.arc(o.x, o.y, o.r, 0, 7); c.fill(); }
    else { c.lineWidth = o.r * 2; c.lineCap = 'round'; c.moveTo(o.x, o.y); c.lineTo(o.x2, o.y2); c.stroke(); }
  }
  var fantome = { id: null, k: 0, cv: null };
  function dessinerFantome(c, mod) {
    if (fantome.id !== mod.id || fantome.k !== k) {
      var f = fantome; f.id = mod.id; f.k = k;
      f.cv = document.createElement('canvas'); f.cv.width = Math.ceil(BW * k * dpr); f.cv.height = Math.ceil(BH * k * dpr);
      var fc = f.cv.getContext('2d'); fc.scale(k * dpr, k * dpr);
      mod.parts.forEach(function (o) { fc.fillStyle = o.col; fc.strokeStyle = o.col; formeModele(fc, o); });
    }
    c.globalAlpha = 0.3; c.drawImage(fantome.cv, ox, oy, BW * k, BH * k); c.globalAlpha = 1;
  }
  function mesurer() {
    var mod = modeleActif(); if (!mod) { couverture = 0; return; }
    var gab = masque(null, mod.parts), gc = new Uint8Array(gab.length / 4), n = 0, ok = 0;
    for (var i = 3, j = 0; i < gab.length; i += 4, j++) if (gab[i] > 100) { gc[j] = 1; n++; }
    var cl = masque(M());
    for (var a = 3, b = 0; a < cl.length; a += 4, b++) if (gc[b] && cl[a] > 100) ok++;
    couverture = n ? ok / n : 0;
    if (couverture >= 0.72 && !E().modeles[mod.id]) {
      E().modeles[mod.id] = 1; G.etat.etoiles++; G.sauver();
      G.son.tada(); G.app.confettis && G.app.confettis();
      G.dire('Bravo ! Ton ' + mod.nom.toLowerCase() + ' est réussi ! Tu gagnes une étoile !');
      var nb = Object.keys(E().modeles).length;
      if (nb >= 3) G.diplome('copieur');
      if (nb >= G.modelesPate.length) G.diplome('sculpteur');
    }
  }
  function modeleActif() {
    var id = E().modele, r = null;
    G.modelesPate.forEach(function (m) { if (m.id === id) r = m; });
    return r;
  }

  /* ---------- écran ---------- */
  P.init = function () {
    cv = document.getElementById('cv-pate'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: debut, bouge: bouge, fin: fin });
    document.getElementById('pate-vit').addEventListener('click', function () { G.son.debloquer(); G.son.clic(); faireVivre(); });
    document.getElementById('pate-etagere').addEventListener('click', function () {
      G.son.debloquer(); G.son.clic(); choixModele = false;
      vue = vue === 'etagere' ? 'planche' : 'etagere';
      G.dire(vue === 'etagere' ? (E().sculptures.length ? 'Ton étagère !' : 'Ton étagère est vide. Fais une sculpture puis appuie sur ça vit !') : 'Au travail !');
    });
    G.son.pate = function () { G.son.note(200 + Math.random() * 60, 0.14, { type: 'triangle', vol: 0.13, f2: 110, filtre: 650 }); };
    G.son.boing = function () { G.son.note(180, 0.3, { vol: 0.13, f2: 620, att: 0.01 }); G.son.note(620, 0.3, { vol: 0.07, f2: 260, delai: 0.28 }); };
  };
  P.montrer = function () {
    actif = true; redimensionner(); sale = true; vue = 'planche';
    if (!E().visite) {
      E().visite = true; G.sauver();
      setTimeout(function () { G.dire('Bienvenue à la pâte à modeler ! Roule des boudins avec ton doigt, ajoute des yeux, puis appuie sur ça vit !'); }, 500);
    }
    requestAnimationFrame(boucle);
  };
  P.cacher = function () { actif = false; geste = null; G.sauver(); };
  P.redimensionner = function () { if (actif) redimensionner(); };
  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    tw = W < 800 ? 78 : 92; pc = H / 13 < 40 ? 104 : 70; sbH = Math.max(62, Math.min(80, H * 0.12));
    bx = tw + 10; by = 10; bw = W - tw - pc - 20; bh = H - sbH - 22;
    k = Math.min(bw / BW, bh / BH); ox = bx + (bw - BW * k) / 2; oy = by + (bh - BH * k) / 2;
    sale = true;
  }
  function boucle() {
    if (!actif) return;
    dessiner((Date.now() - t0) / 1000);
    requestAnimationFrame(boucle);
  }

  /* ---------- gestes ---------- */
  function local(p) { var r = cv.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  function versPlanche(q) { return { x: (q.x - ox) / k, y: (q.y - oy) / k }; }
  function sauverHisto() { histo.push(JSON.stringify(M())); if (histo.length > 25) histo.shift(); }
  function debut(p) {
    G.son.debloquer();
    var q = local(p);
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (q.x >= z.x && q.x <= z.x + z.w && q.y >= z.y && q.y <= z.y + z.h) { presse = { z: z, t: Date.now() }; z.act(); return false; }
    }
    if (vue !== 'planche' || choixModele || ecrase) return false;
    if (q.x < ox || q.y < oy || q.x > ox + BW * k || q.y > oy + BH * k) return false;
    var b = versPlanche(q); regard = b;
    var m = null;
    sauverHisto();
    if (outil === 'rouler') { m = { t: 'b', c: couleur, r: R_BOUDIN[taille], p: [Math.round(b.x), Math.round(b.y)] }; M().push(m); }
    else if (outil === 'formes') { m = { t: 'f', c: couleur, f: forme, x: Math.round(b.x), y: Math.round(b.y), s: S_FORME[taille], a: 0 }; M().push(m); G.son.pate(); }
    else if (outil === 'visages') { m = { t: 'v', v: visage, x: Math.round(b.x), y: Math.round(b.y), s: S_VISAGE[taille], c: couleur === 'arc' ? '#F48FB1' : couleur }; M().push(m); G.son.pop(); }
    else if (outil === 'tampons') { tamponner(b); }
    geste = { m: m, der: b, dist: 0 };
    sale = true;
    return true;
  }
  function bouge(p) {
    if (!geste) return;
    var b = versPlanche(local(p)), d = geste.der, dx = b.x - d.x, dy = b.y - d.y;
    regard = b;
    var m = geste.m;
    if (outil === 'rouler' && m) {
      var n = m.p.length, lx = m.p[n - 2], ly = m.p[n - 1];
      if ((b.x - lx) * (b.x - lx) + (b.y - ly) * (b.y - ly) > m.r * m.r * 0.16 && n < 1200) { m.p.push(Math.round(b.x), Math.round(b.y)); geste.dist += 1; if (geste.dist % 14 === 0) G.son.pate(); }
    } else if (outil === 'petrir') {
      petrir(d.x, d.y, dx, dy); geste.dist += Math.abs(dx) + Math.abs(dy);
      if (geste.dist > 120) { geste.dist = 0; G.son.pate(); }
    } else if ((outil === 'formes' || outil === 'visages') && m) { m.x = Math.round(b.x); m.y = Math.round(b.y); }
    geste.der = b; sale = true;
  }
  function fin() {
    if (!geste) return;
    var m = geste.m;
    if (outil === 'rouler' && m) { if (m.p.length === 2) G.son.pop(); else G.son.pose(); }
    if (outil === 'petrir') M().forEach(function (x) { if (x.t === 'b') lisser(x); });
    geste = null; sale = true;
    if (!E().premier && M().length) { E().premier = true; }
    G.sauver(); mesurer();
  }
  function petrir(x, y, dx, dy) {
    var R = R_PETRIR[taille], R2 = R * R;
    function pousse(o, px, py, fx, fy) {
      var d2 = (px - x) * (px - x) + (py - y) * (py - y);
      if (d2 >= R2) return null;
      var f = 1 - Math.sqrt(d2) / R; f = f * f * 1.4;
      return [dx * f, dy * f];
    }
    M().forEach(function (m) {
      var v;
      if (m.t === 'b') { for (var j = 0; j < m.p.length; j += 2) { v = pousse(m, m.p[j], m.p[j + 1]); if (v) { m.p[j] += v[0]; m.p[j + 1] += v[1]; } } lisser(m, true); }
      else if (m.t === 'm') { for (var i = 0; i < m.d.length; i += 2) { v = pousse(m, m.d[i], m.d[i + 1]); if (v) { m.d[i] += v[0]; m.d[i + 1] += v[1]; } } }
      else { v = pousse(m, m.x, m.y); if (v) { m.x += v[0]; m.y += v[1]; if (m.t === 'f') m.a = (m.a || 0) + (v[0] - v[1]) * 0.004; } }
    });
  }
  /* garde le boudin continu quand on l'étire */
  function lisser(m, rapide) {
    var p = m.p, np = [p[0], p[1]], max = m.r * 0.7;
    for (var j = 2; j < p.length; j += 2) {
      var ax = np[np.length - 2], ay = np[np.length - 1], d = Math.sqrt((p[j] - ax) * (p[j] - ax) + (p[j + 1] - ay) * (p[j + 1] - ay));
      var n = Math.min(20, Math.floor(d / max));
      for (var s = 1; s <= n; s++) np.push(ax + (p[j] - ax) * s / (n + 1), ay + (p[j + 1] - ay) * s / (n + 1));
      np.push(p[j], p[j + 1]);
    }
    if (!rapide) for (var i = 0; i < np.length; i++) np[i] = Math.round(np[i]);
    if (np.length < 2400) m.p = np;
  }
  function tamponner(b) {
    var data = masque(M()), R = S_FORME[taille] * 0.95, sp = R / 2.6, d = [], rangee = 0;
    for (var y = -R; y <= R; y += sp * (tampon === 'rayures' ? 0.75 : 1)) {
      for (var x = -R + (rangee % 2 ? sp / 2 : 0); x <= R; x += sp * (tampon === 'rayures' ? 1.5 : 1)) {
        if (x * x + y * y > R * R) continue;
        var px = b.x + x, py = b.y + y;
        if (surPate(data, px, py)) d.push(Math.round(px), Math.round(py));
      }
      rangee++;
    }
    if (!d.length) { histo.pop(); G.son.refus(); G.dire('Tamponne sur la pâte !'); return; }
    M().push({ t: 'm', s: tampon, r: Math.max(3, sp * 0.24), d: d });
    G.son.note(160, 0.12, { type: 'triangle', vol: 0.15, f2: 90, filtre: 500 });
  }

  /* ---------- actions ---------- */
  function choisirOutil(o) {
    if (o.id === 'annuler') {
      if (!histo.length) { G.son.refus(); return; }
      E().morceaux = JSON.parse(histo.pop()); G.son.gomme(); sale = true; G.sauver(); mesurer(); return;
    }
    if (o.id === 'ecraser') {
      if (!M().length) { G.son.refus(); return; }
      sauverHisto(); ecrase = { t: Date.now() };
      G.son.note(120, 0.4, { type: 'triangle', vol: 0.16, f2: 60, filtre: 500 }); G.son.bruit(0.3, 0.1, 700);
      return;
    }
    outil = o.id; G.son.clic(); G.dire(o.dit);
  }
  function faireVivre() {
    if (!M().length) { G.son.refus(); G.dire('Fais d\'abord une sculpture avec la pâte !'); return; }
    var e = E(), sc = G.trouver(e.sculptures, e.source), nouvelle = !sc;
    if (nouvelle) {
      var pris = e.sculptures.map(function (s) { return s.nom; });
      var libres = G.nomsPate.filter(function (n) { return pris.indexOf(n) < 0; });
      sc = { id: G.nouvelId(), nom: G.hasard(libres.length ? libres : G.nomsPate), m: [] };
      e.sculptures.push(sc);
    }
    sc.m = JSON.parse(JSON.stringify(M()));
    sc.m.forEach(function (m) { if (m.t === 'b') lisser(m); });
    e.source = sc.id; delete vignettes[sc.id];
    G.sauver();
    G.diplome('pate');
    if (e.sculptures.length >= 8) G.diplome('collection');
    G.son.boing();
    var aYeux = M().some(function (m) { return m.t === 'v' && (m.v === 'yeux' || m.v === 'cyclope'); });
    G.app.boite(function (b) {
      var h = document.createElement('h2'); h.textContent = '✨ ' + sc.nom + ' ✨'; b.appendChild(h);
      var kc = G.canvasHD(380, 260); kc.cv.className = 'mini-grande'; b.appendChild(kc.cv);
      var p = document.createElement('p'); p.className = 'grand';
      p.textContent = nouvelle ? 'Coucou ! Je m\'appelle ' + sc.nom + ' !' : sc.nom + ' est tout neuf !'; b.appendChild(p);
      var debutA = Date.now();
      (function anim() {
        if (!document.body.contains(kc.cv)) return;
        var t = (Date.now() - debutA) / 1000;
        kc.ctx.clearRect(0, 0, 380, 260);
        kc.ctx.fillStyle = 'rgba(141,110,99,0.25)'; kc.ctx.beginPath(); kc.ctx.ellipse(190, 238, 120, 12, 0, 0, 7); kc.ctx.fill();
        P.dessinerDans(kc.ctx, sc, 30, 20, 320, 215, t, true);
        requestAnimationFrame(anim);
      })();
    }, [
      { txt: '🗄️ ÉTAGÈRE', cls: 'bleu', action: function () { vue = 'etagere'; } },
      { txt: '✨ NOUVELLE', cls: 'vert', action: function () { histo = []; e.morceaux = []; e.source = null; sale = true; G.sauver(); mesurer(); G.dire('Une nouvelle boule de pâte !'); } },
      { txt: '🖐️ CONTINUER', cls: '' }
    ]);
    setTimeout(function () { G.dire(nouvelle ? 'Coucou Gabriel ! Je m\'appelle ' + sc.nom + (aYeux ? ' !' : '. Tu peux me mettre des yeux ?') : sc.nom + ' est tout neuf !'); }, 300);
  }
  function ouvrirSculpture(sc) {
    G.app.boite(function (b) {
      var h = document.createElement('h2'); h.textContent = sc.nom; b.appendChild(h);
      var kc = G.canvasHD(340, 240); kc.cv.className = 'mini-grande'; b.appendChild(kc.cv);
      var d0 = Date.now();
      (function anim() {
        if (!document.body.contains(kc.cv)) return;
        kc.ctx.clearRect(0, 0, 340, 240);
        P.dessinerDans(kc.ctx, sc, 25, 15, 290, 210, (Date.now() - d0) / 1000, true);
        requestAnimationFrame(anim);
      })();
    }, [
      { txt: '🖐️ MODIFIER', cls: 'vert', action: function () {
        histo = []; E().morceaux = JSON.parse(JSON.stringify(sc.m)); E().source = sc.id; vue = 'planche'; sale = true; G.sauver(); mesurer();
      } },
      { txt: '🗑️ ÉCRASER', cls: 'rouge', action: function () {
        G.app.confirmer('Écraser ' + sc.nom + ' ?', function () {
          var e = E(), i = e.sculptures.indexOf(sc);
          if (i >= 0) e.sculptures.splice(i, 1);
          if (e.source === sc.id) e.source = null;
          G.son.gomme(); G.sauver();
        });
      } },
      { txt: '✖ FERMER', cls: '' }
    ]);
    G.dire(sc.nom);
  }

  /* ---------- dessin de l'écran ---------- */
  function zone(x, y, w, h, act) { zones.push({ x: x, y: y, w: w, h: h, act: act }); }
  function enfonce(z) { return presse && presse.z === z && Date.now() - presse.t < 150; }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  }
  function bouton(x, y, w, h, choisi, act, inner) {
    zone(x, y, w, h, act);
    var z = zones[zones.length - 1], dy = enfonce(z) ? 2 : 0;
    rrect(ctx, x, y + 4, w, h - 4, 14); ctx.fillStyle = choisi ? '#FBC02D' : '#F8BBD0'; ctx.fill();
    rrect(ctx, x, y + dy, w, h - 4, 14); ctx.fillStyle = choisi ? '#FFF59D' : '#fff'; ctx.fill();
    if (choisi) { ctx.lineWidth = 3; ctx.strokeStyle = '#EC407A'; ctx.stroke(); }
    inner(x + w / 2, y + dy + (h - 4) / 2);
  }
  function texte(t, x, y, px, col) { ctx.fillStyle = col || '#4E342E'; ctx.font = G.police(px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); }

  function dessiner(t) {
    zones = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FCE4EC'; ctx.fillRect(0, 0, W, H);
    if (vue === 'etagere') { dessinerEtagere(t); return; }
    dessinerOutils(); dessinerPalette(); dessinerPlanche(t); dessinerSousBarre();
    if (choixModele) dessinerChoixModele(t);
  }
  function dessinerOutils() {
    var n = OUTILS.length, h = Math.min(80, (H - 16) / n - 6);
    OUTILS.forEach(function (o, i) {
      var y = 8 + i * (h + 6) + (i >= 5 ? 6 : 0);
      bouton(8, y, tw - 12, h, outil === o.id, function () { choisirOutil(o); }, function (cx, cy) {
        texte(o.emo, cx, cy - h * 0.12, Math.min(30, h * 0.42));
        texte(o.mot, cx, cy + h * 0.27, Math.min(13, h * 0.18));
      });
    });
  }
  function dessinerPalette() {
    var cols = G.couleursPate.concat(['arc']), nc = pc > 80 ? 2 : 1, rangs = Math.ceil(cols.length / nc);
    var d = Math.min(46, (H - 16) / rangs - 5, (pc - 10) / nc - 4), x0 = W - pc + 2;
    cols.forEach(function (c, i) {
      var cx = x0 + (i % nc) * (d + 4) + d / 2 + (pc - nc * (d + 4)) / 2, cy = 10 + Math.floor(i / nc) * (d + 5) + d / 2;
      zone(cx - d / 2, cy - d / 2, d, d, function () { couleur = c; G.son.clic(); if (outil !== 'rouler' && outil !== 'formes' && !(outil === 'visages' && visage === 'nez')) outil = 'rouler'; });
      if (c === 'arc') {
        for (var a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, d / 2, a * Math.PI / 3, (a + 1) * Math.PI / 3 + 0.02); ctx.fillStyle = 'hsl(' + a * 60 + ',85%,58%)'; ctx.fill(); }
      } else { var tt = teintes(c); boudin(ctx, { c: c, r: d / 2 * 0.98, p: [cx, cy] }); void tt; }
      if (couleur === c) { ctx.lineWidth = 4; ctx.strokeStyle = '#4E342E'; ctx.beginPath(); ctx.arc(cx, cy, d / 2 + 3, 0, 7); ctx.stroke(); }
    });
  }
  function dessinerPlanche(t) {
    /* planche bleue en plastique avec des bords arrondis */
    rrect(ctx, ox - 6, oy - 6 + 6, BW * k + 12, BH * k + 12, 22); ctx.fillStyle = '#4FA3C7'; ctx.fill();
    rrect(ctx, ox - 6, oy - 6, BW * k + 12, BH * k + 12, 22); ctx.fillStyle = '#B3E5FC'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    for (var gx = 50; gx < BW; gx += 50) { ctx.beginPath(); ctx.moveTo(ox + gx * k, oy + 8); ctx.lineTo(ox + gx * k, oy + BH * k - 8); ctx.stroke(); }
    for (var gy = 50; gy < BH; gy += 50) { ctx.beginPath(); ctx.moveTo(ox + 8, oy + gy * k); ctx.lineTo(ox + BW * k - 8, oy + gy * k); ctx.stroke(); }
    var mod = modeleActif();
    if (mod) dessinerFantome(ctx, mod);
    /* la pâte (mise en cache) */
    if (sale || !cache || cache.width !== cv.width || cache.height !== cv.height || geste === null && regardChange()) rendreCache();
    if (ecrase) {
      var p = Math.min(1, (Date.now() - ecrase.t) / 450), bb = boite(M()), basY = oy + (bb.y + bb.h) * k;
      ctx.save(); ctx.translate(0, basY); ctx.scale(1 + p * 0.5, 1 - p); ctx.translate(0, -basY);
      ctx.drawImage(cache, 0, 0, W, H); ctx.restore();
      if (p >= 1) { ecrase = null; E().morceaux = []; E().source = null; sale = true; G.sauver(); mesurer(); }
    } else ctx.drawImage(cache, 0, 0, W, H);
    /* bouton modèle + progression */
    var bw2 = Math.min(150, BW * k * 0.22), bh2 = 46, xm = ox + BW * k - bw2 - 8, ym = oy + 8;
    bouton(xm, ym, bw2, bh2, !!mod, function () { G.son.clic(); choixModele = !choixModele; if (choixModele) G.dire('Choisis un modèle à copier'); }, function (cx, cy) {
      texte('📋 MODÈLE', cx, cy, Math.min(17, bw2 * 0.12));
    });
    if (mod) {
      var w = bw2, y = ym + bh2 + 6;
      rrect(ctx, xm, y, w, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
      var ok = E().modeles[mod.id], f = ok ? 1 : Math.min(1, couverture / 0.72);
      if (f > 0.02) { rrect(ctx, xm, y, Math.max(18, w * f), 18, 9); ctx.fillStyle = ok ? '#43A047' : '#FB8C00'; ctx.fill(); }
      if (ok) texte('⭐', xm + w - 10, y + 9, 15);
    }
  }
  var regardPrec = null;
  function regardChange() {
    var r = regard ? Math.round(regard.x / 20) + ',' + Math.round(regard.y / 20) : '';
    if (r !== regardPrec) { regardPrec = r; return true; }
    return false;
  }
  function rendreCache() {
    if (!cache) cache = document.createElement('canvas');
    if (cache.width !== cv.width || cache.height !== cv.height) { cache.width = cv.width; cache.height = cv.height; }
    var c = cache.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cache.width, cache.height);
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    c.save(); c.beginPath(); c.rect(-6 / k, -6 / k, BW + 12 / k, BH + 12 / k); c.clip();
    dessinerSculpture(c, M(), { regard: regard });
    c.restore();
    sale = false;
  }
  function dessinerSousBarre() {
    var y = H - sbH - 4, h = sbH - 6, items = [], sel = null, dessin = null, quoi = outil;
    if (quoi === 'formes') { items = FORMES; sel = forme; }
    else if (quoi === 'tampons') { items = TAMPONS; sel = tampon; }
    else if (quoi === 'visages') { items = VISAGES; sel = visage; }
    var n = items.length + 3, s = Math.min(h, (bw - 30) / n - 6), x = bx + (bw - n * (s + 6) - 18) / 2;
    items.forEach(function (it) {
      bouton(x, y + (h - s) / 2, s, s, sel === it, function () {
        G.son.clic();
        if (quoi === 'formes') forme = it; else if (quoi === 'tampons') tampon = it; else visage = it;
      }, function (cx, cy) { miniItem(quoi, it, cx, cy, s * 0.34); });
      x += s + 6;
    });
    if (!items.length) {
      texte(outil === 'petrir' ? '👆 Frotte la pâte avec ton doigt' : '🖐️ Glisse pour un boudin, touche pour une boule', bx + bw / 2 - 1.6 * (s + 6), y + h / 2, Math.min(20, bw / 34), '#AD1457');
      x = bx + bw - 3 * (s + 6) - 10;
    } else x += 18;
    [0, 1, 2].forEach(function (i) {
      bouton(x, y + (h - s) / 2, s, s, taille === i, function () { taille = i; G.son.clic(); G.dire(['petit', 'moyen', 'gros'][i]); }, function (cx, cy) {
        boudin(ctx, { c: couleur, r: s * (0.12 + i * 0.09), p: [cx, cy] });
      });
      x += s + 6;
    });
  }
  function miniItem(quoi, it, cx, cy, r) {
    if (quoi === 'formes') formeArgile(ctx, { c: couleur, f: it, x: cx, y: cy, s: r * 1.1, a: 0 });
    else if (quoi === 'tampons') {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 1.2, 0, 7); ctx.fillStyle = teintes(couleur === 'arc' ? '#FB8C00' : couleur).base; ctx.fill(); ctx.clip();
      var sp = r * 0.75;
      for (var y = -r * 1.2; y <= r * 1.2; y += sp) for (var x = -r * 1.2; x <= r * 1.2; x += sp * (it === 'rayures' ? 1.5 : 1)) marque(ctx, it, cx + x, cy + y, sp * 0.24, false);
      ctx.restore();
    } else visageArgile(ctx, { v: it, x: cx, y: cy + (it === 'sourire' ? r * 0.4 : 0), s: r / 34 * (it === 'yeux' ? 0.85 : it === 'moustache' ? 0.85 : 1.15), c: couleur === 'arc' ? '#F48FB1' : couleur }, {});
  }
  function dessinerChoixModele(t) {
    ctx.fillStyle = 'rgba(136,14,79,0.35)'; ctx.fillRect(0, 0, W, H);
    zone(0, 0, W, H, function () { choixModele = false; });
    var liste = [null].concat(G.modelesPate), nc = 3, cw = Math.min(210, (W - 80) / nc), ch = Math.min(160, (H - 110) / 3), x0 = (W - nc * (cw + 10)) / 2, y0 = (H - 3 * (ch + 10)) / 2 + 16;
    texte('Choisis un modèle à copier', W / 2, y0 - 24, 24, '#fff');
    liste.forEach(function (mod, i) {
      var x = x0 + (i % nc) * (cw + 10), y = y0 + Math.floor(i / nc) * (ch + 10);
      bouton(x, y, cw, ch, (mod ? mod.id : null) === E().modele, function () {
        E().modele = mod ? mod.id : null; choixModele = false; G.son.clic(); G.sauver(); mesurer();
        G.dire(mod ? 'Copie le ' + mod.nom.toLowerCase() + ' ! Remplis la forme avec la pâte.' : 'Pas de modèle, tu inventes !');
      }, function (cx, cy) {
        if (!mod) { texte('✏️', cx, cy - 14, 40); texte('J\'invente', cx, cy + 34, 16); return; }
        var s = Math.min((cw - 20) / BW, (ch - 36) / BH) * 1.25;
        ctx.save(); ctx.translate(cx - BW * s / 2, cy - 14 - BH * s / 2); ctx.scale(s, s);
        mod.parts.forEach(function (o) { ctx.fillStyle = o.col; ctx.strokeStyle = o.col; formeModele(ctx, o); });
        ctx.restore();
        texte(mod.nom + (E().modeles[mod.id] ? ' ⭐' : ''), cx, cy + ch / 2 - 18, 15);
      });
    });
  }
  function dessinerEtagere(t) {
    var sc = E().sculptures, parPage = 12, nb = Math.max(1, Math.ceil(sc.length / parPage));
    if (page >= nb) page = nb - 1;
    /* mur et planches */
    ctx.fillStyle = '#F8BBD0';
    for (var i = 0; i < W; i += 40) { ctx.fillRect(i, 0, 20, H); }
    ctx.fillStyle = 'rgba(252,228,236,0.6)'; ctx.fillRect(0, 0, W, H);
    var mx = 60, cw = (W - 2 * mx) / 4, ch = (H - 30) / 3;
    for (var r = 0; r < 3; r++) {
      var py = 15 + (r + 1) * ch - 18;
      ctx.fillStyle = '#8D6E63'; ctx.fillRect(mx - 20, py, W - 2 * mx + 40, 16);
      ctx.fillStyle = '#A1887F'; ctx.fillRect(mx - 20, py, W - 2 * mx + 40, 6);
      ctx.fillStyle = '#6D4C41'; ctx.fillRect(mx - 20, py + 16, W - 2 * mx + 40, 5);
    }
    if (!sc.length) {
      texte('Ton étagère est vide', W / 2, H / 2 - 60, 28, '#AD1457');
      texte('Fais une sculpture, puis appuie sur ✨ ÇA VIT !', W / 2, H / 2 - 20, 20, '#AD1457');
      return;
    }
    sc.slice(page * parPage, page * parPage + parPage).forEach(function (s, j) {
      var x = mx + (j % 4) * cw, y = 15 + Math.floor(j / 4) * ch;
      (function (s2) { zone(x, y, cw, ch, function () { G.son.clic(); ouvrirSculpture(s2); }); })(s);
      P.dessinerDans(ctx, s, x + 12, y + 8, cw - 24, ch - 56, t, true);
      texte(s.nom, x + cw / 2, y + ch - 34, Math.min(17, cw / 8), '#4E342E');
    });
    if (nb > 1) {
      if (page > 0) bouton(8, H / 2 - 30, 44, 60, false, function () { page--; G.son.clic(); }, function (cx, cy) { texte('◀', cx, cy, 24); });
      if (page < nb - 1) bouton(W - 52, H / 2 - 30, 44, 60, false, function () { page++; G.son.clic(); }, function (cx, cy) { texte('▶', cx, cy, 24); });
    }
  }

  /* médailles des diplômes de la pâte */
  G.medailles = G.medailles || {};
  G.medailles.boule = function (c, x, y, r) {
    boudin(c, { c: '#E53935', r: r * 0.24, p: [x - r * 0.25, y + r * 0.15] });
    boudin(c, { c: '#1E88E5', r: r * 0.24, p: [x + r * 0.25, y + r * 0.15] });
    boudin(c, { c: '#FDD835', r: r * 0.24, p: [x, y - r * 0.25] });
  };
  G.medailles.gabarit = function (c, x, y, r) {
    boudin(c, { c: '#FAFAFA', r: r * 0.28, p: [x, y + r * 0.22] });
    boudin(c, { c: '#FAFAFA', r: r * 0.2, p: [x, y - r * 0.28] });
    boudin(c, { c: '#FB8C00', r: r * 0.05, p: [x + r * 0.05, y - r * 0.28, x + r * 0.25, y - r * 0.24] });
  };
  G.medailles.sculpteur = function (c, x, y, r) {
    formeArgile(c, { c: '#EC407A', f: 'etoile', x: x, y: y, s: r * 0.55, a: 0 });
  };
  G.medailles.etagere = function (c, x, y, r) {
    c.fillStyle = '#8D6E63'; c.fillRect(x - r * 0.55, y + r * 0.25, r * 1.1, r * 0.12);
    boudin(c, { c: '#7CB342', r: r * 0.16, p: [x - r * 0.3, y + r * 0.06, x - r * 0.3, y - r * 0.1] });
    boudin(c, { c: '#8E24AA', r: r * 0.2, p: [x + r * 0.22, y + r * 0.03] });
    oeil(c, x + r * 0.16, y - r * 0.02, r * 0.07, {}); oeil(c, x + r * 0.3, y - r * 0.02, r * 0.07, {});
  };
})(window.G);
