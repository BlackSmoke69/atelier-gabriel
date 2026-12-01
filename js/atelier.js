/* =========================================================
   L'ATELIER : construire, peindre, dessiner, brancher, gommer
   ========================================================= */
(function (G) {
  'use strict';
  var A = G.atelier = {};
  var COLS = 16, ROWS = 13;
  var cv, ctx, bacEl, W = 0, H = 0, c = 40, ox = 0, oy = 0, dpr = 1;
  var outil = 'main', couleur = 0, onglet = 'construire';
  var drag = null, fil = null, trait = null, geste = null;
  var bulle = null, historique = [], dernierAllume = {}, dernierePose = 0, tSirene = 0, sirenesRestantes = 0;
  var actif = false, t0 = Date.now(), tPrec = Date.now();
  var mode = 'chantier', essai = null;
  var MOTS_OUTILS = { main: 'bouger', peinture: 'peindre', crayon: 'dessiner', fil: 'brancher', gomme: 'gommer' };

  function E() { return mode === 'port' ? G.etat.naval : (mode === 'garage' ? G.etat.garage : (mode === 'labo' ? G.etat.robotique : (mode === 'espace' ? G.etat.spatial : G.etat.atelier))); }
  function cols() { return mode === 'garage' || mode === 'labo' || mode === 'espace' ? G.couleurs.concat(G.couleursGarage) : G.couleurs; }
  function cloneEtat() { var e = E(); return JSON.stringify({ pieces: e.pieces, fils: e.fils, traits: e.traits }, G.remplaceur); }
  function memoriser() { historique.push(cloneEtat()); if (historique.length > 40) historique.shift(); }

  A.init = function () {
    cv = document.getElementById('cv-atelier'); ctx = cv.getContext('2d');
    bacEl = document.getElementById('bac');
    construireOnglets(); construireBac(); construirePalette(); majEntete();
    Array.prototype.forEach.call(document.querySelectorAll('.outil'), function (b) {
      b.addEventListener('click', function () { choisirOutil(b.getAttribute('data-outil'), true); });
    });
    G.ecouterGlisser(cv, { debut: debut, bouge: bouge, fin: fin });
    document.getElementById('btn-annuler').addEventListener('click', annuler);
    document.getElementById('btn-nouveau').addEventListener('click', function () {
      if (!E().pieces.length && !E().traits.length) { G.dire("L'atelier est déjà rangé"); return; }
      G.app.confirmer('Tout ranger et recommencer ?', function () { A.vider(); G.son.gomme(); });
    });
    document.getElementById('btn-fini').addEventListener('click', fini);
    document.getElementById('carte-commande').addEventListener('click', function () {
      var cm = G.commandeActive();
      if (cm) G.dire(cm.hab.nom + ' voudrait ' + cm.def.texte.toLowerCase());
    });
  };

  /* trois ateliers : 'chantier' (la ville), 'port' (chantier naval), 'garage' ; chacun garde son travail */
  A.mode = function (m) {
    if (m === mode) return;
    mode = m; historique = []; drag = fil = trait = geste = null; essai = null;
    onglet = m === 'port' ? 'bateau' : (m === 'garage' ? 'auto' : (m === 'labo' ? 'robot' : (m === 'espace' ? 'fusee' : 'construire')));
    if (couleur >= cols().length) couleur = 0;
    construireOnglets(); construireBac(); construirePalette(); majEntete();
    dernierAllume = G.courant(E().pieces, E().fils);
  };
  A.modeActuel = function () { return mode; };
  function majEntete() {
    var port = mode === 'port', gar = mode === 'garage', lab = mode === 'labo', esp = mode === 'espace', barre = document.querySelector('#ecran-atelier .barre');
    barre.classList.toggle('marine', port); barre.classList.toggle('rouge', gar); barre.classList.toggle('indigo', lab); barre.classList.toggle('cosmos', esp);
    document.getElementById('ecran-atelier').classList.toggle('mode-garage', gar || lab || esp);
    document.getElementById('titre-atelier').textContent = port ? 'CHANTIER NAVAL' : (gar ? 'GARAGE' : (lab ? 'LABO DES ROBOTS' : (esp ? 'BASE SPATIALE' : 'ATELIER')));
    document.getElementById('btn-fini').textContent = port ? "🌊 À L'EAU !" : (gar ? '🏁 ESSAI !' : (lab ? '🤖 ALLUME !' : (esp ? '🚀 DÉCOLLE !' : "✅ C'EST FINI !")));
    var s = document.getElementById('btn-sortie-atelier');
    s.setAttribute('data-aller', port ? 'port' : (gar ? 'garage' : (lab ? 'labo' : (esp ? 'espace' : 'ville')))); s.textContent = port ? '⛵' : (gar ? '🏁' : (lab ? '🧪' : (esp ? '🪐' : '🏙️')));
  }

  A.montrer = function () {
    actif = true; redimensionner();
    if (mode === 'port' && !E().pieces.length) G.dire('Le chantier naval ! Commence par une coque.');
    if (mode === 'garage' && !E().pieces.length) G.dire('Le garage ! Commence par un châssis et deux roues.');
    if (mode === 'labo' && !E().pieces.length) G.dire('Le labo des robots ! Commence par une tête de robot.');
    if (mode === 'espace' && !E().pieces.length) G.dire('La base spatiale ! Construis une fusée : un nez en haut, un réacteur tout en bas.');
    E().pieces.forEach(function (p) { p._ay = p.y; });
    dernierAllume = G.courant(E().pieces, E().fils);
    A.majCommande();
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  A.cacher = function () { actif = false; drag = fil = trait = geste = null; essai = null; };
  A.redimensionner = function () { if (actif) redimensionner(); };

  A.majCommande = function () {
    var el = document.getElementById('carte-commande'), cm = G.commandeActive();
    if (!cm) { el.className = 'carte-commande cache'; return; }
    el.className = 'carte-commande';
    el.innerHTML = '<span class="cc-emo">' + (cm.def.lieu === 'port' ? '⚓' : (cm.def.lieu === 'garage' ? '🔧' : '📜')) + '</span> <b>' + cm.hab.nom + '</b> voudrait :<br>' + cm.def.texte + ' <span class="cc-son">🔊</span>';
  };

  /* ---------- interface ---------- */
  function construireOnglets() {
    var zone = document.getElementById('onglets'); zone.innerHTML = '';
    (mode === 'port' ? G.ongletsPort : (mode === 'garage' ? G.ongletsGarage : (mode === 'labo' ? G.ongletsLabo : (mode === 'espace' ? G.ongletsEspace : G.onglets)))).forEach(function (o) {
      var b = document.createElement('button');
      b.className = 'onglet' + (o.id === onglet ? ' actif' : '');
      b.textContent = o.emo;
      b.addEventListener('click', function () {
        onglet = o.id; G.son.clic(); G.dire(o.mot);
        Array.prototype.forEach.call(zone.children, function (x) { x.classList.remove('actif'); });
        b.classList.add('actif'); construireBac();
      });
      zone.appendChild(b);
    });
  }
  function construireBac() {
    var zone = document.getElementById('pieces-bac'); zone.innerHTML = '';
    Object.keys(G.pieces).forEach(function (type) {
      var d = G.pieces[type]; if (d.cat !== onglet) return;
      var item = document.createElement('div'); item.className = 'piece-bac';
      var cadre = document.createElement('div'); cadre.className = 'cadre';
      cadre.appendChild(G.iconePiece(type, 70, 50));
      var s = document.createElement('span'); s.textContent = d.mot; cadre.appendChild(s);
      item.appendChild(cadre); zone.appendChild(item);
      G.ecouterGlisser(item, {
        debut: function (p) {
          if (drag || fil || trait || geste || essai) return false;
          G.son.debloquer(); G.son.clic(); G.dire(G.motDit(d.mot));
          drag = { type: 'nouveau', piece: { type: type, col: d.couleur }, sx: p.x, sy: p.y, px: p.x, py: p.y, bouge: false, gx: 0.5, gy: 0.5 };
          item.classList.add('presse');
        },
        bouge: function (p) { majDrag(p); },
        fin: function (p) { item.classList.remove('presse'); finDrag(p); }
      });
    });
  }
  function construirePalette() {
    var zone = document.getElementById('palette'); zone.innerHTML = '';
    cols().forEach(function (col, i) {
      var b = document.createElement('button');
      b.className = 'pastille' + (i === couleur ? ' actif' : '') + (G.estMetal(col.hex) ? ' metal' : '');
      b.style.background = col.hex;
      b.addEventListener('click', function () {
        couleur = i;
        Array.prototype.forEach.call(zone.children, function (x) { x.classList.remove('actif'); });
        b.classList.add('actif');
        if (outil !== 'peinture' && outil !== 'crayon') choisirOutil('peinture', false);
        G.son.clic(); G.dire(G.motDit(col.mot));
      });
      zone.appendChild(b);
    });
  }
  function choisirOutil(id, parle) {
    outil = id;
    Array.prototype.forEach.call(document.querySelectorAll('.outil'), function (b) { b.classList.toggle('actif', b.getAttribute('data-outil') === id); });
    G.son.clic(); if (parle) G.dire(MOTS_OUTILS[id]);
    sale();
  }

  /* ---------- géométrie ---------- */
  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    c = Math.max(10, Math.floor(Math.min((W - 16) / COLS, (H - 24) / ROWS)));
    ox = Math.round((W - COLS * c) / 2); oy = Math.round((H - 12 - ROWS * c) / 2) + 4;
    sale();
  }
  function versMonde(p) {
    var r = cv.getBoundingClientRect();
    return { x: (p.x - r.left - ox) / c, y: (p.y - r.top - oy) / c, dans: p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom };
  }
  function surBac(p) { var r = bacEl.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; }
  function pieceA(x, y) {
    var ps = E().pieces;
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i], d = G.pieces[p.type];
      if (x >= p.x && x < p.x + d.w && y >= p.y && y < p.y + d.h) return p;
    }
    return null;
  }
  function libre(x, y, w, h) {
    return E().pieces.every(function (q) {
      var d = G.pieces[q.type];
      return !(x < q.x + d.w && q.x < x + w && y < q.y + d.h && q.y < y + h);
    });
  }
  function placer(piece, fx, fy) {
    var d = G.pieces[piece.type];
    var x = G.clamp(Math.round(fx), 0, COLS - d.w), y = G.clamp(Math.round(fy), 0, ROWS - d.h);
    var essais = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10, 12, -12, 15, -15];
    for (var i = 0; i < essais.length; i++) {
      var xx = x + essais[i]; if (xx < 0 || xx > COLS - d.w) continue;
      for (var yy = y; yy >= 0; yy--) {
        if (libre(xx, yy, d.w, d.h)) { piece.x = xx; piece.y = yy; piece._ay = yy; piece._vy = 0; E().pieces.push(piece); return true; }
      }
    }
    return false;
  }
  function soutenu(p, ps) {
    var d = G.pieces[p.type];
    if (p.y + d.h >= ROWS) return true;
    for (var i = 0; i < ps.length; i++) {
      var q = ps[i]; if (q === p) continue;
      var dq = G.pieces[q.type];
      if (q.y === p.y + d.h && q.x < p.x + d.w && p.x < q.x + dq.w) return true;
    }
    return false;
  }
  function gravite() {
    var ps = E().pieces, bouge = true, n = 0;
    ps.forEach(function (p) { if (p._ay === undefined) p._ay = p.y; });
    while (bouge && n++ < 100) {
      bouge = false;
      ps.slice().sort(function (a, b) { return (b.y + G.pieces[b.type].h) - (a.y + G.pieces[a.type].h); }).forEach(function (p) {
        while (!soutenu(p, ps)) { p.y++; bouge = true; }
      });
    }
  }

  /* ---------- après chaque changement ---------- */
  function apres() { gravite(); verifierCourant(); verifierTour(); G.sauver(); sale(); }
  function verifierCourant() {
    var e = E(), al = G.courant(e.pieces, e.fils), lum = null, mot = null, sir = null;
    e.pieces.forEach(function (p) {
      if (al[p.id] && !dernierAllume[p.id]) {
        if (p.type === 'ampoule') lum = p;
        if (p.type === 'moteur') mot = p;
        if (p.type === 'sirene') sir = p;
      }
    });
    dernierAllume = al;
    if (lum) { G.son.ding(); montrerBulle("Ça s'allume !", lum); G.dire("Ça s'allume !"); G.diplome('lumiere'); }
    else if (mot) { G.son.vroum(); montrerBulle('Vroum !', mot); G.dire('Vroum !'); G.diplome('moteur'); }
    else if (sir) { montrerBulle('Pin pon !', sir); G.dire('Pin pon !'); }
    if (sir) sirenesRestantes = 3;
  }
  function verifierTour() {
    var ps = E().pieces; if (!ps.length) return;
    var haut = null; ps.forEach(function (p) { if (!haut || p.y < haut.y) haut = p; });
    if (ROWS - haut.y >= 8 && !G.etat.diplomes.tours) { montrerBulle('Super tour !', haut); G.diplome('tours'); }
  }
  function montrerBulle(txt, p) { var ce = G.centre(p); bulle = { txt: txt, x: ce.x, y: p.y, fin: Date.now() + 1800 }; }
  function refus() { G.son.refus(); G.dire("Il n'y a plus de place"); }

  /* ---------- glisser une pièce ---------- */
  function majDrag(p) {
    if (!drag) return;
    drag.px = p.x; drag.py = p.y;
    if (Math.abs(p.x - drag.sx) > 8 || Math.abs(p.y - drag.sy) > 8) drag.bouge = true;
    sale();
  }
  function nouvellePiece(type, col) {
    var p = { id: G.nouvelId(), type: type, col: col, x: 0, y: 0 };
    if (type === 'bouton') p.on = true;
    if (type === 'numero') p.num = 1;
    return p;
  }
  function finDrag(p) {
    if (!drag) return;
    var d = drag; drag = null;
    var m = versMonde(p), def = G.pieces[d.piece.type];
    if (d.type === 'nouveau') {
      if (!d.bouge) {
        memoriser();
        var pc = nouvellePiece(d.piece.type, d.piece.col);
        if (placer(pc, Math.floor((COLS - def.w) / 2), 0)) { G.son.pop(); apres(); } else { historique.pop(); refus(); }
        return;
      }
      if (!m.dans || surBac(p)) { sale(); return; }
      memoriser();
      var pn = nouvellePiece(d.piece.type, d.piece.col);
      if (placer(pn, m.x - def.w * d.gx, m.y - def.h * d.gy)) { G.son.pop(); apres(); } else { historique.pop(); refus(); }
      return;
    }
    var piece = d.piece;
    if (!d.bouge) { E().pieces.splice(d.index, 0, piece); historique.pop(); toucherPiece(piece); return; }
    if (surBac(p)) { supprimerPiece(piece); G.son.gomme(); G.dire('Rangé !'); apres(); return; }
    if (!m.dans || !placer(piece, m.x - def.w * d.gx, m.y - def.h * d.gy)) {
      piece.x = d.ox0; piece.y = d.oy0; piece._ay = d.oy0; E().pieces.splice(d.index, 0, piece);
    } else G.son.pop();
    apres();
  }
  function supprimerPiece(piece) {
    var e = E(), i = e.pieces.indexOf(piece);
    if (i >= 0) e.pieces.splice(i, 1);
    e.fils = e.fils.filter(function (f) { return f.a !== piece.id && f.b !== piece.id; });
  }
  function toucherPiece(pc) {
    if (pc.type === 'bouton') {
      memoriser(); pc.on = !pc.on; G.son.clic(); G.dire(pc.on ? 'allumé' : 'éteint'); apres(); return;
    }
    if (pc.type === 'numero') {
      memoriser(); pc.num = (pc.num || 1) % 9 + 1; pc._wig = 1; G.son.pop(); G.dire(String(pc.num)); apres(); return;
    }
    pc._wig = 1; G.son.pop(); G.dire(G.motDit(G.pieces[pc.type].mot)); sale();
  }

  /* ---------- gestes sur le plan de travail ---------- */
  function debut(p) {
    if (drag || fil || trait || geste || essai) return false;
    G.son.debloquer();
    var m = versMonde(p), pc = pieceA(m.x, m.y);
    if (outil === 'main') {
      if (!pc) return;
      memoriser();
      var idx = E().pieces.indexOf(pc), d = G.pieces[pc.type];
      E().pieces.splice(idx, 1);
      drag = { type: 'deplacer', piece: pc, index: idx, ox0: pc.x, oy0: pc.y, sx: p.x, sy: p.y, px: p.x, py: p.y, bouge: false, gx: (m.x - pc.x) / d.w, gy: (m.y - pc.y) / d.h };
      sale(); return;
    }
    if (outil === 'peinture') { memoriser(); geste = { type: 'peinture', avant: cloneEtat(), parle: false }; peindre(pc); return; }
    if (outil === 'crayon') { memoriser(); trait = { col: cols()[couleur].hex, w: 0.16, pts: [[r2(m.x), r2(m.y)]] }; sale(); return; }
    if (outil === 'fil') {
      if (pc) { fil = { a: pc.id, x: m.x, y: m.y }; G.son.clic(); sale(); }
      else G.dire("Touche une pièce, puis glisse jusqu'à une autre pièce");
      return;
    }
    if (outil === 'gomme') { memoriser(); geste = { type: 'gomme', avant: cloneEtat() }; gommer(m); }
  }
  function bouge(p) {
    var m = versMonde(p);
    if (drag) { majDrag(p); return; }
    if (geste && geste.type === 'peinture') { peindre(pieceA(m.x, m.y)); return; }
    if (geste && geste.type === 'gomme') { gommer(m); return; }
    if (trait) {
      var der = trait.pts[trait.pts.length - 1];
      if (Math.abs(der[0] - m.x) + Math.abs(der[1] - m.y) > 0.08) trait.pts.push([r2(m.x), r2(m.y)]);
      sale(); return;
    }
    if (fil) { fil.x = m.x; fil.y = m.y; sale(); }
  }
  function fin(p) {
    var m = versMonde(p);
    if (drag) { finDrag(p); return; }
    if (geste) {
      var change = cloneEtat() !== geste.avant; geste = null;
      if (!change) historique.pop(); else apres();
      return;
    }
    if (trait) { E().traits.push(trait); trait = null; G.diplome('artiste'); G.sauver(); sale(); return; }
    if (fil) {
      var a = fil.a, cible = pieceA(m.x, m.y); fil = null;
      if (cible && cible.id !== a) {
        var existe = E().fils.some(function (f) { return (f.a === a && f.b === cible.id) || (f.b === a && f.a === cible.id); });
        if (!existe) {
          memoriser();
          E().fils.push({ a: a, b: cible.id, col: G.filsCouleurs[E().fils.length % G.filsCouleurs.length] });
          G.son.clic(); apres();
          if (!bulle || bulle.fin < Date.now()) { montrerBulle('Branché !', cible); }
        }
      }
      sale();
    }
  }
  function r2(v) { return Math.round(v * 100) / 100; }
  function peindre(pc) {
    if (!pc) return;
    var col = cols()[couleur];
    if (pc.col === col.hex) return;
    pc.col = col.hex; G.etat.stats.peint++; G.son.peinture();
    if (geste && !geste.parle) { G.dire(G.motDit(col.mot)); geste.parle = true; }
    if (G.etat.stats.peint >= 10) G.diplome('peinture');
    sale();
  }
  function gommer(m) {
    var e = E(), pc = pieceA(m.x, m.y);
    if (pc) { supprimerPiece(pc); G.son.gomme(); sale(); return true; }
    var parId = {}; e.pieces.forEach(function (p) { parId[p.id] = p; });
    for (var i = e.fils.length - 1; i >= 0; i--) {
      var f = e.fils[i], a = parId[f.a], b = parId[f.b]; if (!a || !b) continue;
      var g = G.geoFil(G.centre(a), G.centre(b));
      for (var k = 0; k <= 20; k++) {
        var pt = G.pointFil(g, k / 20);
        if (Math.abs(pt.x - m.x) < 0.35 && Math.abs(pt.y - m.y) < 0.35) { e.fils.splice(i, 1); G.son.gomme(); sale(); return true; }
      }
    }
    for (var j = e.traits.length - 1; j >= 0; j--) {
      var tr = e.traits[j];
      for (var q = 0; q < tr.pts.length; q++) {
        if (Math.abs(tr.pts[q][0] - m.x) < 0.4 && Math.abs(tr.pts[q][1] - m.y) < 0.4) { e.traits.splice(j, 1); G.son.gomme(); sale(); return true; }
      }
    }
    return false;
  }

  /* ---------- annuler, vider, charger, terminer ---------- */
  function annuler() {
    if (essai) return;
    if (!historique.length) { G.dire('Rien à annuler'); return; }
    var s = JSON.parse(historique.pop()), e = E();
    e.pieces = s.pieces; e.fils = s.fils; e.traits = s.traits;
    e.pieces.forEach(function (p) { p._ay = p.y; });
    dernierAllume = G.courant(e.pieces, e.fils);
    G.son.pop(); G.sauver(); sale();
  }
  A.vider = function () {
    memoriser();
    var e = E(); e.pieces = []; e.fils = []; e.traits = []; e.source = null;
    dernierAllume = {}; G.sauver(); sale();
  };
  A.charger = function (cr) {
    A.mode(cr.monde === 'port' ? 'port' : (cr.monde === 'garage' ? 'garage' : (cr.monde === 'labo' ? 'labo' : (cr.monde === 'espace' ? 'espace' : 'chantier'))));
    memoriser();
    var e = E(), dx = Math.max(0, Math.floor((COLS - cr.w) / 2)), dy = Math.max(0, ROWS - cr.h);
    e.pieces = cr.pieces.map(function (p) { return { id: p.id, type: p.type, col: p.col, x: p.x + dx, y: p.y + dy, on: p.on, num: p.num }; });
    e.fils = cr.fils.map(function (f) { return { a: f.a, b: f.b, col: f.col }; });
    e.traits = (cr.traits || []).map(function (tr) { return { col: tr.col, w: tr.w, pts: tr.pts.map(function (pt) { return [pt[0] + dx, pt[1] + dy]; }) }; });
    e.source = cr.id;
    e.pieces.forEach(function (p) { p._ay = p.y; });
    dernierAllume = G.courant(e.pieces, e.fils);
    G.sauver();
  };
  function extraire() {
    var e = E();
    var minX = 99, minY = 99, maxX = 0, maxY = 0;
    e.pieces.forEach(function (p) {
      var d = G.pieces[p.type];
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + d.w); maxY = Math.max(maxY, p.y + d.h);
    });
    var cr = {
      pieces: e.pieces.map(function (p) { var o = { id: p.id, type: p.type, col: p.col, x: p.x - minX, y: p.y - minY }; if (p.type === 'bouton') o.on = !!p.on; if (p.type === 'numero') o.num = p.num || 1; return o; }),
      fils: e.fils.map(function (f) { return { a: f.a, b: f.b, col: f.col }; }),
      traits: e.traits.map(function (tr) { return { col: tr.col, w: tr.w, pts: tr.pts.map(function (pt) { return [r2(pt[0] - minX), r2(pt[1] - minY)]; }) }; }),
      w: maxX - minX, h: maxY - minY
    };
    return { cr: cr, boite: { minX: minX, maxX: maxX, minY: minY } };
  }
  function fini() {
    if (essai) return;
    if (!E().pieces.length) { G.son.refus(); G.dire(mode === 'port' ? 'Construis un bateau d\'abord !' : (mode === 'garage' ? 'Construis une voiture d\'abord !' : (mode === 'labo' ? 'Construis un robot d\'abord !' : mode === 'espace' ? 'Construis une fusée d\'abord !' : "Construis quelque chose d'abord !"))); return; }
    var x = extraire();
    if (mode === 'port') { x.cr.monde = 'port'; lancerEssai(x); return; }
    if (mode === 'garage') { x.cr.monde = 'garage'; lancerEssaiRoute(x); return; }
    if (mode === 'labo') { x.cr.monde = 'labo'; lancerEssaiRobot(x); return; }
    if (mode === 'espace') { x.cr.monde = 'espace'; lancerEssaiFusee(x); return; }
    enregistrer(x.cr);
  }

  /* ---------- test de flottaison (chantier naval) ---------- */
  function lancerEssai(x) {
    essai = { t0: Date.now(), cr: x.cr, res: G.flotte(x.cr), boite: x.boite, dit: false, fin: 0 };
    G.son.vague(); G.dire("À l'eau !"); sale();
  }
  /* ---------- essai sur la route (garage) ---------- */
  function lancerEssaiRoute(x) {
    var r = G.voiture(x.cr);
    essai = { route: true, t0: Date.now(), cr: x.cr, res: r, boite: x.boite, dit: false, fin: 0 };
    if (r.ok) { if (r.moteur) G.son.course(); else G.son.klaxon(); G.dire('Essai !'); }
    sale();
  }
  /* ---------- le robot se réveille (labo) ---------- */
  function lancerEssaiRobot(x) {
    essai = { robot: true, t0: Date.now(), cr: x.cr, res: G.robot(x.cr), boite: x.boite, dit: false, fin: 0 };
    G.son.robot(); sale();
  }
  /* ---------- compte à rebours et décollage (base spatiale) ---------- */
  function lancerEssaiFusee(x) {
    essai = { fusee: true, t0: Date.now(), cr: x.cr, res: G.fusee(x.cr), boite: x.boite, dit: false, fin: 0 };
    G.dire('Trois, deux, un...'); sale();
  }
  function resultatFusee() {
    var r = essai.res, mil = { x: (essai.boite.minX + essai.boite.maxX) / 2, y: essai.boite.minY };
    if (!r.ok) {
      G.son.refus(); bulle = { txt: 'Pfff...', x: mil.x, y: mil.y, fin: Date.now() + 2000 };
      G.dire(r.raison === 'reacteur' ? 'Pfff ! Il faut un réacteur pour décoller !' : (r.raison === 'bas' ? 'Pfff ! Mets le réacteur tout en bas de la fusée !' :
        (r.raison === 'nez' ? 'Pfff ! Il manque un nez de fusée ou une capsule en haut !' : 'Pfff ! Trop lourd ! Ajoute un réacteur ou un booster.')));
      return;
    }
    G.son.course(); G.dire('Décollage ! Puissance : ' + r.etoiles + (r.etoiles > 1 ? ' fusées !' : ' fusée !'));
  }
  function dessinerEssaiFusee(e, t) {
    var k = (Date.now() - essai.t0) / 1000, r = essai.res, b = essai.boite, dx = 0, dy = 0;
    if (k < 1.6) dx = Math.sin(k * 60) * 0.05 * k;
    else if (r.ok) dy = -Math.pow(k - 1.6, 2) * 5;
    else dx = 0;
    ctx.save(); ctx.translate(dx * c, dy * c);
    G.dessinerCreation(ctx, e, ox, oy, c, { t: t, feu: r.ok && k > 1.2 });
    ctx.restore();
    var cx = ox + (b.minX + b.maxX) / 2 * c, sy = oy + ROWS * c;
    if (k > 1.2 && (r.ok || k < 2.4)) {
      for (var i = 0; i < 7; i++) {
        var u = ((k * 0.8 + i / 7) % 1), rr = c * (0.4 + u * 1.2);
        ctx.fillStyle = 'rgba(207,216,220,' + (0.7 * (1 - u)) + ')';
        ctx.beginPath(); ctx.arc(cx + (i - 3) * c * 0.6 * u * 1.6, sy - rr * 0.5, rr, 0, 7); ctx.fill();
      }
    }
    if (k < 1.6) {
      ctx.font = G.police(c * 3); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#E53935';
      ctx.fillText(String(3 - Math.min(2, Math.floor(k / 0.55))), ox + COLS * c * 0.85, oy + c * 2.5);
    }
  }
  function resultatRobot() {
    var r = essai.res, mil = { x: (essai.boite.minX + essai.boite.maxX) / 2, y: essai.boite.minY };
    if (!r.ok) {
      G.son.refus(); bulle = { txt: 'Une tête ?', x: mil.x, y: mil.y, fin: Date.now() + 2000 };
      G.dire('Oh ! Un robot a besoin d\'une tête de robot !');
      return;
    }
    G.son.robot(); bulle = { txt: 'Bip bip !', x: mil.x, y: mil.y, fin: Date.now() + 1800 };
    G.dire(r.lumiere ? 'Bip bip ! Le robot est réveillé, tout s\'allume !' : 'Bip bip ! Le robot est réveillé ! Branche une pile à l\'antenne ou aux yeux pour les allumer.');
  }
  function resultatRoute() {
    var r = essai.res, mil = { x: (essai.boite.minX + essai.boite.maxX) / 2, y: essai.boite.minY };
    if (!r.ok) {
      G.son.refus(); bulle = { txt: '2 roues ?', x: mil.x, y: mil.y, fin: Date.now() + 2000 };
      G.dire('Oh ! Pour rouler, il faut deux roues tout en bas !');
      return;
    }
    if (r.moteur) { G.son.vroum(); G.dire('Vroum ! Vitesse : ' + r.etoiles + (r.etoiles > 1 ? ' éclairs !' : ' éclair !')); }
    else G.dire('Elle roule doucement. Ajoute un moteur et une pile pour aller plus vite !');
  }
  function resultatEssai() {
    if (essai.route) { resultatRoute(); return; }
    if (essai.robot) { resultatRobot(); return; }
    if (essai.fusee) { resultatFusee(); return; }
    var r = essai.res, mil = { x: (essai.boite.minX + essai.boite.maxX) / 2, y: essai.boite.minY };
    if (r.ok) {
      G.son.ding(); bulle = { txt: 'Ça flotte !', x: mil.x, y: mil.y - 1, fin: Date.now() + 1800 };
      G.dire(r.penche > 0.12 || r.penche < -0.12 ? 'Ça flotte ! Il penche un peu.' : 'Ça flotte ! Bravo !');
      return;
    }
    G.son.glouglou(); bulle = { txt: 'Glouglou !', x: mil.x, y: mil.y, fin: Date.now() + 2200 };
    if (r.raison === 'coque') G.dire('Glouglou ! Il faut une coque, une bouée ou des planches pour flotter !');
    else if (r.raison === 'penche') G.dire('Oh ! Il penche trop et il chavire ! Mets le poids au milieu.');
    else G.dire('Glouglou ! Trop lourd ! Ajoute une coque ou enlève des briques.');
  }
  function enregistrer(cr) {
    var e = E();
    var existante = e.source ? G.trouver(G.etat.creations, e.source) : null, nouvelle = false;
    if (existante) { for (var k in cr) existante[k] = cr[k]; existante.modif = Date.now(); existante._calc = null; }
    else {
      cr.id = G.nouvelId(); cr.date = Date.now(); cr.enVille = true;
      if (cr.monde === 'port') cr.nom = G.nomBateau();
      if (cr.monde === 'garage') cr.nom = G.nomVoiture();
      if (cr.monde === 'labo') cr.nom = G.nomRobot();
      if (cr.monde === 'espace') cr.nom = G.nomFusee();
      G.etat.creations.push(cr); e.source = cr.id; existante = cr; nouvelle = true;
    }
    var cm = G.commandeActive(), reussie = null;
    if (cm && (cm.def.lieu || 'ville') === (existante.monde || 'ville') && cm.def.test(existante)) {
      reussie = cm; G.etat.etoiles++; G.etat.stats.commandes++; G.etat.commande = null;
      G.nouvelleCommande(); A.majCommande();
    }
    if (existante.monde === 'port') { existante._fl = null; G.port.integrer(existante, nouvelle); }
    else if (existante.monde === 'garage') G.garage.integrer(existante, nouvelle);
    else if (existante.monde === 'labo') G.labo.integrer(existante, nouvelle);
    else if (existante.monde === 'espace') G.espace.integrer(existante, nouvelle);
    else G.ville.integrer(existante, nouvelle);
    G.sauver();
    G.app.celebrerCreation(existante, nouvelle, reussie);
    if (existante.monde === 'port') G.diplome('flotte');
    if (existante.monde === 'garage') G.diplome('garage');
    if (existante.monde === 'labo') G.diplome('robot');
    if (existante.monde === 'espace') G.diplome('fusee');
    if (G.etat.creations.length >= 10) G.diplome('constructeur');
    if (G.etat.stats.commandes >= 5) G.diplome('commandes');
    G.ville.verifierDiplomes();
  }

  /* ---------- animation et dessin ---------- */
  var besoin = true;
  function sale() { besoin = true; }
  function animer(dt) {
    var anim = false, now = Date.now();
    E().pieces.forEach(function (p) {
      if (p._ay === undefined) p._ay = p.y;
      if (p._ay < p.y) {
        p._vy = (p._vy || 0) + dt * 45; p._ay += p._vy * dt; anim = true;
        if (p._ay >= p.y) { p._ay = p.y; p._vy = 0; if (now - dernierePose > 90) { G.son.pose(); dernierePose = now; } }
      } else if (p._ay > p.y) p._ay = p.y;
      if (p._wig > 0) { p._wig = Math.max(0, p._wig - dt * 2.5); anim = true; }
    });
    var al = dernierAllume, vivant = false, sirene = false;
    E().pieces.forEach(function (p) {
      if (al[p.id] && (p.type === 'moteur' || p.type === 'sirene' || p.type === 'ampoule')) vivant = true;
      if (al[p.id] && p.type === 'sirene') sirene = true;
      if (p.type === 'drapeau') vivant = true;
    });
    if (sirene && sirenesRestantes > 0 && now - tSirene > 900) { G.son.sirene(); tSirene = now; sirenesRestantes--; }
    if (bulle && bulle.fin < now) { bulle = null; anim = true; }
    if (essai) {
      var k = (now - essai.t0) / 1000;
      var tDit = essai.fusee ? 1.6 : (essai.route || essai.robot ? 0.9 : 1.5), tFin = essai.fusee ? (essai.res.ok ? 3.4 : 3) : essai.robot ? 2.6 : (essai.route ? (essai.res.ok ? 3.4 : 2.4) : (essai.res.ok ? 3.0 : 3.8));
      if (!essai.dit && k > tDit) { essai.dit = true; resultatEssai(); }
      if (!essai.fin && k > tFin) { essai.fin = now; if (essai.res.ok) enregistrer(essai.cr); }
      if (essai && essai.fin && now - essai.fin > 800) essai = null;
      anim = true;
    }
    return anim || vivant || !!bulle || !!drag || !!fil || !!trait;
  }
  function boucle() {
    if (!actif) return;
    var now = Date.now(), dt = Math.min(0.05, (now - tPrec) / 1000); tPrec = now;
    if (animer(dt) || besoin) { dessiner((now - t0) / 1000); besoin = false; }
    requestAnimationFrame(boucle);
  }
  /* l'eau monte dans le bassin : le bateau se soulève, penche, ou coule */
  function dessinerEssai(e, t) {
    var now = Date.now(), k = (now - essai.t0) / 1000, r = essai.res, b = essai.boite;
    var montee = Math.min(1, k / 1.4), ease = 1 - Math.pow(1 - montee, 3);
    var vid = essai.fin ? Math.min(1, (now - essai.fin) / 800) : 0;
    var cible = r.ok ? ROWS - r.tirant - 1.3 : Math.max(0.6, b.minY - 0.8);
    var L = ROWS - (ROWS - cible) * ease * (1 - vid);
    var lift = 0, ang = 0;
    if (r.ok) {
      lift = Math.min(Math.max(0, ROWS - (L + r.tirant)), b.minY);
      ang = (r.penche * ease + Math.sin(k * 2.2) * 0.035 * ease) * (1 - vid);
      lift += Math.sin(k * 2.6) * 0.06 * ease * (1 - vid);
    } else if (r.raison === 'penche') ang = r.penche * ease * (1 - vid);
    var cx = ox + (b.minX + b.maxX) / 2 * c, cy = oy + ROWS * c;
    ctx.save(); ctx.translate(cx, cy - lift * c); ctx.rotate(ang); ctx.translate(-cx, -cy);
    G.dessinerCreation(ctx, e, ox, oy, c, { t: t });
    ctx.restore();
    if (L > ROWS - 0.02) return;
    var wy = oy + L * c, x0 = ox - 8, x1 = ox + COLS * c + 8, fond = oy + ROWS * c;
    ctx.beginPath(); ctx.moveTo(x0, fond);
    for (var x = x0; x <= x1; x += 10) ctx.lineTo(x, wy + Math.sin(x * 0.05 + k * 3) * c * 0.08);
    ctx.lineTo(x1, fond); ctx.closePath();
    ctx.fillStyle = 'rgba(41,182,246,0.5)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath();
    for (var x2 = x0; x2 <= x1; x2 += 10) { var yy = wy + Math.sin(x2 * 0.05 + k * 3) * c * 0.08; if (x2 === x0) ctx.moveTo(x2, yy); else ctx.lineTo(x2, yy); }
    ctx.stroke();
    if (!r.ok && montee > 0.4 && !essai.fin) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      for (var i = 0; i < 10; i++) {
        var u = (k * 0.7 + i * 0.137) % 1, bx = ox + (b.minX + ((i * 0.37) % 1) * (b.maxX - b.minX)) * c + Math.sin(k * 5 + i) * 4;
        ctx.beginPath(); ctx.arc(bx, fond - u * (fond - wy), c * (0.08 + 0.06 * (i % 3)), 0, 7); ctx.stroke();
      }
    }
  }
  /* la voiture démarre, sort à droite et revient par la gauche */
  function dessinerEssaiRoute(e, t) {
    var k = (Date.now() - essai.t0) / 1000, r = essai.res, L = COLS + 3, dx = 0, dy = 0, dist = 0;
    if (!r.ok) dx = k < 1.6 ? Math.sin(k * 28) * 0.12 : 0;
    else if (k < 0.9) { dy = Math.sin(k * 60) * 0.03; dx = -Math.sin(k * 3.5) * 0.15; }
    else if (k < 3.2) {
      var u = (k - 0.9) / 2.3;
      if (u < 0.5) { dx = Math.pow(u / 0.5, 2) * L; dist = dx; }
      else { var v = (u - 0.5) / 0.5; dx = -L * Math.pow(1 - v, 2); dist = 2 * L + dx; }
    } else dist = 2 * L;
    ctx.save();
    G.rr(ctx, ox - 8, oy - 8, COLS * c + 16, ROWS * c + 8 + c, 16); ctx.clip();
    if (r.ok && k > 0.9 && k < 3.2) {
      ctx.strokeStyle = 'rgba(120,144,156,0.6)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      var b = essai.boite, x0 = ox + (b.minX + dx) * c;
      for (var i = 0; i < 4; i++) { var yy = oy + (b.minY + 0.5 + i * 0.7) * c; ctx.beginPath(); ctx.moveTo(x0 - c * 0.3, yy); ctx.lineTo(x0 - c * (1.5 + i % 2), yy); ctx.stroke(); }
    }
    G.dessinerCreation(ctx, e, ox + dx * c, oy + dy * c, c, { t: t, rotLibre: dist / 0.5 });
    ctx.restore();
    if (r.ok && k > 0.9) {
      var txt = ''; for (var s = 0; s < r.etoiles; s++) txt += '⚡';
      ctx.font = G.police(c * 0.9); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, ox + COLS * c / 2, oy + c * 1.2);
    }
  }
  /* le robot saute de joie (ou tremble s'il n'a pas de tête) */
  function dessinerEssaiRobot(e, t) {
    var k = (Date.now() - essai.t0) / 1000, r = essai.res, b = essai.boite, dx = 0, dy = 0, ang = 0;
    if (!r.ok) dx = k < 1.4 ? Math.sin(k * 30) * 0.1 : 0;
    else if (k < 0.9) { dx = Math.sin(k * 50) * 0.04; }
    else { var u = k - 0.9; dy = -Math.abs(Math.sin(u * 5)) * 0.9 * Math.max(0, 1 - u / 1.7); ang = Math.sin(u * 5) * 0.08 * Math.max(0, 1 - u / 1.7); }
    var cx = ox + (b.minX + b.maxX) / 2 * c, cy = oy + ROWS * c;
    ctx.save(); ctx.translate(cx + dx * c, cy + dy * c); ctx.rotate(ang); ctx.translate(-cx, -cy);
    G.dessinerCreation(ctx, e, ox, oy, c, { t: t });
    ctx.restore();
    if (r.ok && k > 0.9 && k < 2.4) {
      ctx.strokeStyle = '#FFC107'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3 + k, rr = c * (1.2 + (k - 0.9) * 1.5), mx = ox + (b.minX + b.maxX) / 2 * c, my = oy + (b.minY + 1) * c + dy * c;
        ctx.beginPath(); ctx.moveTo(mx + Math.cos(a) * rr, my + Math.sin(a) * rr); ctx.lineTo(mx + Math.cos(a) * (rr + c * 0.4), my + Math.sin(a) * (rr + c * 0.4)); ctx.stroke();
      }
    }
  }
  function dessiner(t) {
    var e = E();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var port = mode === 'port', gar = mode === 'garage', lab = mode === 'labo', esp = mode === 'espace';
    ctx.fillStyle = port ? '#E0F7FA' : (gar ? '#ECEFF1' : (lab ? '#EDE7F6' : (esp ? '#E8EAF6' : '#FFF8E1'))); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF'; G.rr(ctx, ox - 8, oy - 8, COLS * c + 16, ROWS * c + 8, 16); ctx.fill();
    ctx.strokeStyle = port ? '#E1F5FE' : '#EEF2F5'; ctx.lineWidth = 1; ctx.beginPath();
    for (var i = 1; i < COLS; i++) { ctx.moveTo(ox + i * c + 0.5, oy); ctx.lineTo(ox + i * c + 0.5, oy + ROWS * c); }
    for (var j = 1; j < ROWS; j++) { ctx.moveTo(ox, oy + j * c + 0.5); ctx.lineTo(ox + COLS * c, oy + j * c + 0.5); }
    ctx.stroke();
    ctx.fillStyle = port ? '#78909C' : (gar ? '#455A64' : (lab ? '#5E35B1' : '#A1887F')); G.rr(ctx, ox - 8, oy + ROWS * c, COLS * c + 16, Math.max(10, c * 0.35), 6); ctx.fill();
    ctx.fillStyle = port ? '#546E7A' : (gar ? '#263238' : (lab ? '#311B92' : '#8D6E63')); ctx.fillRect(ox - 8, oy + ROWS * c, COLS * c + 16, 3);
    if (gar) { ctx.fillStyle = '#FDD835'; for (var gx = ox; gx < ox + COLS * c; gx += c * 1.4) ctx.fillRect(gx, oy + ROWS * c + Math.max(10, c * 0.35) * 0.45, c * 0.7, 3); }

    if (!e.pieces.length && !e.traits.length && !drag) {
      ctx.fillStyle = '#BCAAA4'; ctx.font = G.police(c * 0.7); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(port ? 'Construis ton bateau !' : (gar ? 'Construis ta voiture !' : (lab ? 'Construis ton robot !' : (esp ? 'Construis ta fusée !' : 'Glisse une pièce ici !'))), ox + COLS * c / 2, oy + ROWS * c * 0.45);
      var fx = ox + COLS * c / 2 - Math.sin(t * 3) * c * 0.4;
      ctx.font = G.police(c * 1.2); ctx.fillText('👈', fx, oy + ROWS * c * 0.6);
    }

    if (essai) { if (essai.route) dessinerEssaiRoute(e, t); else if (essai.robot) dessinerEssaiRobot(e, t); else if (essai.fusee) dessinerEssaiFusee(e, t); else dessinerEssai(e, t); } else G.dessinerCreation(ctx, e, ox, oy, c, { t: t });
    if (trait) G.dessinerTrait(ctx, trait, ox, oy, c);
    if (fil) {
      var a = G.trouver(e.pieces, fil.a);
      if (a) {
        G.dessinerFilGeo(ctx, G.geoFil(G.centre(a), { x: fil.x, y: fil.y }), G.filsCouleurs[e.fils.length % G.filsCouleurs.length], ox, oy, c);
        ctx.beginPath(); ctx.arc(ox + fil.x * c, oy + fil.y * c, c * 0.25, 0, 7); ctx.fillStyle = 'rgba(255,193,7,0.6)'; ctx.fill();
      }
    }
    if (drag && drag.bouge) {
      var m = versMonde({ x: drag.px, y: drag.py });
      if (m.dans) {
        var d = G.pieces[drag.piece.type];
        var fx2 = m.x - d.w * drag.gx, fy2 = m.y - d.h * drag.gy;
        var sx = G.clamp(Math.round(fx2), 0, COLS - d.w), sy = G.clamp(Math.round(fy2), 0, ROWS - d.h);
        ctx.setLineDash([6, 5]); ctx.strokeStyle = '#FB8C00'; ctx.lineWidth = 2;
        ctx.strokeRect(ox + sx * c + 1, oy + sy * c + 1, d.w * c - 2, d.h * c - 2); ctx.setLineDash([]);
        ctx.globalAlpha = 0.9;
        G.dessins[d.dessin](ctx, ox + fx2 * c, oy + fy2 * c, d.w * c, d.h * c, drag.piece.col, { c: c, t: t, on: false, inter: !!drag.piece.on, rot: 0 });
        ctx.globalAlpha = 1;
      }
    }
    if (bulle) {
      ctx.font = G.police(c * 0.55);
      var tw = ctx.measureText(bulle.txt).width + c * 0.8, bx = G.clamp(ox + bulle.x * c - tw / 2, 4, W - tw - 4), by = Math.max(4, oy + bulle.y * c - c * 1.3);
      ctx.fillStyle = '#FFFFFF'; G.rr(ctx, bx, by, tw, c * 0.9, c * 0.3); ctx.fill();
      ctx.strokeStyle = '#FB8C00'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#E65100'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(bulle.txt, bx + tw / 2, by + c * 0.47);
    }
  }
})(window.G);
