// Botón «Activar avisos» (en fechas.html y en «Perfil») y arranque del trabajo en segundo plano.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const worker = 'serviceWorker' in navigator
  ? navigator.serviceWorker.register('./firebase-messaging-sw.js').catch(() => null) : null;

const KEY = 'avisos';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } };
const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (_) {} };
const within = (promise, ms = 20000) => {
  let timer;
  return Promise.race([promise, new Promise((_, no) => { timer = setTimeout(() => no(new Error('tarda')), ms); })]).finally(() => clearTimeout(timer));
};
const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
  .map(b => b.toString(16).padStart(2, '0')).join('');

const CSS = `[data-avisos]{margin:16px 0;padding:18px;border-radius:28px;background:#fff;color:#2E2E31;text-align:center;font-size:19px;line-height:1.35}
[data-avisos] h2{margin:0 0 6px;font-size:22px}
[data-avisos] p{margin:6px 0}
[data-avisos] ol{margin:8px 0 0;padding-left:26px;text-align:left}
[data-avisos] button{min-height:56px;margin-top:8px;padding:0 28px;border:0;border-radius:28px;background:#5E4A9C;color:#fff;font-family:inherit;font-size:20px;font-weight:700;cursor:pointer}
[data-avisos] button.off{background:#EAEAF2;color:#2E2E31}
[data-avisos] button:disabled{opacity:.6}`;

const box = document.querySelector('[data-avisos]');
if (box) start().catch(() => {});

async function start() {
  const {firebaseConfig:config, vapidKey} = await import('./firebase-config.js');
  // Sin clave pública todavía no hay avisos: no se enseña nada.
  if (!vapidKey || !config?.projectId) return;
  const page = box.dataset.avisos;
  document.head.append(Object.assign(document.createElement('style'), {textContent:CSS}));

  const make = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  const status = make('p', '');
  status.setAttribute('role', 'status');
  const show = (...nodes) => { box.replaceChildren(make('h2', 'Avisos en este teléfono'), ...nodes); box.hidden = false; };

  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iphone && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
    const list = make('ol', '');
    list.append(...['Abre esta página en Safari.', 'Toca el botón Compartir.', 'Toca «Añadir a pantalla de inicio».',
      'Abre desde el icono nuevo y toca «Activar avisos».'].map(t => make('li', t)));
    return show(make('p', 'En el iPhone, primero hay que ponerla en la pantalla de inicio:'), list);
  }
  if (!worker || !('Notification' in window) || !('PushManager' in window))
    return show(make('p', 'Este teléfono o navegador no permite recibir avisos.'));

  // Se carga antes del toque: el permiso hay que pedirlo en el mismo momento.
  let api = null;
  const load = () => api ||= (async () => {
    const [App, F, M] = await Promise.all(['app', 'firestore', 'messaging'].map(n => import(`${SDK}firebase-${n}.js`)));
    if (!await M.isSupported()) throw new Error('no-admitido');
    const app = App.initializeApp(config, 'avisos');
    const db = F.getFirestore(app), messaging = M.getMessaging(app);
    let found = () => {};
    M.onRegistered(messaging, id => found(id));
    // Apunta (o renueva) la inscripción de este teléfono.
    const enroll = async () => {
      const reg = await within(navigator.serviceWorker.ready);
      const fid = await within(new Promise((ok, no) => {
        found = ok;
        M.register(messaging, {vapidKey, serviceWorkerRegistration:reg}).catch(no);
      }));
      const id = await sha256(fid), before = read();
      const batch = F.writeBatch(db);
      batch.set(F.doc(db, 'push_subs', id), {fid, updatedAt:F.serverTimestamp()});
      if (before && before.id !== id) batch.delete(F.doc(db, 'push_subs', before.id));
      await within(batch.commit());
      store({id, at:Date.now()});
      await (await caches.open('avisos-destino')).put('destino', new Response(page));
    };
    const remove = async () => {
      const before = read();
      if (before) {
        const batch = F.writeBatch(db);
        batch.delete(F.doc(db, 'push_subs', before.id));
        await within(batch.commit());
      }
      store(null);
      await M.unregister(messaging).catch(() => {});
    };
    return {enroll, remove};
  })().catch(err => { api = null; throw err; });

  const button = make('button', '');
  button.type = 'button';
  const active = () => !!read() && Notification.permission === 'granted';
  const BLOCKED = 'Los avisos están bloqueados. Actívalos en los ajustes del teléfono para esta página.';
  const paint = (message = '') => {
    button.textContent = active() ? 'Quitar avisos' : 'Activar avisos';
    button.className = active() ? 'off' : '';
    status.textContent = message || (active() ? 'Avisos activados.' : 'Te avisamos de los cambios y antes de cada culto.');
  };
  const fail = err => paint(!navigator.onLine ? 'Sin conexión. Necesitas internet para esto.'
    : err?.message === 'no-admitido' ? 'Este navegador no permite recibir avisos.' : 'No se pudo. Inténtalo otra vez en un momento.');

  button.addEventListener('click', async () => {
    if (!navigator.onLine) return fail();
    const turningOff = active();
    // Primero el permiso, sin esperar a nada más.
    const asked = turningOff ? null : Notification.requestPermission();
    button.disabled = true;
    status.textContent = 'Un momento…';
    try {
      if (turningOff) { await (await load()).remove(); paint('Avisos quitados.'); }
      else {
        const answer = await asked;
        if (answer !== 'granted') paint(answer === 'denied' ? BLOCKED : '');
        else { await (await load()).enroll(); paint(); }
      }
    } catch (err) { fail(err); }
    finally { button.disabled = false; }
  });

  paint(Notification.permission === 'denied' ? BLOCKED : '');
  show(status, button);
  if (!navigator.onLine) return;
  const ready = load();
  // Una vez al día se renueva la inscripción.
  if (active() && Date.now() - read().at > 86400000) ready.then(a => a.enroll()).catch(() => {});
  else ready.catch(() => {});
}
