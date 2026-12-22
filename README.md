# Hay Jale

Prototipo web de Hay Jale: oficios y profesionistas de la construcción en el estado de Colima, con INE verificada y contacto por WhatsApp.

Versión de prueba con datos de ejemplo. Abre `index.html` en el navegador o visita la página publicada en GitHub Pages.

## Versión real (carpeta `app/`)

- `app/index.html`: la app con base de datos (Firebase). La raíz `index.html` sigue siendo la demo con datos de ejemplo.
- `app/config.js`: aquí va el `firebaseConfig` del proyecto y el WhatsApp de Hay Jale.
- `firestore.rules`: reglas de seguridad. El nombre completo y el WhatsApp (`contactos`) solo los ve el dueño, el administrador,
  un patrón con plan o con sus 30 días de prueba (desde su primera vacante) y los trabajadores fundadores hasta el 30 de abril de 2027.
- Administradores: se crea a mano en la consola un documento `admins/{uid}`.
- La INE se revisa a mano por WhatsApp; no se guarda la foto en la app (plan gratis Spark, sin Storage).
- Pruebas locales: `firebase emulators:start --only auth,firestore --project demo-hayjale` y abrir `http://127.0.0.1:PUERTO/app/`.

## Servidor (INE y pagos automáticos)

`servidor/worker.js` es un Cloudflare Worker (gratis) que:

- Crea la verificación de INE en Didit y, al aprobarse, marca `ine: true` en `perfiles` y `patrones`.
- Cobra los planes con Mercado Pago (precios fijos en el servidor) y activa 30 días en `planes/{uid}`, una sola vez por pago.

Nunca confía en lo que mandan los avisos: siempre vuelve a consultar a Didit o a Mercado Pago con su clave.
Secretos en Cloudflare: `FIREBASE_SA`, `DIDIT_API_KEY`, `DIDIT_WORKFLOW`, `MP_ACCESS_TOKEN`.
Cuando esté publicado, poner su dirección en `SERVIDOR_URL` de `app/config.js`. Mientras diga `PENDIENTE`, la app usa WhatsApp.
