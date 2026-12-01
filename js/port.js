/* =========================================================
   LE PORT : les bateaux de Gabriel naviguent
   Quai, chantier naval, ponton, phare, vent, marins.
   ========================================================= */
(function (G) {
  'use strict';
  var P = G.port = {};
  var cv, ctx, W = 0, H = 0, dpr = 1, vc = 20, wy = 400, cam = 0, vcam = 0;
  var actif = false, t0 = Date.now(), tPrec = Date.now(), tCur = 0;
  var bateaux = [], mondeW = 66, PHARE_X = 57;
  var QUAI_FIN = 13, PONTON_FIN = 19, CHANTIER = { x: 3, w: 7 };
  var geste = null, porte = null, bulles = [], ronds = [], poissons = [], vent = { t: 0, dir: 1 };
  var zoneVide = null;
  var COULEURS_PHARE = ['#E53935', '#1E88E5', '#43A047', '#FDD835', '#8E24AA', '#424242', '#EC407A'];
  var ciel = [];
  for (var i = 0; i < 70; i++) ciel.push({ x: Math.random(), y: Math.random() * 0.45, r: Math.random() * 1.5 + 0.6, p: Math.random() * 6 });

  G.nomBateau = function () {
    var pris = G.etat.creations.map(function (c) { return c.nom; });
    var libres = G.nomsBateaux.filter(function (n) { return pris.indexOf(n) < 0; });
    return G.hasard(libres.length ? libres : G.nomsBateaux);
  };
  function E() { return G.etat.port; }
  function marins() { return G.etat.habitants.filter(function (h) { return h.lieu === 'port'; }); }
  function nouveauMarin(x) {
    var h = G.nouvelHabitant(x);
    h.lieu = 'port'; h.chapeau = 'marin'; h.haut = G.hasard(['#1565C0', '#1565C0', '#E53935', '#0277BD']);
    return h;
  }
  function calc(cr) { if (!cr._calc) cr._calc = G.calculer(cr); return cr._calc; }
  function fl(cr) { if (!cr._fl) cr._fl = G.flotte(cr); return cr._fl; }
  function visibles() { return G.etat.creations.filter(function (cr) { return cr.enVille && cr.monde === 'port'; }); }

  P.init = function () {
    cv = document.getElementById('cv-port'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: debut, bouge: bouge, fin: fin });
    document.getElementById('btn-vent').addEventListener('click', souffler);
    document.getElementById('btn-nuit-port').addEventListener('click', function () {
      G.etat.ville.nuit = !G.etat.ville.nuit; majNuit();
      G.son.ding(); G.dire(G.etat.ville.nuit ? 'Bonne nuit le port !' : 'Bonjour le soleil !');
      verifierPhare(); G.sauver();
    });
  };
  function majNuit() { document.getElementById('btn-nuit-port').textContent = G.etat.ville.nuit ? '☀️' : '🌙'; }

  function minX() { return QUAI_FIN - 0.5; }
  function maxX(b) { return PHARE_X - 1.5 - b.w; }
  function disposer() {
    bateaux = visibles();
    var x = PONTON_FIN + 2;
    bateaux.forEach(function (b) {
      calc(b); fl(b);
      b._mot = G.aAllume(b, 'moteur');
      b._voile = G.compte(b, 'voile') + G.compte(b, 'petitevoile') > 0;
      if (b.px === undefined) b.px = x;
      if (!b._dir) b._dir = 1;
      x += b.w + 3;
    });
    mondeW = Math.max(66, x + 14); PHARE_X = mondeW - 9;
    bateaux.forEach(function (b) { b.px = G.clamp(b.px, minX(), maxX(b)); });
  }

  P.integrer = function (cr, nouvelle) {
    cr._calc = null; cr._fl = null;
    if (!nouvelle) return;
    E().focus = cr.id;
    if (marins().length < 12) {
      var h = nouveauMarin(-1);
      G.etat.habitants.push(h); E().arrivee = h.id;
    }
  };

  P.montrer = function () {
    actif = true; majNuit(); redimensionner(); disposer();
    var e = E(), now = Date.now();
    cam = e.cam || 0;
    if (!e.visite) {
      e.visite = true;
      if (!marins().length) { G.etat.habitants.push(nouveauMarin(6)); G.etat.habitants.push(nouveauMarin(15)); }
      setTimeout(function () { G.dire('Bienvenue au port, Gabriel le Professionnel ! Au chantier naval, tu peux construire des bateaux.'); }, 500);
    }
    if (e.focus) {
      var b = G.trouver(bateaux, e.focus);
      if (b) cam = b.px + b.w / 2 - (W / vc) / 2;
      e.focus = null;
    }
    if (e.arrivee) {
      var h = G.trouver(G.etat.habitants, e.arrivee);
      if (h) {
        h.x = PONTON_FIN - 2; h._saut = 1; h.ou = null;
        bulles.push({ txt: 'Ohé !', hab: h.id, fin: now + 3000 });
        setTimeout(function () { G.dire('Un nouveau marin arrive ! Il s\'appelle ' + h.nom + '.'); }, 900);
      }
      e.arrivee = null;
    }
    marins().forEach(function (h) {
      if (h.x === undefined || h.x < 0) h.x = 8;
      if (h.ou && (h.ou.type !== 'bateau' || !G.trouver(bateaux, h.ou.id))) h.ou = null;
    });
    G.nouvelleCommande();
    limiterCam(); G.sauver();
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  P.cacher = function () { actif = false; geste = null; porte = null; E().cam = cam; G.sauver(); };
  P.redimensionner = function () { if (actif) redimensionner(); };

  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    vc = Math.max(12, Math.round(H / 26)); wy = Math.round(H * 0.6);
  }
  function limiterCam() { cam = G.clamp(cam, 0, Math.max(0, mondeW - W / vc)); }
  function sx(wx) { return (wx - cam) * vc; }
  function quaiY() { return wy - 1.3 * vc; }
  function pontonY() { return wy - 0.55 * vc; }
  function solY(x) { return x < QUAI_FIN ? quaiY() : pontonY(); }
  function sHab() { return vc * 0.62; }

  /* ---------- positions ---------- */
  function geoBateau(b) {
    var f = fl(b), bob = Math.sin(tCur * 1.6 + b.id) * vc * 0.07;
    var bas = wy + f.tirant * vc + bob, x0 = sx(b.px);
    return { x0: x0, haut: bas - b.h * vc, bas: bas, pont: bas - f.coque * vc, cx: x0 + b.w * vc / 2,
      ang: f.penche * 0.6 + Math.sin(tCur * 1.3 + b.id) * 0.025 };
  }
  function aBord(b) { return marins().filter(function (h) { return h.ou && h.ou.id === b.id; }); }
  function posHabitant(h) {
    if (h.ou && h.ou.type === 'bateau') {
      var b = G.trouver(bateaux, h.ou.id);
      if (b) {
        var g = geoBateau(b), l = aBord(b), i = l.indexOf(h);
        return { x: g.cx + (i - (l.length - 1) / 2) * 0.9 * vc, y: g.pont + vc * 0.05, abord: true };
      }
    }
    return { x: sx(h.x), y: solY(h.x) + 0.08 * vc };
  }
  function pharePos() { var base = wy - 0.7 * vc; return { cx: sx(PHARE_X + 2.5), base: base, top: base - 7 * vc }; }

  function habitantA(x, y) {
    var s = sHab(), hs = marins();
    for (var i = hs.length - 1; i >= 0; i--) {
      var p = posHabitant(hs[i]);
      if (Math.abs(x - p.x) < 0.9 * s && y > p.y - 3.5 * s && y < p.y + 0.3 * s) return hs[i];
    }
    return null;
  }
  function bateauA(x, y) {
    for (var i = bateaux.length - 1; i >= 0; i--) {
      var b = bateaux[i], g = geoBateau(b);
      if (x >= g.x0 && x <= g.x0 + b.w * vc && y >= g.haut - 0.3 * vc && y <= g.bas + 0.3 * vc) return b;
    }
    return null;
  }
  function elementA(x, y) {
    var wx = x / vc + cam, ph = pharePos();
    if (Math.abs(x - ph.cx) < 1.3 * vc && y > ph.top - 2.4 * vc && y < ph.top + 0.3 * vc) return 'lampe';
    if (Math.abs(x - ph.cx) < 1.4 * vc && y >= ph.top && y < ph.base + 1.2 * vc) return 'tour';
    if (zoneVide && x > zoneVide.x && x < zoneVide.x + zoneVide.w && y > zoneVide.y && y < zoneVide.y + zoneVide.h) return 'vide';
    if (y < quaiY() + 0.3 * vc && y > quaiY() - 7.5 * vc) {
      if (wx >= CHANTIER.x - 0.4 && wx <= CHANTIER.x + CHANTIER.w + 0.4) return 'chantier';
      if (wx >= 0 && wx <= 2.6 && y > quaiY() - 4 * vc) return 'ville';
    }
    if (y > wy + 0.1 * vc && wx > QUAI_FIN) return 'eau';
    return null;
  }

  /* ---------- gestes ---------- */
  function local(p) { var r = cv.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  function debut(p) {
    if (geste) return false;
    G.son.debloquer();
    var l = local(p), now = Date.now();
    var h = habitantA(l.x, l.y);
    if (h) { geste = { type: 'hab', h: h, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    var el = elementA(l.x, l.y);
    if (el === 'lampe' || el === 'tour') { geste = { type: 'el', el: el, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    var b = bateauA(l.x, l.y);
    if (b) { geste = { type: 'bat', b: b, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    geste = { type: 'pan', el: el, l: l, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false };
    vcam = 0;
  }
  function bouge(p) {
    if (!geste) return;
    var now = Date.now(), dx = p.x - geste.lx, dt = Math.max(0.001, (now - geste.t) / 1000);
    if (Math.abs(p.x - geste.sx) > 10 || Math.abs(p.y - geste.sy) > 10) geste.bouge = true;
    geste.lx = p.x; geste.t = now;
    if (!geste.bouge) return;
    if (geste.type === 'hab') { porte = geste.h; var l = local(p); porte._px = l.x; porte._py = l.y; return; }
    if (geste.type === 'bat') {
      var b = geste.b; b.px = G.clamp(b.px + dx / vc, minX(), maxX(b));
      if (Math.abs(dx) > 1) b._dir = dx > 0 ? 1 : -1;
      return;
    }
    if (geste.type === 'el') return;
    cam -= dx / vc; vcam = -dx / vc / dt; limiterCam();
  }
  function fin(p) {
    if (!geste) return;
    var g = geste; geste = null;
    if (Date.now() - g.t > 120) vcam = 0;
    if (g.type === 'hab') {
      if (!g.bouge) { toucherMarin(g.h); return; }
      deposer(g.h, local(p)); porte = null; G.sauver(); return;
    }
    if (g.type === 'bat') { if (!g.bouge) toucherBateau(g.b); G.sauver(); return; }
    if (g.bouge) return;
    if (g.type === 'el') {
      if (g.el === 'lampe') {
        E().phare = !E().phare;
        if (E().phare) { G.son.ding(); G.dire('Le phare s\'allume !'); } else { G.son.clic(); G.dire('Le phare s\'éteint'); }
        verifierPhare(); G.sauver();
      } else {
        var k = COULEURS_PHARE.indexOf(E().phareCol);
        E().phareCol = COULEURS_PHARE[(k + 1) % COULEURS_PHARE.length];
        var nom = ''; G.couleurs.forEach(function (c) { if (c.hex === E().phareCol) nom = c.mot; });
        G.son.peinture(); G.dire('Un phare ' + nom.toLowerCase() + ' !'); G.sauver();
      }
      return;
    }
    var el = g.el;
    if (el === 'chantier' || el === 'vide') { G.son.pop(); G.app.aller('naval'); }
    else if (el === 'ville') { G.son.pop(); G.app.aller('ville'); }
    else if (el === 'eau') {
      var wx = g.l.x / vc + cam;
      ronds.push({ wx: wx, t0: Date.now() }); G.son.plouf();
      if (Math.random() < 0.5) poissons.push({ wx: wx - 1, t0: Date.now() + 250, dir: Math.random() < 0.5 ? -1 : 1 });
    }
  }
  function deposer(h, l) {
    var b = bateauA(l.x, l.y + sHab() * 1.5);
    if (b) { h.ou = { type: 'bateau', id: b.id }; G.son.corne(); G.dire(h.nom + ' monte à bord du bateau ' + b.nom + ' !'); verifierCapitaine(); return; }
    var wx = l.x / vc + cam;
    h.ou = null;
    if (wx < PONTON_FIN && l.y < wy + vc) { h.x = G.clamp(wx, 1, PONTON_FIN - 0.6); h._saut = 0.6; G.son.pose(); return; }
    ronds.push({ wx: G.clamp(wx, QUAI_FIN, mondeW), t0: Date.now() }); G.son.plouf();
    G.dire('Plouf ! ' + h.nom + ' revient à la nage !');
    h.x = PONTON_FIN - 0.8; h._saut = 1;
  }
  function toucherMarin(h) {
    h._saut = 1; G.son.saut();
    var cm = G.commandeActive();
    if (cm && cm.hab === h) {
      bulles.push({ txt: 'Je voudrais ' + cm.def.texte + ' !', hab: h.id, fin: Date.now() + 4500 });
      G.dire('Capitaine Gabriel, je voudrais ' + cm.def.texte.toLowerCase() + ' !');
      return;
    }
    var txt = h.ou ? 'En avant, moussaillon !' : (Math.random() < 0.3 ? 'Je m\'appelle ' + h.nom + ' !' : G.hasard(G.phrasesMarins));
    bulles.push({ txt: txt, hab: h.id, fin: Date.now() + 2500 });
    G.dire(txt);
  }
  function toucherBateau(b) {
    G.son.corne(); b._wig = 1;
    var jet = G.aAllume(b, 'jet');
    if (jet) setTimeout(function () { G.son.plouf(); }, 300);
    G.dire('Tuuut ! Je suis le bateau ' + (b.nom || '') + ' !' + (jet ? ' Pschhh !' : ''));
  }
  function souffler() {
    G.son.debloquer();
    var voiliers = bateaux.filter(function (b) { return b._voile && !b._mot; });
    if (voiliers.length) {
      var moy = 0; voiliers.forEach(function (b) { moy += b.px + b.w / 2; }); moy /= voiliers.length;
      vent.dir = moy > (minX() + PHARE_X) / 2 ? -1 : 1;
      G.dire('Le vent souffle !');
    } else {
      vent.dir = -vent.dir;
      G.dire('Le vent souffle ! Construis un bateau avec une voile pour naviguer.');
    }
    vent.t = 5; G.son.vent();
  }
  function verifierPhare() {
    if (E().phare && G.etat.ville.nuit) setTimeout(function () { G.diplome('phare'); }, 1200);
  }
  function verifierCapitaine() {
    if (marins().filter(function (h) { return h.ou && h.ou.type === 'bateau'; }).length >= 3) setTimeout(function () { G.diplome('capitaine'); }, 900);
  }

  /* ---------- animation ---------- */
  function animer(dt) {
    var now = Date.now();
    if (!geste && Math.abs(vcam) > 0.05) { cam += vcam * dt; vcam *= Math.pow(0.04, dt); limiterCam(); }
    if (vent.t > 0) vent.t -= dt;
    bateaux.forEach(function (b) {
      if (b._wig > 0) b._wig = Math.max(0, b._wig - dt * 2);
      if (geste && geste.b === b) return;
      if (b._mot) {
        b.px += b._dir * 2 * dt;
        if (b.px > maxX(b)) { b.px = maxX(b); b._dir = -1; }
        if (b.px < minX()) { b.px = minX(); b._dir = 1; }
      } else if (b._voile && vent.t > 0) {
        b._dir = vent.dir;
        var av = b.px;
        b.px = G.clamp(b.px + vent.dir * 2.6 * dt, minX(), maxX(b));
        if (b.px !== av && !G.etat.diplomes.voile) { b._vogue = (b._vogue || 0) + dt; if (b._vogue > 1.2) G.diplome('voile'); }
      }
    });
    marins().forEach(function (h) {
      if (h._saut > 0) h._saut = Math.max(0, h._saut - dt * 2);
      if (h === porte || h.ou) return;
      if (h._pause > 0) { h._pause -= dt; return; }
      h.x += h.dir * dt * 0.9;
      if (h.x < 1) { h.x = 1; h.dir = 1; }
      if (h.x > PONTON_FIN - 0.6) { h.x = PONTON_FIN - 0.6; h.dir = -1; }
      if (Math.random() < dt * 0.2) h.dir = -h.dir;
      if (Math.random() < dt * 0.15) h._pause = 1 + Math.random() * 2;
    });
    if (Math.random() < dt * 0.12) poissons.push({ wx: cam + 2 + Math.random() * (W / vc - 4), t0: now, dir: Math.random() < 0.5 ? -1 : 1 });
    poissons = poissons.filter(function (f) { return now - f.t0 < 1100; });
    ronds = ronds.filter(function (r) { return now - r.t0 < 900; });
    bulles = bulles.filter(function (b) { return b.fin > now; });
  }
  function boucle() {
    if (!actif) return;
    var now = Date.now(), dt = Math.min(0.05, (now - tPrec) / 1000); tPrec = now;
    tCur = (now - t0) / 1000;
    animer(dt); dessiner(tCur);
    requestAnimationFrame(boucle);
  }

  /* ---------- dessin ---------- */
  function texte(txt, x, y, taille, col) {
    ctx.font = G.police(taille); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(txt, x, y);
  }
  function bulleTexte(txt, x, y) {
    ctx.font = G.police(vc * 0.7);
    var tw = Math.min(W - 10, ctx.measureText(txt).width + vc), bx = G.clamp(x - tw / 2, 5, W - tw - 5), by = y - vc * 1.5;
    ctx.fillStyle = '#FFFFFF'; G.rr(ctx, bx, by, tw, vc * 1.15, vc * 0.4); ctx.fill();
    ctx.strokeStyle = '#0288D1'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - vc * 0.3, by + vc * 1.15); ctx.lineTo(x, by + vc * 1.6); ctx.lineTo(x + vc * 0.3, by + vc * 1.15); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    texte(txt, bx + tw / 2, by + vc * 0.6, vc * 0.7, '#01579B');
  }
  function lanterne(wx, base, passe, nuit) {
    var x = sx(wx); if (x < -60 || x > W + 60) return;
    if (passe === 1) {
      ctx.fillStyle = '#37474F'; ctx.fillRect(x - vc * 0.07, base - 3 * vc, vc * 0.14, 3 * vc);
      ctx.fillStyle = nuit ? '#FFE082' : '#CFD8DC'; G.rr(ctx, x - vc * 0.28, base - 3.5 * vc, vc * 0.56, vc * 0.6, vc * 0.12); ctx.fill();
      ctx.strokeStyle = '#37474F'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      var g = ctx.createRadialGradient(x, base - 3.2 * vc, 2, x, base - 3.2 * vc, vc * 2.5);
      g.addColorStop(0, 'rgba(255,224,130,0.55)'); g.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, base - 3.2 * vc, vc * 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFE082'; G.rr(ctx, x - vc * 0.28, base - 3.5 * vc, vc * 0.56, vc * 0.6, vc * 0.12); ctx.fill();
    }
  }
  function quai(nuit) {
    var qx = sx(QUAI_FIN), qy = quaiY();
    if (qx <= 0) return;
    ctx.fillStyle = nuit ? '#6D4C41' : '#A1887F'; ctx.fillRect(0, qy, qx, H - qy);
    ctx.fillStyle = nuit ? '#8D6E63' : '#D7CCC8'; ctx.fillRect(0, qy, qx, vc * 0.35);
    ctx.strokeStyle = nuit ? '#5D4037' : '#8D6E63'; ctx.lineWidth = 1.5;
    for (var r = 0; r < 8; r++) {
      var y = qy + vc * 0.35 + r * vc * 0.8; if (y > H) break;
      for (var wx = Math.floor(cam / 1.6) * 1.6 - (r % 2) * 0.8; wx < QUAI_FIN; wx += 1.6) {
        var x = sx(wx); if (x > qx) break;
        ctx.strokeRect(x, y, Math.min(1.6 * vc, qx - x), 0.8 * vc);
      }
    }
    ctx.fillStyle = '#37474F';
    [4, QUAI_FIN - 0.7].forEach(function (b) {
      var x = sx(b); if (x < -20 || x > W + 20) return;
      G.rr(ctx, x - vc * 0.22, qy - vc * 0.55, vc * 0.44, vc * 0.6, vc * 0.15); ctx.fill();
    });
    var px = sx(0.9);
    if (px > -3 * vc) {
      ctx.fillStyle = '#795548'; ctx.fillRect(px - vc * 0.1, qy - 3 * vc, vc * 0.2, 3 * vc);
      ctx.fillStyle = '#FFCC80'; G.rr(ctx, px - 0.7 * vc, qy - 3.7 * vc, 2.4 * vc, 1.6 * vc, vc * 0.3); ctx.fill();
      ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 3; ctx.stroke();
      texte('⬅', px + 0.5 * vc, qy - 3.3 * vc, vc * 0.6, '#4E342E');
      texte('VILLE', px + 0.5 * vc, qy - 2.55 * vc, vc * 0.55, '#E65100');
    }
  }
  function ponton(nuit) {
    var x0 = sx(QUAI_FIN), x1 = sx(PONTON_FIN), y = pontonY();
    if (x1 < 0 || x0 > W) return;
    ctx.fillStyle = nuit ? '#4E342E' : '#6D4C41';
    for (var wx = QUAI_FIN + 0.6; wx <= PONTON_FIN; wx += 1.8) ctx.fillRect(sx(wx) - vc * 0.12, y, vc * 0.24, H - y);
    ctx.fillStyle = nuit ? '#6D4C41' : '#A1887F'; ctx.fillRect(x0, y, x1 - x0, vc * 0.3);
    ctx.strokeStyle = nuit ? '#4E342E' : '#795548'; ctx.lineWidth = 1; ctx.beginPath();
    for (var k = QUAI_FIN; k < PONTON_FIN; k += 0.6) { ctx.moveTo(sx(k), y); ctx.lineTo(sx(k), y + vc * 0.3); }
    ctx.stroke();
  }
  function chantier(nuit) {
    var x = sx(CHANTIER.x), w = CHANTIER.w * vc, h = 4.6 * vc, base = quaiY();
    if (x > W || x + w < 0) return;
    ctx.fillStyle = '#4DB6AC'; ctx.fillRect(x, base - h, w, h);
    ctx.strokeStyle = '#26A69A'; ctx.lineWidth = 2; ctx.beginPath();
    for (var k = 0.7; k < CHANTIER.w; k += 0.7) { ctx.moveTo(x + k * vc, base - h); ctx.lineTo(x + k * vc, base); }
    ctx.stroke();
    ctx.fillStyle = '#00796B'; ctx.beginPath(); ctx.moveTo(x - 0.4 * vc, base - h);
    ctx.quadraticCurveTo(x + w / 2, base - h - 2.8 * vc, x + w + 0.4 * vc, base - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#004D40'; G.rr(ctx, x + 0.4 * vc, base - h + 0.3 * vc, w - 0.8 * vc, 1.1 * vc, 0.2 * vc); ctx.fill();
    texte('CHANTIER NAVAL', x + w / 2, base - h + 0.86 * vc, vc * 0.55, '#FFFFFF');
    ctx.fillStyle = nuit ? '#FFE082' : '#37474F'; G.rr(ctx, x + 1.5 * vc, base - 2.8 * vc, w - 3 * vc, 2.8 * vc, 0.5 * vc); ctx.fill();
    texte('⚓', x + w / 2, base - 1.45 * vc, vc * 1.3, '#FFFFFF');
    ctx.fillStyle = nuit ? '#FFE082' : '#B2DFDB';
    ctx.beginPath(); ctx.arc(x + 0.8 * vc, base - 2.2 * vc, 0.4 * vc, 0, 7); ctx.arc(x + w - 0.8 * vc, base - 2.2 * vc, 0.4 * vc, 0, 7); ctx.fill();
  }
  function phare(t, passe, nuit) {
    var ph = pharePos(), cx = ph.cx, base = ph.base, top = ph.top, on = E().phare, col = E().phareCol;
    if (cx < -8 * vc || cx > W + 8 * vc) return;
    if (passe === 1) {
      ctx.fillStyle = nuit ? '#5D4037' : '#8D6E63'; ctx.beginPath(); ctx.ellipse(cx, wy + 0.2 * vc, 3.3 * vc, 1.4 * vc, 0, 0, 7); ctx.fill();
      ctx.fillStyle = nuit ? '#4E342E' : '#6D4C41'; ctx.beginPath(); ctx.ellipse(cx - 1.6 * vc, wy + 0.3 * vc, 1.3 * vc, 0.8 * vc, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 1.0 * vc, base); ctx.lineTo(cx - 0.65 * vc, top); ctx.lineTo(cx + 0.65 * vc, top); ctx.lineTo(cx + 1.0 * vc, base); ctx.closePath();
      ctx.fillStyle = '#FAFAFA'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = col;
      for (var k = 0; k < 4; k++) ctx.fillRect(cx - 1.2 * vc, top + (2 * k + 1) * 7 * vc / 8, 2.4 * vc, 7 * vc / 8);
      ctx.restore();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(cx - 1.0 * vc, base); ctx.lineTo(cx - 0.65 * vc, top); ctx.lineTo(cx + 0.65 * vc, top); ctx.lineTo(cx + 1.0 * vc, base); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#37474F'; G.rr(ctx, cx - 0.3 * vc, base - 1.1 * vc, 0.6 * vc, 1.1 * vc, 0.25 * vc); ctx.fill();
      ctx.fillStyle = '#37474F'; ctx.fillRect(cx - 1.0 * vc, top - 0.25 * vc, 2.0 * vc, 0.3 * vc);
      ctx.fillStyle = on ? '#FFF176' : '#B3E5FC'; ctx.fillRect(cx - 0.55 * vc, top - 1.4 * vc, 1.1 * vc, 1.15 * vc);
      ctx.strokeStyle = '#37474F'; ctx.lineWidth = 2; ctx.strokeRect(cx - 0.55 * vc, top - 1.4 * vc, 1.1 * vc, 1.15 * vc);
      ctx.beginPath(); ctx.moveTo(cx, top - 1.4 * vc); ctx.lineTo(cx, top - 0.25 * vc); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - 0.8 * vc, top - 1.4 * vc); ctx.lineTo(cx, top - 2.3 * vc); ctx.lineTo(cx + 0.8 * vc, top - 1.4 * vc); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, top - 2.35 * vc, 0.15 * vc, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
      if (on && !nuit) {
        var g0 = ctx.createRadialGradient(cx, top - 0.8 * vc, 2, cx, top - 0.8 * vc, vc * 1.8);
        g0.addColorStop(0, 'rgba(255,241,118,0.6)'); g0.addColorStop(1, 'rgba(255,241,118,0)');
        ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(cx, top - 0.8 * vc, vc * 1.8, 0, 7); ctx.fill();
      }
      if (!on) texte('👆', cx + 1.5 * vc, top - 1.2 * vc + Math.sin(t * 3) * 3, vc * 0.8, '#000');
      return;
    }
    if (!on) return;
    var ly = top - 0.8 * vc, s = Math.cos(t * 1.3), dir = s >= 0 ? 1 : -1, len = (W * 0.8) * Math.abs(s) + vc * 1.5;
    var gb = ctx.createLinearGradient(cx, ly, cx + dir * len, ly);
    gb.addColorStop(0, 'rgba(255,245,157,0.65)'); gb.addColorStop(1, 'rgba(255,245,157,0)');
    ctx.fillStyle = gb; ctx.beginPath(); ctx.moveTo(cx, ly - 0.3 * vc); ctx.lineTo(cx + dir * len, ly - 2 * vc); ctx.lineTo(cx + dir * len, ly + 2 * vc); ctx.lineTo(cx, ly + 0.3 * vc); ctx.closePath(); ctx.fill();
    var g = ctx.createRadialGradient(cx, ly, 2, cx, ly, vc * 2.5);
    g.addColorStop(0, 'rgba(255,245,157,0.9)'); g.addColorStop(1, 'rgba(255,245,157,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, ly, vc * 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFF176'; ctx.fillRect(cx - 0.55 * vc, top - 1.4 * vc, 1.1 * vc, 1.15 * vc);
  }
  function dessinerBateau(b, t, nuit, lumieres) {
    var g = geoBateau(b);
    if (g.x0 > W + 60 || g.x0 + b.w * vc < -60) return;
    if (!lumieres && b._mot && !(geste && geste.b === b)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
      var arr = b._dir > 0 ? g.x0 : g.x0 + b.w * vc;
      for (var k = 0; k < 3; k++) {
        var d = ((t * 2 + k / 3) % 1) * 2.5 * vc;
        ctx.beginPath(); ctx.ellipse(arr - b._dir * d, wy + 0.15 * vc, vc * 0.5 + d * 0.3, vc * 0.12, 0, 0, 7); ctx.stroke();
      }
    }
    var wig = b._wig > 0 ? Math.sin(b._wig * 18) * 0.06 * b._wig : 0;
    ctx.save(); ctx.translate(g.cx, wy); ctx.rotate(g.ang + wig); if (b._dir < 0) ctx.scale(-1, 1); ctx.translate(-g.cx, -wy);
    G.dessinerCreation(ctx, b, g.x0, g.haut, vc, { t: t, nuit: nuit, lumieres: lumieres, calc: calc(b) });
    ctx.restore();
  }
  function eauDevant(nuit) {
    var qx = Math.max(0, sx(QUAI_FIN));
    ctx.fillStyle = nuit ? 'rgba(13,71,161,0.55)' : 'rgba(3,155,229,0.45)';
    ctx.beginPath(); ctx.moveTo(qx, H);
    for (var x = qx; x <= W + 20; x += 16) ctx.lineTo(x, wy + Math.sin(x * 0.03 + tCur * 1.8) * vc * 0.08);
    ctx.lineTo(W + 20, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath();
    for (var x2 = qx; x2 <= W + 20; x2 += 16) { var y2 = wy + Math.sin(x2 * 0.03 + tCur * 1.8) * vc * 0.08; if (x2 === qx) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
    ctx.stroke();
  }
  function dessiner(t) {
    var nuit = G.etat.ville.nuit, cm = G.commandeActive(), now = Date.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = nuit ? '#1A237E' : '#81D4FA'; ctx.fillRect(0, 0, W, H);
    if (nuit) {
      ciel.forEach(function (e) {
        var x = ((e.x * W * 1.5 - cam * vc * 0.05) % (W * 1.5) + W * 1.5) % (W * 1.5);
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + e.p); ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(x, e.y * H, e.r, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFF9C4'; ctx.beginPath(); ctx.arc(W - 90, 70, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#1A237E'; ctx.beginPath(); ctx.arc(W - 76, 60, 30, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#FFEE58'; ctx.beginPath(); ctx.arc(W - 90, 70, 36, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (var n = 0; n < 4; n++) {
        var nx = ((n * 360 + t * 10 - cam * vc * 0.2) % (W + 300) + W + 300) % (W + 300) - 150, ny = 45 + (n % 3) * 40;
        ctx.beginPath(); ctx.ellipse(nx, ny, 60, 18, 0, 0, 7); ctx.ellipse(nx + 30, ny - 12, 34, 18, 0, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = '#FAFAFA'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (var m = 0; m < 3; m++) {
        var mx = W + 80 - ((t * (28 + m * 6) + m * 330) % (W + 200)), my = H * 0.12 + m * 28 + Math.sin(t * 1.5 + m) * 10, ail = Math.sin(t * 7 + m) * 5;
        ctx.beginPath(); ctx.moveTo(mx - 14, my - ail); ctx.quadraticCurveTo(mx - 7, my - 8, mx, my); ctx.quadraticCurveTo(mx + 7, my - 8, mx + 14, my - ail); ctx.stroke();
      }
    }
    ctx.fillStyle = nuit ? '#283593' : '#A5D6A7';
    var finCol = sx(QUAI_FIN + 10);
    if (finCol > 0) {
      ctx.beginPath(); ctx.moveTo(0, wy);
      for (var hx = 0; hx <= finCol; hx += 20) {
        var dec = 1 - hx / finCol;
        ctx.lineTo(hx, wy - vc - (Math.sin((hx + cam * vc * 0.3) * 0.01) * 0.5 + 0.7) * 3.5 * vc * Math.sqrt(dec));
      }
      ctx.lineTo(finCol, wy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = nuit ? '#1565C0' : '#4FC3F7'; ctx.fillRect(0, wy - vc * 1.0, W, vc * 1.0);
    ctx.fillStyle = nuit ? '#0D47A1' : '#29B6F6'; ctx.fillRect(0, wy, W, H - wy);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.beginPath();
    for (var wl = 0; wl < 7; wl++) for (var wx2 = ((-cam * vc * 0.9) % 60) - 60 + (wl % 2) * 30; wx2 < W; wx2 += 60) {
      var yy = wy + vc * 0.8 + wl * vc * 1.2 + Math.sin(t * 2 + wx2 * 0.05) * 3;
      ctx.moveTo(wx2, yy); ctx.quadraticCurveTo(wx2 + 10, yy - 5, wx2 + 20, yy);
    }
    ctx.stroke();

    phare(t, 1, nuit);
    ponton(nuit);
    lanterne(PONTON_FIN - 0.4, pontonY(), 1, nuit);
    quai(nuit); chantier(nuit);
    lanterne(1.8, quaiY(), 1, nuit); lanterne(11.6, quaiY(), 1, nuit);

    zoneVide = null;
    if (!bateaux.length) {
      var zx = sx(PONTON_FIN + 3), zw = 6 * vc;
      if (zx < W && zx + zw > 0) {
        zoneVide = { x: zx, y: wy - 3.5 * vc, w: zw, h: 4.5 * vc };
        ctx.setLineDash([8, 6]); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(zx, wy - 0.6 * vc); ctx.lineTo(zx + zw, wy - 1 * vc); ctx.lineTo(zx + zw - vc, wy + 0.6 * vc); ctx.lineTo(zx + vc * 0.6, wy + 0.6 * vc); ctx.closePath(); ctx.stroke();
        ctx.setLineDash([]);
        texte('+', zx + zw / 2, wy - 2 * vc, vc * 1.8, '#FFFFFF');
        texte('CONSTRUIS UN BATEAU !', zx + zw / 2, wy - 3.3 * vc, vc * 0.5, '#FFFFFF');
      }
    }

    bateaux.forEach(function (b) { dessinerBateau(b, t, nuit, false); });

    poissons.forEach(function (f) {
      var u = (now - f.t0) / 900; if (u < 0 || u > 1) return;
      var x = sx(f.wx) + u * 2.2 * vc * f.dir, y = wy - Math.sin(u * Math.PI) * 2 * vc, a = Math.atan2(-Math.cos(u * Math.PI) * 2, 2.2 * f.dir);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (f.dir < 0) ctx.scale(1, -1);
      ctx.fillStyle = '#FF7043'; ctx.beginPath(); ctx.ellipse(0, 0, vc * 0.4, vc * 0.2, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-vc * 0.3, 0); ctx.lineTo(-vc * 0.6, -vc * 0.2); ctx.lineTo(-vc * 0.6, vc * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(vc * 0.2, -vc * 0.05, vc * 0.05, 0, 7); ctx.fill();
      ctx.restore();
    });

    eauDevant(nuit);

    ronds.forEach(function (r) {
      var u = (now - r.t0) / 900;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - u)) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(sx(r.wx), wy + 0.1 * vc, vc * (0.3 + u * 1.6), vc * (0.1 + u * 0.4), 0, 0, 7); ctx.stroke();
      if (u < 0.4) { ctx.fillStyle = '#E1F5FE'; for (var k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(sx(r.wx) + (k - 2) * vc * 0.3, wy - Math.sin(u / 0.4 * Math.PI) * vc * (0.6 + (k % 2) * 0.4), vc * 0.1, 0, 7); ctx.fill(); } }
    });

    if (vent.t > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.8, vent.t * 0.4) + ')'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (var v = 0; v < 7; v++) {
        var vy = H * 0.15 + v * H * 0.06, vx = ((t * 500 * vent.dir + v * 173) % (W + 300) + W + 300) % (W + 300) - 150;
        ctx.beginPath(); ctx.moveTo(vx, vy); ctx.quadraticCurveTo(vx + 40, vy - 10, vx + 80, vy); ctx.stroke();
      }
    }

    var s = sHab();
    marins().forEach(function (h) {
      if (h === porte) return;
      var p = posHabitant(h); if (p.x < -50 || p.x > W + 50) return;
      G.dessinerHabitant(ctx, h, p.x, p.y, s, t, { marche: !p.abord && !h._pause, content: p.abord });
      if (cm && cm.hab === h) {
        var by = p.y - 4.5 * s + Math.sin(t * 4) * 4;
        ctx.fillStyle = '#FFC107'; ctx.beginPath(); ctx.arc(p.x, by, s * 0.6, 0, 7); ctx.fill();
        ctx.strokeStyle = '#FF6F00'; ctx.lineWidth = 2; ctx.stroke();
        texte('!', p.x, by + 1, s * 0.85, '#4E342E');
      }
    });

    if (nuit) {
      ctx.fillStyle = 'rgba(10,20,70,0.42)'; ctx.fillRect(0, 0, W, H);
      lanterne(PONTON_FIN - 0.4, pontonY(), 2, nuit); lanterne(1.8, quaiY(), 2, nuit); lanterne(11.6, quaiY(), 2, nuit);
      bateaux.forEach(function (b) { dessinerBateau(b, t, true, true); });
      phare(t, 2, nuit);
    }
    if (porte) G.dessinerHabitant(ctx, porte, porte._px, porte._py + 3 * s, s * 1.1, t, { porte: true });

    bulles.forEach(function (b) {
      var h = G.trouver(G.etat.habitants, b.hab); if (!h) return;
      var p = h === porte ? { x: porte._px, y: porte._py + 3 * s } : posHabitant(h);
      bulleTexte(b.txt, p.x, p.y - 3.8 * s);
    });

    if (cam > 1) texte('◀', 22, H * 0.3, vc, 'rgba(255,255,255,0.8)');
    if (cam < mondeW - W / vc - 1) texte('▶', W - 22, H * 0.3, vc, 'rgba(255,255,255,0.8)');
  }
})(window.G);
