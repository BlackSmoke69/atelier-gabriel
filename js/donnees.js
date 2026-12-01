/* =========================================================
   L'Atelier de Gabriel le Professionnel — CATALOGUE
   Pour faire évoluer le jeu : on ajoute ici des pièces,
   des couleurs, des diplômes, des commandes ou des mondes.
   ========================================================= */
window.G = window.G || {};
(function (G) {
  'use strict';

  G.VERSION = '1.6';

  G.couleurs = [
    { mot: 'ROUGE', hex: '#E53935' }, { mot: 'ORANGE', hex: '#FB8C00' },
    { mot: 'JAUNE', hex: '#FDD835' }, { mot: 'VERT', hex: '#43A047' },
    { mot: 'BLEU', hex: '#1E88E5' }, { mot: 'CIEL', hex: '#4FC3F7' },
    { mot: 'VIOLET', hex: '#8E24AA' }, { mot: 'ROSE', hex: '#EC407A' },
    { mot: 'MARRON', hex: '#8D6E63' }, { mot: 'GRIS', hex: '#90A4AE' },
    { mot: 'BLANC', hex: '#FAFAFA' }, { mot: 'NOIR', hex: '#424242' }
  ];
  /* couleurs métallisées : seulement au garage, elles brillent */
  G.couleursGarage = [
    { mot: 'OR', hex: '#D4A72C' }, { mot: 'ARGENT', hex: '#B8C4CC' },
    { mot: 'BRONZE', hex: '#B87333' }, { mot: 'ROUGE BRILLANT', hex: '#C62828' }
  ];
  G.estMetal = function (hex) { return hex === '#D4A72C' || hex === '#B8C4CC' || hex === '#B87333' || hex === '#C62828'; };

  /* w, h = taille en cases. dessin = fonction de dessin (moteur.js).
     cat = onglet du bac. roue = compte comme roue. elec = électrique. */
  G.pieces = {
    bloc:       { mot: 'BLOC',          w: 1, h: 1, dessin: 'brique',  couleur: '#E53935', cat: 'construire' },
    brique:     { mot: 'BRIQUE',        w: 2, h: 1, dessin: 'brique',  couleur: '#1E88E5', cat: 'construire' },
    grande:     { mot: 'GRANDE BRIQUE', w: 4, h: 1, dessin: 'brique',  couleur: '#43A047', cat: 'construire' },
    pilier:     { mot: 'PILIER',        w: 1, h: 3, dessin: 'brique',  couleur: '#FDD835', cat: 'construire' },
    planche:    { mot: 'PLANCHE',       w: 4, h: 1, dessin: 'planche', couleur: '#A1887F', cat: 'construire' },
    toit:       { mot: 'TOIT',          w: 2, h: 1, dessin: 'toit',    couleur: '#D84315', cat: 'construire' },
    grandtoit:  { mot: 'GRAND TOIT',    w: 4, h: 2, dessin: 'toit',    couleur: '#6D4C41', cat: 'construire' },
    fenetre:    { mot: 'FENÊTRE',       w: 1, h: 1, dessin: 'fenetre', couleur: '#FAFAFA', cat: 'construire' },
    porte:      { mot: 'PORTE',         w: 1, h: 2, dessin: 'porte',   couleur: '#8D6E63', cat: 'construire' },
    drapeau:    { mot: 'DRAPEAU',       w: 1, h: 1, dessin: 'drapeau', couleur: '#E53935', cat: 'construire' },

    poutre:     { mot: 'POUTRE',        w: 4, h: 1, dessin: 'poutre',  couleur: '#90A4AE', cat: 'machines' },
    montant:    { mot: 'MONTANT',       w: 1, h: 4, dessin: 'poutre',  couleur: '#90A4AE', cat: 'machines' },
    roue:       { mot: 'ROUE',          w: 1, h: 1, dessin: 'roue',    couleur: '#90A4AE', cat: 'machines', roue: true },
    granderoue: { mot: 'GRANDE ROUE',   w: 2, h: 2, dessin: 'roue',    couleur: '#FDD835', cat: 'machines', roue: true },
    helice:     { mot: 'HÉLICE',        w: 1, h: 1, dessin: 'helice',  couleur: '#EC407A', cat: 'machines' },

    pile:       { mot: 'PILE',          w: 2, h: 1, dessin: 'pile',    couleur: '#43A047', cat: 'elec', elec: true },
    ampoule:    { mot: 'AMPOULE',       w: 1, h: 1, dessin: 'ampoule', couleur: '#9E9E9E', cat: 'elec', elec: true },
    moteur:     { mot: 'MOTEUR',        w: 1, h: 1, dessin: 'moteur',  couleur: '#1E88E5', cat: 'elec', elec: true },
    bouton:     { mot: 'BOUTON',        w: 1, h: 1, dessin: 'bouton',  couleur: '#78909C', cat: 'elec', elec: true },
    sirene:     { mot: 'SIRÈNE',        w: 1, h: 1, dessin: 'sirene',  couleur: '#E53935', cat: 'elec', elec: true },

    /* ---- LE PORT : pièces du chantier naval ---- */
    coque:       { mot: 'COQUE',          w: 4, h: 1, dessin: 'coque',     couleur: '#1E88E5', cat: 'bateau', poids: 2, flotte: 14 },
    grandecoque: { mot: 'GRANDE COQUE',   w: 6, h: 2, dessin: 'coque',     couleur: '#E53935', cat: 'bateau', poids: 5, flotte: 40 },
    bouee:       { mot: 'BOUÉE',          w: 1, h: 1, dessin: 'bouee',     couleur: '#E53935', cat: 'bateau', poids: 0.3, flotte: 3 },
    mat:         { mot: 'MÂT',            w: 1, h: 4, dessin: 'mat',       couleur: '#8D6E63', cat: 'bateau', poids: 1 },
    voile:       { mot: 'VOILE',          w: 2, h: 3, dessin: 'voile',     couleur: '#FAFAFA', cat: 'bateau', poids: 0.6 },
    petitevoile: { mot: 'PETITE VOILE',   w: 1, h: 2, dessin: 'voile',     couleur: '#FDD835', cat: 'bateau', poids: 0.3 },
    cabine:      { mot: 'CABINE',         w: 3, h: 2, dessin: 'cabine',    couleur: '#FAFAFA', cat: 'bateau', poids: 3 },
    hublot:      { mot: 'HUBLOT',         w: 1, h: 1, dessin: 'hublot',    couleur: '#FB8C00', cat: 'bateau', poids: 0.3 },
    cheminee:    { mot: 'CHEMINÉE',       w: 1, h: 2, dessin: 'cheminee',  couleur: '#E53935', cat: 'bateau', poids: 1 },
    helmarine:   { mot: 'HÉLICE DE BATEAU', w: 1, h: 1, dessin: 'helmarine', couleur: '#FDD835', cat: 'bateau', poids: 0.4 },
    ancre:       { mot: 'ANCRE',          w: 1, h: 1, dessin: 'ancre',     couleur: '#455A64', cat: 'bateau', poids: 1.5 },
    barre:       { mot: 'BARRE',          w: 1, h: 1, dessin: 'barre',     couleur: '#8D6E63', cat: 'bateau', poids: 0.4 },
    jet:         { mot: "JET D'EAU",      w: 1, h: 1, dessin: 'jet',       couleur: '#E53935', cat: 'bateau', elec: true, poids: 0.6 },

    /* ---- LE GARAGE : pièces des voitures ---- */
    chassis:     { mot: 'CHÂSSIS',        w: 4, h: 1, dessin: 'chassis',     couleur: '#424242', cat: 'auto', poids: 2 },
    carrosserie: { mot: 'CARROSSERIE',    w: 3, h: 1, dessin: 'carrosserie', couleur: '#E53935', cat: 'auto', poids: 1.5 },
    capot:       { mot: 'CAPOT',          w: 2, h: 1, dessin: 'capot',       couleur: '#E53935', cat: 'auto', poids: 1 },
    parebrise:   { mot: 'PARE-BRISE',     w: 1, h: 1, dessin: 'parebrise',   couleur: '#424242', cat: 'auto', poids: 0.4 },
    volant:      { mot: 'VOLANT',         w: 1, h: 1, dessin: 'volant',      couleur: '#424242', cat: 'auto', poids: 0.3 },
    aileron:     { mot: 'AILERON',        w: 2, h: 1, dessin: 'aileron',     couleur: '#FDD835', cat: 'auto', poids: 0.4 },
    roueauto:    { mot: 'ROUE DE COURSE', w: 1, h: 1, dessin: 'roueauto',    couleur: '#D4A72C', cat: 'auto', poids: 0.6, roue: true },
    pneu:        { mot: 'GROS PNEU',      w: 2, h: 2, dessin: 'pneu',        couleur: '#E53935', cat: 'auto', poids: 2, roue: true },
    phareauto:   { mot: 'PHARE',          w: 1, h: 1, dessin: 'phareauto',   couleur: '#FAFAFA', cat: 'auto', poids: 0.3, elec: true },
    turbo:       { mot: 'TURBO',          w: 1, h: 1, dessin: 'turbo',       couleur: '#B8C4CC', cat: 'auto', poids: 1, elec: true },
    pot:         { mot: "POT D'ÉCHAPPEMENT", w: 1, h: 1, dessin: 'pot',      couleur: '#B8C4CC', cat: 'auto', poids: 0.4 },
    numero:      { mot: 'NUMÉRO',         w: 1, h: 1, dessin: 'numero',      couleur: '#FAFAFA', cat: 'auto', poids: 0.1 },
    benne:       { mot: 'BENNE',          w: 3, h: 2, dessin: 'benne',       couleur: '#FB8C00', cat: 'auto', poids: 3 },

    /* ---- LE LABO : pièces des robots ---- */
    tete:        { mot: 'TÊTE DE ROBOT',  w: 2, h: 2, dessin: 'tete',        couleur: '#B8C4CC', cat: 'robot', poids: 2 },
    corps:       { mot: 'CORPS DE ROBOT', w: 2, h: 2, dessin: 'corps',       couleur: '#1E88E5', cat: 'robot', poids: 3 },
    antenne:     { mot: 'ANTENNE',        w: 1, h: 1, dessin: 'antenne',     couleur: '#E53935', cat: 'robot', poids: 0.2, elec: true },
    yeux:        { mot: 'YEUX LUMINEUX',  w: 1, h: 1, dessin: 'yeux',        couleur: '#00E5FF', cat: 'robot', poids: 0.3, elec: true },
    ecran:       { mot: 'ÉCRAN',          w: 1, h: 1, dessin: 'ecran',       couleur: '#B8C4CC', cat: 'robot', poids: 0.5, elec: true },
    capteur:     { mot: 'CAPTEUR',        w: 1, h: 1, dessin: 'capteur',     couleur: '#43A047', cat: 'robot', poids: 0.4, elec: true },
    bras:        { mot: 'BRAS',           w: 1, h: 2, dessin: 'bras',        couleur: '#B8C4CC', cat: 'robot', poids: 1 },
    pince:       { mot: 'PINCE',          w: 1, h: 1, dessin: 'pince',       couleur: '#FB8C00', cat: 'robot', poids: 0.5 },
    ressort:     { mot: 'RESSORT',        w: 1, h: 1, dessin: 'ressort',     couleur: '#B8C4CC', cat: 'robot', poids: 0.5 },
    chenille:    { mot: 'CHENILLE',       w: 2, h: 1, dessin: 'chenille',    couleur: '#FDD835', cat: 'robot', poids: 2, roue: true },

    /* ---- L'ESPACE : pièces des fusées ---- */
    coiffe:      { mot: 'NEZ DE FUSÉE',   w: 2, h: 2, dessin: 'coiffe',      couleur: '#E53935', cat: 'fusee', poids: 1 },
    capsule:     { mot: 'CAPSULE',        w: 2, h: 2, dessin: 'capsule',     couleur: '#FAFAFA', cat: 'fusee', poids: 2 },
    reservoir:   { mot: 'RÉSERVOIR',      w: 2, h: 2, dessin: 'reservoir',   couleur: '#FAFAFA', cat: 'fusee', poids: 2.5 },
    reacteur:    { mot: 'RÉACTEUR',       w: 2, h: 1, dessin: 'reacteur',    couleur: '#B8C4CC', cat: 'fusee', poids: 1.5 },
    booster:     { mot: 'BOOSTER',        w: 1, h: 3, dessin: 'booster',     couleur: '#FAFAFA', cat: 'fusee', poids: 1.5 },
    derive:      { mot: 'AILERON DE FUSÉE', w: 1, h: 2, dessin: 'derive',    couleur: '#E53935', cat: 'fusee', poids: 0.5 },
    panneau:     { mot: 'PANNEAU SOLAIRE', w: 3, h: 1, dessin: 'panneau',    couleur: '#B8C4CC', cat: 'fusee', poids: 0.5 },
    parabole:    { mot: 'PARABOLE',       w: 1, h: 1, dessin: 'parabole',    couleur: '#FAFAFA', cat: 'fusee', poids: 0.3 }
  };

  /* Poids des pièces du chantier (une coque porte 14, une grande coque 40).
     La planche flotte un peu : on peut faire un radeau ! */
  var POIDS = { bloc: 1, brique: 2, grande: 4, pilier: 3, planche: 1.5, toit: 1.5, grandtoit: 4, fenetre: 0.6, porte: 1.2, drapeau: 0.2,
    poutre: 3, montant: 3, roue: 0.8, granderoue: 2.5, helice: 0.3, pile: 2, ampoule: 0.4, moteur: 1.5, bouton: 0.4, sirene: 0.5 };
  Object.keys(POIDS).forEach(function (k) { G.pieces[k].poids = POIDS[k]; });
  G.pieces.planche.flotte = 5;

  G.onglets = [
    { id: 'construire', emo: '🧱', mot: 'construire' },
    { id: 'machines', emo: '⚙️', mot: 'machines' },
    { id: 'elec', emo: '⚡', mot: 'électricité' }
  ];
  G.ongletsGarage = [
    { id: 'auto', emo: '🚗', mot: 'voitures' },
    { id: 'construire', emo: '🧱', mot: 'construire' },
    { id: 'machines', emo: '⚙️', mot: 'machines' },
    { id: 'elec', emo: '⚡', mot: 'électricité' }
  ];
  G.ongletsLabo = [
    { id: 'robot', emo: '🤖', mot: 'robots' },
    { id: 'construire', emo: '🧱', mot: 'construire' },
    { id: 'machines', emo: '⚙️', mot: 'machines' },
    { id: 'elec', emo: '⚡', mot: 'électricité' }
  ];
  G.ongletsEspace = [
    { id: 'fusee', emo: '🚀', mot: 'fusées' },
    { id: 'construire', emo: '🧱', mot: 'construire' },
    { id: 'machines', emo: '⚙️', mot: 'machines' },
    { id: 'elec', emo: '⚡', mot: 'électricité' }
  ];
  G.ongletsPort = [
    { id: 'bateau', emo: '⚓', mot: 'bateaux' },
    { id: 'construire', emo: '🧱', mot: 'construire' },
    { id: 'machines', emo: '⚙️', mot: 'machines' },
    { id: 'elec', emo: '⚡', mot: 'électricité' }
  ];

  G.filsCouleurs = ['#E53935', '#1E88E5', '#FDD835', '#43A047', '#212121'];

  G.diplomesListe = [
    { id: 'tours', nom: 'Pro des tours', icone: 'pilier', aide: 'Construis une tour très haute' },
    { id: 'peinture', nom: 'Pro de la peinture', icone: 'bloc', aide: 'Peins dix pièces' },
    { id: 'artiste', nom: 'Pro du dessin', icone: 'drapeau', aide: 'Dessine avec le crayon' },
    { id: 'lumiere', nom: 'Pro de la lumière', icone: 'ampoule', aide: 'Allume une ampoule avec une pile et des fils' },
    { id: 'moteur', nom: 'Pro des moteurs', icone: 'moteur', aide: 'Fais tourner un moteur' },
    { id: 'maisons', nom: 'Pro des maisons', icone: 'porte', aide: 'Construis trois maisons avec une porte' },
    { id: 'vehicules', nom: 'Pro des véhicules', icone: 'granderoue', aide: 'Construis un véhicule qui roule tout seul' },
    { id: 'nuit', nom: 'Pro de la nuit', icone: 'lune', aide: 'Allume une maison la nuit' },
    { id: 'commandes', nom: 'Pro des commandes', icone: 'etoile', aide: 'Réussis cinq commandes des habitants' },
    { id: 'constructeur', nom: 'Grand constructeur', icone: 'brique', aide: 'Fais dix constructions' },
    { id: 'flotte', nom: 'Pro des bateaux', icone: 'coque', aide: 'Fais flotter un bateau au chantier naval' },
    { id: 'voile', nom: 'Pro de la voile', icone: 'voile', aide: 'Fais avancer un voilier avec le vent' },
    { id: 'phare', nom: 'Pro du phare', icone: 'phare', aide: 'Allume le phare la nuit' },
    { id: 'capitaine', nom: 'Capitaine Gabriel', icone: 'barre', aide: 'Fais monter trois marins sur tes bateaux' },
    { id: 'garage', nom: 'Pro des voitures', icone: 'roueauto', aide: 'Construis une voiture au garage' },
    { id: 'course', nom: 'Champion de course', icone: 'coupe', aide: 'Gagne une course contre la Fusée Grise' },
    { id: 'tremplin', nom: 'Pro du saut', icone: 'aileron', aide: 'Fais sauter une voiture sur un tremplin' },
    { id: 'lavage', nom: 'Pro du lavage', icone: 'bulles', aide: 'Lave une voiture pleine de boue' },
    { id: 'robot', nom: 'Pro des robots', icone: 'tete', aide: 'Construis un robot au labo' },
    { id: 'programme', nom: 'Petit programmeur', icone: 'ecran', aide: 'Réussis une mission du labo' },
    { id: 'savant', nom: 'Grand savant', icone: 'antenne', aide: 'Réussis six missions du labo' },
    { id: 'genie', nom: 'Génie du code', icone: 'capteur', aide: 'Réussis les douze missions du labo' },
    { id: 'pate', nom: 'Pro de la pâte', icone: 'boule', aide: 'Donne vie à une sculpture en pâte à modeler' },
    { id: 'copieur', nom: 'Pro des modèles', icone: 'gabarit', aide: 'Réussis trois modèles en pâte à modeler' },
    { id: 'sculpteur', nom: 'Grand sculpteur', icone: 'sculpteur', aide: 'Réussis les huit modèles en pâte à modeler' },
    { id: 'collection', nom: 'Pro de la collection', icone: 'etagere', aide: "Range huit sculptures sur l'étagère" },
    { id: 'fusee', nom: 'Pro des fusées', icone: 'fuseeM', aide: 'Fais décoller une fusée à la base spatiale' },
    { id: 'lune', nom: 'Premier pas sur la Lune', icone: 'luneM', aide: 'Atterris sur la Lune' },
    { id: 'explorateur', nom: 'Grand explorateur', icone: 'saturne', aide: 'Visite les six planètes' },
    { id: 'cosmos', nom: "Chasseur d'étoiles", icone: 'filante', aide: "Attrape cinquante étoiles dans l'espace" }
  ];

  /* Les mondes : ouvert = jouable. Les autres sont la feuille de route. */
  G.mondes = [
    { id: 'chantier', nom: 'LE CHANTIER', emo: '🏗️', ouvert: true, idee: 'Tours, maisons et lumière' },
    { id: 'port', nom: 'LE PORT', emo: '⛵', ouvert: true, idee: 'Des bateaux qui flottent, un phare' },
    { id: 'garage', nom: 'LE GARAGE', emo: '🏎️', ouvert: true, idee: 'Voitures, rampes et courses' },
    { id: 'labo', nom: 'LE LABO', emo: '🤖', ouvert: true, idee: 'Des robots à programmer avec des flèches' },
    { id: 'pate', nom: 'LA PÂTE À MODELER', emo: '🟠', ouvert: true, idee: 'Des sculptures en pâte qui prennent vie' },
    { id: 'espace', nom: "L'ESPACE", emo: '🚀', ouvert: true, idee: 'Fusées et voyages sur les planètes' }
  ];

  /* Commandes des habitants : texte en MAJUSCULES pour les mots-clés à lire. */
  G.commandesListe = [
    { id: 'maison', texte: 'une MAISON avec une PORTE', test: function (cr) { return G.compte(cr, 'porte') > 0; } },
    { id: 'tour', texte: 'une TOUR très HAUTE', test: function (cr) { return cr.h >= 7; } },
    { id: 'voiture', texte: 'une VOITURE avec des ROUES', test: function (cr) { return G.typeCreation(cr) === 'vehicule'; } },
    { id: 'lumiere', texte: "une MAISON qui S'ALLUME", test: function (cr) { return G.compte(cr, 'porte') > 0 && G.aAllume(cr, 'ampoule'); } },
    { id: 'rouge', texte: 'quelque chose de ROUGE', test: function (cr) { return G.partCouleur(cr, '#E53935'); } },
    { id: 'bleu', texte: 'quelque chose de BLEU', test: function (cr) { return G.partCouleur(cr, '#1E88E5'); } },
    { id: 'jaune', texte: 'quelque chose de JAUNE', test: function (cr) { return G.partCouleur(cr, '#FDD835'); } },
    { id: 'camion', texte: 'un CAMION avec un MOTEUR', test: function (cr) { return G.typeCreation(cr) === 'vehicule' && G.aAllume(cr, 'moteur'); } },
    { id: 'drapeau', texte: 'un DRAPEAU tout en HAUT', test: function (cr) { return cr.pieces.some(function (p) { return p.type === 'drapeau' && p.y === 0; }); } },
    { id: 'pompiers', texte: 'un camion de POMPIERS avec une SIRÈNE', test: function (cr) { return G.typeCreation(cr) === 'vehicule' && G.aAllume(cr, 'sirene'); } },
    { id: 'helice', texte: 'une machine avec une HÉLICE qui TOURNE', test: function (cr) { return G.compte(cr, 'helice') > 0 && G.aAllume(cr, 'moteur'); } },
    { id: 'fenetres', texte: 'une maison avec 4 FENÊTRES', test: function (cr) { return G.compte(cr, 'fenetre') >= 4; } },

    /* commandes des marins du port (lieu: 'port') */
    { id: 'voilier', lieu: 'port', texte: 'un BATEAU avec une VOILE', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'voile') + G.compte(cr, 'petitevoile') > 0; } },
    { id: 'bateaumoteur', lieu: 'port', texte: 'un BATEAU avec un MOTEUR qui marche', test: function (cr) { return G.estBateau(cr) && G.aAllume(cr, 'moteur'); } },
    { id: 'hublots', lieu: 'port', texte: 'un bateau avec 3 HUBLOTS', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'hublot') >= 3; } },
    { id: 'pompiermer', lieu: 'port', texte: "un bateau POMPIER avec un JET D'EAU", test: function (cr) { return G.estBateau(cr) && G.aAllume(cr, 'jet'); } },
    { id: 'cabine', lieu: 'port', texte: 'un bateau avec une CABINE', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'cabine') > 0; } },
    { id: 'grandbateau', lieu: 'port', texte: 'un TRÈS GRAND bateau', test: function (cr) { return G.estBateau(cr) && cr.w >= 8; } },
    { id: 'radeau', lieu: 'port', texte: 'un RADEAU en PLANCHES', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'planche') >= 2 && G.compte(cr, 'coque') + G.compte(cr, 'grandecoque') === 0; } },
    { id: 'fumee', lieu: 'port', texte: 'un bateau avec une CHEMINÉE qui FUME', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'cheminee') > 0 && G.aAllume(cr, 'moteur'); } },
    { id: 'ancre', lieu: 'port', texte: 'un bateau avec une ANCRE', test: function (cr) { return G.estBateau(cr) && G.compte(cr, 'ancre') > 0; } },
    { id: 'bateaurouge', lieu: 'port', texte: 'un bateau tout ROUGE', test: function (cr) { return G.estBateau(cr) && G.partCouleur(cr, '#E53935'); } },

    /* commandes des pilotes du garage (lieu: 'garage') */
    { id: 'voiturecourse', lieu: 'garage', texte: 'une VOITURE DE COURSE avec un AILERON', test: function (cr) { return G.estVoiture(cr) && G.compte(cr, 'aileron') > 0; } },
    { id: 'turbo', lieu: 'garage', texte: 'une voiture avec un TURBO qui marche', test: function (cr) { return G.estVoiture(cr) && G.aAllume(cr, 'turbo'); } },
    { id: 'monster', lieu: 'garage', texte: 'un MONSTER TRUCK avec des GROS PNEUS', test: function (cr) { return G.estVoiture(cr) && G.compte(cr, 'pneu') >= 2; } },
    { id: 'phares', lieu: 'garage', texte: 'une voiture avec des PHARES allumés', test: function (cr) { return G.estVoiture(cr) && G.aAllume(cr, 'phareauto'); } },
    { id: 'numero3', lieu: 'garage', texte: 'une voiture avec le NUMÉRO 3', test: function (cr) { return G.estVoiture(cr) && cr.pieces.some(function (p) { return p.type === 'numero' && (p.num || 1) === 3; }); } },
    { id: 'benne', lieu: 'garage', texte: 'un CAMION avec une BENNE', test: function (cr) { return G.estVoiture(cr) && G.compte(cr, 'benne') > 0; } },
    { id: 'doree', lieu: 'garage', texte: 'une voiture en OR', test: function (cr) { return G.estVoiture(cr) && G.partCouleur(cr, '#D4A72C'); } },
    { id: 'rapide', lieu: 'garage', texte: 'une voiture TRÈS RAPIDE', test: function (cr) { return G.estVoiture(cr) && G.voiture(cr).etoiles >= 4; } },
    { id: 'longue', lieu: 'garage', texte: 'une TRÈS LONGUE voiture', test: function (cr) { return G.estVoiture(cr) && cr.w >= 8; } },
    { id: 'volant', lieu: 'garage', texte: 'une voiture avec un VOLANT et un PARE-BRISE', test: function (cr) { return G.estVoiture(cr) && G.compte(cr, 'volant') > 0 && G.compte(cr, 'parebrise') > 0; } }
  ];
  G.nomsVoitures = ["L'Éclair", 'La Tornade', 'Le Guépard', 'La Comète', 'Le Bolide', 'La Foudre', 'Le Cyclone', 'La Flèche',
    'Le Météore', 'La Panthère', 'Le Zigzag', 'La Vroumette', 'Le Tonnerre', 'La Fusée Rouge', 'Le Kangourou', 'La Coccinelle'];
  G.phrasesPilotes = ['Vroum vroum !', 'Prêt pour la course !', 'Je veux aller vite !', 'Attention au tremplin !', 'Bonjour champion !', 'Tu me prêtes ta voiture ?'];

  /* ---------- la pâte à modeler ---------- */
  G.couleursPate = ['#E53935', '#FB8C00', '#FDD835', '#7CB342', '#2E7D32', '#4FC3F7', '#1E88E5', '#8E24AA', '#F48FB1', '#8D6E63', '#FAFAFA', '#37474F'];
  G.nomsPate = ['Patouf', 'Gloubi', 'Mollo', 'Bidule', 'Pâtou', 'Flanby', 'Gélato', 'Gribouille', 'Moelleux', 'Zigoto', 'Tortillon', 'Pouf',
    'Gluglu', 'Rigolo', 'Choupi', 'Bulle', 'Nouille', 'Pépito', 'Guimauve', 'Boudinou', 'Frimousse', 'Patapouf', 'Mimolette', 'Spaghetto'];
  /* modèles à copier : c = rond, l = boudin (planche 1000 x 640) */
  G.modelesPate = [
    { id: 'bonhomme', nom: 'Bonhomme de neige', parts: [
      { o: 'c', x: 500, y: 455, r: 105, col: '#FAFAFA' }, { o: 'c', x: 500, y: 285, r: 75, col: '#FAFAFA' },
      { o: 'l', x: 505, y: 290, x2: 570, y2: 300, r: 13, col: '#FB8C00' }, { o: 'l', x: 440, y: 205, x2: 560, y2: 205, r: 14, col: '#37474F' },
      { o: 'l', x: 470, y: 180, x2: 530, y2: 180, r: 26, col: '#37474F' } ] },
    { id: 'chenille', nom: 'Chenille', parts: [
      { o: 'c', x: 260, y: 470, r: 50, col: '#7CB342' }, { o: 'c', x: 350, y: 450, r: 54, col: '#2E7D32' }, { o: 'c', x: 445, y: 470, r: 54, col: '#7CB342' },
      { o: 'c', x: 540, y: 450, r: 54, col: '#2E7D32' }, { o: 'c', x: 635, y: 470, r: 54, col: '#7CB342' }, { o: 'c', x: 740, y: 410, r: 70, col: '#FDD835' },
      { o: 'l', x: 720, y: 350, x2: 700, y2: 270, r: 9, col: '#37474F' }, { o: 'l', x: 765, y: 348, x2: 790, y2: 270, r: 9, col: '#37474F' } ] },
    { id: 'escargot', nom: 'Escargot', parts: [
      { o: 'l', x: 290, y: 520, x2: 700, y2: 520, r: 38, col: '#FDD835' }, { o: 'c', x: 520, y: 390, r: 125, col: '#8D6E63' },
      { o: 'l', x: 310, y: 500, x2: 270, y2: 380, r: 18, col: '#FDD835' }, { o: 'l', x: 280, y: 390, x2: 250, y2: 320, r: 7, col: '#FDD835' },
      { o: 'l', x: 290, y: 390, x2: 310, y2: 320, r: 7, col: '#FDD835' } ] },
    { id: 'soleil', nom: 'Soleil', parts: (function () {
      var p = [{ o: 'c', x: 500, y: 320, r: 120, col: '#FDD835' }];
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; p.push({ o: 'l', x: 500 + Math.cos(a) * 165, y: 320 + Math.sin(a) * 165, x2: 500 + Math.cos(a) * 250, y2: 320 + Math.sin(a) * 250, r: 20, col: '#FB8C00' }); }
      return p; })() },
    { id: 'champignon', nom: 'Champignon', parts: [
      { o: 'l', x: 500, y: 380, x2: 500, y2: 545, r: 55, col: '#FAFAFA' }, { o: 'l', x: 380, y: 310, x2: 620, y2: 310, r: 90, col: '#E53935' } ] },
    { id: 'fleur', nom: 'Fleur', parts: (function () {
      var p = [{ o: 'l', x: 500, y: 300, x2: 500, y2: 580, r: 15, col: '#2E7D32' }, { o: 'l', x: 505, y: 470, x2: 600, y2: 420, r: 25, col: '#7CB342' }];
      for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; p.push({ o: 'c', x: 500 + Math.cos(a) * 85, y: 220 + Math.sin(a) * 85, r: 50, col: '#F48FB1' }); }
      p.push({ o: 'c', x: 500, y: 220, r: 50, col: '#FDD835' });
      return p; })() },
    { id: 'tortue', nom: 'Tortue', parts: [
      { o: 'l', x: 380, y: 520, x2: 360, y2: 575, r: 28, col: '#7CB342' }, { o: 'l', x: 600, y: 520, x2: 620, y2: 575, r: 28, col: '#7CB342' },
      { o: 'l', x: 380, y: 470, x2: 620, y2: 470, r: 70, col: '#2E7D32' }, { o: 'c', x: 500, y: 420, r: 105, col: '#2E7D32' },
      { o: 'c', x: 700, y: 440, r: 55, col: '#7CB342' }, { o: 'l', x: 300, y: 490, x2: 250, y2: 510, r: 18, col: '#7CB342' } ] },
    { id: 'glace', nom: 'Glace', parts: [
      { o: 'l', x: 430, y: 400, x2: 500, y2: 580, r: 20, col: '#D7A86E' }, { o: 'l', x: 570, y: 400, x2: 500, y2: 580, r: 20, col: '#D7A86E' },
      { o: 'l', x: 470, y: 420, x2: 530, y2: 420, r: 30, col: '#D7A86E' }, { o: 'l', x: 440, y: 405, x2: 560, y2: 405, r: 22, col: '#D7A86E' },
      { o: 'c', x: 445, y: 340, r: 65, col: '#F48FB1' }, { o: 'c', x: 555, y: 340, r: 65, col: '#8D6E63' }, { o: 'c', x: 500, y: 250, r: 65, col: '#FAFAFA' },
      { o: 'c', x: 500, y: 175, r: 18, col: '#E53935' } ] }
  ];
  /* ---------- l'espace ---------- */
  G.nomsFusees = ['Comète', 'Étoile filante', 'Fusée Fusain', 'Astro', 'Galaxie', 'Météore', 'Zéphyr', 'Nova', 'Orbite', 'Pulsar',
    'Satellite', 'Cosmos', 'Super Gabriel', 'Lumière', 'Éclair', 'Voie lactée'];
  G.planetes = [
    { id: 'lune', nom: 'La Lune', le: 'la Lune', col: '#B0BEC5', col2: '#90A4AE', taches: true, taille: 0.055, alien: '#80CBC4',
      fait: 'Sur la Lune, on est tout léger : on saute très haut !', salut: 'Bloup ! Bienvenue sur la Lune, Gabriel !' },
    { id: 'mars', nom: 'Mars', le: 'Mars', col: '#E64A19', col2: '#BF360C', taches: true, taille: 0.06, alien: '#AED581',
      fait: 'Mars est toute rouge, à cause de sa poussière.', salut: 'Zip zip ! Tu veux jouer dans la poussière rouge ?' },
    { id: 'jupiter', nom: 'Jupiter', le: 'Jupiter', col: '#FFB74D', col2: '#D7A86E', bandes: true, taille: 0.085, alien: '#F48FB1',
      fait: 'Jupiter est la plus grosse planète de toutes !', salut: 'Bonjour petit astronaute ! Ici tout est géant !' },
    { id: 'saturne', nom: 'Saturne', le: 'Saturne', col: '#FFE082', col2: '#FFCA28', bandes: true, anneaux: true, taille: 0.07, alien: '#CE93D8',
      fait: 'Saturne a de beaux anneaux faits de glace et de cailloux.', salut: 'Youpi ! On fait du toboggan sur les anneaux ?' },
    { id: 'uranus', nom: 'Uranus', le: 'Uranus', col: '#80DEEA', col2: '#4DD0E1', taille: 0.06, alien: '#FFD54F',
      fait: 'Uranus tourne couchée sur le côté, comme un ballon qui roule.', salut: 'Brrr ! Il fait froid ici, mais je suis content de te voir !' },
    { id: 'neptune', nom: 'Neptune', le: 'Neptune', col: '#3F51B5', col2: '#283593', bandes: true, taille: 0.06, alien: '#FF8A65',
      fait: 'Sur Neptune, le vent souffle plus fort que partout ailleurs !', salut: 'Whoosh ! Tu es venu de si loin ! Bravo Gabriel !' }
  ];
  G.nomsRobots = ['Bipbip', 'Boulon', 'Zigzag', 'Pixel', 'Tournevis', 'Gadget', 'Clic-Clac', 'Robotine',
    'Ressort', 'Biscotte', 'Volt', 'Électro', 'Cosmo', 'Rouage', 'Tic-Tac', 'Patatras'];

  /* Missions du labo : 7 cases x 5. R = robot, B = batterie, # = caisse,
     o = boulon à ramasser, b = bouton, P = porte laser (le bouton l'ouvre). */
  G.missionsLabo = [
    { titre: 'Va jusqu\'à la batterie !', carte: ['.......', '.......', '.R...B.', '.......', '.......'] },
    { titre: 'Monte jusqu\'à la batterie !', carte: ['.......', '....B..', '.......', '.R.....', '.......'] },
    { titre: 'Attention à la caisse !', carte: ['.......', '.......', '.R.#.B.', '.......', '.......'] },
    { titre: 'Ramasse le boulon !', carte: ['.......', '...o...', '.R...B.', '.......', '.......'] },
    { titre: 'Fais le tour du mur !', carte: ['...#...', '.R.#.B.', '...#...', '.......', '.......'] },
    { titre: 'Deux boulons à ramasser !', carte: ['.o.....', '.R..#..', '....#B.', '..o.#..', '.......'] },
    { titre: 'Le bouton ouvre la porte !', carte: ['...P...', '.R.P.B.', '...P...', '.b.P...', '...P...'] },
    { titre: 'Le petit labyrinthe', carte: ['R..#...', '.#.#.#.', '.#...#.', '.####B.', '.......'] },
    { titre: 'Boulon derrière la porte', carte: ['...P..B', '...P...', '.R.P.o.', '...P...', '.b.P...'] },
    { titre: 'Les deux coins', carte: ['.o...o.', '.......', '...R...', '.......', '...B...'] },
    { titre: 'Les portes du labo', carte: ['R.#..P.', '..#.#P.', '.b..#PB', '..#.#P.', '..#..P.'] },
    { titre: 'Le grand défi !', carte: ['..#...B', '..#.P..', 'R.#.P.o', '..#.P..', 'b...P..'] }
  ];

  G.nomsBateaux = ['La Mouette', 'Le Rapide', 'La Baleine', 'Le Dauphin', 'La Sardine', 'Le Corsaire', 'La Tortue', 'Le Requin',
    "L'Étoile", 'Le Crabe', 'La Pieuvre', 'Le Tonnerre', 'La Coquille', 'Le Pingouin', 'La Fusée', 'Le Homard'];
  G.phrasesMarins = ['Ohé du bateau !', 'Bonjour capitaine Gabriel !', 'Quel beau port !', 'Je veux naviguer !', 'Ça sent la mer !', 'Hissez les voiles !'];

  G.prenoms = ['Léo', 'Zoé', 'Tom', 'Lina', 'Max', 'Nina', 'Hugo', 'Lou', 'Sam', 'Mia', 'Noé', 'Jade', 'Paul', 'Rose', 'Elio', 'Iris'];
  G.peaux = ['#FFE0BD', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
  G.cheveux = ['#3E2723', '#6D4C41', '#FBC02D', '#212121', '#BF360C', '#9E9E9E'];
  G.bas = ['#1565C0', '#424242', '#6D4C41', '#2E7D32', '#6A1B9A'];

  G.phrases = ['Bonjour Gabriel le Professionnel !', 'Quelle belle ville !', 'Youpi !', 'Tu me construis une maison ?', 'Merci Gabriel le Professionnel !', 'Coucou !'];
})(window.G);
