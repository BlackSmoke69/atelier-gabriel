/* =========================================================
   LA VILLE DE GABRIEL : les constructions prennent vie
   ========================================================= */
(function (G) {
  'use strict';
  var V = G.ville = {};
  var cv, ctx, W = 0, H = 0, dpr = 1, vc = 20, gy = 400, cam = 0, vcam = 0;
  var actif = false, t0 = Date.now(), tPrec = Date.now();
  var lots = [], vehicules = [], lotVide = 16, finQuartier = 30, mondeW = 80;
  var geste = null, porte = null, bulles = [];
  var BAT_ATELIER = { x: 1, w: 6 }, BAT_MUSEE = { x: 8, w: 6 }, DEBUT_LOTS = 16;
  var etoiles = [];
  for (var i = 0; i < 70; i++) etoiles.push({ x: Math.random(), y: Math.random() * 0.5, r: Math.random() * 1.5 + 0.6, p: Math.random() * 6 });

  V.init = function () {
    cv = document.getElementById('cv-ville'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: debut, bouge: bouge, fin: fin });
    var bn = document.getElementById('btn-nuit');
    bn.addEventListener('click', function () {
      G.etat.ville.nuit = !G.etat.ville.nuit; majBoutonNuit();
      G.son.ding(); G.dire(G.etat.ville.nuit ? 'Bonne nuit !' : 'Bonjour le soleil !');
      if (G.etat.ville.nuit && lots.concat(vehicules.map(function (v) { return { cr: v }; })).some(function (l) { return calc(l.cr).al && G.aAllume(l.cr, 'ampoule'); })) {
        setTimeout(function () { G.diplome('nuit'); }, 900);
      }
      G.sauver();
    });
  };
  function majBoutonNuit() { document.getElementById('btn-nuit').textContent = G.etat.ville.nuit ? '☀️' : '🌙'; }

  function calc(cr) { if (!cr._calc) cr._calc = G.calculer(cr); return cr._calc; }
  function visibles() { return G.etat.creations.filter(function (cr) { return cr.enVille && !cr.monde; }); }
  /* les marins vivent au port, pas en ville */
  function habs() { return G.etat.habitants.filter(function (h) { return !h.lieu; }); }

  function disposer() {
    var x = DEBUT_LOTS; lots = []; vehicules = [];
    visibles().forEach(function (cr) {
      var type = G.typeCreation(cr); cr._type = type; calc(cr);
      if (type === 'vehicule') {
        vehicules.push(cr);
        if (cr.vx === undefined) cr.vx = x;
        cr._mot = G.aAllume(cr, 'moteur');
        if (!cr._dir) cr._dir = 1;
      } else { lots.push({ cr: cr, x: x }); x += cr.w + 2; }
    });
    lotVide = x; finQuartier = x + 7; mondeW = finQuartier + 22;
  }

  V.integrer = function (cr, nouvelle) {
    cr._calc = null;
    if (!nouvelle) return;
    G.etat.ville.focus = cr.id;
    if (G.typeCreation(cr) === 'maison') {
      var h = G.nouvelHabitant(-1);
      G.etat.habitants.push(h);
      G.etat.ville.arrivee = h.id;
    }
  };
  V.verifierDiplomes = function () {
    var vis = visibles();
    if (vis.filter(function (cr) { return G.typeCreation(cr) === 'maison'; }).length >= 3) G.diplome('maisons');
    if (vis.some(function (cr) { return G.typeCreation(cr) === 'vehicule' && G.aAllume(cr, 'moteur'); })) G.diplome('vehicules');
  };

  V.montrer = function () {
    actif = true; majBoutonNuit(); redimensionner(); disposer();
    cam = G.etat.ville.cam || 0;
    var fid = G.etat.ville.focus;
    if (fid) {
      var l = lots.filter(function (x) { return x.cr.id === fid; })[0];
      var v = G.trouver(vehicules, fid);
      if (l) cam = l.x + l.cr.w / 2 - (W / vc) / 2;
      if (v) cam = v.vx + v.w / 2 - (W / vc) / 2;
      G.etat.ville.focus = null;
    }
    var aid = G.etat.ville.arrivee;
    if (aid) {
      var h = G.trouver(G.etat.habitants, aid);
      var maison = lots.length ? lots[lots.length - 1] : null;
      if (h) {
        h.x = maison ? maison.x + maison.cr.w / 2 + 1 : DEBUT_LOTS; h._saut = 1; h.ou = null;
        bulles.push({ txt: 'Bonjour !', hab: h.id, fin: Date.now() + 3000 });
        setTimeout(function () { G.dire('Un nouvel habitant arrive ! Il s\'appelle ' + h.nom + '.'); }, 600);
      }
      G.etat.ville.arrivee = null;
    }
    habs().forEach(function (h) { if (h.x < 0) h.x = DEBUT_LOTS; });
    G.nouvelleCommande();
    limiterCam();
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  V.cacher = function () { actif = false; geste = null; porte = null; G.etat.ville.cam = cam; G.sauver(); };
  V.redimensionner = function () { if (actif) redimensionner(); };

  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    vc = Math.max(12, Math.round(H / 30)); gy = Math.round(H * 0.64);
  }
  function limiterCam() { cam = G.clamp(cam, 0, Math.max(0, mondeW - W / vc)); }
  function sx(wx) { return (wx - cam) * vc; }
  function routeY() { return gy + 3.9 * vc; }
  function sHab() { return vc * 0.62; }

  /* ---------- positions à l'écran ---------- */
  function posHabitant(h) {
    if (h.ou && h.ou.type === 'vehicule') {
      var v = G.trouver(vehicules, h.ou.id);
      if (v) return { x: sx(v.vx + v.w / 2), y: routeY() - v.h * vc + vc * 0.2, monte: true };
    }
    return { x: sx(h.x), y: gy + 0.45 * vc };
  }
  function habitantA(x, y) {
    var s = sHab(), hs = habs();
    for (var i = hs.length - 1; i >= 0; i--) {
      var h = hs[i]; if (h.ou && h.ou.type === 'maison') continue;
      var p = posHabitant(h);
      if (Math.abs(x - p.x) < 0.9 * s && y > p.y - 3.5 * s && y < p.y + 0.3 * s) return h;
    }
    return null;
  }
  function vehiculeA(x, y) {
    for (var i = vehicules.length - 1; i >= 0; i--) {
      var v = vehicules[i], x0 = sx(v.vx), y0 = routeY() - v.h * vc;
      if (x >= x0 && x <= x0 + v.w * vc && y >= y0 && y <= routeY()) return v;
    }
    return null;
  }
  function lotA(x, y) {
    for (var i = 0; i < lots.length; i++) {
      var l = lots[i], x0 = sx(l.x), y0 = gy - l.cr.h * vc;
      if (x >= x0 && x <= x0 + l.cr.w * vc && y >= y0 - vc && y <= gy + vc * 0.5) return l;
    }
    return null;
  }
  function batimentA(x, y) {
    if (y > gy + 0.5 * vc || y < gy - 7 * vc) return null;
    var wx = x / vc + cam;
    if (wx >= BAT_ATELIER.x && wx <= BAT_ATELIER.x + BAT_ATELIER.w) return 'atelier';
    if (wx >= BAT_MUSEE.x && wx <= BAT_MUSEE.x + BAT_MUSEE.w) return 'musee';
    if (wx >= lotVide && wx <= lotVide + 5) return 'vide';
    if (wx >= finQuartier && wx <= finQuartier + 6) return 'port';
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
    var v = vehiculeA(l.x, l.y);
    if (v) { geste = { type: 'veh', v: v, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    var lot = lotA(l.x, l.y);
    if (lot) { geste = { type: 'lot', lot: lot, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    var b = batimentA(l.x, l.y);
    geste = { type: b ? 'bat' : 'pan', bat: b, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false };
    vcam = 0;
  }
  function bouge(p) {
    if (!geste) return;
    var now = Date.now(), dx = p.x - geste.lx, dt = Math.max(0.001, (now - geste.t) / 1000);
    if (Math.abs(p.x - geste.sx) > 10 || Math.abs(p.y - geste.sy) > 10) geste.bouge = true;
    geste.lx = p.x; geste.t = now;
    if (!geste.bouge) return;
    if (geste.type === 'hab') { porte = geste.h; var l = local(p); porte._px = l.x; porte._py = l.y; return; }
    if (geste.type === 'veh') { geste.v.vx += dx / vc; geste.v._rot = (geste.v._rot || 0) + dx / vc / 0.45; return; }
    cam -= dx / vc; vcam = -dx / vc / dt; limiterCam();
  }
  function fin(p) {
    if (!geste) return;
    var g = geste; geste = null;
    if (Date.now() - g.t > 120) vcam = 0;
    if (g.type === 'hab') {
      if (!g.bouge) { toucherHabitant(g.h); return; }
      deposer(g.h, local(p)); porte = null; G.sauver(); return;
    }
    if (g.type === 'veh') {
      if (!g.bouge) { G.son.klaxon(); if (G.aAllume(g.v, 'sirene')) { G.son.sirene(); G.dire('Pin pon !'); } else G.dire('Tut tut !'); }
      G.sauver(); return;
    }
    if (g.bouge) return;
    if (g.type === 'lot') { toucherLot(g.lot); return; }
    if (g.type === 'bat') {
      if (g.bat === 'atelier') { G.son.pop(); G.app.aller('atelier'); }
      else if (g.bat === 'musee') { G.son.pop(); G.app.aller('musee'); }
      else if (g.bat === 'vide') { G.son.pop(); G.dire('Ici, on peut construire !'); G.app.aller('atelier'); if (G.etat.atelier.source) G.atelier.vider(); }
      else if (g.bat === 'port') { G.son.corne(); G.app.aller('port'); }
    }
  }
  function deposer(h, l) {
    var v = vehiculeA(l.x, l.y + sHab() * 2);
    if (v) { h.ou = { type: 'vehicule', id: v.id }; G.son.klaxon(); G.dire(h.nom + ' monte dedans !'); return; }
    var lot = lotA(l.x, l.y + sHab());
    if (lot && lot.cr._type === 'maison') { h.ou = { type: 'maison', id: lot.cr.id }; G.son.pop(); G.dire(h.nom + ' rentre à la maison'); return; }
    h.ou = null; h.x = G.clamp(l.x / vc + cam, 1, finQuartier - 1); h._saut = 0.6; G.son.pose();
  }
  function toucherHabitant(h) {
    h._saut = 1; G.son.saut();
    var cm = G.commandeActive();
    if (cm && cm.hab === h) {
      bulles.push({ txt: 'Je voudrais ' + cm.def.texte + ' !', hab: h.id, fin: Date.now() + 4500 });
      G.dire('Gabriel le Professionnel, je voudrais ' + cm.def.texte.toLowerCase() + ' !');
      return;
    }
    var txt = h.ou && h.ou.type === 'vehicule' ? 'Vroum vroum !' : (Math.random() < 0.3 ? 'Je m\'appelle ' + h.nom + ' !' : G.hasard(G.phrases));
    bulles.push({ txt: txt, hab: h.id, fin: Date.now() + 2500 });
    G.dire(txt);
  }
  function toucherLot(lot) {
    var dedans = G.etat.habitants.filter(function (h) { return h.ou && h.ou.type === 'maison' && h.ou.id === lot.cr.id; });
    if (dedans.length) {
      dedans.forEach(function (h, i) { h.ou = null; h.x = lot.x + lot.cr.w / 2 + (i - dedans.length / 2) * 1.2; h._saut = 1; });
      G.son.saut(); G.dire('Coucou !'); G.sauver(); return;
    }
    G.son.pop();
    G.dire(lot.cr._type === 'maison' ? 'Fais entrer un habitant dans cette maison !' : 'Quelle belle construction !');
  }

  /* ---------- animation ---------- */
  function animer(dt, t) {
    if (!geste && Math.abs(vcam) > 0.05) { cam += vcam * dt; vcam *= Math.pow(0.04, dt); limiterCam(); }
    vehicules.forEach(function (v) {
      if (!v._mot || (geste && geste.v === v)) return;
      v.vx += v._dir * 2.2 * dt; v._rot = (v._rot || 0) + v._dir * 2.2 * dt / 0.45;
      if (v.vx > finQuartier) v.vx = -v.w;
    });
    habs().forEach(function (h) {
      if (h._saut > 0) h._saut = Math.max(0, h._saut - dt * 2);
      if (h === porte || h.ou) return;
      if (h._pause > 0) { h._pause -= dt; return; }
      h.x += h.dir * dt * 0.9;
      if (h.x < 1) { h.x = 1; h.dir = 1; }
      if (h.x > finQuartier - 1) { h.x = finQuartier - 1; h.dir = -1; }
      if (Math.random() < dt * 0.2) h.dir = -h.dir;
      if (Math.random() < dt * 0.15) h._pause = 1 + Math.random() * 2;
    });
    var now = Date.now();
    bulles = bulles.filter(function (b) { return b.fin > now; });
  }
  function boucle() {
    if (!actif) return;
    var now = Date.now(), dt = Math.min(0.05, (now - tPrec) / 1000); tPrec = now;
    var t = (now - t0) / 1000;
    animer(dt, t); dessiner(t);
    requestAnimationFrame(boucle);
  }

  /* ---------- dessin ---------- */
  function collines(par, col, base, amp, freq) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, gy);
    for (var x = 0; x <= W + 20; x += 20) {
      var wx = x + cam * vc * par;
      ctx.lineTo(x, base - (Math.sin(wx * freq) * 0.5 + 0.5) * amp - Math.sin(wx * freq * 2.3) * amp * 0.2);
    }
    ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
  }
  function texte(txt, x, y, taille, col) {
    ctx.font = G.police(taille); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(txt, x, y);
  }
  function batAtelier(nuit) {
    var x = sx(BAT_ATELIER.x), w = BAT_ATELIER.w * vc, h = 5 * vc;
    if (x > W || x + w < 0) return;
    ctx.fillStyle = '#FFB74D'; ctx.fillRect(x, gy - h, w, h);
    ctx.fillStyle = '#E65100'; ctx.beginPath(); ctx.moveTo(x - vc * 0.4, gy - h); ctx.lineTo(x + w / 2, gy - h - 2 * vc); ctx.lineTo(x + w + vc * 0.4, gy - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5D4037'; G.rr(ctx, x + vc * 0.6, gy - h + vc * 0.4, w - vc * 1.2, vc * 1.1, vc * 0.2); ctx.fill();
    texte('ATELIER', x + w / 2, gy - h + vc * 0.95, vc * 0.75, '#FFFFFF');
    ctx.fillStyle = '#8D6E63'; ctx.fillRect(x + vc * 1.5, gy - 2.8 * vc, w - 3 * vc, 2.8 * vc);
    ctx.strokeStyle = '#6D4C41'; ctx.lineWidth = 2; ctx.beginPath();
    for (var k = 1; k < 5; k++) { ctx.moveTo(x + vc * 1.5, gy - 2.8 * vc + k * 0.56 * vc); ctx.lineTo(x + w - vc * 1.5, gy - 2.8 * vc + k * 0.56 * vc); }
    ctx.stroke();
    ctx.fillStyle = nuit ? '#FFE082' : '#90CAF9';
    ctx.fillRect(x + vc * 0.3, gy - 2.6 * vc, vc * 0.9, vc * 0.9); ctx.fillRect(x + w - vc * 1.2, gy - 2.6 * vc, vc * 0.9, vc * 0.9);
    texte('🔨', x + w / 2, gy - 1.4 * vc, vc * 1.1, '#000');
  }
  function batMusee(nuit) {
    var x = sx(BAT_MUSEE.x), w = BAT_MUSEE.w * vc, h = 4 * vc;
    if (x > W || x + w < 0) return;
    ctx.fillStyle = '#ECEFF1'; ctx.fillRect(x, gy - h, w, h);
    ctx.fillStyle = '#CFD8DC'; ctx.beginPath(); ctx.moveTo(x - vc * 0.3, gy - h); ctx.lineTo(x + w / 2, gy - h - 1.6 * vc); ctx.lineTo(x + w + vc * 0.3, gy - h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#90A4AE'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B0BEC5';
    for (var k = 0; k < 4; k++) ctx.fillRect(x + vc * 0.5 + k * (w - vc * 1.6) / 3, gy - h + vc * 0.3, vc * 0.6, h - vc * 0.3);
    ctx.fillStyle = '#5C6BC0'; G.rr(ctx, x + vc * 0.8, gy - h - vc * 0.95, w - vc * 1.6, vc * 0.9, vc * 0.2); ctx.fill();
    texte('MUSÉE', x + w / 2, gy - h - vc * 0.5, vc * 0.7, '#FFFFFF');
    ctx.fillStyle = nuit ? '#FFE082' : '#795548'; G.rr(ctx, x + w / 2 - vc * 0.7, gy - 2 * vc, vc * 1.4, 2 * vc, vc * 0.5); ctx.fill();
    texte('🖼️', x + w / 2, gy - 3 * vc, vc * 0.9, '#000');
  }
  function lampadaire(wx, passe, nuit) {
    var x = sx(wx); if (x < -60 || x > W + 60) return;
    if (passe === 1) {
      ctx.fillStyle = '#455A64'; ctx.fillRect(x - vc * 0.08, gy - 4 * vc, vc * 0.16, 4 * vc);
      ctx.fillStyle = nuit ? '#FFF59D' : '#B0BEC5'; G.rr(ctx, x - vc * 0.4, gy - 4.3 * vc, vc * 0.8, vc * 0.4, vc * 0.15); ctx.fill();
    } else {
      var g = ctx.createRadialGradient(x, gy - 4 * vc, 2, x, gy - 4 * vc, vc * 3);
      g.addColorStop(0, 'rgba(255,241,118,0.55)'); g.addColorStop(1, 'rgba(255,241,118,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, gy - 4 * vc, vc * 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFF59D'; G.rr(ctx, x - vc * 0.4, gy - 4.3 * vc, vc * 0.8, vc * 0.4, vc * 0.15); ctx.fill();
    }
  }
  function bulleTexte(txt, x, y) {
    ctx.font = G.police(vc * 0.7);
    var tw = Math.min(W - 10, ctx.measureText(txt).width + vc), bx = G.clamp(x - tw / 2, 5, W - tw - 5), by = y - vc * 1.5;
    ctx.fillStyle = '#FFFFFF'; G.rr(ctx, bx, by, tw, vc * 1.15, vc * 0.4); ctx.fill();
    ctx.strokeStyle = '#EC407A'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - vc * 0.3, by + vc * 1.15); ctx.lineTo(x, by + vc * 1.6); ctx.lineTo(x + vc * 0.3, by + vc * 1.15); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    texte(txt, bx + tw / 2, by + vc * 0.6, vc * 0.7, '#880E4F');
  }
  function dessiner(t) {
    var nuit = G.etat.ville.nuit, cm = G.commandeActive();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = nuit ? '#1A237E' : '#81D4FA'; ctx.fillRect(0, 0, W, H);
    if (nuit) {
      etoiles.forEach(function (e) {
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
      for (var n = 0; n < 5; n++) {
        var nx = ((n * 320 + t * 12 - cam * vc * 0.2) % (W + 300) + W + 300) % (W + 300) - 150, ny = 50 + (n % 3) * 45;
        ctx.beginPath(); ctx.ellipse(nx, ny, 60, 18, 0, 0, 7); ctx.ellipse(nx + 30, ny - 12, 34, 18, 0, 0, 7); ctx.fill();
      }
    }
    collines(0.25, nuit ? '#283593' : '#A5D6A7', gy - 2 * vc, 4 * vc, 0.006);
    collines(0.5, nuit ? '#303F9F' : '#81C784', gy, 2.5 * vc, 0.011);

    ctx.fillStyle = nuit ? '#33691E' : '#8BC34A'; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#E0E0E0'; ctx.fillRect(0, gy, W, 0.6 * vc);
    ctx.fillStyle = '#616161'; ctx.fillRect(0, gy + 0.6 * vc, W, 4 * vc);
    ctx.fillStyle = '#FFFFFF';
    var off = ((cam * vc) % (2.4 * vc) + 2.4 * vc) % (2.4 * vc);
    for (var dx = -off; dx < W; dx += 2.4 * vc) ctx.fillRect(dx, gy + 2.5 * vc, 1.2 * vc, 0.2 * vc);

    var px = sx(finQuartier + 4);
    if (px < W) {
      ctx.fillStyle = nuit ? '#0D47A1' : '#29B6F6'; ctx.fillRect(px, gy - 0.2 * vc, W - px + 10, H - gy + vc);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath();
      for (var wl = 0; wl < 6; wl++) for (var wx2 = px + 10; wx2 < W; wx2 += 50) {
        var yy = gy + vc + wl * vc * 1.3 + Math.sin(t * 2 + wx2 * 0.05) * 3;
        ctx.moveTo(wx2, yy); ctx.quadraticCurveTo(wx2 + 12, yy - 6, wx2 + 24, yy);
      }
      ctx.stroke();
      var bxb = sx(finQuartier + 10), byb = gy + 2 * vc + Math.sin(t * 1.5) * 4;
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(bxb, byb); ctx.lineTo(bxb + 3 * vc, byb); ctx.lineTo(bxb + 2.5 * vc, byb + vc); ctx.lineTo(bxb + 0.5 * vc, byb + vc); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.moveTo(bxb + 1.5 * vc, byb - 0.2 * vc); ctx.lineTo(bxb + 1.5 * vc, byb - 3 * vc); ctx.lineTo(bxb + 2.8 * vc, byb - 0.4 * vc); ctx.closePath(); ctx.fill();
    }
    var fx = sx(finQuartier + 1);
    if (fx < W + 200 && fx > -200) {
      ctx.fillStyle = '#795548'; ctx.fillRect(fx + 1.2 * vc, gy - 3.5 * vc, vc * 0.3, 3.5 * vc);
      ctx.fillStyle = '#FFCC80'; G.rr(ctx, fx - 0.3 * vc, gy - 5.6 * vc, 3.4 * vc, 2.2 * vc, vc * 0.3); ctx.fill();
      ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 3; ctx.stroke();
      texte('LE PORT', fx + 1.4 * vc, gy - 4.9 * vc, vc * 0.65, '#4E342E');
      texte('⛵ ➜', fx + 1.4 * vc, gy - 4.05 * vc, vc * 0.6, '#0277BD');
    }

    for (var lx = 4; lx < finQuartier; lx += 9) lampadaire(lx + 0.5, 1, nuit);
    batAtelier(nuit); batMusee(nuit);

    lots.forEach(function (l) {
      var x0 = sx(l.x); if (x0 > W || x0 + l.cr.w * vc < 0) return;
      G.dessinerCreation(ctx, l.cr, x0, gy - l.cr.h * vc, vc, { t: t, nuit: nuit, calc: calc(l.cr) });
      var n = G.etat.habitants.filter(function (h) { return h.ou && h.ou.type === 'maison' && h.ou.id === l.cr.id; }).length;
      if (n) {
        var bx = x0 + l.cr.w * vc / 2, by = gy - l.cr.h * vc - vc * 0.9;
        ctx.fillStyle = '#FFFFFF'; G.rr(ctx, bx - vc * 0.9, by - vc * 0.5, vc * 1.8, vc, vc * 0.5); ctx.fill();
        ctx.strokeStyle = '#43A047'; ctx.lineWidth = 2; ctx.stroke();
        texte('🙂 ' + n, bx, by, vc * 0.6, '#2E7D32');
      }
    });
    var vx0 = sx(lotVide);
    if (vx0 < W && vx0 + 5 * vc > 0) {
      ctx.setLineDash([8, 6]); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
      G.rr(ctx, vx0, gy - 4 * vc, 4.5 * vc, 4 * vc, vc * 0.3); ctx.stroke(); ctx.setLineDash([]);
      texte('+', vx0 + 2.25 * vc, gy - 2.4 * vc, vc * 1.8, '#FFFFFF');
      texte('À CONSTRUIRE', vx0 + 2.25 * vc, gy - 0.7 * vc, vc * 0.5, nuit ? '#C5E1A5' : '#33691E');
    }

    var ry = routeY();
    vehicules.forEach(function (v) {
      var x0 = sx(v.vx); if (x0 > W || x0 + v.w * vc < 0) return;
      G.dessinerCreation(ctx, v, x0, ry - v.h * vc, vc, { t: t, nuit: nuit, calc: calc(v), rot: v._rot || 0, rotLibre: v._rot || 0 });
    });

    var s = sHab();
    habs().forEach(function (h) {
      if (h === porte || (h.ou && h.ou.type === 'maison')) return;
      var p = posHabitant(h); if (p.x < -50 || p.x > W + 50) return;
      G.dessinerHabitant(ctx, h, p.x, p.y, s, t, { marche: !p.monte && !h._pause, content: p.monte });
      if (cm && cm.hab === h) {
        var by = p.y - 4.3 * s + Math.sin(t * 4) * 4;
        ctx.fillStyle = '#FFC107'; ctx.beginPath(); ctx.arc(p.x, by, s * 0.6, 0, 7); ctx.fill();
        ctx.strokeStyle = '#FF6F00'; ctx.lineWidth = 2; ctx.stroke();
        texte('!', p.x, by + 1, s * 0.85, '#4E342E');
      }
    });

    if (nuit) {
      ctx.fillStyle = 'rgba(10,20,70,0.42)'; ctx.fillRect(0, 0, W, H);
      for (var lx2 = 4; lx2 < finQuartier; lx2 += 9) lampadaire(lx2 + 0.5, 2, nuit);
      lots.forEach(function (l) { var x0 = sx(l.x); if (x0 > W || x0 + l.cr.w * vc < 0) return; G.dessinerCreation(ctx, l.cr, x0, gy - l.cr.h * vc, vc, { t: t, nuit: true, lumieres: true, calc: calc(l.cr) }); });
      vehicules.forEach(function (v) { var x0 = sx(v.vx); if (x0 > W || x0 + v.w * vc < 0) return; G.dessinerCreation(ctx, v, x0, ry - v.h * vc, vc, { t: t, nuit: true, lumieres: true, calc: calc(v), rot: v._rot || 0 }); });
    }
    if (porte) G.dessinerHabitant(ctx, porte, porte._px, porte._py + 3 * s, s * 1.1, t, { porte: true });

    bulles.forEach(function (b) {
      var h = G.trouver(G.etat.habitants, b.hab); if (!h || (h.ou && h.ou.type === 'maison')) return;
      var p = h === porte ? { x: porte._px, y: porte._py + 3 * s } : posHabitant(h);
      bulleTexte(b.txt, p.x, p.y - 3.6 * s);
    });

    if (cam > 1) texte('◀', 22, gy - 8 * vc, vc, 'rgba(255,255,255,0.8)');
    if (cam < mondeW - W / vc - 1) texte('▶', W - 22, gy - 8 * vc, vc, 'rgba(255,255,255,0.8)');
  }
})(window.G);
