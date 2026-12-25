# Hay Jale

Prototipo web de Hay Jale: oficios y profesionistas de la construcción en el estado de Colima, con INE verificada y contacto por WhatsApp.

Versión de prueba con datos de ejemplo. Abre `index.html` en el navegador o visita la página publicada en GitHub Pages.

## Versión real (carpeta `app/`)

- `app/index.html`: la app con base de datos (Firebase). La raíz `index.html` sigue siendo la demo con datos de ejemplo.
- `app/config.js`: aquí va el `firebaseConfig` del proyecto y el WhatsApp de Hay Jale.
- `firestore.rules`: reglas de seguridad. El nombre completo y el WhatsApp (`contactos`) solo los ve el dueño, el administrador,
  un patrón con plan o con sus 30 días de prueba, y los trabajadores fundadores hasta el 30 de abril de 2027 (solo el del patrón al que ya le dijeron Jalo).
  Para publicar y para decir Jalo se necesita INE verificada. Topes: 5 Jalos al día; 10 contactos nuevos al día y 50 en total en la prueba; con plan, 10 (Una vacante), 20 (Contratista) o 50 (Ilimitado) al día.
  Los textos públicos no aceptan teléfonos.
  Límites de vacantes (`cupos`): particular 1 gratis y 1 por pago; contratista 3 abiertas a la vez; Ilimitado (`constructora` en el código) sin límite y primero en la lista.
  Los 30 días empiezan cuando el patrón abre su primer WhatsApp o junta 3 Jalos. Al terminar, necesita plan para publicar. Cada vacante dura 30 días.
- Administradores: se crea a mano en la consola un documento `admins/{uid}`.
- La INE se revisa a mano por WhatsApp; no se guarda la foto en la app (plan gratis Spark, sin Storage).
- Pruebas locales: `firebase emulators:start --only auth,firestore --project demo-hayjale` y abrir `http://127.0.0.1:PUERTO/app/`.

## Servidor (INE y pagos automáticos)

`servidor/worker.js` es un Cloudflare Worker (gratis) que:

- Crea la verificación de INE en Didit y, al aprobarse, marca `ine: true` en `perfiles` y `patrones`.
- Cobra los planes con Mercado Pago (precios fijos en el servidor) y activa 30 días en `planes/{uid}`, una sola vez por pago.

- Una INE sirve en una sola cuenta: guarda en `ineUnicas` una huella (HMAC con la llave de `FIREBASE_SA`), nunca el número. Si se cambia esa llave, las huellas viejas dejan de coincidir.

Nunca confía en lo que mandan los avisos: siempre vuelve a consultar a Didit o a Mercado Pago con su clave.
Secretos en Cloudflare: `FIREBASE_SA`, `DIDIT_API_KEY`, `DIDIT_WORKFLOW`, `MP_ACCESS_TOKEN`.
Cuando esté publicado, poner su dirección en `SERVIDOR_URL` de `app/config.js`. Mientras diga `PENDIENTE`, la app usa WhatsApp.

Además borra cuentas completas (`/cuenta/borrar`, incluidas las sesiones en Didit) y recibe reportes (`/reporte`), que se atienden en la pantalla Administrador.
Mientras el servidor publicado no diga `cuentas: true`, la app manda esas dos cosas por WhatsApp.

## Tiendas (Google Play y App Store)

- `app/?tienda=android` y `app/?tienda=ios`: versión sin precios ni botones de pago, porque las tiendas no permiten mandar a pagar por fuera.
- `app/privacidad.html`: aviso de privacidad y reglas. `app/privacidad.html#borrar` es el enlace para borrar cuenta que pide Google Play.
- `app/manifest.json` y `app/sw.js`: la app se instala en el celular y abre sin internet.

## Vista previa

`python3 vista-previa/armar.py salida.html` arma la app con datos de ejemplo y con Firebase, Didit y Mercado Pago simulados, para probar cambios sin tocar la app en línea.
No prueba las reglas de seguridad.
