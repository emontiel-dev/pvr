// Nombre de la caché. Es buena práctica actualizar este número cuando cambias los archivos precacheados.
const CACHE_NAME = 'analisis-carga-cache-v5'; 

// Recursos estáticos mínimos que deben ser precacheados para la funcionalidad offline
const urlsToCache = [
    './analisis_carga.html', // El archivo HTML principal
    '/',                     // Raíz de la aplicación
    // CDN de Fuentes
    'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap',
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200',
    // CDN de Librerías
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
    // Las imágenes del manifest (placeholders) se cacheadan al solicitar el manifest, 
    // pero pueden ser incluidas aquí si se desea asegurar su disponibilidad.
];

// 1. Evento de Instalación
self.addEventListener('install', (e) => {
    console.log('[Service Worker] Instalando y precacheando recursos.');
    // Espera hasta que la caché se abra y todos los archivos se añadan
    e.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                // cache.addAll puede fallar si alguna URL remota no es accesible,
                // por lo que se envuelve en una promesa.
                return cache.addAll(urlsToCache).catch((error) => {
                    console.error('Fallo en el precacheo de algunos recursos:', error);
                    // No es fatal, la aplicación puede continuar sin algunos recursos.
                });
            })
    );
});

// 2. Evento de Activación
self.addEventListener('activate', (e) => {
    console.log('[Service Worker] Activado. Limpiando cachés antiguas.');
    // Elimina las cachés que ya no son necesarias (las versiones antiguas)
    e.waitUntil(
        caches.keys().then((keyList) => {
            return Promise.all(keyList.map((key) => {
                if (key !== CACHE_NAME) {
                    console.log('[Service Worker] Eliminando caché antigua:', key);
                    return caches.delete(key);
                }
            }));
        })
    );
    // Asegura que el SW toma control de todas las páginas de inmediato
    return self.clients.claim();
});

// 3. Evento de Fetch (Estrategia Cache-First, Network-Fallback)
self.addEventListener('fetch', (e) => {
    // Intercepta todas las peticiones
    e.respondWith(
        caches.match(e.request).then((response) => {
            // Si encuentra una respuesta en la caché, la devuelve inmediatamente
            if (response) {
                return response;
            }
            
            // Si no está en caché, va a la red
            return fetch(e.request).then((res) => {
                // Se verifica si la respuesta es válida para cachear
                if (!res || res.status !== 200 || res.type !== 'basic') {
                    return res;
                }
                
                // Clona la respuesta antes de ponerla en caché, ya que la original será consumida por el navegador
                const responseToCache = res.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    // Cacha la nueva solicitud dinámicamente
                    cache.put(e.request, responseToCache);
                });
                
                return res;
            });
        }).catch((error) => {
            console.error('[Service Worker] Falló el fetch o la caché:', error);
            // Si falla la red y no hay caché, no se devuelve nada (o una página offline)
        })
    );
});