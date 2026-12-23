# Calendario MMM Ginebra

Dirección del calendario: **https://rito3d.github.io/calendario-mmm/**

- La iglesia solo abre la dirección o escanea el código QR. **No necesita cuenta.**
- Los responsables tocan **«Entrar (responsables)»**, abajo del calendario.
- Hoja para imprimir con el QR: https://rito3d.github.io/calendario-mmm/qr.html

Todo se hace desde el navegador. Se hace **una sola vez**.
Los nombres de los botones de GitHub y Firebase pueden cambiar un poco.

---

## Parte 1 · Publicar la página (GitHub Pages)

1. Entra en https://github.com/rito3d/calendario-mmm
2. Arriba, toca **Settings**.
3. A la izquierda, toca **Pages**.
4. En **Source** elige **Deploy from a branch**.
5. En **Branch** elige **main** y la carpeta **/ (root)**. Toca **Save**.
6. Espera unos minutos y abre https://rito3d.github.io/calendario-mmm/

Verás el aviso **«Falta conectar la base de datos»**. Es normal. Sigue con la parte 2.

---

## Parte 2 · Crear la base de datos (Firebase, gratis)

### A. Crear el proyecto
1. Entra en https://console.firebase.google.com con tu cuenta de Google.
2. Toca **Crear un proyecto**. Nombre: `calendario-mmm`.
3. Google Analytics: **desactívalo**. Toca **Crear**.
4. Quédate en el plan gratuito **Spark**. No hace falta poner tarjeta.

### B. Crear la base de datos
1. En el menú, abre **Firestore Database**. Toca **Crear base de datos**.
2. Si pregunta la edición, elige **Standard**.
3. Ubicación: **europe-west6 (Zúrich)**. No se puede cambiar después.
4. Elige **modo de producción** y toca **Crear**.

### C. Poner las reglas de seguridad
1. En GitHub abre el archivo **firestore.rules** y toca el botón de **copiar**.
2. En Firebase, dentro de Firestore, abre la pestaña **Reglas**.
3. Borra todo lo que hay, pega lo copiado y toca **Publicar**.

### D. Activar la entrada con correo y clave
1. En el menú, abre **Authentication**. Toca **Comenzar**.
2. Elige **Correo electrónico/contraseña**, activa la primera opción y **Guarda**.
3. En **Authentication → Configuración → Dominios autorizados**, toca **Agregar dominio**
   y escribe: `rito3d.github.io`
4. Recomendado: en **Configuración → Acciones del usuario**, desactiva
   **Habilitar la creación (registro)** y guarda.

### E. Conectar la página
1. Toca la rueda ⚙ → **Configuración del proyecto** → pestaña **General**.
2. En **Tus apps**, toca el icono **`</>`** (Web). Apodo: `calendario`. **No** marques Hosting. Toca **Registrar**.
3. Verás un bloque `const firebaseConfig = { ... }`. Déjalo abierto.
4. En otra pestaña, en GitHub abre **firebase-config.js** y toca el **lápiz** (Editar).
5. Copia cada valor entre sus comillas: `apiKey`, `authDomain`, `projectId`,
   `storageBucket`, `messagingSenderId` y `appId`. No borres la palabra `export`.
6. Toca **Commit changes**. Espera unos minutos y abre el calendario.

El aviso debe cambiar a **«Todavía no hay actividades en el calendario»**.

---

## Parte 3 · Dar permiso a los responsables

Haz esto **por cada persona** que pueda añadir o cambiar actividades.

1. Firebase → **Authentication** → **Usuarios** → **Agregar usuario**.
   Escribe su correo y una clave provisional.
2. En la lista de usuarios, copia su **UID de usuario** (un código largo).
3. Firebase → **Firestore Database** → **Datos**.
4. La primera vez: toca **Iniciar colección** y escribe `editors`.
   Las siguientes veces: abre `editors` y toca **Agregar documento**.
5. En **ID del documento** pega el **UID**. (No uses «ID automático».)
6. Añade un campo: nombre `nombre`, tipo `string`, valor el nombre de la persona. **Guarda**.
7. La persona abre el calendario, toca **Entrar (responsables)** y escribe su correo y clave.
   Para poner su propia clave: escribe su correo y toca **«¿Olvidaste la clave?»**.

Si alguien entra sin permiso, la página le muestra su **código (UID)** para copiarlo en el paso 5.

**Quitar el permiso:** borra su documento en `editors`.

---

## Uso diario (responsables)

- **Nuevo** (en el celular, el botón **+**) para añadir una actividad.
- Toca una actividad para **Editar** o **Eliminar**.
- El programa del culto puede ser **Todos** o **Solo responsables**.
  El título, la fecha, la hora, el lugar y la sociedad **los ve todo el mundo**.

## Pestaña «Turnos»

La ve todo el mundo. Muestra por **Martes, Jueves, Viernes, Domingo, Santa Cena, Vigilia y Misionero**
cuándo le tocó y cuándo le toca a cada sociedad (último año y fechas próximas).

Para que salga bien, escribe en el título:

- **Culto** (cultos normales de martes, jueves, viernes y domingo)
- **Santa Cena**, **Vigilia** o **Culto misionero**

y elige la sociedad en **A cargo**. Si no, aparece como «Sin asignar».
Para tener historial, puedes añadir también fechas que ya pasaron.

## Poner el calendario en la pantalla del teléfono

- **iPhone (Safari):** botón Compartir → **Añadir a pantalla de inicio**.
- **Android (Chrome):** menú ⋮ → **Añadir a pantalla principal**.
