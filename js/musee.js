/* =========================================================
   LE MUSÉE : toutes les constructions de Gabriel
   ========================================================= */
(function (G) {
  'use strict';
  var M = G.musee = {};

  M.init = function () { };
  M.cacher = function () { };
  M.montrer = function () {
    var g = document.getElementById('grille-musee'); g.innerHTML = '';
    var crs = G.etat.creations;
    if (!crs.length) {
      var v = document.createElement('div'); v.className = 'musee-vide';
      v.innerHTML = '<div class="mv-emo">🖼️</div><p>Ton musée est encore vide.</p><p>Construis quelque chose dans l\'atelier,<br>puis appuie sur <b>C\'EST FINI !</b></p>';
      var b = document.createElement('button'); b.className = 'btn-boite vert'; b.textContent = '🔨 ALLER À L\'ATELIER';
      b.addEventListener('click', function () { G.app.aller('atelier'); });
      v.appendChild(b); g.appendChild(v);
      G.dire('Ton musée est encore vide');
      return;
    }
    crs.slice().reverse().forEach(function (cr) {
      var n = crs.indexOf(cr) + 1;
      var carte = document.createElement('div'); carte.className = 'carte';
      carte.appendChild(G.miniature(cr, 180, 140));
      var l = document.createElement('div'); l.className = 'carte-nom';
      l.textContent = cr.monde === 'port' ? '⛵ ' + (cr.nom || 'N° ' + n) + (cr.enVille ? '' : '  📦') :
        cr.monde === 'garage' ? '🏎️ ' + (cr.nom || 'N° ' + n) + (cr.enVille ? '' : '  📦') :
        cr.monde === 'labo' ? '🤖 ' + (cr.nom || 'N° ' + n) + (cr.enVille ? '' : '  📦') :
        cr.monde === 'espace' ? '🚀 ' + (cr.nom || 'N° ' + n) + (cr.enVille ? '' : '  📦') : 'N° ' + n + (cr.enVille ? '  🏙️' : '  📦');
      carte.appendChild(l);
      carte.addEventListener('click', function () { G.son.clic(); ouvrir(cr, n); });
      g.appendChild(carte);
    });
  };

  function ouvrir(cr, n) {
    G.app.boite(function (b) {
      var port = cr.monde === 'port', auto = cr.monde === 'garage', rob = cr.monde === 'labo', fus = cr.monde === 'espace';
      var h = document.createElement('h2'); h.textContent = port ? '⛵ ' + (cr.nom || 'Bateau N° ' + n) : (auto ? '🏎️ ' + (cr.nom || 'Voiture N° ' + n) : (rob ? '🤖 ' + (cr.nom || 'Robot N° ' + n) : fus ? '🚀 ' + (cr.nom || 'Fusée N° ' + n) : 'Construction N° ' + n)); b.appendChild(h);
      var m = G.miniature(cr, 340, 240); m.className = 'mini-grande'; b.appendChild(m);
      var p = document.createElement('p');
      p.textContent = port ? (cr.enVille ? 'Il navigue au port.' : 'Il est rangé au musée.') : (auto ? (cr.enVille ? 'Elle attend au garage.' : 'Elle est rangée au musée.') : rob ? (cr.enVille ? 'Il attend au labo.' : 'Il est rangé au musée.') : fus ? (cr.enVille ? 'Elle attend à la base spatiale.' : 'Elle est rangée au musée.') : (cr.enVille ? 'Elle est dans ta ville.' : 'Elle est rangée au musée.'));
      b.appendChild(p);
    }, [
      { txt: '🔨 MODIFIER', cls: 'vert', action: function () { G.atelier.charger(cr); G.app.aller(cr.monde === 'port' ? 'naval' : (cr.monde === 'garage' ? 'mecano' : (cr.monde === 'labo' ? 'robots' : (cr.monde === 'espace' ? 'fusees' : 'atelier')))); } },
      { txt: cr.enVille ? '📦 RANGER' : (cr.monde === 'port' ? '⛵ AU PORT' : (cr.monde === 'garage' ? '🏁 AU GARAGE' : (cr.monde === 'labo' ? '🧪 AU LABO' : cr.monde === 'espace' ? '🪐 ESPACE' : '🏙️ EN VILLE'))), cls: 'bleu', action: function () {
        cr.enVille = !cr.enVille;
        if (!cr.enVille) libererHabitants(cr.id);
        else if (cr.monde === 'port') G.etat.port.focus = cr.id;
        else if (cr.monde === 'garage') G.etat.circuit.focus = cr.id;
        else if (cr.monde === 'labo') G.etat.labo.robot = cr.id;
        else if (cr.monde === 'espace') G.etat.espace.fusee = cr.id;
        else G.etat.ville.focus = cr.id;
        G.sauver(); M.montrer(); G.dire(cr.enVille ? (cr.monde === 'port' ? 'Direction le port !' : (cr.monde === 'garage' ? 'Direction le garage !' : (cr.monde === 'labo' ? 'Direction le labo !' : cr.monde === 'espace' ? 'Direction la base spatiale !' : 'Direction la ville !'))) : 'Rangé au musée');
      } },
      { txt: '🗑️ JETER', cls: 'rouge', action: function () {
        G.app.confirmer('Jeter cette construction ?', function () {
          var i = G.etat.creations.indexOf(cr);
          if (i >= 0) G.etat.creations.splice(i, 1);
          libererHabitants(cr.id);
          if (G.etat.atelier.source === cr.id) G.etat.atelier.source = null;
          if (G.etat.naval.source === cr.id) G.etat.naval.source = null;
          if (G.etat.garage.source === cr.id) G.etat.garage.source = null;
          if (G.etat.robotique.source === cr.id) G.etat.robotique.source = null;
          if (G.etat.labo.robot === cr.id) G.etat.labo.robot = null;
          if (G.etat.spatial.source === cr.id) G.etat.spatial.source = null;
          if (G.etat.espace.fusee === cr.id) G.etat.espace.fusee = null;
          G.etat.circuit.depart = G.etat.circuit.depart.filter(function (id) { return id !== cr.id; });
          G.son.gomme(); G.sauver(); M.montrer();
        });
      } },
      { txt: '✖ FERMER', cls: '' }
    ]);
  }
  function libererHabitants(id) {
    G.etat.habitants.forEach(function (h) { if (h.ou && h.ou.id === id) h.ou = null; });
  }
})(window.G);
