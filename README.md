# Calendario MMM Ginebra

Dirección del calendario: **https://rito3d.github.io/calendario-mmm/**

- La iglesia solo abre la dirección o escanea el código QR. **No necesita cuenta.**
- Página sencilla, **solo las fechas con actividades** (letra grande, sin cuenta):
  https://rito3d.github.io/calendario-mmm/fechas.html
- Los responsables tocan **Perfil** (abajo a la derecha) y luego **«Entrar (responsables)»**.
- Hoja para imprimir con el QR: https://rito3d.github.io/calendario-mmm/qr.html
- Hoja para imprimir con el QR sencillo (solo fechas): https://rito3d.github.io/calendario-mmm/qr.html?lista=1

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
4. En **Configuración → Acciones del usuario**, la opción **Habilitar la creación (registro)**
   debe estar **activada**. Así cada persona crea su propia cuenta.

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

## Parte 3 · Dar permiso

Si ya tenías la página publicada, vuelve a **copiar y publicar las reglas** (parte 2, C).

### El primer encargado (una sola vez, en la consola)
1. Firebase → **Firestore Database** → **Datos** → **Iniciar colección**: `admins`.
2. En **ID del documento** escribe el **correo** del encargado, todo en **minúsculas**.
3. Añade un campo: `nombre`, tipo `string`, con su nombre. **Guarda**.
4. Abre `https://rito3d.github.io/calendario-mmm/?equipo=1`, toca **Crear mi cuenta**
   (o **Entrar** si ya la tienes) y abre el enlace que llega al correo. Mira en «spam».
5. Vuelve a la página y toca **Ya lo confirmé**.

### Las demás personas (desde la página)
1. El encargado entra, toca **Perfil → Personas** y escribe nombre y correo.
   Ahí mismo elige su permiso para el programa del culto (ver más abajo).
2. Toca **Compartir** y le envía el enlace de **Invitar a un responsable**.
3. Cada persona toca **Crear mi cuenta**, abre el enlace de su correo y toca **Ya lo confirmé**.

### Quién ve el programa del culto
En **Personas**, cada persona tiene una de estas opciones:
- **No ve el programa** (lo normal): puede añadir y cambiar actividades, pero no ve el programa reservado.
- **Puede ver**: por ejemplo, el pastor.
- **Puede ver y escribir**: por ejemplo, la hermana responsable de la lista.

El encargado **tampoco lo ve** hasta que lo elija en **Personas → Tu permiso**.

### Doctrina (curso de discipulado)
La página `doctrina.html` se abre desde **Más → Doctrina**. La ven y la cambian solo el encargado y quienes él marque en
**Personas → ¿Quién puede dar clases de doctrina?**. Para esto hay que publicar las reglas nuevas.

### El saludo de Inicio
Quien entra ve su nombre sobre el versículo del día: «Buen miércoles, hermana Rosy». El encargado elige en **Personas** el título
de cada uno (Hermano, Hermana, Pastor o Pastora). Para esto hay que publicar las reglas nuevas.

### Compartir (cualquier responsable)
En **Perfil → Compartir** hay tres cosas:
1. **Invitar a un responsable** (antes, el encargado añade su correo en **Personas**).
2. **Enlace sencillo para hermanos**: abre `fechas.html`. Tiene su propio código QR (`qr-fechas.png`).
3. **Código QR del calendario completo** (`qr.png`).

Los dos códigos se pueden descargar, compartir o imprimir.

**Quitar el permiso:** **Personas** → **Quitar**. Pierde los botones de editar al momento.

Nadie debe confirmar un correo de cuenta que no haya creado.

---

## Uso diario (responsables)

- Se abre en **Inicio**: el próximo culto y las próximas fechas. Abajo están **Calendario** (Mes, Semana, Día, Lista),
  **Turnos** y **Perfil** (entrar, salir, Compartir, Personas y filtros).
- El botón **+** (solo responsables) añade una actividad.
- Toca una actividad para **Editar** o **Eliminar**.
- El programa del culto puede ser **Todos** o **Solo quienes tienen permiso**.
- **Copiar programa** lo copia como texto para enviarlo. **Pegar** (solo quien escribe) rellena
  las casillas con líneas como `Dirige: …`, `Lectura: …`, `Himno: …`, `Especial: …`, `Prédica: …`, `Ofrenda: …`.
  Si el teléfono no deja pegar solo, aparece un cuadro para pegar a mano y tocar **Aplicar**.
  El título, la fecha, la hora, el lugar y la sociedad **los ve todo el mundo**.

## Novedades: limpieza, tipos propios y casillas

**Importante:** para que funcionen, hay que volver a **copiar y publicar las reglas** (parte 2, C).

- **Limpieza del altar:** **solo la ven los responsables** y **solo la cambia el encargado**; no sale en el
  calendario de los hermanos, ni en `fechas.html`. La lista está en **Turnos → Limpieza**.
  - **Turnos fijos** (martes, jueves y viernes): en **Turnos → Limpieza → Turnos fijos** se escriben los
    tres nombres una vez y la fecha desde la que valen. Se repiten solos. Para cambiarlos más adelante,
    se guarda otra vez con la nueva fecha; lo anterior no cambia.
  - **Domingo:** se anota cada semana con **+ → Limpieza del altar**.
  - Al tocar un turno: **Cambiar solo este día**, **Intercambiar con otro día** o **Volver al turno fijo**.
- **Tipo** y **A cargo:** en **Añadir otra…** se escribe un nombre nuevo (ej.: *Culto especial*, *Coro*)
  y se toca **Guardar nombre**. Hasta 12 de cada uno. Se quitan en **Quitar tipos o grupos propios**;
  las actividades que ya los usan conservan el nombre.
- **Añadir casilla** (quien escribe el programa): hasta 8 casillas más, con nombre y a quién le toca.
  Al **Pegar**, las líneas `Nombre: persona` que no sean de las de siempre crean casillas.

## Comida de una actividad

**Importante:** hay que volver a **copiar y publicar las reglas** (parte 2, C).

Los responsables abren la actividad y tocan **Añadir comida**: eligen la foto (cámara o galería), la encuadran
arrastrando y ampliando, escriben el nombre del plato y tocan **Guardar**. En el calendario sale una miniatura;
al tocarla se ve grande. La ve todo el mundo.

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
