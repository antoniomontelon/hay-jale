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
