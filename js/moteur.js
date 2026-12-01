/* =========================================================
   MOTEUR : outils, sauvegarde, sons, voix, dessins, électricité
   Compatible Safari 12 (iPad Air 1) : pas de ?. ni ??
   ========================================================= */
(function (G) {
  'use strict';

  /* ---------- outils ---------- */
  G.rr = function (ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  G.teinte = function (hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  };
  G.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  G.hasard = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  G.trouver = function (liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; };
  G.pos = function (e) { var t = e.changedTouches ? e.changedTouches[0] : e; return { x: t.clientX, y: t.clientY }; };
  G.police = function (px) { return 'bold ' + Math.round(px) + 'px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; };

  /* Glisser au doigt (tactile + souris), sans Pointer Events (absents d'iOS 12) */
  G.ecouterGlisser = function (el, h) {
    function deb(e) {
      var tactile = e.type === 'touchstart';
      if (tactile) { e.preventDefault(); if (e.touches.length > 1) return; }
      else if (e.button !== 0) return;
      if (h.debut(G.pos(e), e) === false) return;
      var evM = tactile ? 'touchmove' : 'mousemove', evF = tactile ? 'touchend' : 'mouseup';
      function mv(ev) { ev.preventDefault(); if (h.bouge) h.bouge(G.pos(ev), ev); }
      function fn(ev) {
        document.removeEventListener(evM, mv);
        document.removeEventListener(evF, fn);
        if (tactile) document.removeEventListener('touchcancel', fn);
        if (h.fin) h.fin(G.pos(ev), ev);
      }
      document.addEventListener(evM, mv, { passive: false });
      document.addEventListener(evF, fn);
      if (tactile) document.addEventListener('touchcancel', fn);
    }
    el.addEventListener('touchstart', deb, { passive: false });
    el.addEventListener('mousedown', deb);
  };

  /* ---------- sauvegarde ---------- */
  G.CLE = 'atelier-gabriel-v1';
  G.etatDefaut = function () {
    return {
      version: 1, id: 1, creations: [],
      atelier: { pieces: [], fils: [], traits: [], source: null },
      naval: { pieces: [], fils: [], traits: [], source: null },
      port: { cam: 0, phare: false, phareCol: '#E53935', focus: null, arrivee: null, visite: false },
      garage: { pieces: [], fils: [], traits: [], source: null },
      circuit: { cam: 0, rampes: [1, 0, 3, 0], record: null, niveau: 0, depart: [], visite: false, focus: null, arrivee: null },
      robotique: { pieces: [], fils: [], traits: [], source: null },
      labo: { mission: 0, etoiles: {}, robot: null, visite: false },
      spatial: { pieces: [], fils: [], traits: [], source: null },
      espace: { planete: 0, visites: {}, fusee: null, etoiles: 0, visite: false },
      pate: { morceaux: [], sculptures: [], source: null, modele: null, modeles: {}, visite: false },
      habitants: [], diplomes: {}, etoiles: 0, commande: null, derniereCommande: null,
      stats: { peint: 0, commandes: 0 },
      reglages: { voix: true, son: true, voixNom: null, vitesse: 0.9 },
      ville: { nuit: false, cam: 0, focus: null, arrivee: null }
    };
  };
  G.remplaceur = function (k, v) { return (k.charAt(0) === '_') ? undefined : v; };
  G.charger = function () {
    var e = null;
    try { var s = localStorage.getItem(G.CLE); if (s) e = JSON.parse(s); } catch (err) { e = null; }
    G.etat = G.completer(e);
  };
  G.completer = function (e) {
    var d = G.etatDefaut();
    if (!e || typeof e !== 'object') e = d;
    for (var k in d) if (e[k] === undefined) e[k] = d[k];
    for (var r in d.reglages) if (e.reglages[r] === undefined) e.reglages[r] = d.reglages[r];
    for (var s in d.stats) if (e.stats[s] === undefined) e.stats[s] = d.stats[s];
    G.etat = e;
    if (!e.habitants.length) { e.habitants.push(G.nouvelHabitant(18)); e.habitants.push(G.nouvelHabitant(24)); }
    return e;
  };
  G.sauver = function () {
    try { localStorage.setItem(G.CLE, JSON.stringify(G.etat, G.remplaceur)); } catch (err) { /* stockage plein ou bloqué */ }
  };
  G.nouvelId = function () { return G.etat.id++; };

  /* ---------- sons (synthétisés, aucun fichier) ---------- */
  var S = G.son = { ctx: null };
  S.debloquer = function () {
    try {
      if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      S.ctx = new AC();
      var b = S.ctx.createBuffer(1, 1, 22050), src = S.ctx.createBufferSource();
      src.buffer = b; src.connect(S.ctx.destination); src.start(0);
    } catch (e) { S.ctx = null; }
  };
  /* Sons doux : attaque progressive (pas de clic), sons ronds (sinus, triangle),
     filtre passe-bas sur les sons graves, volume général modéré. */
  S.sortie = function () {
    if (!S.master) {
      S.master = S.ctx.createGain(); S.master.gain.value = 0.55;
      var f = S.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5000;
      S.master.connect(f); f.connect(S.ctx.destination);
    }
    return S.master;
  };
  /* o : { type, vol, f2 (glissé), delai, att (attaque), filtre (Hz) } */
  S.note = function (f, d, o) {
    if (!S.ctx || !G.etat || !G.etat.reglages.son) return;
    o = o || {};
    try {
      var c = S.ctx, t = c.currentTime + (o.delai || 0), att = o.att || 0.012, vol = o.vol || 0.15;
      var osc = c.createOscillator(), g = c.createGain(), dest = S.sortie();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + d * 0.8);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + att);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g);
      if (o.filtre) { var fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.filtre; g.connect(fl); fl.connect(dest); }
      else g.connect(dest);
      osc.start(t); osc.stop(t + d + 0.05);
    } catch (e) { }
  };
  /* note « marimba » : fondamentale + harmonique douce, très agréable */
  S.marimba = function (f, delai, vol) {
    S.note(f, 0.5, { vol: vol || 0.16, delai: delai });
    S.note(f * 4, 0.12, { vol: (vol || 0.16) * 0.18, delai: delai });
  };
  S.bruit = function (d, vol, freq) {
    if (!S.ctx || !G.etat || !G.etat.reglages.son) return;
    try {
      var c = S.ctx, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), data = b.getChannelData(0);
      for (var i = 0; i < n; i++) { var k = i / n; data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k); }
      var src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = freq || 1200;
      src.buffer = b; g.gain.value = vol || 0.1;
      src.connect(f); f.connect(g); g.connect(S.sortie()); src.start(0);
    } catch (e) { }
  };
  S.pop = function () { S.marimba(784, 0, 0.14); };
  S.pose = function () { S.note(330, 0.12, { type: 'triangle', vol: 0.14, f2: 220, filtre: 900 }); };
  S.clic = function () { S.note(1568, 0.06, { vol: 0.05 }); };
  S.ding = function () { S.marimba(1047, 0, 0.13); S.marimba(1568, 0.12, 0.11); S.note(2093, 1.2, { vol: 0.04, delai: 0.12, att: 0.05 }); };
  S.vroum = function () { S.note(70, 0.8, { type: 'sawtooth', vol: 0.1, f2: 120, filtre: 380, att: 0.08 }); };
  S.sirene = function () { S.note(660, 0.3, { type: 'triangle', vol: 0.06, att: 0.04 }); S.note(880, 0.3, { type: 'triangle', vol: 0.06, att: 0.04, delai: 0.32 }); };
  S.tada = function () {
    [523, 659, 784].forEach(function (f, i) { S.marimba(f, i * 0.11, 0.13); });
    [523, 659, 784, 1047].forEach(function (f) { S.note(f, 1.3, { type: 'triangle', vol: 0.045, delai: 0.36, att: 0.03 }); });
  };
  S.gomme = function () { S.bruit(0.22, 0.12, 900); };
  S.klaxon = function () { S.note(392, 0.18, { type: 'triangle', vol: 0.1, filtre: 1500 }); S.note(392, 0.22, { type: 'triangle', vol: 0.1, filtre: 1500, delai: 0.22 }); };
  S.saut = function () { S.note(392, 0.2, { vol: 0.1, f2: 784, att: 0.02 }); };
  S.peinture = function () { S.note(880, 0.14, { vol: 0.08, f2: 660 }); S.bruit(0.1, 0.04, 2500); };
  S.corne = function () { S.note(110, 0.9, { type: 'sawtooth', vol: 0.09, filtre: 500, att: 0.06 }); S.note(165, 0.9, { type: 'triangle', vol: 0.06, filtre: 700, att: 0.06 }); };
  S.plouf = function () { S.note(600, 0.25, { vol: 0.1, f2: 150 }); S.bruit(0.3, 0.1, 1500); };
  S.vague = function () { S.bruit(1.4, 0.09, 500); };
  S.vent = function () { S.bruit(1.8, 0.12, 700); S.note(300, 1.6, { vol: 0.02, f2: 500, att: 0.4 }); };
  S.glouglou = function () { for (var i = 0; i < 6; i++) S.note(260 + Math.random() * 200, 0.12, { vol: 0.09, f2: 700, delai: i * 0.13 }); };
  S.mouette = function () { S.note(1400, 0.25, { type: 'triangle', vol: 0.05, f2: 900 }); S.note(1500, 0.3, { type: 'triangle', vol: 0.05, f2: 950, delai: 0.3 }); };
  S.course = function () { S.note(90, 1.1, { type: 'sawtooth', vol: 0.09, f2: 260, filtre: 700, att: 0.05 }); S.note(180, 1.0, { type: 'square', vol: 0.03, f2: 420, filtre: 900, att: 0.1 }); };
  S.bip = function (aigu) { S.note(aigu ? 1320 : 660, aigu ? 0.5 : 0.22, { type: 'square', vol: 0.06, filtre: 2500 }); };
  S.lavage = function () { S.bruit(2.2, 0.08, 2200); for (var i = 0; i < 8; i++) S.note(900 + Math.random() * 900, 0.08, { vol: 0.04, f2: 1800, delai: 0.2 + i * 0.25 }); };
  S.atterrir = function () { S.note(140, 0.25, { type: 'triangle', vol: 0.14, f2: 70, filtre: 600 }); S.bruit(0.15, 0.08, 600); };
  S.robot = function () { [880, 1175, 988, 1319].forEach(function (f, i) { S.note(f, 0.09, { type: 'square', vol: 0.045, filtre: 2600, delai: i * 0.09 }); }); };
  S.bonk = function () { S.note(180, 0.3, { type: 'triangle', vol: 0.16, f2: 90, filtre: 700 }); S.bruit(0.12, 0.1, 900); };
  S.refus = function () { S.note(294, 0.22, { type: 'triangle', vol: 0.08, f2: 247, filtre: 1200 }); };

  /* ---------- voix (synthèse vocale intégrée à Safari) ---------- */
  G.dire = function (txt) {
    try {
      if (!G.etat.reglages.voix || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = 'fr-FR';
      var v = G.voixFr(); if (v) u.voice = v;
      u.rate = G.etat.reglages.vitesse || 0.9; u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { }
  };
  /* Voix françaises, les plus naturelles d'abord (voix « améliorées » d'iOS, voix neuronales…) */
  G.listeVoixFr = function () {
    var vs = [];
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e) { }
    var fr = vs.filter(function (v) { return /^fr/i.test(v.lang); });
    function note(v) {
      var n = v.name, s = 0;
      if (/premium|enhanced|améliorée|amelioree|natural|neural|online/i.test(n)) s += 10;
      if (/google/i.test(n)) s += 6;
      if (/audrey|amélie|amelie|thomas|aurélie|aurelie|marie|denise|vivienne/i.test(n)) s += 3;
      if (/fr.FR/i.test(v.lang)) s += 2;
      if (/compact/i.test(n)) s -= 4;
      return s;
    }
    return fr.sort(function (a, b) { return note(b) - note(a); });
  };
  G.voixFr = function () {
    if (G._voix) return G._voix;
    var liste = G.listeVoixFr(), nom = G.etat && G.etat.reglages.voixNom;
    G._voix = (nom && liste.filter(function (v) { return v.name === nom; })[0]) || liste[0] || null;
    return G._voix;
  };
  G.motDit = function (mot) { return mot.toLowerCase(); };

  /* ---------- dessins des pièces ---------- */
  var D = G.dessins = {};
  function trait(ctx, col, c) { ctx.lineWidth = Math.max(1, c * 0.05); ctx.strokeStyle = G.teinte(col, -0.35); ctx.stroke(); }

  D.brique = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.04, top = c * 0.16, n = Math.max(1, Math.round(w / c));
    ctx.fillStyle = col;
    for (var i = 0; i < n; i++) { G.rr(ctx, x + i * (w / n) + (w / n) * 0.25, y + m, (w / n) * 0.5, top + c * 0.04, c * 0.06); ctx.fill(); trait(ctx, col, c); }
    G.rr(ctx, x + m, y + top, w - 2 * m, h - top - m, c * 0.1); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; G.rr(ctx, x + m * 3, y + top + m * 2, w - 6 * m, c * 0.12, c * 0.05); ctx.fill();
    if (h > c * 1.5) {
      ctx.strokeStyle = G.teinte(col, -0.15); ctx.lineWidth = Math.max(1, c * 0.03); ctx.beginPath();
      for (var k = 1; k < Math.round(h / c); k++) { ctx.moveTo(x + c * 0.15, y + k * c); ctx.lineTo(x + w - c * 0.15, y + k * c); }
      ctx.stroke();
    }
  };
  D.planche = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.04;
    G.rr(ctx, x + m, y + c * 0.2, w - 2 * m, h - c * 0.2 - m, c * 0.08); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.strokeStyle = G.teinte(col, -0.22); ctx.lineWidth = Math.max(1, c * 0.03); ctx.beginPath();
    ctx.moveTo(x + c * 0.3, y + c * 0.45); ctx.lineTo(x + w * 0.6, y + c * 0.45);
    ctx.moveTo(x + w * 0.4, y + c * 0.72); ctx.lineTo(x + w - c * 0.3, y + c * 0.72); ctx.stroke();
  };
  D.poutre = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.08, hz = w >= h;
    G.rr(ctx, x + m, y + m, w - 2 * m, h - 2 * m, c * 0.25); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    if (hz) ctx.fillRect(x + c * 0.3, y + c * 0.18, w - c * 0.6, c * 0.07); else ctx.fillRect(x + c * 0.18, y + c * 0.3, c * 0.07, h - c * 0.6);
    ctx.fillStyle = G.teinte(col, -0.6);
    var n = Math.round((hz ? w : h) / c);
    for (var i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(hz ? x + i * c + c / 2 : x + w / 2, hz ? y + h / 2 : y + i * c + c / 2, c * 0.13, 0, 7); ctx.fill(); }
  };
  D.toit = function (ctx, x, y, w, h, col, st) {
    var c = st.c;
    ctx.beginPath(); ctx.moveTo(x - c * 0.08, y + h); ctx.lineTo(x + w / 2, y + c * 0.04); ctx.lineTo(x + w + c * 0.08, y + h); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.strokeStyle = G.teinte(col, -0.2); ctx.lineWidth = Math.max(1, c * 0.03); ctx.beginPath();
    for (var k = 1; k < 3; k++) { var f = k / 3, yy = y + c * 0.04 + (h - c * 0.04) * f, half = (w / 2) * f; ctx.moveTo(x + w / 2 - half + c * 0.1, yy); ctx.lineTo(x + w / 2 + half - c * 0.1, yy); }
    ctx.stroke();
  };
  D.fenetre = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.08, g = c * 0.12;
    G.rr(ctx, x + m, y + m, w - 2 * m, h - 2 * m, c * 0.08); ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#B0BEC5' : col, c);
    ctx.fillStyle = st.eclaire ? '#FFE082' : '#90CAF9';
    ctx.fillRect(x + m + g, y + m + g, w - 2 * (m + g), h - 2 * (m + g));
    ctx.fillStyle = col === '#FAFAFA' ? '#ECEFF1' : col;
    ctx.fillRect(x + w / 2 - c * 0.04, y + m + g, c * 0.08, h - 2 * (m + g));
    ctx.fillRect(x + m + g, y + h / 2 - c * 0.04, w - 2 * (m + g), c * 0.08);
    if (!st.eclaire) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + m + g + c * 0.05, y + m + g + c * 0.05, c * 0.08, c * 0.2); }
  };
  D.porte = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.1, r = w / 2 - m;
    ctx.beginPath(); ctx.moveTo(x + m, y + h); ctx.lineTo(x + m, y + m + r); ctx.arc(x + w / 2, y + m + r, r, Math.PI, 0); ctx.lineTo(x + w - m, y + h); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.arc(x + w / 2, y + m + r, r * 0.45, 0, 7); ctx.fillStyle = st.eclaire ? '#FFE082' : '#90CAF9'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.62, c * 0.08, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
  };
  D.roue = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 - c * 0.04;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#37474F'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.58, 0, 7); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.rot || 0);
    ctx.strokeStyle = G.teinte(col, -0.45); ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.lineCap = 'round'; ctx.beginPath();
    for (var i = 0; i < 3; i++) { var a = i * Math.PI * 2 / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); }
    ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.13, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill();
  };
  D.helice = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h * 0.45;
    ctx.fillStyle = '#78909C'; ctx.fillRect(cx - c * 0.06, cy, c * 0.12, h * 0.55);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((st.rot || 0) * 2);
    ctx.fillStyle = col;
    for (var i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -c * 0.22, c * 0.11, c * 0.22, 0, 0, 7); ctx.fill(); trait(ctx, col, c); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.09, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill();
  };
  D.drapeau = function (ctx, x, y, w, h, col, st) {
    var c = st.c, px = x + c * 0.22, wave = Math.sin((st.t || 0) * 4) * c * 0.07;
    ctx.fillStyle = '#795548'; ctx.fillRect(px - c * 0.04, y + c * 0.05, c * 0.08, h - c * 0.05);
    ctx.beginPath(); ctx.arc(px, y + c * 0.06, c * 0.07, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(px, y + c * 0.12);
    ctx.quadraticCurveTo(px + c * 0.35, y + c * 0.05 + wave, px + c * 0.72, y + c * 0.25 + wave * 0.5);
    ctx.quadraticCurveTo(px + c * 0.35, y + c * 0.42 - wave, px, y + c * 0.5); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
  };
  D.pile = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.06, bw = w - c * 0.24 - m;
    G.rr(ctx, x + m, y + c * 0.16, bw, h - c * 0.32, c * 0.12); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = G.teinte(col, -0.35); G.rr(ctx, x + m, y + c * 0.16, bw * 0.3, h - c * 0.32, c * 0.12); ctx.fill();
    ctx.fillStyle = '#B0BEC5'; G.rr(ctx, x + m + bw - c * 0.02, y + h / 2 - c * 0.13, c * 0.2, c * 0.26, c * 0.05); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = G.police(c * 0.38); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('–', x + m + bw * 0.15, y + h / 2); ctx.fillText('+', x + m + bw * 0.86, y + h / 2);
    ctx.fillStyle = '#FFEB3B'; ctx.beginPath(); var bx = x + m + bw * 0.55, by = y + h / 2;
    ctx.moveTo(bx + c * 0.05, by - c * 0.25); ctx.lineTo(bx - c * 0.12, by + c * 0.04); ctx.lineTo(bx, by + c * 0.04); ctx.lineTo(bx - c * 0.05, by + c * 0.25); ctx.lineTo(bx + c * 0.12, by - c * 0.04); ctx.lineTo(bx, by - c * 0.04); ctx.closePath(); ctx.fill();
  };
  D.ampoule = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h * 0.42, r = c * 0.3;
    if (st.on && !st.sansHalo) {
      var g = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, c * 1.2);
      g.addColorStop(0, 'rgba(255,235,59,0.75)'); g.addColorStop(1, 'rgba(255,235,59,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, c * 1.2, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = st.on ? '#FFF176' : '#ECEFF1'; ctx.fill();
    ctx.lineWidth = Math.max(1, c * 0.04); ctx.strokeStyle = st.on ? '#FBC02D' : '#B0BEC5'; ctx.stroke();
    ctx.strokeStyle = st.on ? '#FF6F00' : '#90A4AE'; ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy + r * 0.2); ctx.lineTo(cx - r * 0.2, cy - r * 0.2); ctx.lineTo(cx, cy + r * 0.1); ctx.lineTo(cx + r * 0.2, cy - r * 0.2); ctx.lineTo(cx + r * 0.45, cy + r * 0.2); ctx.stroke();
    ctx.fillStyle = col; G.rr(ctx, cx - r * 0.55, cy + r * 0.85, r * 1.1, c * 0.28, c * 0.05); ctx.fill(); trait(ctx, col, c);
  };
  D.moteur = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.08, vib = st.on ? Math.sin((st.t || 0) * 70) * c * 0.025 : 0;
    G.rr(ctx, x + m + vib, y + c * 0.18, w - 2 * m, h - c * 0.26, c * 0.14); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.strokeStyle = G.teinte(col, -0.3); ctx.lineWidth = Math.max(1, c * 0.04); ctx.beginPath();
    for (var i = 0; i < 3; i++) { ctx.moveTo(x + c * 0.2 + vib, y + c * 0.32 + i * c * 0.17); ctx.lineTo(x + c * 0.32 + vib, y + c * 0.32 + i * c * 0.17); }
    ctx.stroke();
    var cx = x + w * 0.6 + vib, cy = y + h * 0.56;
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.22, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill(); trait(ctx, '#B0BEC5', c);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((st.rot || 0) * 3);
    ctx.fillStyle = st.on ? '#E53935' : '#78909C'; ctx.fillRect(-c * 0.03, -c * 0.2, c * 0.06, c * 0.4); ctx.restore();
  };
  D.bouton = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.08;
    G.rr(ctx, x + m, y + c * 0.5, w - 2 * m, h - c * 0.56, c * 0.1); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.arc(x + w / 2, y + c * 0.45, c * 0.27, 0, 7);
    ctx.fillStyle = st.inter ? '#43A047' : '#E53935'; ctx.fill(); trait(ctx, st.inter ? '#43A047' : '#E53935', c);
    ctx.fillStyle = '#fff'; ctx.font = G.police(c * 0.18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.inter ? 'ON' : 'OFF', x + w / 2, y + c * 0.46);
  };
  D.sirene = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, by = y + h * 0.78, flash = st.on && Math.floor((st.t || 0) * 6) % 2 === 0;
    if (st.on) {
      ctx.strokeStyle = flash ? '#FFEB3B' : G.teinte(col, 0.4); ctx.lineWidth = Math.max(1.5, c * 0.06); ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(cx - c * 0.45, by - c * 0.45); ctx.lineTo(cx - c * 0.55, by - c * 0.6);
      ctx.moveTo(cx + c * 0.45, by - c * 0.45); ctx.lineTo(cx + c * 0.55, by - c * 0.6);
      ctx.moveTo(cx, by - c * 0.62); ctx.lineTo(cx, by - c * 0.78); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, by, c * 0.36, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = flash ? G.teinte(col, 0.55) : col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(cx - c * 0.12, by - c * 0.16, c * 0.07, 0, 7); ctx.fill();
    ctx.fillStyle = '#546E7A'; G.rr(ctx, x + c * 0.12, by, w - c * 0.24, h - (by - y) - c * 0.04, c * 0.05); ctx.fill();
  };

  /* ---------- pièces du port ---------- */
  D.coque = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.04, haut = y + c * 0.12, bas = y + h - m;
    ctx.beginPath(); ctx.moveTo(x + m, haut + c * 0.08); ctx.lineTo(x + w - m, y + m);
    ctx.quadraticCurveTo(x + w - c * 0.35, bas - c * 0.1, x + w - c * 0.9, bas);
    ctx.lineTo(x + c * 0.45, bas); ctx.quadraticCurveTo(x + c * 0.1, bas - c * 0.15, x + m, haut + c * 0.08); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#B0BEC5' : col, c);
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x, haut + c * 0.14, w, c * 0.12);
    ctx.fillStyle = G.teinte(col, -0.35); ctx.fillRect(x, y + h - h * 0.3, w, h * 0.3);
    ctx.restore();
  };
  D.bouee = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2, r = c * 0.42, e = c * 0.16;
    for (var i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(cx, cy, r, i * Math.PI / 2, (i + 1) * Math.PI / 2); ctx.arc(cx, cy, r - e, (i + 1) * Math.PI / 2, i * Math.PI / 2, true); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#FAFAFA' : col; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); trait(ctx, '#90A4AE', c);
    ctx.beginPath(); ctx.arc(cx, cy, r - e, 0, 7); trait(ctx, '#90A4AE', c);
  };
  D.mat = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, ond = Math.sin((st.t || 0) * 5) * c * 0.06;
    G.rr(ctx, cx - c * 0.09, y + c * 0.15, c * 0.18, h - c * 0.15, c * 0.06); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.moveTo(cx, y + c * 0.12); ctx.lineTo(cx + c * 0.45, y + c * 0.2 + ond); ctx.lineTo(cx, y + c * 0.3); ctx.closePath();
    ctx.fillStyle = '#E53935'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, y + c * 0.12, c * 0.08, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
  };
  D.voile = function (ctx, x, y, w, h, col, st) {
    var c = st.c, gx = x + c * 0.12, hy = y + c * 0.08, by = y + h - c * 0.12, dx = x + w - c * 0.06;
    ctx.beginPath(); ctx.moveTo(gx, hy); ctx.quadraticCurveTo(gx + (dx - gx) * 0.75, y + h * 0.35, dx, by); ctx.lineTo(gx, by); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#B0BEC5' : col, c);
    ctx.save(); ctx.clip(); ctx.fillStyle = G.teinte(col === '#FAFAFA' ? '#B0BEC5' : col, -0.15);
    ctx.globalAlpha = 0.45; ctx.fillRect(x, y + h * 0.55, w, h * 0.12); ctx.restore();
  };
  D.cabine = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.06, bord = col === '#FAFAFA' ? '#B0BEC5' : col;
    G.rr(ctx, x + c * 0.15, y + c * 0.35, w - c * 0.3, h - c * 0.35 - m, c * 0.1); ctx.fillStyle = col; ctx.fill(); trait(ctx, bord, c);
    G.rr(ctx, x + m, y + c * 0.12, w - 2 * m, c * 0.3, c * 0.12); ctx.fillStyle = G.teinte(bord, -0.25); ctx.fill();
    var n = Math.max(1, Math.round(w / c) - 1);
    for (var i = 0; i < n; i++) {
      var hx = x + (i + 1) * w / (n + 1), hy = y + h * 0.6;
      ctx.beginPath(); ctx.arc(hx, hy, c * 0.24, 0, 7); ctx.fillStyle = '#FFB300'; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, hy, c * 0.16, 0, 7); ctx.fillStyle = st.eclaire ? '#FFE082' : '#90CAF9'; ctx.fill();
    }
  };
  D.hublot = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2;
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.4, 0, 7); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.27, 0, 7); ctx.fillStyle = st.eclaire ? '#FFE082' : '#90CAF9'; ctx.fill();
    ctx.fillStyle = G.teinte(col, -0.4);
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.78; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * c * 0.335, cy + Math.sin(a) * c * 0.335, c * 0.04, 0, 7); ctx.fill(); }
    if (!st.eclaire) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(cx - c * 0.09, cy - c * 0.09, c * 0.06, 0, 7); ctx.fill(); }
  };
  D.cheminee = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0;
    if (st.tourne) {
      for (var i = 0; i < 4; i++) {
        var k = (t * 0.7 + i / 4) % 1;
        ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = '#B0BEC5';
        ctx.beginPath(); ctx.arc(x + w / 2 + k * c * 0.5 + Math.sin(k * 6) * c * 0.1, y + c * 0.2 - k * c * 1.3, c * (0.15 + k * 0.25), 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.beginPath(); ctx.moveTo(x + c * 0.18, y + c * 0.15); ctx.lineTo(x + w - c * 0.18, y + c * 0.15); ctx.lineTo(x + w - c * 0.26, y + h); ctx.lineTo(x + c * 0.26, y + h); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = '#37474F'; ctx.fillRect(x + c * 0.18, y + c * 0.15, w - c * 0.36, c * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x + c * 0.22, y + h * 0.5, w - c * 0.44, c * 0.14);
  };
  D.helmarine = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w * 0.62, cy = y + h / 2, a = (st.rot || 0) * 3, l = c * 0.38;
    ctx.fillStyle = '#78909C'; ctx.fillRect(x, cy - c * 0.06, cx - x, c * 0.12);
    [Math.cos(a), Math.cos(a + 2.1), Math.cos(a + 4.2)].forEach(function (k) {
      ctx.beginPath(); ctx.ellipse(cx, cy - l * k / 2, c * 0.11, Math.abs(l * k / 2) + 0.5, 0, 0, 7);
      ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    });
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.1, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill();
  };
  D.ancre = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2;
    ctx.strokeStyle = col; ctx.lineWidth = c * 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, y + c * 0.18, c * 0.1, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y + c * 0.28); ctx.lineTo(cx, y + c * 0.85);
    ctx.moveTo(cx - c * 0.22, y + c * 0.4); ctx.lineTo(cx + c * 0.22, y + c * 0.4);
    ctx.moveTo(cx - c * 0.34, y + c * 0.58); ctx.quadraticCurveTo(cx - c * 0.3, y + c * 0.88, cx, y + c * 0.86); ctx.quadraticCurveTo(cx + c * 0.3, y + c * 0.88, cx + c * 0.34, y + c * 0.58);
    ctx.stroke();
    ctx.fillStyle = col;
    [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(cx + s * c * 0.42, y + c * 0.6); ctx.lineTo(cx + s * c * 0.28, y + c * 0.52); ctx.lineTo(cx + s * c * 0.32, y + c * 0.68); ctx.closePath(); ctx.fill(); });
  };
  D.barre = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2, r = c * 0.28;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.tourne ? (st.t || 0) * 1.2 : 0);
    ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = c * 0.07; ctx.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * c * 0.44, Math.sin(a) * c * 0.44); }
    ctx.stroke();
    ctx.lineWidth = c * 0.09; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, c * 0.08, 0, 7); ctx.fillStyle = '#FFD54F'; ctx.fill();
    ctx.restore();
  };
  D.jet = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, bx = x + w * 0.35, by = y + h * 0.7;
    if (st.on) {
      ctx.strokeStyle = 'rgba(79,195,247,0.85)'; ctx.lineWidth = c * 0.12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + c * 0.35, by - c * 0.35); ctx.quadraticCurveTo(bx + c * 1.4, by - c * 2.1, bx + c * 2.4, by - c * 0.6); ctx.stroke();
      ctx.fillStyle = '#B3E5FC';
      for (var i = 0; i < 5; i++) {
        var k = (t * 1.5 + i / 5) % 1, u = 1 - k;
        var px = u * u * (bx + c * 0.35) + 2 * u * k * (bx + c * 1.4) + k * k * (bx + c * 2.4);
        var py = u * u * (by - c * 0.35) + 2 * u * k * (by - c * 2.1) + k * k * (by - c * 0.6);
        ctx.beginPath(); ctx.arc(px, py, c * 0.08, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = '#546E7A'; G.rr(ctx, x + c * 0.12, by, w - c * 0.3, h - (by - y) - c * 0.04, c * 0.05); ctx.fill();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-0.8);
    G.rr(ctx, -c * 0.12, -c * 0.12, c * 0.6, c * 0.24, c * 0.08); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = '#FFD54F'; ctx.fillRect(c * 0.42, -c * 0.1, c * 0.1, c * 0.2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(bx, by, c * 0.14, 0, 7); ctx.fillStyle = G.teinte(col, -0.3); ctx.fill();
  };

  /* ---------- pièces du garage (les voitures roulent vers la droite) ---------- */
  D.chassis = function (ctx, x, y, w, h, col, st) {
    var c = st.c;
    G.rr(ctx, x + c * 0.04, y + c * 0.4, w - c * 0.08, h - c * 0.5, c * 0.12); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = G.teinte(col, 0.35); ctx.fillRect(x + c * 0.2, y + c * 0.5, w - c * 0.4, c * 0.08);
    ctx.fillStyle = '#90A4AE';
    G.rr(ctx, x, y + c * 0.55, c * 0.18, c * 0.3, c * 0.06); ctx.fill();
    G.rr(ctx, x + w - c * 0.18, y + c * 0.55, c * 0.18, c * 0.3, c * 0.06); ctx.fill();
    ctx.fillStyle = G.teinte(col, -0.5);
    for (var i = 0; i < Math.round(w / c); i++) { ctx.beginPath(); ctx.arc(x + (i + 0.5) * c, y + c * 0.72, c * 0.06, 0, 7); ctx.fill(); }
  };
  D.carrosserie = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.04;
    ctx.beginPath(); ctx.moveTo(x + m, y + h - m); ctx.lineTo(x + m, y + c * 0.35);
    ctx.quadraticCurveTo(x + m, y + m, x + c * 0.4, y + m); ctx.lineTo(x + w - c * 0.4, y + m);
    ctx.quadraticCurveTo(x + w - m, y + m, x + w - m, y + c * 0.35); ctx.lineTo(x + w - m, y + h - m); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#B0BEC5' : col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; G.rr(ctx, x + c * 0.25, y + c * 0.14, w - c * 0.5, c * 0.1, c * 0.05); ctx.fill();
    ctx.strokeStyle = G.teinte(col, -0.3); ctx.lineWidth = Math.max(1, c * 0.04); ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + c * 0.3); ctx.lineTo(x + w * 0.5, y + h - c * 0.1); ctx.stroke();
    ctx.fillStyle = G.teinte(col, -0.4); G.rr(ctx, x + w * 0.5 + c * 0.12, y + c * 0.45, c * 0.25, c * 0.08, c * 0.04); ctx.fill();
  };
  D.capot = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.04;
    ctx.beginPath(); ctx.moveTo(x + m, y + h - m); ctx.lineTo(x + m, y + c * 0.25);
    ctx.quadraticCurveTo(x + w * 0.5, y + c * 0.3, x + w - c * 0.15, y + c * 0.55);
    ctx.quadraticCurveTo(x + w - m, y + c * 0.62, x + w - m, y + h - m); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#B0BEC5' : col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + c * 0.2, y + c * 0.38); ctx.quadraticCurveTo(x + w * 0.5, y + c * 0.42, x + w - c * 0.4, y + c * 0.62); ctx.lineTo(x + w - c * 0.45, y + c * 0.7); ctx.quadraticCurveTo(x + w * 0.5, y + c * 0.52, x + c * 0.2, y + c * 0.48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#90A4AE'; G.rr(ctx, x + w - c * 0.22, y + h - c * 0.28, c * 0.22, c * 0.2, c * 0.05); ctx.fill();
  };
  D.parebrise = function (ctx, x, y, w, h, col, st) {
    var c = st.c;
    ctx.beginPath(); ctx.moveTo(x + c * 0.08, y + h); ctx.lineTo(x + c * 0.08, y + c * 0.1); ctx.lineTo(x + c * 0.3, y + c * 0.1); ctx.lineTo(x + w - c * 0.04, y + h); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + c * 0.18, y + h - c * 0.04); ctx.lineTo(x + c * 0.18, y + c * 0.2); ctx.lineTo(x + c * 0.27, y + c * 0.2); ctx.lineTo(x + w - c * 0.2, y + h - c * 0.04); ctx.closePath();
    ctx.fillStyle = st.eclaire ? '#FFE082' : '#B3E5FC'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, c * 0.05); ctx.beginPath(); ctx.moveTo(x + c * 0.3, y + c * 0.4); ctx.lineTo(x + c * 0.48, y + c * 0.75); ctx.stroke();
  };
  D.volant = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w * 0.45, cy = y + c * 0.42;
    ctx.strokeStyle = '#78909C'; ctx.lineWidth = c * 0.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x + w * 0.75, y + h - c * 0.08); ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.tourne ? Math.sin((st.t || 0) * 3) * 0.6 : 0);
    ctx.strokeStyle = col; ctx.lineWidth = c * 0.1; ctx.beginPath(); ctx.ellipse(0, 0, c * 0.14, c * 0.32, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = c * 0.06; ctx.beginPath(); ctx.moveTo(0, -c * 0.3); ctx.lineTo(0, c * 0.3); ctx.stroke();
    ctx.restore();
  };
  D.aileron = function (ctx, x, y, w, h, col, st) {
    var c = st.c;
    ctx.fillStyle = '#546E7A'; ctx.fillRect(x + w * 0.3, y + c * 0.35, c * 0.12, h - c * 0.35); ctx.fillRect(x + w * 0.65, y + c * 0.35, c * 0.12, h - c * 0.35);
    ctx.beginPath(); ctx.moveTo(x + c * 0.04, y + c * 0.12); ctx.lineTo(x + w - c * 0.1, y + c * 0.22); ctx.lineTo(x + w - c * 0.04, y + c * 0.42); ctx.lineTo(x + c * 0.04, y + c * 0.42); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = G.teinte(col, -0.3); ctx.fillRect(x + c * 0.04, y + c * 0.05, c * 0.14, c * 0.45);
  };
  D.roueauto = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 - c * 0.02;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#212121'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, 7); ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.rot || 0);
    ctx.fillStyle = G.teinte(col, -0.45);
    for (var i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, -r * 0.33, r * 0.08, r * 0.2, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.14, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = Math.max(1, c * 0.04); ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 3.6, 4.6); ctx.stroke();
  };
  D.pneu = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 - c * 0.03;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.rot || 0);
    ctx.fillStyle = '#212121';
    for (var i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillRect(-r * 0.14, -r, r * 0.28, r * 0.25); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, 7); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = G.teinte(col, -0.4);
    for (var k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.arc(0, -r * 0.28, r * 0.07, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.12, 0, 7); ctx.fillStyle = '#ECEFF1'; ctx.fill();
  };
  D.phareauto = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w * 0.55, cy = y + h * 0.5;
    if (st.on && !st.sansHalo) {
      var g = ctx.createLinearGradient(cx, cy, cx + c * 3, cy);
      g.addColorStop(0, 'rgba(255,241,118,0.7)'); g.addColorStop(1, 'rgba(255,241,118,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, cy - c * 0.2); ctx.lineTo(cx + c * 3, cy - c * 0.9); ctx.lineTo(cx + c * 3, cy + c * 0.9); ctx.lineTo(cx, cy + c * 0.2); ctx.closePath(); ctx.fill();
    }
    G.rr(ctx, x + c * 0.1, y + c * 0.2, w * 0.55, h - c * 0.4, c * 0.08); ctx.fillStyle = '#78909C'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.3, -Math.PI / 2, Math.PI / 2); ctx.closePath();
    ctx.fillStyle = st.on ? '#FFF176' : col; ctx.fill(); trait(ctx, st.on ? '#FBC02D' : '#B0BEC5', c);
    if (!st.on) { ctx.fillStyle = 'rgba(144,202,249,0.7)'; ctx.beginPath(); ctx.arc(cx + c * 0.08, cy - c * 0.08, c * 0.07, 0, 7); ctx.fill(); }
  };
  D.turbo = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cy = y + h / 2, t = st.t || 0;
    if (st.on) {
      for (var i = 0; i < 3; i++) {
        var k = (t * 4 + i / 3) % 1, fl = c * (0.35 + 0.25 * Math.sin(t * 30 + i));
        ctx.fillStyle = i === 0 ? '#FF6F00' : (i === 1 ? '#FFB300' : '#FFF176');
        ctx.beginPath(); ctx.moveTo(x + c * 0.15, cy - c * 0.18 + i * c * 0.06); ctx.lineTo(x + c * 0.15 - fl - k * c * 0.2, cy); ctx.lineTo(x + c * 0.15, cy + c * 0.18 - i * c * 0.06); ctx.closePath(); ctx.fill();
      }
    }
    G.rr(ctx, x + c * 0.12, y + c * 0.18, w - c * 0.2, h - c * 0.36, c * 0.18); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    var cx = x + w * 0.58;
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.22, 0, 7); ctx.fillStyle = '#37474F'; ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(st.on ? t * 25 : 0); ctx.fillStyle = '#CFD8DC';
    for (var b = 0; b < 4; b++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, -c * 0.1, c * 0.05, c * 0.1, 0.4, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#E53935'; ctx.fillRect(x + c * 0.2, y + c * 0.24, c * 0.12, c * 0.08);
  };
  D.pot = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, py = y + h * 0.62;
    if (st.tourne) {
      for (var i = 0; i < 4; i++) {
        var k = (t * 1.2 + i / 4) % 1;
        ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = '#B0BEC5';
        ctx.beginPath(); ctx.arc(x + c * 0.1 - k * c * 1.2, py - k * c * 0.5, c * (0.1 + k * 0.25), 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    G.rr(ctx, x + c * 0.1, py - c * 0.12, w - c * 0.2, c * 0.24, c * 0.1); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.ellipse(x + c * 0.14, py, c * 0.07, c * 0.12, 0, 0, 7); ctx.fillStyle = '#263238'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + c * 0.25, py - c * 0.08, w - c * 0.45, c * 0.05);
  };
  D.numero = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, cy = y + h / 2;
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.4, 0, 7); ctx.fillStyle = col; ctx.fill(); trait(ctx, col === '#FAFAFA' ? '#90A4AE' : col, c);
    ctx.fillStyle = col === '#424242' || col === '#1E88E5' || col === '#8E24AA' ? '#FFFFFF' : '#212121';
    ctx.font = G.police(c * 0.55); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(st.num || 1), cx, cy + c * 0.03);
  };
  D.benne = function (ctx, x, y, w, h, col, st) {
    var c = st.c;
    ctx.beginPath(); ctx.moveTo(x + c * 0.04, y + c * 0.15); ctx.lineTo(x + w - c * 0.04, y + c * 0.15); ctx.lineTo(x + w - c * 0.3, y + h - c * 0.06); ctx.lineTo(x + c * 0.2, y + h - c * 0.06); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.strokeStyle = G.teinte(col, -0.25); ctx.lineWidth = Math.max(1.5, c * 0.07); ctx.beginPath();
    for (var i = 1; i < Math.round(w / c) * 2; i++) { var xx = x + i * c / 2; ctx.moveTo(xx, y + c * 0.3); ctx.lineTo(xx, y + h - c * 0.2); }
    ctx.stroke();
    ctx.fillStyle = G.teinte(col, -0.35); ctx.fillRect(x, y + c * 0.08, w, c * 0.14);
  };

  /* ---------- pièces du labo (robots) ---------- */
  D.tete = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, m = c * 0.08;
    ctx.fillStyle = G.teinte(col, -0.3);
    G.rr(ctx, x, y + h * 0.38, c * 0.16, h * 0.3, c * 0.05); ctx.fill();
    G.rr(ctx, x + w - c * 0.16, y + h * 0.38, c * 0.16, h * 0.3, c * 0.05); ctx.fill();
    G.rr(ctx, x + c * 0.12, y + m, w - c * 0.24, h - 2 * m, c * 0.32); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; G.rr(ctx, x + c * 0.35, y + c * 0.2, w - c * 0.7, c * 0.12, c * 0.06); ctx.fill();
    var cligne = (t % 4) > 3.85, ex = w * 0.27, ey = y + h * 0.42, r = c * 0.27, regard = Math.sin(t * 0.9) * r * 0.3;
    [x + ex + c * 0.04, x + w - ex - c * 0.04].forEach(function (oxe) {
      ctx.beginPath(); ctx.arc(oxe, ey, r, 0, 7); ctx.fillStyle = '#FAFAFA'; ctx.fill();
      ctx.lineWidth = Math.max(1, c * 0.05); ctx.strokeStyle = G.teinte(col, -0.45); ctx.stroke();
      if (cligne) { ctx.beginPath(); ctx.moveTo(oxe - r * 0.7, ey); ctx.lineTo(oxe + r * 0.7, ey); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(oxe + regard, ey, r * 0.45, 0, 7); ctx.fillStyle = '#263238'; ctx.fill(); ctx.beginPath(); ctx.arc(oxe + regard + r * 0.15, ey - r * 0.15, r * 0.14, 0, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); }
    });
    G.rr(ctx, x + w * 0.3, y + h * 0.68, w * 0.4, c * 0.24, c * 0.08); ctx.fillStyle = '#37474F'; ctx.fill();
    ctx.strokeStyle = '#CFD8DC'; ctx.lineWidth = Math.max(1, c * 0.04); ctx.beginPath();
    for (var i = 1; i < 4; i++) { var dx = x + w * 0.3 + i * w * 0.1; ctx.moveTo(dx, y + h * 0.68); ctx.lineTo(dx, y + h * 0.68 + c * 0.24); }
    ctx.stroke();
  };
  D.corps = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, m = c * 0.06;
    G.rr(ctx, x + m, y + m, w - 2 * m, h - 2 * m, c * 0.2); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    G.rr(ctx, x + w * 0.18, y + h * 0.18, w * 0.64, h * 0.5, c * 0.12); ctx.fillStyle = G.teinte(col, 0.55); ctx.fill();
    var cols = ['#E53935', '#FDD835', '#43A047'];
    for (var i = 0; i < 3; i++) {
      var on = Math.floor(t * 3 + i) % 3 === 0;
      ctx.beginPath(); ctx.arc(x + w * (0.32 + i * 0.18), y + h * 0.32, c * 0.11, 0, 7); ctx.fillStyle = on ? cols[i] : G.teinte(cols[i], -0.45); ctx.fill();
    }
    ctx.fillStyle = '#ECEFF1'; ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.53, c * 0.17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#E53935'; ctx.lineWidth = Math.max(1, c * 0.05); ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + h * 0.53);
    ctx.lineTo(x + w * 0.5 + Math.cos(t * 2) * c * 0.13, y + h * 0.53 + Math.sin(t * 2) * c * 0.13); ctx.stroke();
    ctx.fillStyle = G.teinte(col, -0.35);
    [[0.15, 0.85], [0.85, 0.85], [0.15, 0.12], [0.85, 0.12]].forEach(function (b) { ctx.beginPath(); ctx.arc(x + w * b[0], y + h * b[1], c * 0.06, 0, 7); ctx.fill(); });
  };
  D.antenne = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, bx = x + w / 2, by = y + c * 0.3;
    ctx.strokeStyle = '#78909C'; ctx.lineWidth = c * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, y + h); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#78909C'; G.rr(ctx, x + w * 0.25, y + h - c * 0.18, w * 0.5, c * 0.18, c * 0.05); ctx.fill();
    var pulse = st.on ? 0.5 + 0.5 * Math.sin(t * 7) : 0;
    if (st.on && !st.sansHalo) {
      var g = ctx.createRadialGradient(bx, by, 0, bx, by, c * 0.7);
      g.addColorStop(0, 'rgba(255,82,82,' + (0.4 + pulse * 0.4) + ')'); g.addColorStop(1, 'rgba(255,82,82,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, c * 0.7, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(bx, by, c * 0.18, 0, 7); ctx.fillStyle = st.on ? G.teinte(col, 0.3 * pulse) : G.teinte(col, -0.3); ctx.fill(); trait(ctx, col, c);
  };
  D.yeux = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cy = y + h / 2;
    G.rr(ctx, x + c * 0.04, cy - c * 0.26, w - c * 0.08, c * 0.52, c * 0.24); ctx.fillStyle = '#263238'; ctx.fill();
    [x + w * 0.3, x + w * 0.7].forEach(function (ex) {
      if (st.on && !st.sansHalo) {
        var g = ctx.createRadialGradient(ex, cy, 0, ex, cy, c * 0.4);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,229,255,0)');
        ctx.globalAlpha = 0.6; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, cy, c * 0.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      }
      ctx.beginPath(); ctx.arc(ex, cy, c * 0.13, 0, 7); ctx.fillStyle = st.on ? col : '#546E7A'; ctx.fill();
    });
  };
  D.ecran = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0;
    G.rr(ctx, x + c * 0.06, y + c * 0.1, w - c * 0.12, h - c * 0.2, c * 0.1); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    var sx = x + c * 0.16, sy = y + c * 0.2, sw = w - c * 0.32, sh = h - c * 0.4;
    G.rr(ctx, sx, sy, sw, sh, c * 0.06); ctx.fillStyle = st.on ? '#004D40' : '#263238'; ctx.fill();
    if (!st.on) { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(sx + sw * 0.1, sy + sh * 0.15, sw * 0.2, sh * 0.5); return; }
    ctx.strokeStyle = '#69F0AE'; ctx.fillStyle = '#69F0AE'; ctx.lineWidth = Math.max(1, c * 0.05); ctx.lineCap = 'round';
    var mode = Math.floor(t / 2.5) % 2;
    if (mode === 0) {
      ctx.beginPath(); ctx.arc(sx + sw * 0.32, sy + sh * 0.35, c * 0.05, 0, 7); ctx.arc(sx + sw * 0.68, sy + sh * 0.35, c * 0.05, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + sw / 2, sy + sh * 0.45, sw * 0.25, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    } else {
      ctx.beginPath();
      for (var i = 0; i <= 10; i++) { var u = i / 10, yy = sy + sh / 2 + Math.sin(u * 12 + t * 8) * sh * 0.28; if (i) ctx.lineTo(sx + u * sw, yy); else ctx.moveTo(sx, yy); }
      ctx.stroke();
    }
  };
  D.capteur = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, cx = x + w * 0.4, cy = y + h * 0.5;
    ctx.fillStyle = '#78909C'; ctx.fillRect(cx - c * 0.05, cy, c * 0.1, h * 0.45);
    G.rr(ctx, cx - c * 0.2, y + h - c * 0.14, c * 0.4, c * 0.12, c * 0.04); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, c * 0.3, -Math.PI * 0.5, Math.PI * 0.5); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); trait(ctx, col, c);
    ctx.beginPath(); ctx.arc(cx + c * 0.06, cy, c * 0.06, 0, 7); ctx.fillStyle = st.on ? '#FFEB3B' : '#CFD8DC'; ctx.fill();
    if (!st.on || st.sansHalo) return;
    ctx.lineWidth = Math.max(1, c * 0.05);
    for (var i = 0; i < 3; i++) {
      var k = (t * 1.2 + i / 3) % 1;
      ctx.strokeStyle = 'rgba(105,240,174,' + (1 - k) + ')';
      ctx.beginPath(); ctx.arc(cx + c * 0.06, cy, c * (0.2 + k * 0.5), -0.6, 0.6); ctx.stroke();
    }
  };
  D.bras = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2;
    ctx.beginPath(); ctx.arc(cx, y + c * 0.22, c * 0.2, 0, 7); ctx.fillStyle = G.teinte(col, -0.25); ctx.fill();
    for (var i = 0; i < 4; i++) {
      var yy = y + c * 0.35 + i * c * 0.3;
      G.rr(ctx, cx - c * 0.16, yy, c * 0.32, c * 0.26, c * 0.08); ctx.fillStyle = i % 2 ? G.teinte(col, -0.15) : col; ctx.fill(); trait(ctx, col, c);
    }
    ctx.strokeStyle = '#FB8C00'; ctx.lineWidth = c * 0.1; ctx.lineCap = 'round';
    var py = y + h - c * 0.35;
    ctx.beginPath(); ctx.moveTo(cx - c * 0.1, py); ctx.quadraticCurveTo(cx - c * 0.35, py + c * 0.15, cx - c * 0.15, py + c * 0.3);
    ctx.moveTo(cx + c * 0.1, py); ctx.quadraticCurveTo(cx + c * 0.35, py + c * 0.15, cx + c * 0.15, py + c * 0.3); ctx.stroke();
  };
  D.pince = function (ctx, x, y, w, h, col, st) {
    var c = st.c, t = st.t || 0, cx = x + w / 2, ouv = 0.12 + Math.abs(Math.sin(t * 1.5)) * 0.1;
    ctx.fillStyle = '#78909C'; G.rr(ctx, cx - c * 0.25, y + c * 0.06, c * 0.5, c * 0.24, c * 0.06); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = c * 0.13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - c * 0.12, y + c * 0.3); ctx.quadraticCurveTo(cx - c * (0.3 + ouv), y + c * 0.6, cx - c * 0.1, y + c * 0.88);
    ctx.moveTo(cx + c * 0.12, y + c * 0.3); ctx.quadraticCurveTo(cx + c * (0.3 + ouv), y + c * 0.6, cx + c * 0.1, y + c * 0.88);
    ctx.stroke();
  };
  D.ressort = function (ctx, x, y, w, h, col, st) {
    var c = st.c, cx = x + w / 2, t = st.t || 0, comp = st.tourne ? Math.sin(t * 10) * 0.08 : 0;
    ctx.strokeStyle = col; ctx.lineWidth = c * 0.09; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx, y + c * 0.08);
    for (var i = 0; i < 6; i++) ctx.lineTo(cx + (i % 2 ? -1 : 1) * c * 0.28, y + c * (0.16 + comp + i * (0.11 - comp / 6)));
    ctx.lineTo(cx, y + c * 0.82); ctx.stroke();
    ctx.strokeStyle = G.teinte(col, -0.35); ctx.lineWidth = Math.max(1, c * 0.03); ctx.stroke();
    ctx.fillStyle = '#546E7A'; G.rr(ctx, x + c * 0.1, y + c * 0.82, w - c * 0.2, c * 0.16, c * 0.06); ctx.fill();
  };
  D.chenille = function (ctx, x, y, w, h, col, st) {
    var c = st.c, m = c * 0.05, r = (h - 2 * m) / 2;
    G.rr(ctx, x + m, y + m, w - 2 * m, h - 2 * m, r); ctx.fillStyle = '#37474F'; ctx.fill();
    ctx.save(); G.rr(ctx, x + m, y + m, w - 2 * m, h - 2 * m, r); ctx.clip();
    ctx.fillStyle = '#263238'; var dec = ((st.rot || 0) * c * 0.15) % (c * 0.25);
    for (var xx = x - c * 0.25 + dec; xx < x + w; xx += c * 0.25) { ctx.fillRect(xx, y + m, c * 0.1, c * 0.12); ctx.fillRect(xx, y + h - m - c * 0.12, c * 0.1, c * 0.12); }
    ctx.restore();
    var n = Math.max(2, Math.round(w / c) + 1);
    for (var i = 0; i < n; i++) {
      var wx = x + m + r + i * (w - 2 * m - 2 * r) / (n - 1), wy = y + h / 2;
      ctx.beginPath(); ctx.arc(wx, wy, r * 0.62, 0, 7); ctx.fillStyle = col; ctx.fill();
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(st.rot || 0); ctx.fillStyle = G.teinte(col, -0.45);
      ctx.fillRect(-r * 0.5, -r * 0.08, r, r * 0.16); ctx.fillRect(-r * 0.08, -r * 0.5, r * 0.16, r); ctx.restore();
    }
  };

  /* éclats qui brillent sur les couleurs métallisées */
  function eclats(ctx, x, y, w, h, c, t, id) {
    var k = (t * 0.8 + (id % 7) * 0.14) % 1.6;
    if (k > 1) return;
    var sx = x + w * (0.25 + 0.5 * ((id * 0.37) % 1)), sy = y + h * 0.35, r = c * 0.18 * Math.sin(k * Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath();
    ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.25, sy - r * 0.25); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * 0.25, sy + r * 0.25);
    ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.25, sy + r * 0.25); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.25, sy - r * 0.25); ctx.closePath(); ctx.fill();
  }
  /* boue sur une voiture (cr.boue de 0 à 1) */
  G.dessinerBoue = function (ctx, cr, ox, oy, c) {
    var b = cr.boue || 0; if (b <= 0.05) return;
    ctx.fillStyle = 'rgba(109,76,65,' + Math.min(0.85, 0.35 + b * 0.5) + ')';
    cr.pieces.forEach(function (p, i) {
      var d = G.pieces[p.type]; if (!d) return;
      var n = Math.ceil(b * 3 * d.w);
      for (var k = 0; k < n; k++) {
        var u = ((p.id * 7 + k * 13) % 17) / 17, v = ((p.id * 11 + k * 5) % 13) / 13;
        ctx.beginPath(); ctx.arc(ox + (p.x + u * d.w) * c, oy + (p.y + 0.3 + v * (d.h - 0.4)) * c, c * (0.08 + 0.1 * ((k + i) % 3) / 2), 0, 7); ctx.fill();
      }
    });
  };

  G.etoile = function (ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    ctx.closePath();
  };

  /* ---------- électricité ---------- */
  /* Une pile alimente tout ce qui lui est relié par des fils.
     Un BOUTON éteint (OFF) coupe le courant. */
  G.courant = function (pieces, fils) {
    var parId = {}, adj = {}, allume = {};
    pieces.forEach(function (p) { parId[p.id] = p; adj[p.id] = []; });
    (fils || []).forEach(function (f) { if (parId[f.a] && parId[f.b]) { adj[f.a].push(f.b); adj[f.b].push(f.a); } });
    pieces.forEach(function (p) {
      if (p.type !== 'pile') return;
      var vu = {}, file = [p.id]; vu[p.id] = 1;
      while (file.length) {
        var id = file.shift(), q = parId[id];
        allume[id] = 1;
        if (q.type === 'bouton' && !q.on) continue;
        adj[id].forEach(function (n) { if (!vu[n]) { vu[n] = 1; file.push(n); } });
      }
    });
    return allume;
  };
  /* Pièces qui se touchent = un même objet (pour faire tourner roues et hélices) */
  G.groupes = function (pieces) {
    var g = {}, k = 0;
    function touche(a, b) {
      var da = G.pieces[a.type], db = G.pieces[b.type];
      var sx = a.x < b.x + db.w && b.x < a.x + da.w, sy = a.y < b.y + db.h && b.y < a.y + da.h;
      var tx = a.x <= b.x + db.w && b.x <= a.x + da.w, ty = a.y <= b.y + db.h && b.y <= a.y + da.h;
      return (sx && ty) || (sy && tx);
    }
    pieces.forEach(function (p) {
      if (g[p.id] !== undefined) return;
      var file = [p]; g[p.id] = k;
      while (file.length) {
        var q = file.pop();
        pieces.forEach(function (r) { if (g[r.id] === undefined && touche(q, r)) { g[r.id] = k; file.push(r); } });
      }
      k++;
    });
    return g;
  };
  G.calculer = function (cr) {
    var al = G.courant(cr.pieces, cr.fils), grp = G.groupes(cr.pieces), tourne = {};
    cr.pieces.forEach(function (p) { if ((p.type === 'moteur' || p.type === 'turbo') && al[p.id]) tourne[grp[p.id]] = 1; });
    return { al: al, grp: grp, tourne: tourne };
  };

  G.centre = function (p) {
    var d = G.pieces[p.type], y = p._ay !== undefined ? p._ay : p.y;
    return { x: p.x + d.w / 2, y: y + d.h / 2 };
  };
  G.geoFil = function (a, b) {
    var d = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, cx: (a.x + b.x) / 2, cy: Math.max(a.y, b.y) + 0.5 + d * 0.15 };
  };
  G.pointFil = function (g, t) {
    var u = 1 - t;
    return { x: u * u * g.x1 + 2 * u * t * g.cx + t * t * g.x2, y: u * u * g.y1 + 2 * u * t * g.cy + t * t * g.y2 };
  };
  G.dessinerFilGeo = function (ctx, g, col, ox, oy, c) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = c * 0.18;
    ctx.beginPath(); ctx.moveTo(ox + g.x1 * c, oy + g.y1 * c); ctx.quadraticCurveTo(ox + g.cx * c, oy + g.cy * c, ox + g.x2 * c, oy + g.y2 * c); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = c * 0.12;
    ctx.beginPath(); ctx.moveTo(ox + g.x1 * c, oy + g.y1 * c); ctx.quadraticCurveTo(ox + g.cx * c, oy + g.cy * c, ox + g.x2 * c, oy + g.y2 * c); ctx.stroke();
    ctx.fillStyle = '#455A64';
    ctx.beginPath(); ctx.arc(ox + g.x1 * c, oy + g.y1 * c, c * 0.11, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ox + g.x2 * c, oy + g.y2 * c, c * 0.11, 0, 7); ctx.fill();
  };

  /* ---------- dessin d'une construction complète ---------- */
  /* o : { t, nuit, lumieres (2e passe : lumières seules), calc (cache), rot } */
  G.dessinerCreation = function (ctx, cr, ox, oy, c, o) {
    o = o || {};
    var t = o.t || 0, calc = o.calc || G.calculer(cr), al = calc.al;
    var eclaire = !!o.nuit && cr.pieces.some(function (p) { return p.type === 'ampoule' && al[p.id]; });
    var parId = {};
    cr.pieces.forEach(function (p) {
      parId[p.id] = p;
      var d = G.pieces[p.type]; if (!d) return;
      var py = p._ay !== undefined ? p._ay : p.y;
      var x = ox + p.x * c, y = oy + py * c, w = d.w * c, h = d.h * c;
      var on = !!al[p.id] && p.type !== 'pile';
      var rot = calc.tourne[calc.grp[p.id]] ? (o.rot !== undefined ? o.rot : t * 6) : (o.rotLibre || 0);
      var st = { c: c, t: t, on: on, inter: !!p.on, rot: rot, eclaire: eclaire, tourne: !!calc.tourne[calc.grp[p.id]], num: p.num, feu: !!o.feu };
      if (o.lumieres) {
        var lum = (p.type === 'ampoule' && on) || (p.type === 'sirene' && on) || (p.type === 'phareauto' && on) || (p.type === 'turbo' && on) || (on && (p.type === 'antenne' || p.type === 'yeux' || p.type === 'ecran' || p.type === 'capteur')) || (eclaire && (p.type === 'fenetre' || p.type === 'porte' || p.type === 'hublot' || p.type === 'cabine'));
        if (!lum) return;
      }
      if (p._wig > 0) {
        ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(Math.sin(p._wig * 20) * 0.15 * p._wig); ctx.translate(-(x + w / 2), -(y + h / 2));
        D[d.dessin](ctx, x, y, w, h, p.col, st); ctx.restore();
      } else D[d.dessin](ctx, x, y, w, h, p.col, st);
      if (!o.lumieres && G.estMetal(p.col)) eclats(ctx, x, y, w, h, c, t, p.id);
    });
    if (o.lumieres) return calc;
    (cr.traits || []).forEach(function (tr) { G.dessinerTrait(ctx, tr, ox, oy, c); });
    (cr.fils || []).forEach(function (f) {
      var a = parId[f.a], b = parId[f.b];
      if (a && b) G.dessinerFilGeo(ctx, G.geoFil(G.centre(a), G.centre(b)), f.col, ox, oy, c);
    });
    return calc;
  };
  G.dessinerTrait = function (ctx, tr, ox, oy, c) {
    if (!tr.pts.length) return;
    ctx.strokeStyle = tr.col; ctx.fillStyle = tr.col; ctx.lineWidth = tr.w * c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (tr.pts.length === 1) { ctx.beginPath(); ctx.arc(ox + tr.pts[0][0] * c, oy + tr.pts[0][1] * c, tr.w * c / 2, 0, 7); ctx.fill(); return; }
    ctx.beginPath(); ctx.moveTo(ox + tr.pts[0][0] * c, oy + tr.pts[0][1] * c);
    for (var i = 1; i < tr.pts.length; i++) ctx.lineTo(ox + tr.pts[i][0] * c, oy + tr.pts[i][1] * c);
    ctx.stroke();
  };

  G.canvasHD = function (W, H) {
    var cv = document.createElement('canvas'), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    return { cv: cv, ctx: ctx };
  };
  G.miniature = function (cr, W, H) {
    var k = G.canvasHD(W, H);
    var c = Math.min((W - 12) / Math.max(cr.w, 1), (H - 12) / Math.max(cr.h, 1), 44);
    G.dessinerCreation(k.ctx, cr, (W - cr.w * c) / 2, (H - cr.h * c) / 2, c, { t: 0.2 });
    return k.cv;
  };
  G.iconePiece = function (type, W, H) {
    var d = G.pieces[type], k = G.canvasHD(W, H);
    var c = Math.min((W - 6) / d.w, (H - 6) / d.h, 30), w = d.w * c, h = d.h * c;
    D[d.dessin](k.ctx, (W - w) / 2, (H - h) / 2, w, h, d.couleur, { c: c, t: 0, on: false, inter: true, rot: 0 });
    return k.cv;
  };

  /* ---------- analyse d'une construction ---------- */
  G.compte = function (cr, type) { return cr.pieces.filter(function (p) { return p.type === type; }).length; };
  G.typeCreation = function (cr) {
    var basRoues = cr.pieces.filter(function (p) { var d = G.pieces[p.type]; return d.roue && p.y + d.h === cr.h; });
    if (basRoues.length >= 2) return 'vehicule';
    if (G.compte(cr, 'porte')) return 'maison';
    return 'batiment';
  };
  G.aAllume = function (cr, type) {
    var al = G.courant(cr.pieces, cr.fils);
    return cr.pieces.some(function (p) { return p.type === type && al[p.id]; });
  };
  /* Flottaison : la somme des poids doit rester plus petite que ce que portent les coques.
     Résultat : ok, raison ('coque', 'lourd', 'penche'), f (0 à 1), tirant (cases dans l'eau), penche (angle) */
  G.flotte = function (cr) {
    var P = 0, F = 0, mx = 0, bx = 0, hautCoque = 99;
    cr.pieces.forEach(function (p) {
      var d = G.pieces[p.type], pw = d.poids || d.w * d.h, fl = d.flotte || 0, cx = p.x + d.w / 2;
      P += pw; F += fl; mx += pw * cx; bx += fl * cx;
      if (fl) hautCoque = Math.min(hautCoque, p.y);
    });
    if (!F) return { ok: false, raison: 'coque', f: 1, tirant: 0, penche: 0, coque: 1 };
    mx /= P; bx /= F;
    var f = P / F, ecart = (mx - bx) / Math.max(cr.w, 1);
    var hh = Math.max(1, cr.h - hautCoque);
    var r = { ok: true, raison: null, f: Math.min(f, 1), tirant: Math.max(0.25, Math.min(f, 1) * hh * 0.85), penche: G.clamp(ecart * 0.9, -0.28, 0.28), coque: hh };
    if (f > 1) { r.ok = false; r.raison = 'lourd'; }
    else if (Math.abs(ecart) > 0.3 && cr.h >= 3) { r.ok = false; r.raison = 'penche'; r.penche = ecart > 0 ? 0.7 : -0.7; }
    return r;
  };
  /* Voiture : il faut 2 roues en bas. Vitesse : moteurs, turbo, aileron, et pas trop lourd. */
  G.voiture = function (cr) {
    var al = G.courant(cr.pieces, cr.fils), m = 0, tb = 0, ail = 0, pneus = 0, P = 0;
    cr.pieces.forEach(function (p) {
      var d = G.pieces[p.type]; P += d.poids || d.w * d.h;
      if (p.type === 'moteur' && al[p.id]) m++;
      if (p.type === 'turbo' && al[p.id]) tb++;
      if (p.type === 'aileron') ail++;
      if (p.type === 'pneu') pneus++;
    });
    var ok = G.typeCreation(cr) === 'vehicule';
    var v = 1 + 1.5 * Math.min(m, 2) + 2 * Math.min(tb, 1) + 0.5 * Math.min(ail, 1) + (pneus >= 2 ? 0.3 : 0) - Math.max(0, P - 10) * 0.08;
    v = G.clamp(v, 0.6, 6.5);
    return { ok: ok, raison: ok ? null : 'roues', v: v, etoiles: G.clamp(Math.round(v * 0.8), 1, 5), moteur: m + tb > 0, turbo: tb > 0 };
  };
  /* Robot : il faut une tête. Il roule s'il a des roues ou des chenilles en bas. */
  G.robot = function (cr) {
    var al = G.courant(cr.pieces, cr.fils), lum = false;
    cr.pieces.forEach(function (p) { if (al[p.id] && /^(antenne|yeux|ecran|capteur|ampoule)$/.test(p.type)) lum = true; });
    var ok = G.compte(cr, 'tete') > 0;
    return { ok: ok, raison: ok ? null : 'tete', roule: G.typeCreation(cr) === 'vehicule', lumiere: lum };
  };
  G.estRobot = function (cr) { return cr.monde === 'labo' && G.compte(cr, 'tete') > 0; };
  G.estVoiture = function (cr) { return cr.monde === 'garage' && G.typeCreation(cr) === 'vehicule'; };
  G.estBateau = function (cr) { return cr.monde === 'port' && G.flotte(cr).ok; };
  G.partCouleur = function (cr, hex) {
    if (!cr.pieces.length) return false;
    return cr.pieces.filter(function (p) { return p.col === hex; }).length / cr.pieces.length >= 0.5;
  };

  /* ---------- habitants ---------- */
  G.nouvelHabitant = function (x) {
    var e = G.etat, pris = e.habitants.map(function (h) { return h.nom; });
    var libres = G.prenoms.filter(function (n) { return pris.indexOf(n) < 0; });
    return {
      id: e.id++, nom: libres.length ? G.hasard(libres) : G.hasard(G.prenoms),
      peau: G.hasard(G.peaux), cheveux: G.hasard(G.cheveux), coiffure: Math.floor(Math.random() * 3),
      haut: G.hasard(G.couleurs.slice(0, 9)).hex, bas: G.hasard(G.bas),
      x: x, dir: Math.random() < 0.5 ? -1 : 1, ou: null
    };
  };
  G.gabriel = { id: 0, nom: 'Gabriel', peau: '#FFE0BD', cheveux: '#6D4C41', coiffure: 0, haut: '#1E88E5', bas: '#424242' };

  /* s = échelle ; personnage haut d'environ 3,3 s */
  G.dessinerHabitant = function (ctx, h, x, yp, s, t, o) {
    o = o || {};
    var saut = h._saut > 0 ? Math.sin(h._saut * Math.PI) * s * 1.4 : 0, y = yp - saut;
    var j = o.marche ? Math.sin(t * 9 + h.id) * 0.3 * s : (o.porte ? Math.sin(t * 12) * 0.35 * s : 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = h.bas; ctx.lineWidth = 0.32 * s; ctx.beginPath();
    ctx.moveTo(x - 0.22 * s, y - 1.0 * s); ctx.lineTo(x - 0.22 * s + j, y - 0.15 * s);
    ctx.moveTo(x + 0.22 * s, y - 1.0 * s); ctx.lineTo(x + 0.22 * s - j, y - 0.15 * s); ctx.stroke();
    ctx.fillStyle = '#37474F';
    ctx.beginPath(); ctx.ellipse(x - 0.25 * s + j, y - 0.08 * s, 0.22 * s, 0.12 * s, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 0.25 * s - j, y - 0.08 * s, 0.22 * s, 0.12 * s, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = h.peau; ctx.lineWidth = 0.24 * s; ctx.beginPath();
    var bh = o.porte || o.content ? -1.35 * s : 0;
    ctx.moveTo(x - 0.45 * s, y - 1.75 * s); ctx.lineTo(x - 0.75 * s - j * 0.6, y - 1.0 * s + bh);
    ctx.moveTo(x + 0.45 * s, y - 1.75 * s); ctx.lineTo(x + 0.75 * s + j * 0.6, y - 1.0 * s + bh); ctx.stroke();
    G.rr(ctx, x - 0.5 * s, y - 2.05 * s, 1.0 * s, 1.15 * s, 0.35 * s); ctx.fillStyle = h.haut; ctx.fill();
    ctx.lineWidth = Math.max(1, 0.06 * s); ctx.strokeStyle = G.teinte(h.haut, -0.3); ctx.stroke();
    if (h.chapeau === 'marin') {
      ctx.save(); G.rr(ctx, x - 0.5 * s, y - 2.05 * s, 1.0 * s, 1.15 * s, 0.35 * s); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (var rk = 0; rk < 3; rk++) ctx.fillRect(x - 0.5 * s, y - 1.85 * s + rk * 0.32 * s, 1.0 * s, 0.13 * s);
      ctx.restore();
    }
    var hy = y - 2.68 * s;
    ctx.beginPath(); ctx.arc(x, hy, 0.62 * s, 0, 7); ctx.fillStyle = h.peau; ctx.fill(); ctx.strokeStyle = G.teinte(h.peau, -0.25); ctx.stroke();
    ctx.fillStyle = h.cheveux;
    if (h.coiffure === 1) { ctx.beginPath(); ctx.arc(x - 0.66 * s, hy - 0.05 * s, 0.24 * s, 0, 7); ctx.arc(x + 0.66 * s, hy - 0.05 * s, 0.24 * s, 0, 7); ctx.fill(); }
    if (h.coiffure === 2) { ctx.beginPath(); ctx.arc(x + 0.1 * s, hy - 0.68 * s, 0.22 * s, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, hy - 0.07 * s, 0.65 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
    if (h.chapeau === 'marin') {
      ctx.fillStyle = '#FAFAFA'; ctx.beginPath(); ctx.ellipse(x, hy - 0.5 * s, 0.68 * s, 0.22 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#B0BEC5'; ctx.lineWidth = Math.max(1, 0.05 * s); ctx.stroke();
      ctx.fillStyle = '#1565C0'; ctx.fillRect(x - 0.5 * s, hy - 0.62 * s, 1.0 * s, 0.14 * s);
      ctx.beginPath(); ctx.arc(x, hy - 0.8 * s, 0.17 * s, 0, 7); ctx.fillStyle = '#E53935'; ctx.fill();
    }
    if (h.chapeau === 'pilote') {
      ctx.fillStyle = h.casqueCol || '#E53935'; ctx.beginPath(); ctx.arc(x, hy - 0.05 * s, 0.74 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = G.teinte(h.casqueCol || '#E53935', -0.3); ctx.lineWidth = Math.max(1, 0.06 * s); ctx.stroke();
      ctx.fillStyle = '#FAFAFA'; ctx.fillRect(x - 0.08 * s, hy - 0.78 * s, 0.16 * s, 0.7 * s);
      ctx.fillStyle = 'rgba(38,50,56,0.85)'; G.rr(ctx, x - 0.55 * s, hy - 0.3 * s, 1.1 * s, 0.24 * s, 0.1 * s); ctx.fill();
    }
    if (o.casque) {
      ctx.fillStyle = '#FFC107'; ctx.beginPath(); ctx.arc(x, hy - 0.12 * s, 0.7 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FF8F00'; ctx.lineWidth = Math.max(1, 0.07 * s); ctx.stroke();
      G.rr(ctx, x - 0.9 * s, hy - 0.2 * s, 1.8 * s, 0.2 * s, 0.08 * s); ctx.fillStyle = '#FFB300'; ctx.fill();
      ctx.fillStyle = '#FFE082'; ctx.fillRect(x - 0.08 * s, hy - 0.8 * s, 0.16 * s, 0.6 * s);
    }
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(x - 0.22 * s, hy + 0.02 * s, 0.075 * s, 0, 7); ctx.arc(x + 0.22 * s, hy + 0.02 * s, 0.075 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = Math.max(1, 0.06 * s); ctx.beginPath(); ctx.arc(x, hy + 0.12 * s, 0.22 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(244,143,177,0.55)';
    ctx.beginPath(); ctx.arc(x - 0.38 * s, hy + 0.2 * s, 0.1 * s, 0, 7); ctx.arc(x + 0.38 * s, hy + 0.2 * s, 0.1 * s, 0, 7); ctx.fill();
  };

  /* ---------- médailles ---------- */
  G.dessinerMedaille = function (ctx, cx, cy, r, d, gagne) {
    ctx.fillStyle = gagne ? '#E53935' : '#CFD8DC';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy - r * 1.75); ctx.lineTo(cx - r * 0.15, cy - r * 1.75); ctx.lineTo(cx + r * 0.2, cy - r * 0.6); ctx.lineTo(cx - r * 0.3, cy - r * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = gagne ? '#1E88E5' : '#B0BEC5';
    ctx.beginPath(); ctx.moveTo(cx + r * 0.7, cy - r * 1.75); ctx.lineTo(cx + r * 0.15, cy - r * 1.75); ctx.lineTo(cx - r * 0.2, cy - r * 0.6); ctx.lineTo(cx + r * 0.3, cy - r * 0.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = gagne ? '#FFC107' : '#ECEFF1'; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.1); ctx.strokeStyle = gagne ? '#FF8F00' : '#B0BEC5'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, 7); ctx.fillStyle = gagne ? '#FFE082' : '#F5F5F5'; ctx.fill();
    if (!gagne) {
      ctx.fillStyle = '#B0BEC5'; ctx.font = G.police(r * 0.9); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', cx, cy + r * 0.05);
      return;
    }
    if (d.icone === 'lune') {
      ctx.fillStyle = '#3949AB'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.48, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFE082'; ctx.beginPath(); ctx.arc(cx + r * 0.2, cy - r * 0.1, r * 0.4, 0, 7); ctx.fill();
    } else if (d.icone === 'phare') {
      ctx.fillStyle = '#FAFAFA'; ctx.beginPath(); ctx.moveTo(cx - r * 0.28, cy + r * 0.55); ctx.lineTo(cx - r * 0.17, cy - r * 0.3); ctx.lineTo(cx + r * 0.17, cy - r * 0.3); ctx.lineTo(cx + r * 0.28, cy + r * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E53935'; ctx.fillRect(cx - r * 0.24, cy + r * 0.05, r * 0.48, r * 0.18); ctx.fillRect(cx - r * 0.21, cy - r * 0.2, r * 0.42, r * 0.12);
      ctx.fillStyle = '#FFEB3B'; ctx.fillRect(cx - r * 0.14, cy - r * 0.5, r * 0.28, r * 0.2);
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy - r * 0.5); ctx.lineTo(cx, cy - r * 0.68); ctx.lineTo(cx + r * 0.2, cy - r * 0.5); ctx.closePath(); ctx.fill();
    } else if (d.icone === 'coupe') {
      ctx.fillStyle = '#FFB300'; ctx.beginPath(); ctx.moveTo(cx - r * 0.38, cy - r * 0.45); ctx.lineTo(cx + r * 0.38, cy - r * 0.45);
      ctx.quadraticCurveTo(cx + r * 0.36, cy + r * 0.12, cx, cy + r * 0.15); ctx.quadraticCurveTo(cx - r * 0.36, cy + r * 0.12, cx - r * 0.38, cy - r * 0.45); ctx.fill();
      ctx.strokeStyle = '#FFB300'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 0.25, r * 0.15, 1.2, 4.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + r * 0.4, cy - r * 0.25, r * 0.15, -1.5, 1.9); ctx.stroke();
      ctx.fillRect(cx - r * 0.06, cy + r * 0.1, r * 0.12, r * 0.25); ctx.fillStyle = '#8D6E63'; ctx.fillRect(cx - r * 0.25, cy + r * 0.35, r * 0.5, r * 0.16);
    } else if (d.icone === 'bulles') {
      ctx.strokeStyle = '#29B6F6'; ctx.lineWidth = r * 0.07; ctx.fillStyle = 'rgba(179,229,252,0.8)';
      [[-0.2, 0.1, 0.3], [0.25, -0.15, 0.22], [0.15, 0.3, 0.15], [-0.25, -0.35, 0.13]].forEach(function (b) { ctx.beginPath(); ctx.arc(cx + b[0] * r, cy + b[1] * r, b[2] * r, 0, 7); ctx.fill(); ctx.stroke(); });
    } else if (d.icone === 'etoile') {
      G.etoile(ctx, cx, cy, r * 0.55); ctx.fillStyle = '#FB8C00'; ctx.fill();
    } else if (G.medailles && G.medailles[d.icone]) {
      G.medailles[d.icone](ctx, cx, cy, r);
    } else {
      var p = G.pieces[d.icone], s = r * 1.15 / Math.max(p.w, p.h);
      D[p.dessin](ctx, cx - p.w * s / 2, cy - p.h * s / 2, p.w * s, p.h * s, p.couleur, { c: s, t: 0, on: true, inter: true, rot: 0, sansHalo: true });
    }
  };

  /* ---------- diplômes et commandes ---------- */
  G.diplome = function (id) {
    if (G.etat.diplomes[id]) return;
    G.etat.diplomes[id] = Date.now();
    G.sauver();
    if (G.app) G.app.annoncerDiplome(id);
  };
  G.commandeActive = function () {
    var cm = G.etat.commande; if (!cm) return null;
    var def = null; G.commandesListe.forEach(function (d) { if (d.id === cm.id) def = d; });
    var hab = G.trouver(G.etat.habitants, cm.hab);
    if (!def || !hab) { G.etat.commande = null; return null; }
    return { def: def, hab: hab };
  };
  G.nouvelleCommande = function () {
    if (G.etat.commande || !G.etat.habitants.length) return;
    var hab = G.hasard(G.etat.habitants), lieu = hab.lieu || 'ville';
    var choix = G.commandesListe.filter(function (d) { return d.id !== G.etat.derniereCommande && (d.lieu || 'ville') === lieu; });
    var def = G.hasard(choix);
    G.etat.commande = { id: def.id, hab: hab.id };
    G.etat.derniereCommande = def.id;
    G.sauver();
  };
})(window.G);
