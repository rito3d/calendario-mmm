// Envía los avisos. Lo ejecuta GitHub Actions; usa un permiso temporal, sin claves guardadas.
// Los registros de Actions son públicos: aquí no se escriben títulos ni identificadores.
import {pathToFileURL} from 'node:url';
import {decide, isDead, toEvent, zurich} from './logic.mjs';

const FIELDS = ['title','allDay','date','endDate','start','end','place','type'];

const value = v => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : undefined;
const fields = doc => Object.fromEntries(Object.entries(doc.fields || {}).map(([k, v]) => [k, value(v)]));
const idOf = doc => doc.name.split('/').pop();

export async function run({project, token, now = Date.now(), fetch = globalThis.fetch, log = console.log}) {
  const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
  const headers = {authorization:`Bearer ${token}`, 'content-type':'application/json'};
  const call = async (url, options = {}, allow = []) => {
    const res = await fetch(url, {...options, headers});
    if (!res.ok && !allow.includes(res.status)) {
      const info = await res.json().catch(() => ({}));
      throw new Error(`Firestore ${options.method || 'GET'}: ${res.status} ${info.error?.status || ''}`);
    }
    return res;
  };

  // 1. Estado anterior
  const stateUrl = `${base}/avisos_state/estado`;
  const got = await call(stateUrl, {}, [404]);
  const saved = got.status === 404 ? null : await got.json();
  const state = saved ? JSON.parse(saved.fields.data.stringValue) : null;

  // 2. Actividades que terminan hoy o después; solo los campos públicos.
  const rows = await (await call(`${base}:runQuery`, {method:'POST', body:JSON.stringify({structuredQuery:{
    from:[{collectionId:'events'}],
    select:{fields:FIELDS.map(fieldPath => ({fieldPath}))},
    where:{fieldFilter:{field:{fieldPath:'endDate'}, op:'GREATER_THAN_OR_EQUAL', value:{stringValue:zurich(now).date}}}
  }})})).json();
  const events = rows.filter(r => r.document).map(r => toEvent(idOf(r.document), fields(r.document))).filter(Boolean);

  const result = decide(state, events, now);
  const data = JSON.stringify(result.state);
  if (saved && data === saved.fields.data.stringValue) return log('Sin novedades.');

  // 3. Se guarda ANTES de enviar: ante un fallo se pierde un aviso, pero nunca se repite.
  //    La condición impide que dos ejecuciones a la vez envíen lo mismo.
  const condition = doc => doc ? `currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}` : 'currentDocument.exists=false';
  const save = (text, query) => call(`${stateUrl}?${query}`, {method:'PATCH', body:JSON.stringify({fields:{data:{stringValue:text}}})});
  const written = await (await save(data, condition(saved))).json();
  if (!result.messages.length) return log(state ? 'Estado actualizado, nada que enviar.' : 'Primera ejecución: estado guardado, sin avisos.');

  // 4. Inscripciones
  const subs = [];
  let page = '';
  do {
    const list = await (await call(`${base}/push_subs?pageSize=300${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`)).json();
    for (const doc of list.documents || []) { const fid = fields(doc).fid; if (fid) subs.push({id:idOf(doc), fid}); }
    page = list.nextPageToken || '';
  } while (page);

  // 5. Envío
  let delivered = 0, failed = 0;
  const dead = new Set(), errors = new Set();
  const sendOne = async (sub, m) => {
    let res, body;
    try {
      res = await fetch(`https://fcm.googleapis.com/v1/projects/${project}/messages:send`, {method:'POST', headers, body:JSON.stringify({message:{
        fid:sub.fid,
        data:{title:m.title, body:m.body, tag:m.tag},
        webpush:{headers:{Urgency:'high', TTL:String(m.ttl)}}
      }})});
      if (res.ok) return delivered++;
      body = await res.json().catch(() => ({}));
    } catch (_) { failed++; return errors.add('red'); }
    if (isDead(res.status, body)) return dead.add(sub.id);
    failed++; errors.add(`${res.status} ${body.error?.status || ''}`);
  };
  for (const m of result.messages) {
    const targets = subs.filter(s => !dead.has(s.id));
    for (let i = 0; i < targets.length; i += 20) await Promise.all(targets.slice(i, i + 20).map(s => sendOne(s, m)));
  }
  for (const id of dead) await call(`${base}/push_subs/${id}`, {method:'DELETE'}, [404]);

  log(`Avisos: ${result.messages.length}. Entregados: ${delivered}. Fallidos: ${failed}. Inscripciones borradas: ${dead.size}.`);
  // Si no salió ninguno (p. ej. falta un permiso), se deja el estado como estaba para reintentar.
  if (failed && !delivered) {
    if (saved) await save(saved.fields.data.stringValue, condition(written));
    throw new Error(`No se pudo enviar ningún aviso (${[...errors].join(', ')}).`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const {FIREBASE_PROJECT_ID:project, GOOGLE_ACCESS_TOKEN:token} = process.env;
  if (!project || !token) { console.error('Faltan FIREBASE_PROJECT_ID o GOOGLE_ACCESS_TOKEN.'); process.exit(1); }
  run({project, token}).catch(err => { console.error(err.message); process.exit(1); });
}
