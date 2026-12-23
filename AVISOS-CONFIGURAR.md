# Avisos en el teléfono: configuración (se hace una sola vez)

Los avisos salen gratis: plan **Spark** de Firebase y GitHub Actions en un repositorio público.
No se crea ninguna clave secreta: GitHub recibe un permiso que caduca en 10 minutos.

> **Si en algún paso Google pide activar la facturación o poner una tarjeta, detente y no la actives.**
> La guía oficial de Google sobre este acceso sin claves menciona «comprobar que la facturación está
> activada»; no se ha podido probar que funcione sin ella. Anota en qué paso salió y consúltalo.

En todos los pasos de Google, comprueba arriba que está elegido el proyecto **calendario-mmm-37a53**.

## 1. Publicar las reglas nuevas
[console.firebase.google.com](https://console.firebase.google.com) → Firestore Database → **Reglas** →
pega todo el archivo `firestore.rules` → **Publicar**.

## 2. Activar las APIs
Abre cada enlace y toca **Habilitar** (si pone «Administrar», ya está):

- https://console.cloud.google.com/apis/library/iam.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/sts.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/iamcredentials.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/fcm.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/fcmregistrations.googleapis.com?project=calendario-mmm-37a53
- https://console.cloud.google.com/apis/library/firebaseinstallations.googleapis.com?project=calendario-mmm-37a53

Después mira en **APIs y servicios → Credenciales** la clave «Browser key». Si en «Restricciones de API»
pone una lista, añade **FCM Registration API** y **Firebase Installations API** y guarda.

## 3. Crear la cuenta que envía
[IAM y administración → Cuentas de servicio](https://console.cloud.google.com/iam-admin/serviceaccounts?project=calendario-mmm-37a53)
→ **Crear cuenta de servicio**.

- Nombre: `avisos-envio`
- Roles, solo estos dos:
  - **Usuario de Cloud Datastore** (`roles/datastore.user`)
  - **Administrador de la API de Firebase Cloud Messaging** (`roles/firebasecloudmessaging.admin`)
- **No crees ninguna clave.**

Ojo: el primer rol permite leer y escribir toda la base de datos (Google no deja limitarlo por carpetas).
Por eso el paso 4 solo deja usar esta cuenta a la rama `main` de este repositorio.

## 4. Dar paso a GitHub (Workload Identity Federation)
[IAM y administración → Federación de identidades para cargas de trabajo](https://console.cloud.google.com/iam-admin/workload-identity-pools?project=calendario-mmm-37a53)
→ **Crear grupo**.

- Nombre e ID del grupo: `github`
- Proveedor: **OpenID Connect (OIDC)**, nombre e ID `calendario`
- Emisor (URL): `https://token.actions.githubusercontent.com`
- Público (audiencia): **predeterminado**
- Asignación de atributos:

  | Google | OIDC |
  |---|---|
  | `google.subject` | `assertion.sub` |
  | `attribute.repository` | `assertion.repository` |
  | `attribute.ref` | `assertion.ref` |

- Condición de atributos (copiar tal cual):

  ```
  assertion.repository == 'rito3d/calendario-mmm' && assertion.ref == 'refs/heads/main'
  ```

Luego vuelve a **Cuentas de servicio** → `avisos-envio` → pestaña **Principales con acceso** (o «Permisos»)
→ **Otorgar acceso**:

- Principal nuevo:
  ```
  principalSet://iam.googleapis.com/projects/227542548960/locations/global/workloadIdentityPools/github/attribute.repository/rito3d/calendario-mmm
  ```
- Rol: **Usuario de identidades de cargas de trabajo** (`roles/iam.workloadIdentityUser`)

El permiso se da **en la cuenta de servicio**, no en todo el proyecto.

## 5. Variables en GitHub
En el repositorio → **Settings → Secrets and variables → Actions** → pestaña **Variables** →
**New repository variable** (son tres, ninguna es secreta):

| Nombre | Valor |
|---|---|
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/227542548960/locations/global/workloadIdentityPools/github/providers/calendario` |
| `GCP_SERVICE_ACCOUNT` | `avisos-envio@calendario-mmm-37a53.iam.gserviceaccount.com` |
| `FIREBASE_PROJECT_ID` | `calendario-mmm-37a53` |

## 6. Primera prueba
En GitHub → **Actions → Avisos → Run workflow** (rama `main`). Debe salir en verde y decir
«Primera ejecución: estado guardado, sin avisos». Los permisos nuevos pueden tardar unos minutos.

## 7. Encender el botón
1. Firebase → ⚙ **Configuración del proyecto → Cloud Messaging** → «Configuración web» →
   **Certificados push web → Generar par de claves**.
2. Copia la clave **pública** (la larga que se ve en la tabla). La privada no se copia nunca.
3. En GitHub, abre `firebase-config.js` y pégala en `export const vapidKey = "";`, entre las comillas.

## 8. Comprobar en un teléfono
Abre la página, toca **Activar avisos** (en iPhone, antes: Compartir → Añadir a pantalla de inicio, y
ábrela desde el icono). Añade una actividad de prueba, ve a **Actions → Avisos → Run workflow** y espera
el aviso. Después borra la actividad.

## Qué conviene saber
- Se revisa cada 15 minutos, pero GitHub a veces se retrasa o se salta una vuelta: el aviso de «3 horas
  antes» puede llegar más tarde (nunca después de empezar el culto).
- **GitHub apaga las tareas programadas tras 60 días sin cambios en el repositorio.** Llega un correo;
  se vuelve a encender en Actions → Avisos → **Enable workflow**.
- Recordatorio: cultos, Santa Cena, vigilias y cultos misioneros; los de todo el día, a las 09:00.
  Se cambia en `avisos/logic.mjs` (`REMINDER_HOURS`, `ALLDAY_HOUR`).
- Cualquiera que abra la página puede apuntarse a los avisos; la lista no la puede leer nadie.
- Para apagarlo todo: Actions → Avisos → **Disable workflow**.
- Pruebas del envío: `node --test avisos/*.test.mjs`
