// =====================================================================
//  CONEXIÓN CON LA BASE DE DATOS (Firebase)
// ---------------------------------------------------------------------
//  Qué pegar: en la consola de Firebase, abre
//  ⚙ Configuración del proyecto → General → «Tus apps» → tu app web
//  → «Configuración del SDK». Allí verás algo como
//      const firebaseConfig = { apiKey: "...", authDomain: "...", ... };
//  Copia cada valor (lo que va entre comillas) y ponlo aquí abajo,
//  entre las comillas del mismo nombre.
//
//  No borres la palabra "export" de la primera línea de abajo.
//  Estos datos NO son una contraseña: se pueden publicar. Lo que protege
//  el calendario son las reglas (archivo firestore.rules).
// =====================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyABXSBRilrsFMEGCipfOcCzy2uwI7zTi2Y",
  authDomain: "calendario-mmm-37a53.firebaseapp.com",
  projectId: "calendario-mmm-37a53",
  storageBucket: "calendario-mmm-37a53.firebasestorage.app",
  messagingSenderId: "227542548960",
  appId: "1:227542548960:web:a04d9826f8523f4d1deb85"
};

// ---------------------------------------------------------------------
//  AVISOS: clave PÚBLICA «Web Push» (ver AVISOS-CONFIGURAR.md, paso 1).
//  Mientras esté vacía, el botón «Activar avisos» no aparece.
// ---------------------------------------------------------------------
export const vapidKey = "BBEgJdSncD6KSnVqyqeQ33nEZuUOSxFiNwY39qHL8eJopGY0kcn0Bt-Bib2dIywYrnfaorhEw5W67Pvat-j5cCk";
