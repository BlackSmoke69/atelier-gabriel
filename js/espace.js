/* =========================================================
   L'ESPACE : Gabriel construit une fusée à la base spatiale,
   la fait décoller, la pilote au doigt entre les astéroïdes
   en attrapant des étoiles, et atterrit sur 6 planètes.
   ========================================================= */
(function (G) {
  'use strict';
  var S = G.espace = {};
  var D = G.dessins;
  var cv, ctx, W = 0, H = 0, dpr = 1, actif = false, t0 = Date.now(), tPrec = Date.now();
  var vue = 'carte', zones = [], presse = null, ciel = [], vol = null, arr = null, choix = 0;
  /* la fusée prêtée quand Gabriel n'en a pas encore construit */
  var COMETE = { id: -300, nom: 'Comète', monde: 'espace', w: 4, h: 7, traits: [], fils: [],
    pieces: [
      { id: -301, type: 'coiffe', col: '#E53935', x: 1, y: 0 },
      { id: -302, type: 'capsule', col: '#FAFAFA', x: 1, y: 2 },
      { id: -303, type: 'reservoir', col: '#FAFAFA', x: 1, y: 4 },
      { id: -304, type: 'derive', col: '#E53935', x: 0, y: 4 },
      { id: -305, type: 'derive', col: '#E53935', x: 3, y: 4 },
      { id: -306, type: 'reacteur', col: '#B8C4CC', x: 1, y: 6 }
    ] };

  /* ---------- pièces spatiales ---------- */
  function contour(c, col, k) { c.lineWidth = Math.max(1, k * 0.05); c.strokeStyle = G.teinte(col, -0.35); c.stroke(); }
  function flamme(c, cx, y, w, k, t) {
    var L = k * (1.3 + Math.sin(t * 40) * 0.2 + Math.sin(t * 23) * 0.15);
    var g = c.createLinearGradient(0, y, 0, y + L);
    g.addColorStop(0, '#FFFDE7'); g.addColorStop(0.35, '#FFD54F'); g.addColorStop(0.7, '#FF7043'); g.addColorStop(1, 'rgba(255,87,34,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(cx - w / 2, y); c.quadraticCurveTo(cx - w * 0.6, y + L * 0.5, cx, y + L); c.quadraticCurveTo(cx + w * 0.6, y + L * 0.5, cx + w / 2, y); c.closePath(); c.fill();
  }
  D.coiffe = function (c, x, y, w, h, col, st) {
    var k = st.c;
    c.beginPath(); c.moveTo(x + k * 0.1, y + h); c.bezierCurveTo(x + k * 0.1, y + h * 0.45, x + w * 0.35, y + h * 0.12, x + w / 2, y + k * 0.06);
    c.bezierCurveTo(x + w * 0.65, y + h * 0.12, x + w - k * 0.1, y + h * 0.45, x + w - k * 0.1, y + h); c.closePath();
    c.fillStyle = col; c.fill(); contour(c, col, k);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x + w * 0.36, y + h * 0.5, k * 0.12, h * 0.25, 0.25, 0, 7); c.fill();
    c.fillStyle = G.teinte(col, -0.25); c.fillRect(x + k * 0.12, y + h - k * 0.22, w - k * 0.24, k * 0.16);
  };
  D.capsule = function (c, x, y, w, h, col, st) {
    var k = st.c, cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * 0.3;
    G.rr(c, x + k * 0.1, y, w - k * 0.2, h, k * 0.12); c.fillStyle = col; c.fill(); contour(c, col, k);
    c.beginPath(); c.arc(cx, cy, r + k * 0.1, 0, 7); c.fillStyle = '#90A4AE'; c.fill();
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = '#1A237E'; c.fill();
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
    c.beginPath(); c.arc(cx, cy + r * 0.35, r * 0.55, 0, 7); c.fillStyle = '#FFE0BD'; c.fill();
    c.fillStyle = '#263238'; c.beginPath(); c.arc(cx - r * 0.18, cy + r * 0.3, r * 0.07, 0, 7); c.arc(cx + r * 0.18, cy + r * 0.3, r * 0.07, 0, 7); c.fill();
    c.fillStyle = '#6D4C41'; c.beginPath(); c.arc(cx, cy + r * 0.25, r * 0.57, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.3, r * 0.15, -0.7, 0, 7); c.fill();
    c.restore();
    c.fillStyle = G.teinte(col, -0.3);
    [[0.18, 0.12], [0.82, 0.12], [0.18, 0.88], [0.82, 0.88]].forEach(function (b) { c.beginPath(); c.arc(x + w * b[0], y + h * b[1], k * 0.05, 0, 7); c.fill(); });
  };
  D.reservoir = function (c, x, y, w, h, col, st) {
    var k = st.c;
    G.rr(c, x + k * 0.1, y, w - k * 0.2, h, k * 0.08); c.fillStyle = col; c.fill(); contour(c, col, k);
    c.fillStyle = G.estMetal(col) || col === '#FAFAFA' ? '#E53935' : '#FAFAFA';
    c.fillRect(x + k * 0.12, y + h * 0.2, w - k * 0.24, k * 0.2); c.fillRect(x + k * 0.12, y + h * 0.7, w - k * 0.24, k * 0.2);
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + k * 0.3, y + k * 0.05, k * 0.14, h - k * 0.1);
    c.fillStyle = '#37474F'; c.font = G.police(k * 0.36); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('G', x + w / 2, y + h * 0.5);
  };
  D.reacteur = function (c, x, y, w, h, col, st) {
    var k = st.c;
    if (st.feu) flamme(c, x + w / 2, y + h - k * 0.05, w * 0.62, k * 1.6, st.t);
    c.beginPath(); c.moveTo(x + w * 0.25, y); c.lineTo(x + w * 0.75, y); c.lineTo(x + w * 0.9, y + h); c.lineTo(x + w * 0.1, y + h); c.closePath();
    c.fillStyle = col; c.fill(); contour(c, col, k);
    c.fillStyle = G.teinte(col, -0.4); c.fillRect(x + w * 0.12, y + h - k * 0.16, w * 0.76, k * 0.16);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + w * 0.3, y + k * 0.12, k * 0.1, h - k * 0.3);
  };
  D.booster = function (c, x, y, w, h, col, st) {
    var k = st.c;
    if (st.feu) flamme(c, x + w / 2, y + h - k * 0.05, w * 0.55, k * 1.2, st.t + 0.3);
    c.beginPath(); c.moveTo(x + k * 0.15, y + h - k * 0.25); c.lineTo(x + k * 0.15, y + k * 0.6); c.quadraticCurveTo(x + w / 2, y - k * 0.05, x + w - k * 0.15, y + k * 0.6);
    c.lineTo(x + w - k * 0.15, y + h - k * 0.25); c.closePath(); c.fillStyle = col; c.fill(); contour(c, col, k);
    c.fillStyle = '#78909C'; c.beginPath(); c.moveTo(x + k * 0.25, y + h - k * 0.25); c.lineTo(x + w - k * 0.25, y + h - k * 0.25); c.lineTo(x + w - k * 0.12, y + h); c.lineTo(x + k * 0.12, y + h); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + k * 0.3, y + k * 0.6, k * 0.1, h - k * 1);
  };
  D.derive = function (c, x, y, w, h, col, st) {
    var k = st.c;
    c.beginPath(); c.moveTo(x + w * 0.5, y + k * 0.1); c.quadraticCurveTo(x + w * 0.95, y + h * 0.55, x + w * 0.95, y + h); c.lineTo(x + w * 0.05, y + h);
    c.quadraticCurveTo(x + w * 0.05, y + h * 0.55, x + w * 0.5, y + k * 0.1); c.closePath();
    c.fillStyle = col; c.fill(); contour(c, col, k);
  };
  D.panneau = function (c, x, y, w, h, col, st) {
    var k = st.c, cy = y + h / 2;
    c.fillStyle = '#90A4AE'; c.fillRect(x, cy - k * 0.05, w, k * 0.1);
    [x + k * 0.05, x + w * 0.55].forEach(function (px) {
      var pw = w * 0.4;
      G.rr(c, px, y + k * 0.15, pw, h - k * 0.3, k * 0.04); c.fillStyle = '#1565C0'; c.fill(); contour(c, '#1565C0', k);
      c.strokeStyle = 'rgba(144,202,249,0.8)'; c.lineWidth = Math.max(1, k * 0.03); c.beginPath();
      for (var i = 1; i < 4; i++) { c.moveTo(px + pw * i / 4, y + k * 0.15); c.lineTo(px + pw * i / 4, y + h - k * 0.15); }
      c.moveTo(px, cy); c.lineTo(px + pw, cy); c.stroke();
    });
    c.beginPath(); c.arc(x + w / 2, cy, k * 0.14, 0, 7); c.fillStyle = col; c.fill(); contour(c, col, k);
  };
  D.parabole = function (c, x, y, w, h, col, st) {
    var k = st.c, t = st.t || 0;
    c.strokeStyle = '#78909C'; c.lineWidth = k * 0.08; c.beginPath(); c.moveTo(x + w / 2, y + h); c.lineTo(x + w / 2, y + h * 0.55); c.stroke();
    c.save(); c.translate(x + w / 2, y + h * 0.5); c.rotate(-0.5 + Math.sin(t * 0.8) * 0.2);
    c.beginPath(); c.arc(0, 0, w * 0.42, 0.1 * Math.PI, 0.9 * Math.PI, true); c.closePath(); c.fillStyle = col; c.fill(); contour(c, col, k);
    c.strokeStyle = '#78909C'; c.lineWidth = k * 0.04; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -w * 0.38); c.stroke();
    c.beginPath(); c.arc(0, -w * 0.4, k * 0.06, 0, 7); c.fillStyle = '#E53935'; c.fill();
    c.restore();
  };

  /* ---------- la fusée décolle-t-elle ? ---------- */
  G.fusee = function (cr) {
    var reac = 0, boost = 0, P = 0, nez = 0, bas = false;
    cr.pieces.forEach(function (p) {
      var d = G.pieces[p.type]; P += d.poids || d.w * d.h;
      if (p.type === 'reacteur') reac++;
      if (p.type === 'booster') boost++;
      if (p.type === 'coiffe' || p.type === 'capsule') nez++;
      if ((p.type === 'reacteur' || p.type === 'booster') && p.y + d.h >= cr.h) bas = true;
    });
    var poussee = 9 * reac + 5 * boost;
    if (!reac && !boost) return { ok: false, raison: 'reacteur' };
    if (!bas) return { ok: false, raison: 'bas' };
    if (!nez) return { ok: false, raison: 'nez' };
    if (P > poussee) return { ok: false, raison: 'lourd' };
    return { ok: true, etoiles: G.clamp(Math.round(poussee / P * 1.3), 1, 3), poids: P };
  };
  G.nomFusee = function () {
    var pris = G.etat.creations.map(function (c) { return c.nom; });
    var libres = G.nomsFusees.filter(function (n) { return pris.indexOf(n) < 0; });
    return G.hasard(libres.length ? libres : G.nomsFusees);
  };
  function E() { return G.etat.espace; }
  function fusees() { return [COMETE].concat(G.etat.creations.filter(function (cr) { return cr.enVille && cr.monde === 'espace'; })); }
  function fusee() { return G.trouver(fusees(), E().fusee) || COMETE; }
  function puissance(cr) { var r = G.fusee(cr); return r.ok ? r.etoiles : 1; }

  /* ---------- écran ---------- */
  S.init = function () {
    cv = document.getElementById('cv-espace'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: toucher, bouge: glisser });
    for (var i = 0; i < 160; i++) ciel.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, p: Math.random() * 6, v: Math.random() * 0.6 + 0.4 });
  };
  S.integrer = function (cr, nouvelle) { cr._calc = null; if (nouvelle) E().fusee = cr.id; };
  S.montrer = function () {
    actif = true; redimensionner(); vue = 'carte'; vol = null; arr = null;
    choix = Math.min(E().planete, G.planetes.length - 1);
    if (!E().visite) {
      E().visite = true; G.sauver();
      setTimeout(function () { G.dire('Bienvenue à la base spatiale ! Choisis une planète, puis appuie sur décollage !'); }, 500);
    }
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  S.cacher = function () { actif = false; vol = null; G.sauver(); };
  S.redimensionner = function () { if (actif) redimensionner(); };
  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  function boucle() {
    if (!actif) return;
    var now = Date.now(), dt = Math.min(0.25, (now - tPrec) / 1000); tPrec = now;
    if (vue === 'vol') animerVol(dt);
    dessiner((now - t0) / 1000);
    requestAnimationFrame(boucle);
  }

  /* ---------- toucher ---------- */
  function local(p) { var r = cv.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  function toucher(p) {
    G.son.debloquer();
    var q = local(p);
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (q.x >= z.x && q.x <= z.x + z.w && q.y >= z.y && q.y <= z.y + z.h) { presse = { z: z, t: Date.now() }; z.act(); return false; }
    }
    if (vue === 'vol' && vol) { vol.cible = q.x; return true; }
    return false;
  }
  function glisser(p) { if (vue === 'vol' && vol) vol.cible = local(p).x; }

  /* ---------- vol ---------- */
  function decoller() {
    var pl = G.planetes[choix], cr = fusee(), pw = puissance(cr);
    vol = { pl: pl, cr: cr, t: 0, duree: (16 + 5 * choix) / (0.8 + 0.2 * pw), x: W / 2, cible: W / 2, objets: [], prochain: 1.2,
      etoiles: 0, choc: 0, vx: 0, fini: false };
    vue = 'vol'; G.son.course(); G.dire('Trois, deux, un, décollage ! Direction ' + pl.le + ' ! Glisse ton doigt pour piloter.');
  }
  function animerVol(dt) {
    var v = vol; if (!v) return;
    v.t += dt;
    var px = v.x;
    v.x += (v.cible - v.x) * Math.min(1, dt * 7);
    v.x = G.clamp(v.x, 50, W - 50);
    v.vx = (v.x - px) / Math.max(dt, 0.001);
    if (v.choc > 0) v.choc = Math.max(0, v.choc - dt);
    var reste = v.duree - v.t, vit = H * (0.42 + 0.06 * choix);
    if (v.t > 1.5 && reste > 3.5) {
      v.prochain -= dt;
      if (v.prochain <= 0) {
        var rocher = Math.random() < 0.28 + 0.04 * choix;
        v.objets.push({ type: rocher ? 'rocher' : 'etoile', x: 40 + Math.random() * (W - 80), y: -40, r: rocher ? 22 + Math.random() * 18 : 20, a: Math.random() * 6, va: (Math.random() - 0.5) * 3 });
        v.prochain = 0.45 + Math.random() * 0.45 - choix * 0.03;
      }
    }
    var ry = H * 0.7, rw = Math.min(W, H) * 0.06;
    v.objets.forEach(function (o) {
      o.y += vit * dt * (o.type === 'rocher' ? 1.1 : 1); o.a += o.va * dt;
      if (o.pris) return;
      var dx = o.x - v.x, dy = o.y - ry;
      if (Math.abs(dx) < rw + o.r * 0.7 && Math.abs(dy) < H * 0.11 + o.r * 0.6) {
        if (o.type === 'etoile') { o.pris = true; v.etoiles++; G.son.marimba(1047 + (v.etoiles % 5) * 131, 0, 0.12); }
        else if (v.choc <= 0) { o.pris = true; v.choc = 1; G.son.bonk(); }
      }
    });
    v.objets = v.objets.filter(function (o) { return o.y < H + 60 && !(o.pris && o.type === 'etoile'); });
    if (reste <= 0 && !v.fini) { v.fini = true; arriver(); }
  }
  function arriver() {
    var v = vol, e = E(), i = choix, pl = v.pl, premier = !e.visites[pl.id];
    e.etoiles += v.etoiles;
    if (premier) { e.visites[pl.id] = 1; G.etat.etoiles++; }
    if (e.planete <= i && i < G.planetes.length - 1) e.planete = i + 1;
    G.sauver();
    arr = { pl: pl, cr: v.cr, t0: Date.now(), etoiles: v.etoiles, premier: premier, dit: false, alien: 0 };
    vue = 'arrivee'; vol = null;
    G.son.atterrir();
    setTimeout(function () {
      G.dire('Tu es arrivé sur ' + pl.le + ' ! ' + pl.fait + (premier ? ' Tu gagnes une étoile !' : ''));
    }, 1600);
    if (pl.id === 'lune') G.diplome('lune');
    if (Object.keys(e.visites).length >= G.planetes.length) G.diplome('explorateur');
    if (e.etoiles >= 50) G.diplome('cosmos');
  }
  function changerFusee() {
    var l = fusees(), i = l.indexOf(fusee());
    var f = l[(i + 1) % l.length]; E().fusee = f.id; G.sauver(); G.son.clic();
    G.dire(l.length > 1 ? f.nom : 'Construis ta fusée à la base pour la piloter !');
  }

  /* ---------- dessin ---------- */
  function zone(x, y, w, h, act) { zones.push({ x: x, y: y, w: w, h: h, act: act }); }
  function enfonce(z) { return presse && presse.z === z && Date.now() - presse.t < 150; }
  function texte(t, x, y, px, col) { ctx.fillStyle = col || '#fff'; ctx.font = G.police(px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); }
  function bouton(x, y, w, h, col, txt, px, act) {
    zone(x, y, w, h, act);
    var z = zones[zones.length - 1], dy = enfonce(z) ? 3 : 0;
    G.rr(ctx, x, y + 5, w, h - 5, h * 0.4); ctx.fillStyle = G.teinte(col, -0.3); ctx.fill();
    G.rr(ctx, x, y + dy, w, h - 5, h * 0.4); ctx.fillStyle = col; ctx.fill();
    texte(txt, x + w / 2, y + dy + (h - 5) / 2, px);
  }
  function dessinerCiel(t, defile) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0B1026'); g.addColorStop(1, '#1A237E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ciel.forEach(function (s) {
      var y = ((s.y * H + defile * s.v) % H + H) % H;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * W, y, s.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function dessinerPlanete(pl, x, y, r, t) {
    if (pl.anneaux) { ctx.strokeStyle = 'rgba(255,224,178,0.8)'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.45, -0.25, Math.PI, 2 * Math.PI); ctx.stroke(); }
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, G.teinte(pl.col, 0.35)); g.addColorStop(1, G.teinte(pl.col, -0.25));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
    if (pl.bandes) { ctx.fillStyle = pl.col2; for (var b = -2; b <= 2; b++) ctx.fillRect(x - r, y + b * r * 0.38 - r * 0.07, 2 * r, r * 0.14); }
    if (pl.taches) { ctx.fillStyle = pl.col2; [[-0.3, -0.2, 0.22], [0.35, 0.25, 0.16], [0.05, 0.45, 0.12], [0.3, -0.45, 0.1]].forEach(function (c) { ctx.beginPath(); ctx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, 7); ctx.fill(); }); }
    if (pl.id === 'jupiter') { ctx.fillStyle = '#D84315'; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.3, r * 0.2, r * 0.12, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    if (pl.anneaux) { ctx.strokeStyle = 'rgba(255,224,178,0.9)'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.45, -0.25, 0, Math.PI); ctx.stroke(); }
  }
  function terre(x, y, r) {
    ctx.fillStyle = '#1E88E5'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.fillStyle = '#43A047';
    [[-0.3, -0.2, 0.4], [0.4, 0.3, 0.3], [0.1, 0.7, 0.25]].forEach(function (c) { ctx.beginPath(); ctx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  /* la fusée, centrée en (x, basY), haute de h pixels */
  function dessinerFusee(cr, x, basY, h, t, o) {
    o = o || {};
    var c = h / Math.max(cr.h, 1);
    if (cr.w * c > h * 0.9) c = h * 0.9 / cr.w;
    ctx.save(); ctx.translate(x, basY); if (o.ang) ctx.rotate(o.ang);
    G.dessinerCreation(ctx, cr, -cr.w * c / 2, -cr.h * c, c, { t: t, feu: !!o.feu });
    ctx.restore();
  }
  function dessiner(t) {
    zones = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (vue === 'vol') dessinerVol(t);
    else if (vue === 'arrivee') dessinerArrivee(t);
    else dessinerCarte(t);
  }
  function posPlanete(i) {
    var x0 = W * 0.36, l = W - x0 - 70;
    return { x: x0 + l * (i / (G.planetes.length - 1)), y: H * 0.42 + Math.sin(i * 1.4 + 0.5) * H * 0.2 };
  }
  function dessinerCarte(t) {
    dessinerCiel(t, t * 4);
    var e = E(), cr = fusee(), lw = W * 0.3;
    /* le chemin pointillé */
    ctx.setLineDash([6, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lw * 0.55, H * 0.35);
    G.planetes.forEach(function (pl, i) { var p = posPlanete(i); ctx.lineTo(p.x, p.y); }); ctx.stroke(); ctx.setLineDash([]);
    G.planetes.forEach(function (pl, i) {
      var p = posPlanete(i), r = Math.min(W, H) * pl.taille, ouvert = i <= e.planete;
      if (i === choix) { ctx.strokeStyle = '#FFEB3B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, r + 10 + Math.sin(t * 4) * 3, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = ouvert ? 1 : 0.35; dessinerPlanete(pl, p.x, p.y, r, t); ctx.globalAlpha = 1;
      texte(pl.nom + (e.visites[pl.id] ? ' ⭐' : ''), p.x, p.y + r + 22, 16, ouvert ? '#fff' : '#9FA8DA');
      if (!ouvert) texte('🔒', p.x, p.y, r * 0.8);
      (function (k) {
        zone(p.x - r - 16, p.y - r - 16, 2 * r + 32, 2 * r + 52, function () {
          if (k <= e.planete) { choix = k; G.son.clic(); G.dire(G.planetes[k].nom + ' ! ' + G.planetes[k].fait); }
          else { G.son.refus(); G.dire('D\'abord, va sur ' + G.planetes[e.planete].le + ' !'); }
        });
      })(i);
    });
    /* la base de lancement */
    var sol = H - 70;
    ctx.fillStyle = '#37474F'; ctx.fillRect(0, sol, lw + 30, H - sol);
    ctx.fillStyle = '#546E7A'; ctx.fillRect(0, sol, lw + 30, 10);
    var hf = Math.min(H * 0.52, sol - 90), fx = lw * 0.55;
    ctx.strokeStyle = '#FB8C00'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(fx - hf * 0.42, sol); ctx.lineTo(fx - hf * 0.42, sol - hf * 1.05); ctx.stroke();
    ctx.lineWidth = 3; for (var j = 0; j < 7; j++) { var yy = sol - j * hf * 0.15; ctx.beginPath(); ctx.moveTo(fx - hf * 0.42, yy); ctx.lineTo(fx - hf * 0.32, yy - hf * 0.07); ctx.stroke(); }
    dessinerFusee(cr, fx, sol, hf, t);
    texte(cr.nom, fx, sol + 32, 20);
    var bw2 = Math.min(220, lw - 20);
    bouton(10, 12, bw2, 50, '#5C6BC0', '🔄 AUTRE FUSÉE', 17, changerFusee);
    var gw = Math.min(300, W * 0.32);
    bouton(W - gw - 20, H - 86, gw, 74, '#E53935', '🚀 DÉCOLLAGE !', 26, decoller);
    texte('⭐ ' + e.etoiles, W - 60, 34, 22, '#FFEB3B');
  }
  function dessinerVol(t) {
    var v = vol; if (!v) { dessinerCarte(t); return; }
    dessinerCiel(t, v.t * H * 0.5);
    var reste = v.duree - v.t;
    /* la planète arrive en haut */
    if (reste < 4) {
      var u = 1 - reste / 4, r = Math.min(W, H) * (0.12 + u * 0.5);
      dessinerPlanete(v.pl, W / 2, -r * 0.8 + u * H * 0.42, r, t);
    } else if (v.t < 2) {
      /* la Terre s'éloigne en bas */
      terre(W / 2, H + W * 0.6 + v.t * H * 0.4, W * 0.75);
    }
    v.objets.forEach(function (o) {
      if (o.type === 'etoile') { G.etoile(ctx, o.x, o.y, o.r); ctx.fillStyle = '#FFD600'; ctx.fill(); ctx.strokeStyle = '#FF8F00'; ctx.lineWidth = 2; ctx.stroke(); }
      else {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a);
        ctx.beginPath(); for (var i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2, rr = o.r * (0.8 + ((i * 7) % 5) * 0.06); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fillStyle = '#8D6E63'; ctx.fill(); ctx.strokeStyle = '#5D4037'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#6D4C41'; ctx.beginPath(); ctx.arc(o.r * 0.25, -o.r * 0.2, o.r * 0.22, 0, 7); ctx.arc(-o.r * 0.3, o.r * 0.25, o.r * 0.15, 0, 7); ctx.fill();
        ctx.restore();
      }
    });
    var ang = G.clamp(v.vx / 1500, -0.35, 0.35) + (v.choc > 0 ? Math.sin(v.choc * 30) * 0.3 * v.choc : 0);
    var montee = v.t < 1.5 ? (1.5 - v.t) * H * 0.2 : 0;
    var arrivee = reste < 1 ? (1 - Math.max(0, reste)) * H * 0.1 : 0;
    dessinerFusee(v.cr, v.x, H * 0.7 + H * 0.11 + montee - arrivee, H * 0.22, t, { feu: true, ang: ang });
    /* barre de progression */
    var bx = W - 34, by0 = 80, bh = H - 160, f = Math.min(1, v.t / v.duree);
    G.rr(ctx, bx, by0, 14, bh, 7); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    G.rr(ctx, bx, by0 + bh * (1 - f), 14, bh * f, 7); ctx.fillStyle = '#FFEB3B'; ctx.fill();
    dessinerPlanete(v.pl, bx + 7, by0 - 26, 16, t);
    texte('🚀', bx + 7, by0 + bh * (1 - f), 22);
    texte('⭐ ' + v.etoiles, 70, 34, 26, '#FFEB3B');
    if (v.t < 1.6) texte(['3', '2', '1', '🚀'][Math.min(3, Math.floor(v.t / 0.4))], W / 2, H * 0.35, 90, '#FFEB3B');
  }
  function dessinerArrivee(t) {
    var a = arr, pl = a.pl, k = (Date.now() - a.t0) / 1000;
    dessinerCiel(t, 0);
    terre(W * 0.82, H * 0.18, Math.min(W, H) * 0.06);
    /* le sol de la planète */
    var sol = H * 0.78;
    ctx.fillStyle = G.teinte(pl.col, -0.1); ctx.beginPath(); ctx.moveTo(0, sol + 30); ctx.quadraticCurveTo(W / 2, sol - 50, W, sol + 30); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = G.teinte(pl.col, -0.3);
    [[0.15, 0.9, 50], [0.62, 0.92, 36], [0.85, 0.86, 26], [0.4, 0.97, 22]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0] * W, c[1] * H, c[2], c[2] * 0.35, 0, 0, 7); ctx.fill(); });
    if (pl.bandes || pl.anneaux) { ctx.fillStyle = pl.col2; ctx.globalAlpha = 0.5; ctx.fillRect(0, H * 0.93, W, H * 0.03); ctx.globalAlpha = 1; }
    /* la fusée se pose */
    var fx = W * 0.3, desc = Math.max(0, 1 - k / 1.5), hf = H * 0.42;
    dessinerFusee(a.cr, fx, sol - desc * H * 0.8, hf, t, { feu: desc > 0 });
    /* Gabriel astronaute sort, marche et plante son drapeau */
    if (k > 1.8) {
      var u = Math.min(1, (k - 1.8) / 1.6), gx = fx + 40 + u * W * 0.22, saut = pl.id === 'lune' ? Math.abs(Math.sin(t * 2.5)) * 30 : 0;
      var s = H * 0.045, gy = sol + 18 - saut;
      if (k > 3.4) {
        var dx = gx + s * 1.6;
        ctx.strokeStyle = '#ECEFF1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(dx, sol + 22); ctx.lineTo(dx, sol + 22 - s * 4.5); ctx.stroke();
        ctx.fillStyle = '#FB8C00'; ctx.beginPath(); ctx.moveTo(dx, sol + 22 - s * 4.5); ctx.lineTo(dx + s * 2.2, sol + 22 - s * 4 + Math.sin(t * 4) * 3); ctx.lineTo(dx, sol + 22 - s * 3.4); ctx.closePath(); ctx.fill();
        texte('G', dx + s * 0.75, sol + 22 - s * 3.95, s * 0.7);
      }
      G.dessinerHabitant(ctx, G.gabriel, gx, gy, s, t, { marche: u < 1, content: u >= 1 });
      var hy = gy - 2.68 * s;
      ctx.fillStyle = 'rgba(179,229,252,0.3)'; ctx.strokeStyle = '#ECEFF1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(gx, hy, 0.95 * s, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(gx - 0.4 * s, hy - 0.45 * s, 0.25 * s, 0.12 * s, -0.6, 0, 7); ctx.fill();
    }
    /* l'ami de la planète */
    if (k > 4) {
      var v = Math.min(1, (k - 4) / 0.6), ax = W * 0.78, ay = sol + 40 - v * 60 - (a.alien > 0 ? Math.abs(Math.sin(a.alien * 8)) * 40 : 0);
      if (a.alien > 0) a.alien = Math.max(0, a.alien - 0.016);
      dessinerAlien(pl, ax, ay, H * 0.07, t);
      zone(ax - 70, ay - 90, 140, 150, function () {
        a.alien = 1; G.son.note(500, 0.15, { vol: 0.1, f2: 900 }); G.son.note(700, 0.2, { vol: 0.08, f2: 400, delai: 0.18 });
        G.dire(pl.salut);
      });
    }
    /* panneau */
    G.rr(ctx, W / 2 - 220, 14, 440, 66, 20); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    texte(pl.nom.toUpperCase() + ' !', W / 2, 36, 26, '#1A237E');
    texte('⭐ ' + a.etoiles + ' étoile' + (a.etoiles > 1 ? 's' : '') + ' attrapée' + (a.etoiles > 1 ? 's' : ''), W / 2, 64, 17, '#E65100');
    if (k > 3) {
      bouton(20, H - 80, 210, 64, '#5C6BC0', '🌍 LA CARTE', 22, function () { vue = 'carte'; arr = null; G.son.clic(); });
      var i = G.planetes.indexOf(pl);
      if (i < G.planetes.length - 1) bouton(W - 290, H - 80, 270, 64, '#E53935', '🚀 PLUS LOIN !', 22, function () { choix = i + 1; decoller(); });
    }
  }
  function dessinerAlien(pl, x, y, s, t) {
    var col = pl.alien, b = Math.sin(t * 3) * s * 0.05;
    ctx.strokeStyle = G.teinte(col, -0.3); ctx.lineWidth = s * 0.08; ctx.lineCap = 'round';
    [-1, 1].forEach(function (sg) {
      ctx.beginPath(); ctx.moveTo(x + sg * s * 0.3, y - s * 0.8); ctx.quadraticCurveTo(x + sg * s * 0.5, y - s * 1.3, x + sg * s * 0.6 + Math.sin(t * 4 + sg) * s * 0.1, y - s * 1.45); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + sg * s * 0.6 + Math.sin(t * 4 + sg) * s * 0.1, y - s * 1.45, s * 0.12, 0, 7); ctx.fillStyle = '#FFEB3B'; ctx.fill();
    });
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y + b, s * 0.85, s * (0.95 - b / s), 0, 0, 7); ctx.fill();
    ctx.strokeStyle = G.teinte(col, -0.3); ctx.lineWidth = s * 0.05; ctx.stroke();
    /* bras qui salue */
    ctx.lineWidth = s * 0.16; ctx.beginPath(); ctx.moveTo(x + s * 0.75, y); ctx.lineTo(x + s * 1.2, y - s * 0.5 + Math.sin(t * 8) * s * 0.2); ctx.strokeStyle = col; ctx.stroke();
    var cl = (t % 3) < 0.12;
    [[-0.35, -0.25, 0.22], [0.35, -0.25, 0.22], [0, -0.55, 0.16]].forEach(function (e) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + e[0] * s, y + e[1] * s, e[2] * s, 0, 7); ctx.fill();
      if (!cl) { ctx.fillStyle = '#212121'; ctx.beginPath(); ctx.arc(x + e[0] * s + Math.sin(t) * e[2] * s * 0.3, y + e[1] * s, e[2] * s * 0.5, 0, 7); ctx.fill(); }
    });
    ctx.strokeStyle = '#4A148C'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(x, y + s * 0.15, s * 0.35, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  /* médailles des diplômes de l'espace */
  G.medailles = G.medailles || {};
  G.medailles.fuseeM = function (c, x, y, r) {
    var mem = ctx; ctx = c; dessinerFusee(COMETE, x, y + r * 0.6, r * 1.2, 0); ctx = mem;
  };
  G.medailles.luneM = function (c, x, y, r) {
    c.fillStyle = '#B0BEC5'; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
    c.fillStyle = '#90A4AE'; [[-0.2, -0.1, 0.12], [0.18, 0.15, 0.09], [0.1, -0.25, 0.07]].forEach(function (k) { c.beginPath(); c.arc(x + k[0] * r, y + k[1] * r, k[2] * r, 0, 7); c.fill(); });
    c.fillStyle = '#FB8C00'; c.fillRect(x + r * 0.05, y - r * 0.7, r * 0.04, r * 0.3); c.beginPath(); c.moveTo(x + r * 0.09, y - r * 0.7); c.lineTo(x + r * 0.35, y - r * 0.6); c.lineTo(x + r * 0.09, y - r * 0.5); c.fill();
  };
  G.medailles.saturne = function (c, x, y, r) {
    var mem = ctx; ctx = c; dessinerPlanete(G.planetes[3], x, y, r * 0.35, 0); ctx = mem;
  };
  G.medailles.filante = function (c, x, y, r) {
    var g = c.createLinearGradient(x - r * 0.6, y + r * 0.4, x, y);
    g.addColorStop(0, 'rgba(255,214,0,0)'); g.addColorStop(1, 'rgba(255,214,0,0.9)');
    c.strokeStyle = g; c.lineWidth = r * 0.18; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * 0.6, y + r * 0.45); c.lineTo(x, y); c.stroke();
    G.etoile(c, x + r * 0.1, y - r * 0.08, r * 0.4); c.fillStyle = '#FFD600'; c.fill();
  };
})(window.G);
