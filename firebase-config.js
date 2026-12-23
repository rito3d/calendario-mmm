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
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};
