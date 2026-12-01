/* Service worker : garde le jeu en mémoire pour jouer sans internet.
   Changer VERSION à chaque mise à jour du jeu. */
var VERSION = 'atelier-gabriel-1.6.1';
var FICHIERS = [
  './', './index.html', './css/style.css', './manifest.json',
  './js/donnees.js', './js/moteur.js', './js/atelier.js', './js/ville.js', './js/port.js', './js/garage.js', './js/labo.js', './js/pate.js', './js/espace.js', './js/musee.js', './js/app.js',
  './icones/icone-180.png', './icones/icone-192.png', './icones/icone-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); }));
});
