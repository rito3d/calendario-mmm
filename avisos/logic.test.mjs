// node --test avisos/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {decide, toEpoch, zurich, reminderAt, isService, isDead, toEvent} from './logic.mjs';
import {run} from './send.mjs';

const ev = (id, date, start, extra = {}) => toEvent(id, {title:'Culto', date, endDate:date, start, end:'23:00', allDay:false, place:'Templo', ...extra});
const allDay = (id, date, extra = {}) => ev(id, date, '', {allDay:true, end:'', ...extra});
const at = (date, time) => toEpoch(date, time);

test('hora de Ginebra, con verano e invierno', () => {
  assert.equal(at('2026-12-23', '12:00'), Date.parse('2026-12-23T11:00:00Z'));
  assert.equal(at('2027-07-01', '12:00'), Date.parse('2027-07-01T10:00:00Z'));
  // 28 mar 2027 empieza el verano; 31 oct 2027 termina
  assert.equal(at('2027-03-28', '11:00'), Date.parse('2027-03-28T09:00:00Z'));
  assert.equal(at('2027-10-31', '11:00'), Date.parse('2027-10-31T10:00:00Z'));
  assert.deepEqual(zurich(Date.parse('2027-03-28T01:00:00Z')), {date:'2027-03-28', time:'03:00'});
});

test('el aviso es 8 horas reales antes, también al cambiar la hora', () => {
  const {at:when, until} = reminderAt(ev('a', '2027-03-28', '10:00'));
  assert.equal(until - when, 8 * 3600000);
  assert.deepEqual(zurich(when), {date:'2027-03-28', time:'01:00'});
});

test('la primera vez no avisa de nada, ni de lo que ya tocaba', () => {
  const events = [ev('a', '2026-12-23', '19:30'), ev('b', '2026-12-30', '19:30')];
  const now = at('2026-12-23', '17:00');
  const first = decide(null, events, now);
  assert.deepEqual(first.messages, []);
  assert.deepEqual(decide(first.state, events, now + 900000).messages, []);
});

test('nuevo, cambiado y eliminado en un solo aviso, una sola vez', () => {
  const now = at('2026-12-23', '10:00');
  const s = decide(null, [ev('a', '2026-12-26', '19:30'), ev('b', '2026-12-27', '11:00', {title:'Santa Cena'})], now).state;
  const after = [ev('a', '2026-12-26', '20:00'), ev('c', '2026-12-28', '19:00', {title:'Ensayo'})];
  const r = decide(s, after, now);
  assert.equal(r.messages.length, 1);
  assert.equal(r.messages[0].title, 'Cambios en el calendario');
  assert.match(r.messages[0].body, /Cambiado: Culto · sáb 26 dic, 20:00/);
  assert.match(r.messages[0].body, /Nuevo: Ensayo · lun 28 dic, 19:00/);
  assert.match(r.messages[0].body, /Cancelado: Santa Cena/);
  assert.deepEqual(decide(r.state, after, now + 900000).messages, []);
});

test('«No hay culto» se anuncia pero no tiene recordatorio', () => {
  const now = at('2026-12-23', '10:00');
  const no = ev('n', '2026-12-27', '11:00', {title:'No hay culto', type:'Culto'});
  const r = decide({events:{}, sent:{}}, [no], now);
  assert.match(r.messages[0].body, /^No hay culto · dom 27 dic/);
  assert.equal(isService(no), false);
  assert.deepEqual(decide(r.state, [no], at('2026-12-27', '08:30')).messages, []);
});

test('lo que ya terminó no cuenta como cancelado', () => {
  const s = decide(null, [ev('a', '2026-12-23', '10:00', {end:'12:00'})], at('2026-12-23', '08:00')).state;
  assert.deepEqual(decide(s, [], at('2026-12-24', '00:15')).messages, []);
  assert.deepEqual(decide(s, [], at('2026-12-23', '13:00')).messages, []);
});

test('cambiar el programa no genera aviso', () => {
  const d = {title:'Culto', date:'2026-12-26', endDate:'2026-12-26', start:'19:30', end:'21:00', allDay:false, place:''};
  const s = decide(null, [toEvent('a', d)], at('2026-12-23', '10:00')).state;
  const r = decide(s, [toEvent('a', {...d, program:{dirige:'x'}})], at('2026-12-23', '10:15'));
  assert.deepEqual(r.messages, []);
  assert.doesNotMatch(JSON.stringify(r.state), /dirige/);
});

test('muchos cambios se resumen', () => {
  const list = [1,2,3,4,5,6].map(i => ev('e' + i, `2027-01-0${i}`, '19:30'));
  assert.match(decide({events:{}, sent:{}}, list, at('2026-12-23', '10:00')).messages[0].body, /y 2 más$/);
});

test('recordatorio 8 horas antes, una vez, y nunca después de empezar', () => {
  const list = [ev('a', '2026-12-26', '19:30'), ev('x', '2026-12-26', '19:30', {title:'Ensayo'})];
  const s = decide(null, list, at('2026-12-23', '10:00')).state;
  assert.deepEqual(decide(s, list, at('2026-12-26', '11:29')).messages, []);
  const r = decide(s, list, at('2026-12-26', '11:37'));
  assert.equal(r.messages.length, 1);
  assert.deepEqual([r.messages[0].title, r.messages[0].body], ['Hoy: Culto', 'Empieza a las 19:30 · Templo']);
  assert.deepEqual(decide(r.state, list, at('2026-12-26', '11:52')).messages, []);
  assert.deepEqual(decide(s, list, at('2026-12-26', '19:30')).messages, []);
});

