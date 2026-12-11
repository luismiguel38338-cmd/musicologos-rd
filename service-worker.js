/* MUSICÓLOGOS RD — service worker: la app abre sin conexión.
   Solo se cachea la interfaz (archivos propios). Los datos del usuario
   viven en localStorage (v1) y nunca se cachean respuestas de red ajenas. */
'use strict';

var CACHE = 'musicologos-rd-v1';
var ARCHIVOS = [
  '.',
  'index.html',
  'css/estilos.css',
  'js/datos.js',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', function (ev) {
  ev.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ARCHIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.map(function (clave) {
        return clave === CACHE ? null : caches.delete(clave);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (ev) {
  var url = new URL(ev.request.url);
  // Solo GET del mismo origen; WhatsApp, llamadas y enlaces externos pasan directo.
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin) return;
  ev.respondWith(
    caches.match(ev.request, { ignoreSearch: true }).then(function (cacheado) {
      var red = fetch(ev.request).then(function (respuesta) {
        if (respuesta && respuesta.ok) {
          var copia = respuesta.clone();
          caches.open(CACHE).then(function (cache) { cache.put(ev.request, copia); });
        }
        return respuesta;
      }).catch(function () { return cacheado; });
      // Cache primero para abrir rápido; la red actualiza en segundo plano.
      return cacheado || red;
    })
  );
});
