// Pega aquí el bloque firebaseConfig de tu proyecto (consola de Firebase > Configuración del proyecto > Tus apps).
// Estos datos no son secretos: van públicos dentro de la app. La seguridad está en firestore.rules.
export const firebaseConfig = {
  apiKey: "AIzaSyDJAm0u0y_jYcnGAw3Y0YEywSn-XecuarE",
  authDomain: "hay-jale.firebaseapp.com",
  projectId: "hay-jale",
  storageBucket: "hay-jale.firebasestorage.app",
  messagingSenderId: "137155676669",
  appId: "1:137155676669:web:ba7e88f3a98ae910b0f194"
};
// WhatsApp de Hay Jale (10 dígitos, con 52 adelante), a donde los usuarios mandan su INE y piden activar su plan.
export const WHATSAPP_HAYJALE = "523121957772";

// Dirección del servidor de Hay Jale en Cloudflare (verifica INE y cobra planes).
// Mientras diga PENDIENTE, la app usa WhatsApp para INE y pagos.
export const SERVIDOR_URL = "https://hay-jale.hayjale64.workers.dev";