test('si cambia la hora del culto, hay un recordatorio nuevo', () => {
  const s = decide(null, [ev('a', '2026-12-26', '19:30')], at('2026-12-23', '10:00')).state;
  const r = decide(s, [ev('a', '2026-12-26', '19:30')], at('2026-12-26', '16:40'));
  const moved = decide(r.state, [ev('a', '2026-12-26', '21:00')], at('2026-12-26', '18:05'));
  assert.deepEqual(moved.messages.map(m => m.title), ['Cambios en el calendario', 'Hoy: Culto']);
});

test('todo el día: a las 09:00', () => {
  const list = [allDay('v', '2027-03-28', {title:'Culto especial'})];
  const s = decide(null, list, at('2027-03-20', '10:00')).state;
  assert.deepEqual(decide(s, list, at('2027-03-28', '08:59')).messages, []);
  assert.equal(decide(s, list, at('2027-03-28', '09:00')).messages[0].body, 'Todo el día · Templo');
  assert.deepEqual(decide(s, list, at('2027-03-28', '21:00')).messages, []);
});

test('respuestas de FCM', () => {
  const body = (errorCode, message = '') => ({error:{message, details:[{errorCode}]}});
  assert.ok(isDead(404, body('UNREGISTERED')));
  assert.ok(isDead(400, body('INVALID_ARGUMENT', 'The registration token is not a valid FCM registration token')));
  assert.ok(!isDead(400, body('INVALID_ARGUMENT', 'Invalid TTL')));
  assert.ok(!isDead(403, body('PERMISSION_DENIED')));
  assert.ok(!isDead(404, {}));
});

// Firestore y FCM de mentira.
function fake({events, fcm = () => [200, {}], subs = ['bueno', 'muerto']}) {
  const db = {state:null, time:0, subs:new Set(subs), sent:[], queries:[]};
  const res = (status, body) => ({ok:status < 300, status, json:async () => body});
  const s = v => ({stringValue:v});
  db.fetch = async (url, o) => {
    const u = new URL(url), method = o.method || 'GET';
    if (u.host === 'fcm.googleapis.com') {
      const m = JSON.parse(o.body).message; const [status, body] = fcm(m);
      if (status === 200) db.sent.push(m);
      return res(status, body);
    }
    if (u.pathname.endsWith(':runQuery')) {
      db.queries.push(JSON.parse(o.body));
      return res(200, events.map(([id, d]) => ({document:{name:'x/' + id, fields:Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === 'boolean' ? {booleanValue:v} : s(v)]))}})));
    }
    if (u.pathname.endsWith('/avisos_state/estado')) {
      if (method === 'GET') return db.state ? res(200, db.state) : res(404, {});
      const want = u.searchParams.get('currentDocument.updateTime');
      if (want ? want !== db.state?.updateTime : db.state) return res(409, {});
      db.state = {fields:JSON.parse(o.body).fields, updateTime:'t' + ++db.time};
      return res(200, db.state);
    }
    if (method === 'DELETE') { db.subs.delete(u.pathname.split('/').pop()); return res(200, {}); }
    return res(200, {documents:[...db.subs].map(id => ({name:'x/' + id, fields:{fid:s(id)}}))});
  };
  return db;
}
const doc = {title:'Culto', date:'2026-12-26', endDate:'2026-12-26', start:'19:30', end:'21:00', allDay:false, place:''};
const quiet = () => {};

test('envío completo: primera vez nada, luego avisa, borra muertos y no repite', async () => {
  const events = [['a', doc]];
  const db = fake({events, fcm:m => m.fid === 'muerto' ? [404, {error:{details:[{errorCode:'UNREGISTERED'}]}}] : [200, {}]});
  const go = now => run({project:'p', token:'t', now, fetch:db.fetch, log:quiet});
  await go(at('2026-12-23', '10:00'));
  assert.equal(db.sent.length, 0);
  events.push(['b', {...doc, title:'Vigilia'}]);
  await go(at('2026-12-23', '10:15'));
  await go(at('2026-12-23', '10:30'));
  assert.deepEqual(db.sent.map(m => m.fid), ['bueno']);
  assert.deepEqual([...db.subs], ['bueno']);
  assert.ok(db.queries[0].structuredQuery.select.fields.every(f => !['program', 'society'].includes(f.fieldPath)));
});

test('si no sale ninguno, se reintenta en la siguiente ejecución', async () => {
  let broken = true;
  const events = [];
  const db = fake({events, subs:['uno'], fcm:() => broken ? [403, {error:{status:'PERMISSION_DENIED'}}] : [200, {}]});
  const go = now => run({project:'p', token:'t', now, fetch:db.fetch, log:quiet});
  await go(at('2026-12-23', '10:00'));
  events.push(['b', doc]);
  await assert.rejects(go(at('2026-12-23', '10:15')), /403/);
  broken = false;
  await go(at('2026-12-23', '10:30'));
  assert.equal(db.sent.length, 1);
});
