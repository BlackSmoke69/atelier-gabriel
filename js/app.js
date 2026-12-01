/* =========================================================
   APPLICATION : navigation, accueil, fenêtres, diplômes, parents
   ========================================================= */
(function (G) {
  'use strict';
  var App = G.app = { ecran: null };
  var fileDiplomes = [], boiteOuverte = false;
  var modules = function () { return { atelier: G.atelier, ville: G.ville, port: G.port, garage: G.garage, labo: G.labo, pate: G.pate, espace: G.espace, musee: G.musee }; };

  /* 'naval' = l'atelier en mode chantier naval ; 'atelier' = l'atelier de la ville */
  App.aller = function (nom) {
    var mods = modules();
    if (nom === 'naval') { G.atelier.mode('port'); nom = 'atelier'; }
    else if (nom === 'mecano') { G.atelier.mode('garage'); nom = 'atelier'; }
    else if (nom === 'robots') { G.atelier.mode('labo'); nom = 'atelier'; }
    else if (nom === 'fusees') { G.atelier.mode('espace'); nom = 'atelier'; }
    else if (nom === 'atelier') G.atelier.mode('chantier');
    if (App.ecran && mods[App.ecran]) mods[App.ecran].cacher();
    Array.prototype.forEach.call(document.querySelectorAll('.ecran'), function (e) { e.classList.remove('actif'); });
    document.getElementById('ecran-' + nom).classList.add('actif');
    App.ecran = nom;
    if (nom === 'accueil') rendreAccueil();
    else mods[nom].montrer();
  };

  /* ---------- fenêtres ---------- */
  App.boite = function (remplir, boutons) {
    var ov = document.getElementById('overlay'), b = document.getElementById('boite');
    b.innerHTML = ''; remplir(b);
    var zb = document.createElement('div'); zb.className = 'boutons-boite';
    (boutons || []).forEach(function (bt) {
      var e = document.createElement('button');
      e.className = 'btn-boite ' + (bt.cls || ''); e.textContent = bt.txt;
      e.addEventListener('click', function () { G.son.clic(); App.fermer(); if (bt.action) bt.action(); });
      zb.appendChild(e);
    });
    b.appendChild(zb);
    ov.classList.remove('cache'); boiteOuverte = true;
  };
  App.fermer = function () {
    document.getElementById('overlay').classList.add('cache'); boiteOuverte = false;
    setTimeout(suivantDiplome, 300);
  };
  App.confettis = function () { confettis(); };
  App.confirmer = function (texte, oui) {
    App.boite(function (b) { var h = document.createElement('h2'); h.textContent = texte; b.appendChild(h); },
      [{ txt: '✔ OUI', cls: 'vert', action: oui }, { txt: '✖ NON', cls: 'rouge' }]);
    G.dire(texte);
  };

  function confettis() {
    var cols = ['#E53935', '#FDD835', '#43A047', '#1E88E5', '#EC407A', '#FB8C00', '#8E24AA'];
    for (var i = 0; i < 45; i++) {
      var d = document.createElement('div'); d.className = 'confetti';
      d.style.left = (Math.random() * 100) + '%'; d.style.background = G.hasard(cols);
      d.style.animationDelay = (Math.random() * 0.7) + 's'; d.style.animationDuration = (2 + Math.random() * 1.5) + 's';
      document.body.appendChild(d);
      setTimeout((function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(d), 4500);
    }
  }

  /* ---------- diplômes ---------- */
  App.annoncerDiplome = function (id) { fileDiplomes.push(id); if (!boiteOuverte) setTimeout(suivantDiplome, 400); };
  function suivantDiplome() {
    if (boiteOuverte || !fileDiplomes.length) return;
    var id = fileDiplomes.shift(), d = null;
    G.diplomesListe.forEach(function (x) { if (x.id === id) d = x; });
    if (!d) return;
    App.boite(function (b) {
      var h = document.createElement('h2'); h.textContent = 'NOUVEAU DIPLÔME !'; b.appendChild(h);
      var k = G.canvasHD(220, 240); G.dessinerMedaille(k.ctx, 110, 150, 72, d, true); b.appendChild(k.cv);
      var p = document.createElement('p'); p.className = 'grand'; p.textContent = d.nom; b.appendChild(p);
    }, [{ txt: '👍 SUPER !', cls: 'vert' }]);
    confettis(); G.son.tada();
    G.dire('Bravo Gabriel le Professionnel ! Tu gagnes le diplôme ' + d.nom.toLowerCase() + ' !');
  }

  App.celebrerCreation = function (cr, nouvelle, cmd) {
    App.boite(function (b) {
      var h = document.createElement('h2'); h.textContent = 'BRAVO GABRIEL !'; b.appendChild(h);
      var m = G.miniature(cr, 320, 220); m.className = 'mini-grande'; b.appendChild(m);
      var p = document.createElement('p'); p.className = 'grand';
      var bateau = cr.monde === 'port', auto = cr.monde === 'garage', robot = cr.monde === 'labo', fus = cr.monde === 'espace';
      p.textContent = cmd ? cmd.hab.nom + ' est super content ! ⭐ +1' :
        (bateau ? (nouvelle ? 'Ton bateau « ' + cr.nom + ' » part au port !' : 'Ton bateau est mis à jour !') :
        auto ? (nouvelle ? 'Ta voiture « ' + cr.nom + ' » part au garage !' : 'Ta voiture est mise à jour !') :
        robot ? (nouvelle ? 'Ton robot « ' + cr.nom + ' » part au labo !' : 'Ton robot est mis à jour !') :
        fus ? (nouvelle ? 'Ta fusée « ' + cr.nom + ' » est prête à partir !' : 'Ta fusée est mise à jour !') :
        (nouvelle ? 'Ta construction part dans ta ville !' : 'Ta construction est mise à jour !'));
      b.appendChild(p);
    }, [
      cr.monde === 'port' ?
        { txt: '⛵ VOIR AU PORT', cls: 'bleu', action: function () { G.etat.port.focus = cr.id; App.aller('port'); } } :
      cr.monde === 'garage' ?
        { txt: '🏁 À LA COURSE', cls: 'bleu', action: function () { G.etat.circuit.focus = cr.id; App.aller('garage'); } } :
      cr.monde === 'labo' ?
        { txt: '🧪 AU LABO', cls: 'bleu', action: function () { G.etat.labo.robot = cr.id; App.aller('labo'); } } :
      cr.monde === 'espace' ?
        { txt: '🪐 DANS L\'ESPACE', cls: 'bleu', action: function () { G.etat.espace.fusee = cr.id; App.aller('espace'); } } :
        { txt: '🏙️ VOIR EN VILLE', cls: 'bleu', action: function () { G.etat.ville.focus = cr.id; App.aller('ville'); } },
      { txt: '🔨 CONTINUER', cls: '' },
      { txt: '✨ NOUVELLE', cls: 'vert', action: function () { G.atelier.vider(); } }
    ]);
    confettis(); G.son.tada();
    G.dire(cmd ? 'Bravo Gabriel le Professionnel ! ' + cmd.hab.nom + ' est super content !' :
      (cr.monde === 'port' && nouvelle ? 'Bravo capitaine ! Ton bateau s\'appelle ' + cr.nom + ' !' :
      (cr.monde === 'garage' && nouvelle ? 'Bravo champion ! Ta voiture s\'appelle ' + cr.nom + ' !' :
      (cr.monde === 'labo' && nouvelle ? 'Bravo inventeur ! Ton robot s\'appelle ' + cr.nom + ' !' : cr.monde === 'espace' && nouvelle ? 'Bravo astronaute ! Ta fusée s\'appelle ' + cr.nom + ' !' : 'Bravo Gabriel le Professionnel !'))));
  };

  /* ---------- accueil ---------- */
  function rendreAccueil() {
    var av = document.getElementById('avatar'); av.innerHTML = '';
    var k = G.canvasHD(130, 150); G.dessinerHabitant(k.ctx, G.gabriel, 65, 145, 38, 0, { casque: true, content: true }); av.appendChild(k.cv);
    document.getElementById('nb-etoiles').textContent = G.etat.etoiles;
    document.getElementById('nb-creations').textContent = G.etat.creations.length;

    var ld = document.getElementById('liste-diplomes'); ld.innerHTML = '';
    G.diplomesListe.forEach(function (d) {
      var gagne = !!G.etat.diplomes[d.id];
      var el = document.createElement('div'); el.className = 'diplome' + (gagne ? '' : ' verrou');
      var kc = G.canvasHD(70, 80); G.dessinerMedaille(kc.ctx, 35, 52, 24, d, gagne); el.appendChild(kc.cv);
      var s = document.createElement('span'); s.textContent = d.nom; el.appendChild(s);
      el.addEventListener('click', function () {
        G.son.clic();
        G.dire(gagne ? 'Diplôme ' + d.nom.toLowerCase() + ' ! Bravo !' : 'Pour gagner ce diplôme : ' + d.aide.toLowerCase());
      });
      ld.appendChild(el);
    });

    var lm = document.getElementById('liste-mondes'); lm.innerHTML = '';
    G.mondes.forEach(function (m) {
      var el = document.createElement('div'); el.className = 'monde' + (m.ouvert ? ' ouvert' : '');
      el.innerHTML = '<div class="m-emo">' + m.emo + '</div><div class="m-nom">' + m.nom + '</div><div class="m-etat">' + (m.ouvert ? '✔ OUVERT' : '🔒 BIENTÔT') + '</div>';
      el.addEventListener('click', function () {
        G.son.clic();
        if (m.ouvert) { G.dire(m.nom.toLowerCase() + ' ! ' + m.idee); App.aller(m.id === 'port' || m.id === 'garage' || m.id === 'labo' || m.id === 'pate' || m.id === 'espace' ? m.id : 'atelier'); }
        else G.dire(m.nom.toLowerCase() + ' arrive bientôt ! ' + m.idee);
      });
      lm.appendChild(el);
    });
  }

  /* ---------- espace parents (appui long) ---------- */
  function initParents() {
    var b = document.getElementById('btn-parents'), minuteur = null;
    function deb(e) { e.preventDefault(); b.classList.add('presse'); minuteur = setTimeout(function () { b.classList.remove('presse'); ouvrirParents(); }, 1500); }
    function fin() { clearTimeout(minuteur); b.classList.remove('presse'); }
    b.addEventListener('touchstart', deb, { passive: false }); b.addEventListener('touchend', fin); b.addEventListener('touchcancel', fin);
    b.addEventListener('mousedown', deb); b.addEventListener('mouseup', fin); b.addEventListener('mouseleave', fin);
  }
  function ouvrirParents() {
    App.boite(function (bx) {
      bx.classList.add('parents');
      bx.innerHTML = '<h2>Espace parents</h2>' +
        '<div class="ligne"><button id="p-voix" class="btn-boite"></button><button id="p-son" class="btn-boite"></button></div>' +
        '<p class="petit">Voix (les plus naturelles en haut) :</p>' +
        '<div class="ligne"><select id="p-voixnom" class="choix-voix"></select></div>' +
        '<div class="ligne"><button id="p-lent" class="btn-boite">🐢 Plus lent</button><button id="p-tester" class="btn-boite bleu">▶ Tester</button><button id="p-vite" class="btn-boite">🐇 Plus vite</button></div>' +
        '<p class="petit">Astuce iPad : Réglages › Accessibilité › Parole (ou Contenu énoncé) › Voix › Français : téléchargez une voix « améliorée », gratuite et bien plus douce, puis choisissez-la ici.</p>' +
        '<p class="petit">Sauvegarde : copiez ce texte et gardez-le (Notes, mail…).</p>' +
        '<textarea id="p-export" class="defile" readonly></textarea>' +
        '<div class="ligne"><button id="p-copier" class="btn-boite bleu">Copier</button></div>' +
        '<p class="petit">Restaurer : collez une sauvegarde ici.</p>' +
        '<textarea id="p-import" class="defile" placeholder="Collez la sauvegarde ici"></textarea>' +
        '<div class="ligne"><button id="p-restaurer" class="btn-boite vert">Restaurer</button><button id="p-effacer" class="btn-boite rouge">Tout effacer</button></div>' +
        '<p class="petit">Installer sur l\'iPad : Safari › Partager › « Sur l\'écran d\'accueil ». Version ' + G.VERSION + '.</p>';
      var ex = bx.querySelector('#p-export'); ex.value = JSON.stringify(G.etat, G.remplaceur);
      function maj() {
        bx.querySelector('#p-voix').textContent = G.etat.reglages.voix ? '🗣️ Voix : OUI' : '🗣️ Voix : NON';
        bx.querySelector('#p-son').textContent = G.etat.reglages.son ? '🔊 Sons : OUI' : '🔇 Sons : NON';
      }
      maj();
      var sel = bx.querySelector('#p-voixnom'), liste = G.listeVoixFr(), actuelle = G.voixFr();
      if (!liste.length) { var o0 = document.createElement('option'); o0.textContent = 'Aucune voix française trouvée'; sel.appendChild(o0); }
      liste.forEach(function (v) {
        var o = document.createElement('option'); o.value = v.name; o.textContent = v.name + ' (' + v.lang + ')';
        if (actuelle && actuelle.name === v.name) o.selected = true;
        sel.appendChild(o);
      });
      var tester = function () { G.dire('Bonjour Gabriel le Professionnel ! Ta maison s\'allume, bravo !'); };
      sel.addEventListener('change', function () { G.etat.reglages.voixNom = sel.value; G._voix = null; G.sauver(); tester(); });
      bx.querySelector('#p-tester').addEventListener('click', tester);
      bx.querySelector('#p-lent').addEventListener('click', function () { G.etat.reglages.vitesse = Math.max(0.6, (G.etat.reglages.vitesse || 0.9) - 0.1); G.sauver(); tester(); });
      bx.querySelector('#p-vite').addEventListener('click', function () { G.etat.reglages.vitesse = Math.min(1.2, (G.etat.reglages.vitesse || 0.9) + 0.1); G.sauver(); tester(); });
      bx.querySelector('#p-voix').addEventListener('click', function () { G.etat.reglages.voix = !G.etat.reglages.voix; G.sauver(); maj(); });
      bx.querySelector('#p-son').addEventListener('click', function () { G.etat.reglages.son = !G.etat.reglages.son; G.sauver(); maj(); });
      bx.querySelector('#p-copier').addEventListener('click', function () {
        ex.removeAttribute('readonly'); ex.focus(); ex.setSelectionRange(0, ex.value.length);
        try { document.execCommand('copy'); this.textContent = 'Copié ✔'; } catch (e) { this.textContent = 'Sélectionnez et copiez'; }
        ex.setAttribute('readonly', '');
      });
      bx.querySelector('#p-restaurer').addEventListener('click', function () {
        try {
          var e = JSON.parse(bx.querySelector('#p-import').value);
          if (!e || !e.creations) throw new Error('format');
          G.completer(e); G.sauver(); location.reload();
        } catch (err) { this.textContent = 'Sauvegarde invalide'; }
      });
      bx.querySelector('#p-effacer').addEventListener('click', function () {
        if (this.getAttribute('data-ok')) { try { localStorage.removeItem(G.CLE); } catch (e) { } location.reload(); }
        else { this.setAttribute('data-ok', '1'); this.textContent = 'Sûr ? Appuyez encore'; }
      });
    }, [{ txt: 'Fermer', cls: '' }]);
  }

  /* ---------- démarrage ---------- */
  function init() {
    G.charger();
    G.atelier.init(); G.ville.init(); G.port.init(); G.garage.init(); G.labo.init(); G.pate.init(); G.espace.init(); G.musee.init();
    Array.prototype.forEach.call(document.querySelectorAll('[data-aller]'), function (b) {
      b.addEventListener('click', function () { G.son.debloquer(); G.son.pop(); App.aller(b.getAttribute('data-aller')); });
    });
    initParents();
    var debloquer = function () { G.son.debloquer(); G.voixFr(); };
    document.addEventListener('touchend', debloquer); document.addEventListener('click', debloquer);
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = function () { G._voix = null; G.voixFr(); };
    document.addEventListener('touchmove', function (e) {
      var el = e.target;
      while (el && el !== document.body) { if (el.classList && el.classList.contains('defile')) return; el = el.parentNode; }
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    var redim = function () { G.atelier.redimensionner(); G.ville.redimensionner(); G.port.redimensionner(); G.garage.redimensionner(); G.labo.redimensionner(); G.pate.redimensionner(); G.espace.redimensionner(); };
    window.addEventListener('resize', redim);
    window.addEventListener('orientationchange', function () { setTimeout(redim, 300); });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
    G.nouvelleCommande();
    App.aller('accueil');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window.G);
