/* =========================================================
   LE LABO : Gabriel programme son robot avec des flèches
   Grille, caisses, boulons à ramasser, bouton qui ouvre
   les portes laser, batterie à atteindre. 12 missions.
   ========================================================= */
(function (G) {
  'use strict';
  var L = G.labo = {};
  var cv, ctx, W = 0, H = 0, dpr = 1, actif = false, t0 = Date.now(), tPrec = Date.now();
  var COLS = 7, ROWS = 5, MAX = 16, PAS = 0.45;
  var cell = 80, gx0 = 16, gy0 = 62, px0 = 0, pw = 280, bs = 80, slot = 50, sy0 = 0;
  var prog = [], run = null, carte = null, zones = [], bulle = null, fx = [], fini = null, presse = null;
  var DIRS = { h: [0, -1], b: [0, 1], g: [-1, 0], d: [1, 0] };
  var MOTS = { h: 'en haut', b: 'en bas', g: 'à gauche', d: 'à droite' };
  var COULF = { h: '#1E88E5', b: '#43A047', g: '#FB8C00', d: '#8E24AA' };
  /* le robot du labo quand Gabriel n'en a pas encore construit */
  var ROBI = { id: -200, nom: 'Robi', monde: 'labo', w: 2, h: 5, traits: [], fils: [],
    pieces: [
      { id: -201, type: 'tete', col: '#B8C4CC', x: 0, y: 0 },
      { id: -202, type: 'corps', col: '#1E88E5', x: 0, y: 2 },
      { id: -203, type: 'chenille', col: '#FDD835', x: 0, y: 4 }
    ] };

  G.nomRobot = function () {
    var pris = G.etat.creations.map(function (c) { return c.nom; });
    var libres = G.nomsRobots.filter(function (n) { return pris.indexOf(n) < 0; });
    return G.hasard(libres.length ? libres : G.nomsRobots);
  };
  function E() { return G.etat.labo; }
  function robots() { return [ROBI].concat(G.etat.creations.filter(function (cr) { return cr.enVille && cr.monde === 'labo'; })); }
  function robot() { return G.trouver(robots(), E().robot) || ROBI; }
  function calc(cr) { if (!cr._calc) cr._calc = G.calculer(cr); return cr._calc; }
  /* sur la grille, on montre seulement le robot (les pièces qui touchent la tête), sans la pile ni les fils */
  function silhouette(cr) {
    if (cr._lab) return cr._lab;
    var k = calc(cr), tete = null;
    cr.pieces.forEach(function (p) { if (p.type === 'tete' && !tete) tete = p; });
    var garde = tete ? cr.pieces.filter(function (p) { return k.grp[p.id] === k.grp[tete.id]; }) : cr.pieces;
    var minX = 99, minY = 99, maxX = 0, maxY = 0;
    garde.forEach(function (p) { var d = G.pieces[p.type]; minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + d.w); maxY = Math.max(maxY, p.y + d.h); });
    cr._lab = { id: cr.id, nom: cr.nom, w: maxX - minX, h: maxY - minY, fils: [], traits: [], _calc: k,
      pieces: garde.map(function (p) { return { id: p.id, type: p.type, col: p.col, x: p.x - minX, y: p.y - minY, on: p.on, num: p.num }; }) };
    return cr._lab;
  }
  function nbReussies() { return Object.keys(E().etoiles).length; }
  function debloquee(i) { return i === 0 || !!E().etoiles[i - 1] || !!E().etoiles[i]; }

  /* ---------- missions : lecture de la carte et meilleur chemin ---------- */
  function lire(i) {
    var m = G.missionsLabo[i], c = { cases: [], boulons: [], depart: { x: 0, y: 0 }, titre: m.titre };
    for (var y = 0; y < ROWS; y++) {
      var l = [];
      for (var x = 0; x < COLS; x++) {
        var ch = m.carte[y].charAt(x) || '.';
        if (ch === 'R') { c.depart = { x: x, y: y }; ch = '.'; }
        if (ch === 'o') c.boulons.push(x + ',' + y);
        l.push(ch);
      }
      c.cases.push(l);
    }
    return c;
  }
  function caseEn(c, x, y) { return (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? 'mur' : c.cases[y][x]; }
  /* le plus court programme possible (pour les étoiles) */
  G.meilleurLabo = function (i) {
    var c = lire(i), tous = (1 << c.boulons.length) - 1;
    var debut = { x: c.depart.x, y: c.depart.y, m: 0, o: 0, n: 0 }, vu = {}, file = [debut];
    vu[debut.x + ',' + debut.y + ',0,0'] = 1;
    while (file.length) {
      var s = file.shift();
      for (var k in DIRS) {
        var nx = s.x + DIRS[k][0], ny = s.y + DIRS[k][1], ch = caseEn(c, nx, ny), m = s.m, o = s.o;
        if (ch === 'mur' || ch === '#' || (ch === 'P' && !o)) continue;
        if (ch === 'o') m |= 1 << c.boulons.indexOf(nx + ',' + ny);
        if (ch === 'b') o = 1;
        if (ch === 'B' && m === tous) return s.n + 1;
        var cle = nx + ',' + ny + ',' + m + ',' + o;
        if (vu[cle]) continue;
        vu[cle] = 1; file.push({ x: nx, y: ny, m: m, o: o, n: s.n + 1 });
      }
    }
    return 0;
  };
  /* le robot suit le programme : liste des pas et résultat */
  function simuler(c, p) {
    var pos = { x: c.depart.x, y: c.depart.y }, pris = {}, nb = 0, ouvert = false, pas = [];
    for (var i = 0; i < p.length; i++) {
      var d = DIRS[p[i]], nx = pos.x + d[0], ny = pos.y + d[1], ch = caseEn(c, nx, ny);
      if (ch === 'mur' || ch === '#' || (ch === 'P' && !ouvert)) {
        pas.push({ i: i, x: nx, y: ny, de: pos, bonk: ch === 'P' ? 'porte' : (ch === '#' ? 'caisse' : 'mur') });
        return { pas: pas, fin: 'bonk' };
      }
      var e = { i: i, x: nx, y: ny, de: pos };
      pos = { x: nx, y: ny };
      if (ch === 'o' && !pris[nx + ',' + ny]) { pris[nx + ',' + ny] = 1; nb++; e.boulon = true; }
      if (ch === 'b' && !ouvert) { ouvert = true; e.bouton = true; }
      if (ch === 'B') {
        if (nb === c.boulons.length) { e.gagne = true; pas.push(e); return { pas: pas, fin: 'gagne', n: i + 1 }; }
        e.manque = true;
      }
      pas.push(e);
    }
    return { pas: pas, fin: 'rate', manque: nb < c.boulons.length };
  }

  /* ---------- écran ---------- */
  L.init = function () {
    cv = document.getElementById('cv-labo'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: toucher });
  };
  L.integrer = function (cr, nouvelle) {
    cr._calc = null; cr._lab = null;
    if (nouvelle) E().robot = cr.id;
  };
  L.montrer = function () {
    actif = true; redimensionner();
    var e = E();
    if (e.mission >= G.missionsLabo.length || !debloquee(e.mission)) e.mission = 0;
    nouvelleMission(e.mission, false);
    if (!e.visite) {
      e.visite = true; G.sauver();
      setTimeout(function () { G.dire('Bienvenue au labo, Gabriel le Professionnel ! Appuie sur les flèches pour dire au robot où aller, puis sur GO !'); }, 500);
    } else setTimeout(function () { direMission(); }, 400);
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  L.cacher = function () { actif = false; run = null; fini = null; G.sauver(); };
  L.redimensionner = function () { if (actif) redimensionner(); };

  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var haut = Math.max(48, Math.min(62, H * 0.09)), basH = Math.max(64, Math.min(92, H * 0.14));
    pw = Math.min(300, W * 0.3);
    cell = Math.floor(Math.min((W - pw - 48) / COLS, (H - haut - basH - 20) / ROWS));
    gy0 = haut; gx0 = 16 + Math.max(0, ((W - pw - 40) - cell * COLS) / 2);
    px0 = W - pw - 12;
    bs = Math.floor(Math.min(84, pw / 3.2, (ROWS * cell - 70) / 5));
    slot = Math.floor(Math.min(56, (W - 32) / MAX - 6, basH - 20));
    sy0 = gy0 + ROWS * cell + Math.max(10, (basH - slot) / 2);
  }

  function nouvelleMission(i, parler) {
    E().mission = i; carte = lire(i); prog = []; run = null; fini = null; bulle = null; fx = [];
    G.sauver();
    if (parler) direMission();
  }
  function direMission() { G.dire('Mission ' + (E().mission + 1) + ' : ' + carte.titre.toLowerCase()); }

  /* ---------- toucher ---------- */
  function toucher(p) {
    G.son.debloquer();
    var r = cv.getBoundingClientRect(), x = p.x - r.left, y = p.y - r.top;
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { presse = { z: z, t: Date.now() }; z.act(); return false; }
    }
    return false;
  }
  function ajouter(d) {
    if (run || fini) return;
    if (prog.length >= MAX) { G.son.refus(); G.dire('Le programme est plein !'); return; }
    prog.push(d); G.son.bip(); G.dire(MOTS[d]);
  }
  function enlever(i) {
    if (run || fini) return;
    prog.splice(i, 1); G.son.gomme();
  }
  function go() {
    if (run || fini) return;
    if (!prog.length) { G.son.refus(); G.dire("Appuie d'abord sur les flèches !"); return; }
    run = { res: simuler(carte, prog), k: 0, t: 0, ouvert: false, pris: {}, sens: 1, fin: 0 };
    G.son.robot(); bulle = null;
  }
  function changerRobot() {
    if (run) return;
    var l = robots(), i = 0;
    for (var k = 0; k < l.length; k++) if (l[k].id === robot().id) i = k;
    var r = l[(i + 1) % l.length]; E().robot = r.id; G.sauver();
    G.son.robot();
    G.dire(l.length > 1 ? 'Voici ' + r.nom + ' !' : 'Construis un robot au labo pour le programmer ici !');
  }

  /* ---------- animation ---------- */
  function boucle() {
    if (!actif) return;
    var now = Date.now(), dt = Math.min(0.25, (now - tPrec) / 1000); tPrec = now;
    animer(dt); dessiner((now - t0) / 1000);
    requestAnimationFrame(boucle);
  }
  function animer(dt) {
    fx = fx.filter(function (f) { f.v += dt; return f.v < 1; });
    if (bulle && Date.now() > bulle.fin) bulle = null;
    if (!run) return;
    if (run.fin) {
      run.fin += dt;
      if (run.res.fin !== 'gagne' && run.fin > 1.6) run = null;
      return;
    }
    run.t += dt / PAS;
    if (run.t < 1) return;
    var e = run.res.pas[run.k];
    if (!e.bonk) arriver(e);
    run.t = 0; run.k++;
    if (e.bonk || run.k >= run.res.pas.length) terminer(e);
  }
  function arriver(e) {
    if (e.de.x !== e.x) run.sens = e.x > e.de.x ? 1 : -1;
    if (e.boulon) { run.pris[e.x + ',' + e.y] = 1; G.son.pop(); etincelles(e.x, e.y, '#FFC107'); }
    if (e.bouton) { run.ouvert = true; G.son.ding(); bulle = { txt: 'Clic ! Les portes s\'ouvrent !', x: e.x, y: e.y, fin: Date.now() + 1800 }; G.dire('Clic ! Les portes s\'ouvrent !'); }
    if (e.manque) { bulle = { txt: 'Il manque des boulons !', x: e.x, y: e.y, fin: Date.now() + 1800 }; G.dire('Il manque des boulons !'); }
  }
  function terminer(e) {
    run.fin = 0.001;
    var res = run.res, d = res.pas[res.pas.length - 1];
    if (res.fin === 'bonk') {
      G.son.bonk(); etincelles(d.de.x + (d.x - d.de.x) * 0.5, d.de.y + (d.y - d.de.y) * 0.5, '#FFFFFF');
      bulle = { txt: 'Bonk !', x: d.de.x, y: d.de.y, fin: Date.now() + 1500 };
      G.dire(d.bonk === 'caisse' ? 'Bonk ! Une caisse ! Change les flèches.' : (d.bonk === 'porte' ? 'Bonk ! La porte est fermée. Trouve le bouton !' : 'Bonk ! C\'est le mur !'));
      return;
    }
    if (res.fin === 'rate') {
      G.son.refus();
      bulle = { txt: '?', x: d ? d.x : carte.depart.x, y: d ? d.y : carte.depart.y, fin: Date.now() + 1500 };
      G.dire(res.manque ? 'Il faut ramasser tous les boulons, puis aller à la batterie !' : 'Le robot n\'est pas arrivé à la batterie. Ajoute des flèches !');
      return;
    }
    /* gagné ! */
    var best = G.meilleurLabo(E().mission), n = res.n;
    var et = n <= best ? 3 : (n <= best + 2 ? 2 : 1), i = E().mission;
    E().etoiles[i] = Math.max(E().etoiles[i] || 0, et);
    fini = { etoiles: et, t: Date.now() };
    G.son.tada(); etincelles(d.x, d.y, '#69F0AE'); etincelles(d.x, d.y, '#FFEB3B');
    G.dire(et === 3 ? 'Bravo ! Le robot est rechargé ! Trois étoiles, programme parfait !' :
      'Bravo ! Le robot est rechargé ! ' + (et === 2 ? 'Deux étoiles' : 'Une étoile') + '. Essaie avec moins de flèches pour en gagner trois !');
    G.sauver();
    G.diplome('programme');
    if (nbReussies() >= 6) G.diplome('savant');
    if (nbReussies() >= G.missionsLabo.length) G.diplome('genie');
  }
  function etincelles(x, y, col) {
    for (var i = 0; i < 10; i++) {
      var a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 0.9;
      fx.push({ x: x + 0.5, y: y + 0.5, dx: Math.cos(a) * v, dy: Math.sin(a) * v - 0.4, col: col, v: 0 });
    }
  }

  /* ---------- dessin ---------- */
  function cx(x) { return gx0 + (x + 0.5) * cell; }
  function cy(y) { return gy0 + (y + 0.5) * cell; }
  function zone(x, y, w, h, act) { zones.push({ x: x, y: y, w: w, h: h, act: act }); }
  function enfonce(id) { return presse && presse.z.id === id && Date.now() - presse.t < 150; }

  function dessiner(t) {
    zones = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fond = ctx.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, '#311B92'); fond.addColorStop(1, '#4527A0');
    ctx.fillStyle = fond; ctx.fillRect(0, 0, W, H);
    /* petits points lumineux du labo */
    ctx.fillStyle = 'rgba(179,157,219,0.25)';
    for (var i = 0; i < 30; i++) { var px = (i * 97) % W, py = (i * 53) % H; ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3), 0, 7); ctx.fill(); }

    dessinerMissions(t);
    dessinerGrille(t);
    dessinerPanneau(t);
    dessinerProgramme(t);
    if (bulle) dessinerBulle();
    if (fini) dessinerFini(t);
  }

  function dessinerMissions(t) {
    var r = Math.max(14, Math.min(20, gy0 * 0.32)), y = gy0 / 2, x = 16 + r;
    G.missionsLabo.forEach(function (m, i) {
      var ok = debloquee(i), et = E().etoiles[i] || 0, cur = i === E().mission;
      ctx.beginPath(); ctx.arc(x, y - 3, r, 0, 7);
      ctx.fillStyle = cur ? '#FFC107' : (et ? '#69F0AE' : (ok ? '#FAFAFA' : '#7E57C2')); ctx.fill();
      ctx.lineWidth = cur ? 4 : 2; ctx.strokeStyle = cur ? '#FFFFFF' : 'rgba(0,0,0,0.2)'; ctx.stroke();
      ctx.fillStyle = ok ? '#311B92' : '#B39DDB'; ctx.font = G.police(r * 0.95); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ok ? String(i + 1) : '🔒', x, y - 2);
      for (var s = 0; s < 3; s++) {
        G.etoile(ctx, x + (s - 1) * r * 0.62, y + r * 0.95, r * 0.26);
        ctx.fillStyle = s < et ? '#FFEB3B' : 'rgba(255,255,255,0.18)'; ctx.fill();
      }
      (function (k, xx) {
        zone(xx - r - 3, 0, 2 * r + 6, gy0, function () {
          if (run) return;
          if (!debloquee(k)) { G.son.refus(); G.dire('Réussis d\'abord la mission ' + k + ' !'); return; }
          G.son.clic(); nouvelleMission(k, true);
        });
      })(i, x);
      x += 2 * r + 9;
    });
    ctx.fillStyle = '#FFFFFF'; ctx.font = G.police(Math.min(22, gy0 * 0.36)); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var tx = x + 6, txt = (E().mission + 1) + '. ' + carte.titre;
    if (tx + ctx.measureText(txt).width < W - 70) ctx.fillText(txt, tx, y);
    /* bouton haut-parleur : réécouter la mission */
    var hp = Math.min(44, gy0 - 10);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; G.rr(ctx, W - hp - 14, (gy0 - hp) / 2, hp, hp, hp / 2); ctx.fill();
    ctx.font = G.police(hp * 0.5); ctx.textAlign = 'center'; ctx.fillText('🔊', W - hp / 2 - 14, gy0 / 2 + 1);
    zone(W - hp - 18, 0, hp + 18, gy0, function () { G.son.clic(); direMission(); });
  }

  function dessinerGrille(t) {
    var gw = COLS * cell, gh = ROWS * cell;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; G.rr(ctx, gx0 - 6, gy0 + 2, gw + 12, gh + 10, 18); ctx.fill();
    ctx.fillStyle = '#ECEFF1'; G.rr(ctx, gx0 - 8, gy0 - 8, gw + 16, gh + 16, 18); ctx.fill();
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#E8EAF6' : '#F5F5FF';
      ctx.fillRect(gx0 + x * cell, gy0 + y * cell, cell, cell);
    }
    var ouvert = run ? run.ouvert : false, pris = run ? run.pris : {};
    /* plot de départ */
    var dx = cx(carte.depart.x), dy = cy(carte.depart.y);
    ctx.strokeStyle = 'rgba(126,87,194,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(dx, dy, cell * 0.38, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (var yy = 0; yy < ROWS; yy++) for (var xx = 0; xx < COLS; xx++) {
      var ch = carte.cases[yy][xx], X = gx0 + xx * cell, Y = gy0 + yy * cell;
      if (ch === '#') caisse(X, Y);
      else if (ch === 'o' && !pris[xx + ',' + yy]) boulon(cx(xx), cy(yy), t);
      else if (ch === 'b') boutonSol(cx(xx), cy(yy), ouvert);
      else if (ch === 'P') porte(X, Y, ouvert, t);
      else if (ch === 'B') batterie(cx(xx), cy(yy), t, fini);
    }
    dessinerRobotGrille(t);
    fx.forEach(function (f) {
      ctx.globalAlpha = 1 - f.v; ctx.fillStyle = f.col;
      G.etoile(ctx, gx0 + (f.x + f.dx * f.v) * cell, gy0 + (f.y + f.dy * f.v + 0.5 * f.v * f.v) * cell, cell * 0.08 * (1 - f.v * 0.5)); ctx.fill();
    });
    ctx.globalAlpha = 1;
    /* main qui montre les flèches au début */
    if (!prog.length && !run && !fini && E().mission === 0) {
      ctx.font = G.police(cell * 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👉', px0 - 26 + Math.sin(t * 4) * 8, gy0 + 64 + bs * 1.5);
    }
  }

  function dessinerRobotGrille(t) {
    var cr = silhouette(robot()), x = carte.depart.x, y = carte.depart.y, hop = 0, sens = 1, ang = 0, roule = 0;
    if (run) {
      sens = run.sens;
      if (run.k < run.res.pas.length && !run.fin) {
        var e = run.res.pas[run.k], u = run.t;
        if (e.de.x !== e.x) sens = e.x > e.de.x ? 1 : -1;
        if (e.bonk) { var b = u < 0.5 ? u * 0.7 : (1 - u) * 0.7; x = e.de.x + (e.x - e.de.x) * b; y = e.de.y + (e.y - e.de.y) * b; }
        else { var s = u * u * (3 - 2 * u); x = e.de.x + (e.x - e.de.x) * s; y = e.de.y + (e.y - e.de.y) * s; }
        hop = Math.abs(Math.sin(u * Math.PI)) * 0.12; roule = (run.k + u) * 3;
      } else {
        var d = run.res.pas[run.res.pas.length - 1];
        if (d) { x = d.bonk ? d.de.x : d.x; y = d.bonk ? d.de.y : d.y; }
        if (run.res.fin === 'bonk') ang = Math.sin(run.fin * 30) * 0.15 * Math.max(0, 1 - run.fin);
        if (run.res.fin === 'gagne') hop = Math.abs(Math.sin(run.fin * 6)) * 0.25;
      }
    } else hop = Math.abs(Math.sin(t * 2)) * 0.03;
    var bx = cx(x), by = gy0 + (y + 0.92 - hop) * cell;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(bx, gy0 + (y + 0.92) * cell, cell * 0.32, cell * 0.08, 0, 0, 7); ctx.fill();
    var c = Math.min(cell * 0.78 / Math.max(cr.w, 1), cell * 1.4 / Math.max(cr.h, 1)), w = cr.w * c, h = cr.h * c;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang); ctx.scale(sens, 1);
    G.dessinerCreation(ctx, cr, -w / 2, -h, c, { t: t, calc: calc(cr), rotLibre: roule });
    ctx.restore();
    if (!run) zone(bx - w / 2, by - h, w, h, changerRobot);
  }

  /* ---------- objets de la grille ---------- */
  function caisse(X, Y) {
    var m = cell * 0.08, s = cell - 2 * m;
    ctx.fillStyle = '#A1887F'; G.rr(ctx, X + m, Y + m, s, s, cell * 0.06); ctx.fill();
    ctx.lineWidth = Math.max(2, cell * 0.04); ctx.strokeStyle = '#6D4C41'; ctx.stroke();
    ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = cell * 0.08; ctx.beginPath();
    ctx.moveTo(X + m * 2, Y + m * 2); ctx.lineTo(X + cell - m * 2, Y + cell - m * 2);
    ctx.moveTo(X + cell - m * 2, Y + m * 2); ctx.lineTo(X + m * 2, Y + cell - m * 2); ctx.stroke();
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = Math.max(2, cell * 0.04); ctx.strokeRect(X + m * 1.8, Y + m * 1.8, s - m * 1.6, s - m * 1.6);
  }
  function boulon(x, y, t) {
    var r = cell * 0.2;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3 + x) * cell * 0.03); ctx.rotate(t * 0.8);
    ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
    ctx.fillStyle = '#FFC107'; ctx.fill(); ctx.lineWidth = Math.max(2, cell * 0.03); ctx.strokeStyle = '#FF8F00'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, 7); ctx.fillStyle = '#E8EAF6'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function boutonSol(x, y, enfonceB) {
    var r = cell * 0.3;
    ctx.fillStyle = '#78909C'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r * 1.1, r * 0.6, 0, 0, 7); ctx.fill();
    var hb = enfonceB ? r * 0.05 : r * 0.3;
    ctx.fillStyle = enfonceB ? '#43A047' : '#E53935';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.3 - hb, r * 0.75, r * 0.4, 0, 0, 7); ctx.fill();
    ctx.fillRect(x - r * 0.75, y + r * 0.3 - hb, r * 1.5, hb);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.3, r * 0.75, r * 0.4, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y + r * 0.2 - hb, r * 0.25, r * 0.1, 0, 0, 7); ctx.fill();
  }
  function porte(X, Y, ouvert, t) {
    var pW = cell * 0.14;
    ctx.fillStyle = '#546E7A';
    G.rr(ctx, X + cell * 0.06, Y + cell * 0.08, pW, cell * 0.84, pW / 2); ctx.fill();
    G.rr(ctx, X + cell * 0.94 - pW, Y + cell * 0.08, pW, cell * 0.84, pW / 2); ctx.fill();
    ctx.fillStyle = ouvert ? '#69F0AE' : '#FF5252';
    ctx.beginPath(); ctx.arc(X + cell * 0.06 + pW / 2, Y + cell * 0.15, pW * 0.4, 0, 7); ctx.arc(X + cell * 0.94 - pW / 2, Y + cell * 0.15, pW * 0.4, 0, 7); ctx.fill();
    if (ouvert) return;
    ctx.strokeStyle = 'rgba(255,82,82,' + (0.65 + Math.sin(t * 12) * 0.25) + ')'; ctx.lineWidth = Math.max(3, cell * 0.05);
    ctx.beginPath();
    for (var i = 0; i < 4; i++) { var yy = Y + cell * (0.3 + i * 0.17); ctx.moveTo(X + cell * 0.06 + pW, yy); ctx.lineTo(X + cell * 0.94 - pW, yy); }
    ctx.stroke();
  }
  function batterie(x, y, t, plein) {
    var w = cell * 0.4, h = cell * 0.62, X = x - w / 2, Y = y - h / 2 + cell * 0.04;
    var g = ctx.createRadialGradient(x, y, 0, x, y, cell * 0.6);
    g.addColorStop(0, 'rgba(105,240,174,' + (0.35 + Math.sin(t * 4) * 0.15) + ')'); g.addColorStop(1, 'rgba(105,240,174,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, cell * 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#455A64'; G.rr(ctx, x - w * 0.22, Y - h * 0.1, w * 0.44, h * 0.14, 3); ctx.fill();
    ctx.fillStyle = '#263238'; G.rr(ctx, X, Y, w, h, cell * 0.06); ctx.fill();
    var n = plein ? 4 : 1 + Math.floor(t * 2.5) % 4;
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = i < n ? '#69F0AE' : '#37474F';
      G.rr(ctx, X + w * 0.15, Y + h - (i + 1) * h * 0.22, w * 0.7, h * 0.17, 3); ctx.fill();
    }
    ctx.fillStyle = '#FFEB3B'; ctx.beginPath();
    ctx.moveTo(x + w * 0.1, Y + h * 0.18); ctx.lineTo(x - w * 0.18, Y + h * 0.55); ctx.lineTo(x, Y + h * 0.55);
    ctx.lineTo(x - w * 0.1, Y + h * 0.88); ctx.lineTo(x + w * 0.2, Y + h * 0.45); ctx.lineTo(x, Y + h * 0.45); ctx.closePath(); ctx.fill();
  }

  /* ---------- flèches, GO, effacer ---------- */
  function fleche(x, y, s, d, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate({ d: 0, b: Math.PI / 2, g: Math.PI, h: -Math.PI / 2 }[d]);
    ctx.beginPath();
    ctx.moveTo(s * 0.45, 0); ctx.lineTo(0, -s * 0.38); ctx.lineTo(0, -s * 0.16); ctx.lineTo(-s * 0.42, -s * 0.16);
    ctx.lineTo(-s * 0.42, s * 0.16); ctx.lineTo(0, s * 0.16); ctx.lineTo(0, s * 0.38); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.restore();
  }
  function bouton(id, x, y, w, h, col, bord, act, dessinInt) {
    var e = enfonce(id), dy = e ? 4 : 0;
    ctx.fillStyle = bord; G.rr(ctx, x, y + 6, w, h, h * 0.25); ctx.fill();
    ctx.fillStyle = col; G.rr(ctx, x, y + dy, w, h, h * 0.25); ctx.fill();
    dessinInt(x + w / 2, y + h / 2 + dy);
    zones.push({ id: id, x: x, y: y, w: w, h: h + 6, act: act });
  }
  function dessinerPanneau(t) {
    var x0 = px0, y = gy0, cxp = x0 + pw / 2, occupe = !!(run || fini);
    /* le robot choisi */
    var cr = robot(), ch = Math.min(50, bs * 0.65);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; G.rr(ctx, x0, y, pw, ch, ch / 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = G.police(ch * 0.42); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🤖 ' + cr.nom + '  🔄', cxp, y + ch / 2 + 1);
    zone(x0, y, pw, ch, changerRobot);
    var top = y + ch + 14;
    ctx.globalAlpha = occupe ? 0.45 : 1;
    [['h', cxp - bs / 2, top], ['g', cxp - bs * 1.55, top + bs + 4], ['d', cxp + bs * 0.55, top + bs + 4], ['b', cxp - bs / 2, top + 2 * bs + 8]].forEach(function (a) {
      bouton('f' + a[0], a[1], a[2], bs, bs - 6, COULF[a[0]], G.teinte(COULF[a[0]], -0.35), function () { ajouter(a[0]); },
        function (mx, my) { fleche(mx, my, bs * 0.75, a[0], '#FFFFFF'); });
    });
    var gy = top + 3 * bs + 22, gw = Math.min(pw, bs * 3.1), gh = bs * 0.85;
    bouton('go', cxp - gw / 2, gy, gw, gh, '#43A047', '#1B5E20', go, function (mx, my) {
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(mx - gh * 0.75, my - gh * 0.25); ctx.lineTo(mx - gh * 0.38, my); ctx.lineTo(mx - gh * 0.75, my + gh * 0.25); ctx.closePath(); ctx.fill();
      ctx.font = G.police(gh * 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GO !', mx + gh * 0.2, my + 1);
    });
    var ey = gy + gh + 18, ew = (gw - 12) / 2, eh = Math.min(bs * 0.7, gy0 + ROWS * cell - ey - 6);
    if (eh > 24) {
      bouton('ret', cxp - gw / 2, ey, ew, eh, '#78909C', '#455A64', function () { if (prog.length) enlever(prog.length - 1); }, function (mx, my) {
        ctx.font = G.police(eh * 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('⌫', mx, my + 1);
      });
      bouton('tout', cxp + 6, ey, ew, eh, '#E57373', '#B71C1C', function () { if (!run && !fini && prog.length) { prog = []; G.son.gomme(); G.dire('On efface tout'); } }, function (mx, my) {
        ctx.font = G.police(eh * 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('🗑️', mx, my + 1);
      });
    }
    ctx.globalAlpha = 1;
  }
  function dessinerProgramme(t) {
    var tot = MAX * (slot + 6) - 6, x0 = (W - tot) / 2, y = sy0;
    var cur = run && !run.fin ? run.k : -1, mauvais = run && run.fin && run.res.fin === 'bonk' ? run.res.pas[run.res.pas.length - 1].i : -1;
    for (var i = 0; i < MAX; i++) {
      var x = x0 + i * (slot + 6), d = prog[i];
      if (d) {
        var lev = i === cur ? slot * 0.12 : 0;
        ctx.fillStyle = G.teinte(COULF[d], -0.35); G.rr(ctx, x, y + 4, slot, slot, slot * 0.22); ctx.fill();
        ctx.fillStyle = COULF[d]; G.rr(ctx, x, y - lev, slot, slot, slot * 0.22); ctx.fill();
        fleche(x + slot / 2, y + slot / 2 - lev, slot * 0.7, d, '#FFFFFF');
        if (i === cur || i === mauvais) { ctx.lineWidth = 4; ctx.strokeStyle = i === mauvais ? '#FF5252' : '#FFEB3B'; G.rr(ctx, x - 3, y - 3 - lev, slot + 6, slot + 6, slot * 0.25); ctx.stroke(); }
        (function (k) { zone(x, y, slot, slot + 4, function () { enlever(k); }); })(i);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        G.rr(ctx, x + 1, y + 1, slot - 2, slot - 2, slot * 0.22); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  function dessinerBulle() {
    ctx.font = G.police(Math.max(16, cell * 0.24));
    var tw = ctx.measureText(bulle.txt).width + 28, bh = Math.max(34, cell * 0.42);
    var bx = G.clamp(cx(bulle.x) - tw / 2, 6, W - tw - 6), by = Math.max(4, gy0 + bulle.y * cell - bh - 10);
    ctx.fillStyle = '#FFFFFF'; G.rr(ctx, bx, by, tw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = '#7E57C2'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4527A0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bulle.txt, bx + tw / 2, by + bh / 2 + 1);
  }
  function dessinerFini(t) {
    var k = Math.min(1, (Date.now() - fini.t) / 400), gw = COLS * cell, gh = ROWS * cell;
    var w = Math.min(gw * 0.8, 480), h = Math.min(gh * 0.8, 300), x = gx0 + (gw - w) / 2, y = gy0 + (gh - h) / 2;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); ctx.translate(-(x + w / 2), -(y + h / 2));
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; G.rr(ctx, x + 4, y + 8, w, h, 26); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; G.rr(ctx, x, y, w, h, 26); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#69F0AE'; ctx.stroke();
    ctx.fillStyle = '#4527A0'; ctx.font = G.police(h * 0.15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BRAVO !', x + w / 2, y + h * 0.16);
    for (var s = 0; s < 3; s++) {
      var r = h * (s === 1 ? 0.15 : 0.12), sxx = x + w / 2 + (s - 1) * h * 0.33, syy = y + h * (s === 1 ? 0.4 : 0.44);
      var on = s < fini.etoiles && (Date.now() - fini.t) > 300 + s * 250;
      G.etoile(ctx, sxx, syy, r * (on ? 1 + Math.sin(t * 5 + s) * 0.05 : 1)); ctx.fillStyle = on ? '#FFC107' : '#E0E0E0'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = on ? '#FF8F00' : '#BDBDBD'; ctx.stroke();
    }
    ctx.restore();
    var dernier = E().mission >= G.missionsLabo.length - 1, bw = (w - 54) / 2, bh = h * 0.24, by = y + h - bh - 22;
    bouton('encore', x + 18, by, bw, bh, '#78909C', '#455A64', function () { G.son.clic(); nouvelleMission(E().mission, false); }, function (mx, my) {
      ctx.fillStyle = '#FFFFFF'; ctx.font = G.police(bh * 0.36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔁 ENCORE', mx, my + 1);
    });
    bouton('suite', x + w - 18 - bw, by, bw, bh, '#43A047', '#1B5E20', function () {
      G.son.clic();
      if (dernier) { nouvelleMission(E().mission, false); G.dire('Tu as fini toutes les missions ! Tu es un génie du code !'); }
      else nouvelleMission(E().mission + 1, true);
    }, function (mx, my) {
      ctx.fillStyle = '#FFFFFF'; ctx.font = G.police(bh * 0.36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(dernier ? '🏆 FINI' : 'SUIVANTE ➜', mx, my + 1);
    });
  }
})(window.G);
