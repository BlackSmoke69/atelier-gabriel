/* =========================================================
   LE GARAGE : les voitures de Gabriel font la course
   Garage, station de lavage, parking, piste avec rampes,
   feu tricolore, chronomètre, pilotes.
   ========================================================= */
(function (G) {
  'use strict';
  var R = G.garage = {};
  var cv, ctx, W = 0, H = 0, dpr = 1, vc = 20, gy = 400, cam = 0, vcam = 0;
  var actif = false, t0 = Date.now(), tPrec = Date.now(), tCur = 0;
  var voitures = [], mondeW = 100, PF = 31, DEPART = 35, ARRIVEE = 87, SLOTS = [43, 54, 65, 75];
  var GARAGE_X = 3, GARAGE_W = 7, LAV_X = 11.5, LAV_W = 9, P0 = 22.5, ROUTE = 3.4;
  var geste = null, porte = null, bulles = [], lavage = null, course = null, zoneVide = null, fumees = [];
  var NOMS_RAMPES = ['plus rien', 'une bosse', 'une grande rampe', 'un tremplin'], LARG = [0, 4, 8, 4];
  var CASQUES = ['#E53935', '#1E88E5', '#FDD835', '#43A047', '#8E24AA', '#FB8C00'];
  var FOULE = ['#E53935', '#1E88E5', '#FDD835', '#43A047', '#EC407A', '#FB8C00', '#8E24AA', '#FAFAFA'];
  /* la voiture rivale : elle s'entraîne à chaque victoire de Gabriel */
  var RIVAL = { id: -100, nom: 'La Fusée Grise', monde: 'garage', w: 4, h: 3, traits: [], fils: [],
    pieces: [
      { id: -101, type: 'carrosserie', col: '#B8C4CC', x: 0, y: 0 }, { id: -102, type: 'parebrise', col: '#424242', x: 3, y: 0 },
      { id: -103, type: 'chassis', col: '#424242', x: 0, y: 1 },
      { id: -104, type: 'roueauto', col: '#B8C4CC', x: 0, y: 2 }, { id: -105, type: 'roueauto', col: '#B8C4CC', x: 3, y: 2 }
    ] };

  G.nomVoiture = function () {
    var pris = G.etat.creations.map(function (c) { return c.nom; });
    var libres = G.nomsVoitures.filter(function (n) { return pris.indexOf(n) < 0; });
    return G.hasard(libres.length ? libres : G.nomsVoitures);
  };
  function E() { return G.etat.circuit; }
  function pilotes() { return G.etat.habitants.filter(function (h) { return h.lieu === 'garage'; }); }
  function nouveauPilote(x) {
    var h = G.nouvelHabitant(x);
    h.lieu = 'garage'; h.chapeau = 'pilote'; h.casqueCol = G.hasard(CASQUES);
    h.haut = G.hasard(['#E53935', '#212121', '#1E88E5', '#FAFAFA', '#FB8C00']);
    return h;
  }
  function calc(cr) { if (!cr._calc) cr._calc = G.calculer(cr); return cr._calc; }
  function info(cr) { if (!cr._vt) cr._vt = G.voiture(cr); return cr._vt; }
  function visibles() { return G.etat.creations.filter(function (cr) { return cr.enVille && cr.monde === 'garage'; }); }
  function chrono(t) { return t.toFixed(1).replace('.', ',') + ' s'; }

  R.init = function () {
    cv = document.getElementById('cv-garage'); ctx = cv.getContext('2d');
    G.ecouterGlisser(cv, { debut: debut, bouge: bouge, fin: fin });
    document.getElementById('btn-course').addEventListener('click', lancerCourse);
  };

  function disposer() {
    voitures = visibles();
    var tot = 0; voitures.forEach(function (b) { tot += b.w + 1.5; });
    PF = P0 + Math.max(12, tot);
    var x = P0;
    voitures.forEach(function (b) {
      calc(b); info(b);
      if (b.gx === undefined) b.gx = x;
      x += b.w + 1.5;
      b.gx = G.clamp(b.gx, LAV_X - 0.5, PF - b.w);
    });
    DEPART = PF + 4; SLOTS = [DEPART + 8, DEPART + 19, DEPART + 30, DEPART + 41]; ARRIVEE = DEPART + 53; mondeW = ARRIVEE + 10;
    E().depart = E().depart.filter(function (id) { return G.trouver(voitures, id); });
  }

  R.integrer = function (cr, nouvelle) {
    cr._calc = null; cr._vt = null;
    if (!nouvelle) return;
    E().focus = cr.id;
    E().depart = [cr.id].concat(E().depart.filter(function (id) { return id !== cr.id; })).slice(0, 2);
    if (pilotes().length < 10) {
      var h = nouveauPilote(-1);
      G.etat.habitants.push(h); E().arrivee = h.id;
    }
  };

  R.montrer = function () {
    actif = true; redimensionner(); disposer();
    var e = E(), now = Date.now();
    cam = e.cam || 0;
    if (!e.visite) {
      e.visite = true;
      while (pilotes().length < 2) G.etat.habitants.push(nouveauPilote(5 + pilotes().length * 9));
      setTimeout(function () { G.dire('Bienvenue au garage, Gabriel le Professionnel ! Construis une voiture, puis fais la course !'); }, 500);
    }
    if (e.focus) {
      var b = G.trouver(voitures, e.focus);
      if (b) cam = b.gx + b.w / 2 - (W / vc) / 2;
      e.focus = null;
    }
    if (e.arrivee) {
      var h = G.trouver(G.etat.habitants, e.arrivee);
      if (h) {
        h.x = 8; h._saut = 1; h.ou = null;
        bulles.push({ txt: 'Salut champion !', hab: h.id, fin: now + 3000 });
        setTimeout(function () { G.dire('Un nouveau pilote arrive ! Il s\'appelle ' + h.nom + '.'); }, 900);
      }
      e.arrivee = null;
    }
    pilotes().forEach(function (h) {
      if (h.x === undefined || h.x < 0) h.x = 6;
      if (h.ou && (h.ou.type !== 'voiture' || !G.trouver(voitures, h.ou.id))) h.ou = null;
    });
    G.nouvelleCommande();
    limiterCam(); G.sauver();
    tPrec = Date.now(); requestAnimationFrame(boucle);
  };
  R.cacher = function () {
    actif = false; geste = null; porte = null;
    if (lavage) finLavage();
    course = null; E().cam = cam; G.sauver();
  };
  R.redimensionner = function () { if (actif) redimensionner(); };

  function redimensionner() {
    var r = cv.parentNode.getBoundingClientRect();
    W = r.width; H = r.height; dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    vc = Math.max(12, Math.round(H / 22)); gy = Math.round(H * 0.6);
  }
  function limiterCam() { cam = G.clamp(cam, 0, Math.max(0, mondeW - W / vc)); }
  function sx(wx) { return (wx - cam) * vc; }
  function laneY(i) { return gy + (0.9 + i * 1.1) * vc; }
  function trottoirY() { return gy + ROUTE * vc; }
  function sHab() { return vc * 0.62; }

  /* ---------- la piste et ses rampes ---------- */
  function profil(t, u) {
    if (u < 0) return 0;
    if (t === 1) return u < 4 ? 0.9 * Math.sin(Math.PI * u / 4) : 0;
    if (t === 2) return u < 3 ? 2 * u / 3 : (u < 5 ? 2 : (u < 8 ? 2 * (8 - u) / 3 : 0));
    if (t === 3) return u < 4 ? 2.2 * u / 4 : 0;
    return 0;
  }
  function hRoute(x) {
    var h = 0;
    E().rampes.forEach(function (t, i) { if (t) h = Math.max(h, profil(t, x - SLOTS[i])); });
    return h;
  }

  /* ---------- positions ---------- */
  function partDe(b) {
    if (!course) return null;
    for (var i = 0; i < course.part.length; i++) if (course.part[i].b === b) return course.part[i];
    return null;
  }
  function geo(b) {
    var pa = partDe(b);
    if (pa) {
      var cx = pa.x + b.w / 2, s = (hRoute(cx + 0.3) - hRoute(cx - 0.3)) / 0.6;
      var ang = pa.air ? G.clamp(-pa.vy * 0.035, -0.35, 0.35) : -Math.atan(s * 0.9);
      var bas = laneY(pa.lane) - pa.alt * vc, x0 = sx(pa.x);
      return { x0: x0, bas: bas, cx: x0 + b.w * vc / 2, ang: ang, lane: pa.lane, rot: pa.x / 0.5 };
    }
    var x1 = sx(b.gx);
    return { x0: x1, bas: laneY(0), cx: x1 + b.w * vc / 2, ang: 0, lane: 0, rot: b.gx / 0.5 };
  }
  function aBord(b) { return pilotes().filter(function (h) { return h.ou && h.ou.id === b.id; }); }
  function posHabitant(h) {
    if (h.ou && h.ou.type === 'voiture') {
      var b = G.trouver(voitures, h.ou.id);
      if (b && (!course || partDe(b))) {
        var g = geo(b), l = aBord(b), i = l.indexOf(h), s = sHab();
        return { x: g.cx + (i - (l.length - 1) / 2) * 0.9 * vc, y: g.bas - b.h * vc + 1.9 * s, abord: true, b: b };
      }
    }
    return { x: sx(h.x), y: trottoirY() + 0.95 * vc };
  }
  function habitantA(x, y) {
    var s = sHab(), hs = pilotes();
    for (var i = hs.length - 1; i >= 0; i--) {
      var p = posHabitant(hs[i]);
      if (Math.abs(x - p.x) < 0.9 * s && y > p.y - 3.5 * s && y < p.y + 0.3 * s) return hs[i];
    }
    return null;
  }
  function voitureA(x, y) {
    for (var i = voitures.length - 1; i >= 0; i--) {
      var b = voitures[i], g = geo(b);
      if (x >= g.x0 && x <= g.x0 + b.w * vc && y >= g.bas - b.h * vc - 0.3 * vc && y <= g.bas + 0.3 * vc) return b;
    }
    return null;
  }
  function elementA(x, y) {
    var wx = x / vc + cam;
    if (zoneVide && x > zoneVide.x && x < zoneVide.x + zoneVide.w && y > zoneVide.y && y < zoneVide.y + zoneVide.h) return 'vide';
    if (y < gy + 0.6 * vc && y > gy - 6.5 * vc) {
      if (wx >= GARAGE_X && wx <= GARAGE_X + GARAGE_W) return 'garage';
      if (wx >= 0 && wx <= 2.6 && y > gy - 4 * vc) return 'ville';
    }
    if (!course && y > gy - 2.6 * vc && y < trottoirY()) {
      for (var i = 0; i < SLOTS.length; i++) if (wx >= SLOTS[i] - 0.5 && wx <= SLOTS[i] + 8.5) return 'slot' + i;
    }
    return null;
  }

  /* ---------- gestes ---------- */
  function local(p) { var r = cv.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  function debut(p) {
    if (geste) return false;
    G.son.debloquer();
    var l = local(p), now = Date.now();
    if (course && course.phase === 'fin') { terminerCourse(); return false; }
    var h = course ? null : habitantA(l.x, l.y);
    if (h) { geste = { type: 'hab', h: h, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    var b = course ? null : voitureA(l.x, l.y);
    if (b && !(lavage && lavage.b === b)) { geste = { type: 'voit', b: b, sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false }; return; }
    geste = { type: 'pan', el: elementA(l.x, l.y), sx: p.x, sy: p.y, lx: p.x, t: now, bouge: false };
    vcam = 0;
  }
  function bouge(p) {
    if (!geste) return;
    var now = Date.now(), dx = p.x - geste.lx, dt = Math.max(0.001, (now - geste.t) / 1000);
    if (Math.abs(p.x - geste.sx) > 10 || Math.abs(p.y - geste.sy) > 10) geste.bouge = true;
    geste.lx = p.x; geste.t = now;
    if (!geste.bouge) return;
    if (geste.type === 'hab') { porte = geste.h; var l = local(p); porte._px = l.x; porte._py = l.y; return; }
    if (geste.type === 'voit') { var b = geste.b; b.gx = G.clamp(b.gx + dx / vc, LAV_X - 0.5, PF - b.w); return; }
    if (course && course.phase === 'roule') return;
    cam -= dx / vc; vcam = -dx / vc / dt; limiterCam();
  }
  function fin(p) {
    if (!geste) return;
    var g = geste; geste = null;
    if (Date.now() - g.t > 120) vcam = 0;
    if (g.type === 'hab') {
      if (!g.bouge) { toucherPilote(g.h); return; }
      deposer(g.h, local(p)); porte = null; G.sauver(); return;
    }
    if (g.type === 'voit') {
      if (!g.bouge) toucherVoiture(g.b);
      else {
        var c = g.b.gx + g.b.w / 2;
        if (c > LAV_X && c < LAV_X + LAV_W && !lavage) lancerLavage(g.b); else G.son.pose();
      }
      G.sauver(); return;
    }
    if (g.bouge) return;
    var el = g.el;
    if (el === 'garage' || el === 'vide') { G.son.pop(); G.app.aller('mecano'); }
    else if (el === 'ville') { G.son.pop(); G.app.aller('ville'); }
    else if (el && el.indexOf('slot') === 0) {
      var i = +el.charAt(4), r = E().rampes;
      r[i] = (r[i] + 1) % 4;
      G.son.pop(); G.dire(r[i] ? NOMS_RAMPES[r[i]] + ' !' : 'Plus de rampe ici');
      G.sauver();
    }
  }
  function deposer(h, l) {
    var b = voitureA(l.x, l.y + sHab() * 1.5);
    if (b) {
      if (aBord(b).length >= Math.max(1, Math.floor(b.w / 2))) { G.son.refus(); G.dire('Il n\'y a plus de place dans ' + b.nom + ' !'); }
      else { h.ou = { type: 'voiture', id: b.id }; G.son.klaxon(); G.dire(h.nom + ' monte dans ' + b.nom + ' !'); return; }
    }
    h.ou = null;
    h.x = G.clamp(l.x / vc + cam, 1, PF); h._saut = 0.6; G.son.pose();
  }
  function toucherPilote(h) {
    h._saut = 1; G.son.saut();
    var cm = G.commandeActive();
    if (cm && cm.hab === h) {
      bulles.push({ txt: 'Je voudrais ' + cm.def.texte + ' !', hab: h.id, fin: Date.now() + 4500 });
      G.dire('Gabriel, je voudrais ' + cm.def.texte.toLowerCase() + ' !');
      return;
    }
    var txt = h.ou ? 'En piste !' : (Math.random() < 0.3 ? 'Je m\'appelle ' + h.nom + ' !' : G.hasard(G.phrasesPilotes));
    bulles.push({ txt: txt, hab: h.id, fin: Date.now() + 2500 });
    G.dire(txt);
  }
  function toucherVoiture(b) {
    b._wig = 1;
    if (!info(b).ok) { G.son.refus(); G.dire(b.nom + ' n\'a pas deux roues en bas. Répare-la au garage !'); return; }
    var d = E().depart, i = d.indexOf(b.id);
    G.son.klaxon();
    if (i >= 0) { d.splice(i, 1); G.dire(b.nom + ' reste au parking.'); }
    else {
      d.unshift(b.id); if (d.length > 2) d.pop();
      G.dire(b.nom + ' est prête pour la course ! Appuie sur le drapeau.');
    }
    G.sauver();
  }

  /* ---------- station de lavage ---------- */
  function lancerLavage(b) {
    b.gx = G.clamp(LAV_X + LAV_W / 2 - b.w / 2, LAV_X - 0.5, PF - b.w);
    lavage = { b: b, t0: Date.now(), boue0: b.boue || 0 };
    G.son.lavage();
    G.dire(lavage.boue0 > 0.3 ? 'Au lavage ! Frotte, frotte !' : 'Elle est déjà propre, on la fait briller !');
  }
  function finLavage() {
    var lv = lavage; lavage = null;
    lv.b.boue = 0; lv.b._brille = 2.5;
    G.son.ding(); G.dire('Toute propre ! Elle brille !');
    if (lv.boue0 > 0.3) setTimeout(function () { G.diplome('lavage'); }, 900);
    G.sauver();
  }

  /* ---------- la course ---------- */
  function lancerCourse() {
    G.son.debloquer();
    if (course) return;
    if (lavage) { G.dire('Attends la fin du lavage !'); return; }
    var mes = E().depart.map(function (id) { return G.trouver(voitures, id); }).filter(function (b) { return b && info(b).ok; });
    if (!mes.length) { var ok = voitures.filter(function (b) { return info(b).ok; }); if (ok.length) mes = [ok[ok.length - 1]]; }
    if (!mes.length) { G.son.refus(); G.dire('Construis d\'abord une voiture au garage !'); return; }
    var part = [];
    mes.slice(0, 2).forEach(function (b, i) { part.push(participant(b, 2 - i, 2.2 + info(b).v * 1.6, false)); });
    var nv = Math.min(6, E().niveau || 0);
    part.push(participant(RIVAL, 0, 2.2 + (1.8 + nv * 0.55) * 1.6, true));
    course = { phase: 'compte', t0: Date.now(), part: part, ordre: [], chrono: 0, dit: -1 };
    cam = DEPART - (W / vc) * 0.4; limiterCam(); vcam = 0;
    G.dire('Prêts pour la course ?');
  }
  function participant(b, lane, v, rival) { return { b: b, lane: lane, x: DEPART - b.w, alt: 0, vy: 0, air: false, saut: false, hp: 0, v: v, fini: 0, rival: rival }; }
  function majCourse(dt) {
    var now = Date.now(), k = (now - course.t0) / 1000;
    if (course.phase === 'compte') {
      var n = Math.floor(k - 0.8);
      if (n >= 0 && n !== course.dit) {
        course.dit = n;
        if (n < 3) { G.son.bip(false); G.dire(String(3 - n)); }
        else { G.son.bip(true); G.son.course(); G.dire('Partez !'); course.phase = 'roule'; course.tr = now; }
      }
      return;
    }
    if (course.phase === 'roule') {
      course.chrono += dt;
      var tete = null;
      course.part.forEach(function (pa) {
        var b = pa.b;
        if (pa.fini) { if (pa.x < ARRIVEE + 2) pa.x += pa.v * 0.4 * dt; return; }
        if (pa.air) {
          pa.x += pa.v * dt; pa.alt += pa.vy * dt; pa.vy -= 22 * dt;
          var hg = hRoute(pa.x + b.w / 2);
          if (pa.alt <= hg) {
            pa.air = false; pa.alt = hg; pa.hp = hg; pa._wig = 1; G.son.atterrir();
            fumees.push({ wx: pa.x + b.w / 2, lane: pa.lane, t0: now });
            if (pa.saut && !pa.rival) setTimeout(function () { G.diplome('tremplin'); }, 700);
            pa.saut = false;
          }
        } else {
          var cx = pa.x + b.w / 2, s = (hRoute(cx + 0.3) - hRoute(cx - 0.3)) / 0.6;
          var f = s > 0.05 ? 1 - 0.3 * Math.min(s, 1.5) : (s < -0.05 ? 1 + 0.2 * Math.min(-s, 1) : 1);
          pa.x += pa.v * f * dt;
          var h2 = hRoute(pa.x + b.w / 2);
          if (pa.hp - h2 > 0.5) { pa.air = true; pa.alt = pa.hp; pa.vy = 2 + pa.v * 0.45; pa.saut = true; if (!pa.rival) G.son.saut(); }
          else { pa.alt = h2; pa.hp = h2; }
        }
        if (pa._wig > 0) pa._wig = Math.max(0, pa._wig - dt * 3);
        if (pa.x + b.w >= ARRIVEE) { pa.fini = Math.max(0.1, course.chrono); course.ordre.push(pa); if (course.ordre.length === 1) G.son.klaxon(); }
        if (!tete || pa.x > tete.x) tete = pa;
      });
      if (tete) cam += (tete.x + tete.b.w / 2 - (W / vc) * 0.45 - cam) * Math.min(1, dt * 4);
      limiterCam();
      if (course.ordre.length === course.part.length || course.chrono > 30) finirCourse();
      return;
    }
    if (course.phase === 'fin' && now - course.tf > 8000) terminerCourse();
  }
  function finirCourse() {
    course.phase = 'fin'; course.tf = Date.now();
    course.part.forEach(function (pa) { if (course.ordre.indexOf(pa) < 0) course.ordre.push(pa); });
    var premier = course.ordre[0], mes = course.part.filter(function (pa) { return !pa.rival; });
    var meilleur = null;
    mes.forEach(function (pa) { if (pa.fini && (!meilleur || pa.fini < meilleur.fini)) meilleur = pa; });
    course.record = false;
    if (meilleur && (!E().record || meilleur.fini < E().record.t)) { E().record = { t: Math.round(meilleur.fini * 10) / 10, nom: meilleur.b.nom }; course.record = true; }
    var bosses = E().rampes.filter(function (t) { return t === 1; }).length;
    mes.forEach(function (pa) { pa.b.boue = Math.min(1, (pa.b.boue || 0) + 0.35 + bosses * 0.12); });
    if (premier && !premier.rival) {
      G.son.tada(); E().niveau = Math.min(6, (E().niveau || 0) + 1);
      G.dire('Bravo ! ' + premier.b.nom + ' gagne la course !' + (course.record ? ' Nouveau record !' : ''));
      setTimeout(function () { G.diplome('course'); }, 1800);
    } else {
      G.son.corne();
      G.dire('La Fusée Grise gagne ! Ajoute un moteur, un turbo ou un aileron pour aller plus vite !');
    }
    G.sauver();
  }
  function terminerCourse() {
    course = null; cam = Math.max(0, P0 - 6); vcam = 0; limiterCam(); G.sauver();
    if (voitures.some(function (b) { return (b.boue || 0) > 0.3; })) setTimeout(function () { G.dire('Les voitures sont pleines de boue ! Glisse-les dans la station de lavage.'); }, 600);
  }

  /* ---------- animation ---------- */
  function animer(dt) {
    var now = Date.now();
    if (!geste && Math.abs(vcam) > 0.05) { cam += vcam * dt; vcam *= Math.pow(0.04, dt); limiterCam(); }
    if (course) majCourse(dt);
    if (lavage) {
      var k = (now - lavage.t0) / 1000;
      lavage.b.boue = lavage.boue0 * Math.max(0, 1 - k / 3);
      if (k > 3.2) finLavage();
    }
    voitures.forEach(function (b) {
      if (b._wig > 0) b._wig = Math.max(0, b._wig - dt * 2);
      if (b._brille > 0) b._brille -= dt;
    });
    pilotes().forEach(function (h) {
      if (h._saut > 0) h._saut = Math.max(0, h._saut - dt * 2);
      if (h === porte || h.ou) return;
      if (h._pause > 0) { h._pause -= dt; return; }
      h.x += h.dir * dt * 0.9;
      if (h.x < 1) { h.x = 1; h.dir = 1; }
      if (h.x > PF) { h.x = PF; h.dir = -1; }
      if (Math.random() < dt * 0.2) h.dir = -h.dir;
      if (Math.random() < dt * 0.15) h._pause = 1 + Math.random() * 2;
    });
    fumees = fumees.filter(function (f) { return now - f.t0 < 700; });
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
    ctx.strokeStyle = '#E53935'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - vc * 0.3, by + vc * 1.15); ctx.lineTo(x, by + vc * 1.6); ctx.lineTo(x + vc * 0.3, by + vc * 1.15); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    texte(txt, bx + tw / 2, by + vc * 0.6, vc * 0.7, '#B71C1C');
  }
  function damier(x, y, w, h, n) {
    var cw = w / 2, ch = h / n;
    for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#212121' : '#FAFAFA'; ctx.fillRect(x + j * cw, y + i * ch, cw + 0.5, ch + 0.5); }
  }
  function ciel(t) {
    ctx.fillStyle = '#81D4FA'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFEE58'; ctx.beginPath(); ctx.arc(W - 90, 70, 36, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    for (var n = 0; n < 4; n++) {
      var nx = ((n * 360 + t * 10 - cam * vc * 0.2) % (W + 300) + W + 300) % (W + 300) - 150, ny = 45 + (n % 3) * 40;
      ctx.beginPath(); ctx.ellipse(nx, ny, 60, 18, 0, 0, 7); ctx.ellipse(nx + 30, ny - 12, 34, 18, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#A5D6A7'; ctx.beginPath(); ctx.moveTo(0, gy);
    for (var hx = 0; hx <= W + 20; hx += 20) ctx.lineTo(hx, gy - vc * 2.2 - (Math.sin((hx + cam * vc * 0.3) * 0.008) * 0.5 + 0.5) * 3 * vc);
    ctx.lineTo(W + 20, gy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#81C784'; ctx.fillRect(0, gy - vc * 0.6, W, vc * 0.6);
  }
  function tribune(t) {
    var x0 = sx(DEPART + 2), x1 = sx(ARRIVEE - 2), base = gy - 0.1 * vc;
    if (x1 < 0 || x0 > W) return;
    var hop = course && course.phase !== 'compte';
    for (var r = 0; r < 3; r++) {
      var y = base - (r + 1) * 0.9 * vc;
      ctx.fillStyle = r % 2 ? '#90A4AE' : '#B0BEC5'; ctx.fillRect(Math.max(-10, x0), y, Math.min(W + 10, x1) - Math.max(-10, x0), 0.9 * vc);
      var a = Math.max(DEPART + 2.4, cam - 1), b = Math.min(ARRIVEE - 2.4, cam + W / vc + 1);
      for (var wx = Math.ceil(a / 0.7) * 0.7; wx < b; wx += 0.7) {
        var i = Math.round(wx / 0.7) + r * 7, saut = hop ? Math.abs(Math.sin(t * 8 + i)) * vc * 0.25 : 0;
        var px = sx(wx), py = y - vc * 0.05 - saut;
        ctx.fillStyle = FOULE[i % FOULE.length]; ctx.fillRect(px - vc * 0.17, py - vc * 0.25, vc * 0.34, vc * 0.3);
        ctx.fillStyle = G.peaux[i % G.peaux.length]; ctx.beginPath(); ctx.arc(px, py - vc * 0.38, vc * 0.15, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = '#E53935'; ctx.fillRect(Math.max(-10, x0), base - 3.0 * vc, Math.min(W + 10, x1) - Math.max(-10, x0), 0.25 * vc);
    for (var k = DEPART + 6; k < ARRIVEE - 4; k += 12) {
      var fx = sx(k); if (fx < -100 || fx > W + 100) continue;
      ctx.fillStyle = '#FDD835'; G.rr(ctx, fx - 1.6 * vc, base - 4.3 * vc, 3.2 * vc, 1.1 * vc, 0.2 * vc); ctx.fill();
      texte('🏁 GO GABRIEL !', fx, base - 3.75 * vc, vc * 0.42, '#B71C1C');
    }
  }
  function batimentGarage() {
    var x = sx(GARAGE_X), w = GARAGE_W * vc, h = 5.2 * vc, base = gy + 0.2 * vc;
    if (x > W || x + w < 0) return;
    ctx.fillStyle = '#FAFAFA'; ctx.fillRect(x, base - h, w, h);
    ctx.strokeStyle = '#CFD8DC'; ctx.lineWidth = 2; ctx.strokeRect(x, base - h, w, h);
    ctx.fillStyle = '#E53935'; ctx.fillRect(x - 0.3 * vc, base - h - 0.6 * vc, w + 0.6 * vc, 0.9 * vc);
    ctx.fillStyle = '#C62828'; G.rr(ctx, x + 0.8 * vc, base - h - 1.9 * vc, w - 1.6 * vc, 1.4 * vc, 0.3 * vc); ctx.fill();
    texte('GARAGE', x + w / 2, base - h - 1.2 * vc, vc * 0.75, '#FFFFFF');
    ctx.fillStyle = '#37474F'; ctx.fillRect(x + 1 * vc, base - 3.6 * vc, w - 2 * vc, 3.6 * vc);
    ctx.strokeStyle = '#546E7A'; ctx.lineWidth = 2; ctx.beginPath();
    for (var k = 0; k < 4; k++) { var y = base - 3.6 * vc + k * 0.35 * vc; ctx.moveTo(x + 1 * vc, y); ctx.lineTo(x + w - 1 * vc, y); }
    ctx.stroke();
    texte('🔧', x + w / 2, base - 1.5 * vc, vc * 1.4, '#FFFFFF');
    ctx.fillStyle = '#FDD835';
    for (var s = 0; s < 6; s++) { ctx.save(); ctx.translate(x + 1 * vc + s * (w - 2 * vc) / 5, base - 3.6 * vc); ctx.fillRect(-0.12 * vc, -0.12 * vc, 0.24 * vc, 0.24 * vc); ctx.restore(); }
    var px = sx(0.9), qy = gy + 0.1 * vc;
    if (px > -3 * vc) {
      ctx.fillStyle = '#795548'; ctx.fillRect(px - vc * 0.1, qy - 3 * vc, vc * 0.2, 3 * vc);
      ctx.fillStyle = '#FFCC80'; G.rr(ctx, px - 0.7 * vc, qy - 3.7 * vc, 2.4 * vc, 1.6 * vc, vc * 0.3); ctx.fill();
      ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 3; ctx.stroke();
      texte('⬅', px + 0.5 * vc, qy - 3.3 * vc, vc * 0.6, '#4E342E');
      texte('VILLE', px + 0.5 * vc, qy - 2.55 * vc, vc * 0.55, '#E65100');
    }
  }
  function lavageFond() {
    var x = sx(LAV_X), w = LAV_W * vc, base = gy + 0.2 * vc, h = 4.6 * vc;
    if (x > W || x + w < 0) return;
    ctx.fillStyle = '#B3E5FC'; ctx.fillRect(x, base - h, w, h);
    ctx.strokeStyle = '#81D4FA'; ctx.lineWidth = 1; ctx.beginPath();
    for (var i = 1; i < 6; i++) { ctx.moveTo(x, base - i * 0.75 * vc); ctx.lineTo(x + w, base - i * 0.75 * vc); }
    for (var j = 1; j < LAV_W * 1.3; j++) { ctx.moveTo(x + j * 0.75 * vc, base - h); ctx.lineTo(x + j * 0.75 * vc, base); }
    ctx.stroke();
    ctx.fillStyle = '#0288D1'; G.rr(ctx, x - 0.2 * vc, base - h - 1.2 * vc, w + 0.4 * vc, 1.3 * vc, 0.3 * vc); ctx.fill();
    texte('💧 LAVAGE 💧', x + w / 2, base - h - 0.55 * vc, vc * 0.62, '#FFFFFF');
  }
  function lavageDevant(t) {
    var x = sx(LAV_X), w = LAV_W * vc, base = laneY(0) + 0.15 * vc, top = gy - 4.4 * vc;
    if (x > W + 50 || x + w < -50) return;
    if (lavage) {
      var k = (Date.now() - lavage.t0) / 1000, b = lavage.b, g = geo(b);
      var bx = g.x0 + (0.5 + 0.5 * Math.sin(k * 2.2)) * b.w * vc;
      [bx - 0.4 * vc, bx + 0.4 * vc].forEach(function (cx, n) {
        ctx.fillStyle = '#1E88E5'; G.rr(ctx, cx - 0.32 * vc, g.bas - b.h * vc - 0.4 * vc, 0.64 * vc, b.h * vc + 0.4 * vc, 0.3 * vc); ctx.fill();
        ctx.save(); G.rr(ctx, cx - 0.32 * vc, g.bas - b.h * vc - 0.4 * vc, 0.64 * vc, b.h * vc + 0.4 * vc, 0.3 * vc); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (var y = g.bas - b.h * vc - vc; y < g.bas + vc; y += 0.5 * vc) ctx.fillRect(cx - 0.4 * vc, y + ((k * 3 * vc * (n ? 1 : -1)) % (0.5 * vc)), 0.8 * vc, 0.14 * vc);
        ctx.restore();
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.fillStyle = 'rgba(225,245,254,0.6)'; ctx.lineWidth = 2;
      for (var i = 0; i < 14; i++) {
        var u = (k * 0.6 + i * 0.071) % 1, px = g.x0 + ((i * 0.37) % 1) * b.w * vc, py = g.bas - u * (b.h + 1.5) * vc;
        ctx.beginPath(); ctx.arc(px + Math.sin(k * 4 + i) * 5, py, vc * (0.12 + 0.08 * (i % 3)), 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#4FC3F7';
      for (var d = 0; d < 10; d++) { var v = (k * 1.8 + d * 0.1) % 1; ctx.fillRect(x + (0.4 + d * 0.45) * vc, top + 0.6 * vc + v * 2.5 * vc, 2, vc * 0.3); }
    }
    ctx.fillStyle = '#0288D1';
    ctx.fillRect(x - 0.2 * vc, top, 0.45 * vc, base - top); ctx.fillRect(x + w - 0.25 * vc, top, 0.45 * vc, base - top);
    ctx.fillRect(x - 0.2 * vc, top, w + 0.4 * vc, 0.5 * vc);
    ctx.fillStyle = '#4FC3F7'; for (var n2 = 0; n2 < 5; n2++) { ctx.beginPath(); ctx.arc(x + (0.5 + n2) * vc, top + 0.55 * vc, 0.12 * vc, 0, 7); ctx.fill(); }
  }
  function route() {
    var y = gy, h = ROUTE * vc, xd = sx(DEPART - 1.5);
    ctx.fillStyle = '#90A4AE'; ctx.fillRect(0, y, Math.max(0, Math.min(W, xd)), h);
    ctx.fillStyle = '#546E7A'; if (xd < W) ctx.fillRect(Math.max(0, xd), y, W - Math.max(0, xd), h);
    var px = sx(P0 - 0.6);
    if (px > -60 && px < W + 60) {
      ctx.fillStyle = '#1E88E5'; G.rr(ctx, px - 0.5 * vc, gy - 2.6 * vc, vc, vc, 0.2 * vc); ctx.fill();
      texte('P', px, gy - 2.1 * vc, vc * 0.8, '#FFFFFF');
      ctx.fillStyle = '#78909C'; ctx.fillRect(px - 0.06 * vc, gy - 1.6 * vc, 0.12 * vc, 1.6 * vc);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([vc * 0.8, vc * 0.7]);
    ctx.beginPath();
    [1.45, 2.55].forEach(function (k) { ctx.moveTo(Math.max(0, xd), y + k * vc); ctx.lineTo(W, y + k * vc); });
    if (xd < W) ctx.stroke();
    ctx.setLineDash([]);
    for (var wx = Math.floor(Math.max(DEPART - 1.5, cam) / 1.2) * 1.2; wx < cam + W / vc + 1; wx += 1.2) {
      ctx.fillStyle = Math.round(wx / 1.2) % 2 ? '#E53935' : '#FAFAFA'; ctx.fillRect(sx(wx), y - 0.18 * vc, 1.2 * vc + 0.5, 0.25 * vc);
    }
    ctx.fillStyle = '#BDBDBD'; ctx.fillRect(0, trottoirY(), W, H - trottoirY());
    ctx.fillStyle = '#9E9E9E'; ctx.fillRect(0, trottoirY(), W, 0.2 * vc);
    ctx.fillStyle = '#81C784'; ctx.fillRect(0, trottoirY() + 2.1 * vc, W, H);
    [DEPART, ARRIVEE].forEach(function (lx, n) {
      var x = sx(lx); if (x < -4 * vc || x > W + 4 * vc) return;
      damier(x - 0.3 * vc, y, 0.6 * vc, h, 8);
      ctx.fillStyle = '#455A64'; ctx.fillRect(x - 2.2 * vc, y - 5.2 * vc, 0.25 * vc, 5.2 * vc + 0.2 * vc);
      ctx.fillStyle = n ? '#E53935' : '#43A047'; G.rr(ctx, x - 2.4 * vc, y - 6.3 * vc, 4.8 * vc, 1.2 * vc, 0.25 * vc); ctx.fill();
      texte(n ? 'ARRIVÉE' : 'DÉPART', x, y - 5.7 * vc, vc * 0.6, '#FFFFFF');
      ctx.fillStyle = '#455A64'; ctx.fillRect(x + 1.95 * vc, y - 5.2 * vc, 0.25 * vc, 5.2 * vc + 0.2 * vc);
    });
  }
  function rampes(lane) {
    var base = laneY(lane) + 0.05 * vc, sombre = (2 - lane) * 0.08;
    E().rampes.forEach(function (t, i) {
      if (!t) return;
      var x0 = SLOTS[i], w = LARG[t];
      if (sx(x0 + w) < 0 || sx(x0) > W) return;
      ctx.beginPath(); ctx.moveTo(sx(x0), base);
      for (var u = 0; u < w; u += 0.25) ctx.lineTo(sx(x0 + u), base - profil(t, u) * vc);
      if (t === 3) ctx.lineTo(sx(x0 + w), base - 2.2 * vc);
      ctx.lineTo(sx(x0 + w), base); ctx.closePath();
      var col = t === 1 ? '#8D6E63' : (t === 2 ? '#FB8C00' : '#E53935');
      ctx.fillStyle = G.teinte(col, -sombre); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = G.teinte(col, -0.35); ctx.stroke();
      if (t === 3) {
        ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.18 * vc;
        for (var c2 = 0.6; c2 < 4; c2 += 0.9) { ctx.beginPath(); ctx.moveTo(sx(x0 + c2), base - 0.1 * vc); ctx.lineTo(sx(x0 + c2 + 0.35), base - 1.2 * vc); ctx.lineTo(sx(x0 + c2), base - 2.3 * vc); ctx.stroke(); }
        ctx.restore();
      }
      if (t === 2) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(sx(x0 + 3), base - 2 * vc, 2 * vc, 0.15 * vc); }
    });
  }
  function reperesRampes(t) {
    if (course) return;
    SLOTS.forEach(function (x0, i) {
      var cx = sx(x0 + 2); if (cx < -40 || cx > W + 40) return;
      var y = gy - 1.4 * vc + Math.sin(t * 3 + i) * 3, vide = !E().rampes[i];
      ctx.fillStyle = vide ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(cx, y, vc * 0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#FB8C00'; ctx.lineWidth = 2; ctx.stroke();
      texte(vide ? '+' : '↻', cx, y + 1, vc * 0.6, '#E65100');
      if (vide) {
        ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
        ctx.strokeRect(sx(x0), laneY(0) - 1.3 * vc, 4 * vc, laneY(2) - laneY(0) + 1.3 * vc); ctx.setLineDash([]);
      }
    });
  }
  function dessinerVoiture(b, t) {
    var g = geo(b), pa = partDe(b);
    if (g.x0 > W + 80 || g.x0 + b.w * vc < -80) return;
    var wig = (pa ? pa._wig : b._wig) || 0, ox = g.x0, oy = g.bas - b.h * vc;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath();
    ctx.ellipse(g.cx, (pa ? laneY(pa.lane) - hRoute(pa.x + b.w / 2) * vc : g.bas) + 0.05 * vc, b.w * vc * 0.5, 0.18 * vc, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(g.cx, g.bas); ctx.rotate(g.ang + Math.sin(wig * 18) * 0.05 * wig); ctx.translate(-g.cx, -g.bas);
    G.dessinerCreation(ctx, b, ox, oy, vc, { t: t, calc: calc(b), rotLibre: g.rot });
    G.dessinerBoue(ctx, b, ox, oy, vc);
    ctx.restore();
    if (b._brille > 0) {
      ctx.fillStyle = '#FFFFFF';
      for (var i = 0; i < 5; i++) {
        var k = (t * 1.5 + i * 0.2) % 1, r = vc * 0.3 * Math.sin(k * Math.PI);
        var px = ox + ((i * 0.41 + 0.1) % 1) * b.w * vc, py = oy + ((i * 0.63) % 1) * b.h * vc;
        ctx.beginPath(); ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.25, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.25, py); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - r, py); ctx.lineTo(px, py + r * 0.25); ctx.lineTo(px + r, py); ctx.lineTo(px, py - r * 0.25); ctx.closePath(); ctx.fill();
      }
    }
    if (!course && E().depart.indexOf(b.id) >= 0) {
      var fx = g.cx, fy = oy - 0.9 * vc + Math.sin(t * 4 + b.id) * 2;
      ctx.fillStyle = '#455A64'; ctx.fillRect(fx - 0.04 * vc, fy - 0.2 * vc, 0.08 * vc, 0.9 * vc);
      damier(fx, fy - 0.2 * vc, 0.7 * vc, 0.5 * vc, 3);
    }
    if (pa && pa.rival) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; G.rr(ctx, g.cx - 2 * vc, oy - 1.1 * vc, 4 * vc, 0.75 * vc, 0.3 * vc); ctx.fill();
      texte('FUSÉE GRISE', g.cx, oy - 0.72 * vc, vc * 0.42, '#455A64');
    }
  }
  function dessinerPiloteDans(b, t) {
    var s = sHab();
    aBord(b).forEach(function (h) {
      if (h === porte) return;
      var p = posHabitant(h); if (!p.abord) return;
      G.dessinerHabitant(ctx, h, p.x, p.y, s, t, { content: true });
    });
  }
  function feu(k) {
    var w = 2.2 * vc, h = 5.6 * vc, x = W / 2 - w / 2, y = 10;
    ctx.fillStyle = '#263238'; G.rr(ctx, x, y, w, h, 0.4 * vc); ctx.fill();
    var n = Math.floor(k - 0.8), cols = ['#E53935', '#FB8C00', '#43A047'];
    for (var i = 0; i < 3; i++) {
      var on = (i === 0 && n >= 0 && n < 2) || (i === 1 && n === 2) || (i === 2 && n >= 3);
      ctx.beginPath(); ctx.arc(W / 2, y + (1 + i * 1.8) * vc, 0.75 * vc, 0, 7);
      ctx.fillStyle = on ? cols[i] : G.teinte(cols[i], -0.65); ctx.fill();
    }
    if (n >= 0 && n < 3) texte(String(3 - n), W / 2 + 2.6 * vc, y + 2.5 * vc, vc * 2.2, '#FFFFFF');
  }
  function tableau() {
    var lignes = course.ordre.length, w = Math.min(W - 40, 15 * vc), h = (2.6 + lignes * 1.3 + (E().record ? 1.2 : 0)) * vc, x = W / 2 - w / 2, y = H * 0.12;
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; G.rr(ctx, x, y, w, h, 0.6 * vc); ctx.fill();
    ctx.strokeStyle = '#FDD835'; ctx.lineWidth = 5; ctx.stroke();
    texte(course.record ? '🏆 NOUVEAU RECORD !' : '🏁 RÉSULTATS', W / 2, y + 1.1 * vc, vc * 0.85, '#B71C1C');
    var med = ['🥇', '🥈', '🥉'];
    course.ordre.forEach(function (pa, i) {
      var ly = y + (2.5 + i * 1.3) * vc;
      ctx.font = G.police(vc * 0.7); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = pa.rival ? '#78909C' : '#1565C0';
      ctx.fillText(med[i] + ' ' + pa.b.nom, x + 0.8 * vc, ly);
      ctx.textAlign = 'right'; ctx.fillText(pa.fini ? '⏱ ' + chrono(pa.fini) : '…', x + w - 0.8 * vc, ly);
    });
    if (E().record) texte('Record : ' + E().record.nom + ' ⏱ ' + chrono(E().record.t), W / 2, y + h - 0.8 * vc, vc * 0.55, '#6D4C41');
  }
  function dessiner(t) {
    var cm = G.commandeActive(), now = Date.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ciel(t); tribune(t); batimentGarage(); lavageFond(); route();

    zoneVide = null;
    if (!voitures.length) {
      var zx = sx(P0 + 1), zw = 6 * vc;
      if (zx < W && zx + zw > 0) {
        zoneVide = { x: zx, y: laneY(0) - 3.5 * vc, w: zw, h: 3.8 * vc };
        ctx.setLineDash([8, 6]); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
        ctx.strokeRect(zx, laneY(0) - 2.5 * vc, zw, 2.5 * vc); ctx.setLineDash([]);
        texte('+', zx + zw / 2, laneY(0) - 1.25 * vc, vc * 1.8, '#FFFFFF');
        texte('CONSTRUIS UNE VOITURE !', zx + zw / 2, laneY(0) - 3.1 * vc, vc * 0.5, '#FFFFFF');
      }
    }

    for (var lane = 0; lane < 3; lane++) {
      rampes(lane);
      var dansLane = [];
      if (course) course.part.forEach(function (pa) { if (pa.lane === lane) dansLane.push(pa.b); });
      if (lane === 0) voitures.forEach(function (b) { if (!partDe(b)) dansLane.push(b); });
      dansLane.forEach(function (b) { dessinerPiloteDans(b, t); dessinerVoiture(b, t); });
      fumees.forEach(function (f) {
        if (f.lane !== lane) return;
        var u = (now - f.t0) / 700, x = sx(f.wx), y = laneY(lane) - hRoute(f.wx) * vc;
        ctx.fillStyle = 'rgba(161,136,127,' + (0.7 * (1 - u)) + ')';
        for (var k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + (k - 2) * vc * 0.5 * (0.5 + u), y - u * vc * 0.6, vc * (0.2 + u * 0.3), 0, 7); ctx.fill(); }
      });
      if (lane === 0) lavageDevant(t);
    }
    reperesRampes(t);

    var s = sHab();
    pilotes().forEach(function (h) {
      if (h === porte) return;
      var p = posHabitant(h); if (p.abord || p.x < -50 || p.x > W + 50) return;
      G.dessinerHabitant(ctx, h, p.x, p.y, s, t, { marche: !h._pause });
      if (cm && cm.hab === h) {
        var by = p.y - 4.5 * s + Math.sin(t * 4) * 4;
        ctx.fillStyle = '#FFC107'; ctx.beginPath(); ctx.arc(p.x, by, s * 0.6, 0, 7); ctx.fill();
        ctx.strokeStyle = '#FF6F00'; ctx.lineWidth = 2; ctx.stroke();
        texte('!', p.x, by + 1, s * 0.85, '#4E342E');
      }
    });
    if (porte) G.dessinerHabitant(ctx, porte, porte._px, porte._py + 3 * s, s * 1.1, t, { porte: true });

    bulles.forEach(function (b) {
      var h = G.trouver(G.etat.habitants, b.hab); if (!h) return;
      var p = h === porte ? { x: porte._px, y: porte._py + 3 * s } : posHabitant(h);
      bulleTexte(b.txt, p.x, p.y - 3.8 * s);
    });

    if (course) {
      var k = (now - course.t0) / 1000;
      if (course.phase === 'compte' || (course.phase === 'roule' && now - course.tr < 1200)) feu(k);
      if (course.phase === 'roule') {
        ctx.fillStyle = 'rgba(38,50,56,0.85)'; G.rr(ctx, 14, 12, 5.6 * vc, 1.6 * vc, 0.4 * vc); ctx.fill();
        texte('⏱ ' + chrono(course.chrono), 14 + 2.8 * vc, 12 + 0.82 * vc, vc * 0.85, '#FFFFFF');
      }
      if (course.phase === 'fin') tableau();
    } else {
      if (cam > 1) texte('◀', 22, H * 0.3, vc, 'rgba(255,255,255,0.8)');
      if (cam < mondeW - W / vc - 1) texte('▶', W - 22, H * 0.3, vc, 'rgba(255,255,255,0.8)');
      if (E().record) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; G.rr(ctx, 14, 12, 7.5 * vc, 1.3 * vc, 0.4 * vc); ctx.fill();
        texte('🏆 ' + chrono(E().record.t) + ' ' + E().record.nom, 14 + 3.75 * vc, 12 + 0.67 * vc, vc * 0.5, '#6D4C41');
      }
    }
  }
})(window.G);
