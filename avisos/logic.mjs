// Decisiones del envío de avisos: funciones puras, sin red ni reloj propio.

export const TZ = 'Europe/Zurich';
export const REMINDER_HOURS = 8;       // aviso antes de cada culto
export const ALLDAY_HOUR = '09:00';    // cultos de todo el día: aviso a esta hora
export const ALLDAY_LIMIT = '21:00';   // pasada esta hora ya no se avisa
const MAX_LINES = 4;

const fmt = new Intl.DateTimeFormat('en-CA', {timeZone:TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
export function zurich(ms) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return {date:`${p.year}-${p.month}-${p.day}`, time:`${p.hour}:${p.minute}`};
}
// Hora de Ginebra → instante (tiene en cuenta el cambio de hora).
export function toEpoch(date, time) {
  const wanted = Date.parse(`${date}T${time}:00Z`);
  const offset = at => { const z = zurich(at); return Date.parse(`${z.date}T${z.time}:00Z`) - at; };
  return wanted - offset(wanted - offset(wanted));
}

const str = v => typeof v === 'string' ? v : '';
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = v => /^\d{2}:\d{2}$/.test(v);
// Solo campos públicos: nunca el programa.
export function toEvent(id, d) {
  const allDay = d.allDay === true;
  const date = str(d.date), endDate = str(d.endDate) || date, start = str(d.start), end = str(d.end);
  if (!isDate(date) || !isDate(endDate) || (!allDay && (!isTime(start) || !isTime(end)))) return null;
  return {id, title:str(d.title).trim().slice(0,80) || '(Sin título)', type:str(d.type), place:str(d.place).trim().slice(0,60),
    allDay, date, endDate, start:allDay ? '' : start, end:allDay ? '' : end};
}

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const isNoService = e => /no\s+hay\s+culto/.test(norm(e.title));
// Igual que en la aplicación (inicio.js): lo que reúne a la iglesia.
export const isService = e => !isNoService(e)
  && (['Culto','Culto misionero','Santa Cena','Vigilia'].includes(e.type) || /\bculto/.test(norm(`${e.title} ${e.type || ''}`)));

const isOpen = (e, now) => e.allDay ? e.endDate >= zurich(now).date : toEpoch(e.endDate, e.end) > now;
const signature = e => JSON.stringify([e.title, e.date, e.endDate, e.allDay, e.start, e.end, e.place]);
// Lo que se recuerda de cada actividad.
const keep = e => ({title:e.title, allDay:e.allDay, date:e.date, endDate:e.endDate, start:e.start, end:e.end, place:e.place});

const day = date => new Intl.DateTimeFormat('es', {timeZone:'UTC', weekday:'short', day:'numeric', month:'short'})
  .format(new Date(date + 'T12:00:00Z')).replace(/[.,]/g, '');
const when = e => `${day(e.date)}${e.endDate > e.date ? ` al ${day(e.endDate)}` : ''}${e.allDay ? '' : `, ${e.start}`}`;

function changeLine(kind, e) {
  if (isNoService(e)) return `${kind === 'gone' ? 'Se quitó «No hay culto»' : e.title} · ${when(e)}`;
  return `${{new:'Nuevo', changed:'Cambiado', gone:'Cancelado'}[kind]}: ${e.title} · ${when(e)}`;
}

export function reminderAt(e) {
  if (e.allDay) return {at:toEpoch(e.date, ALLDAY_HOUR), until:toEpoch(e.date, ALLDAY_LIMIT)};
  const start = toEpoch(e.date, e.start);
  return {at:start - REMINDER_HOURS * 3600000, until:start};
}

function reminder(e, now) {
  const today = zurich(now).date === e.date;
  return {title:`${today ? 'Hoy' : day(e.date)}: ${e.title}`,
    body:[e.allDay ? 'Todo el día' : `Empieza a las ${e.start}`, e.place].filter(Boolean).join(' · '),
    tag:`rec-${e.id}`, ttl:Math.max(60, Math.round((reminderAt(e).until - now) / 1000))};
}

/**
 * state: {events:{id:…}, sent:{clave:instante límite}} o null la primera vez.
 * events: actividades leídas (las que terminan hoy o después).
 * Devuelve {messages, state}.
 */
export function decide(state, events, now) {
  const first = !state;
  const known = state?.events || {};
  const sent = {...state?.sent};
  const messages = [], lines = [], next = {};

  for (const e of [...events].sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id))) {
    next[e.id] = keep(e);
    if (first) continue;
    const old = known[e.id];
    if (!old) { if (isOpen(e, now)) lines.push(changeLine('new', e)); }
    else if (signature(old) !== signature(e) && (isOpen(e, now) || isOpen(old, now))) lines.push(changeLine('changed', e));
  }
  for (const [id, old] of Object.entries(known)) if (!next[id] && isOpen(old, now)) lines.push(changeLine('gone', old));

  if (lines.length) {
    const shown = lines.slice(0, MAX_LINES);
    if (lines.length > MAX_LINES) shown.push(`y ${lines.length - MAX_LINES} más`);
    messages.push({title:'Cambios en el calendario', body:shown.join('\n'), tag:`cambios-${now}`, ttl:86400});
  }

  for (const [key, until] of Object.entries(sent)) if (until < now - 86400000) delete sent[key];
  for (const e of events) {
    if (!isService(e)) continue;
    const {at, until} = reminderAt(e);
    const key = `${e.id}|${at}`;
    if (sent[key] || now < at || now >= until) continue;
    sent[key] = until;
    if (!first) messages.push(reminder(e, now));
  }
  return {messages, state:{events:next, sent}};
}

// ¿La respuesta de FCM dice que esa inscripción ya no existe?
export function isDead(status, body) {
  const code = body?.error?.details?.find(d => d.errorCode)?.errorCode;
  if (code === 'UNREGISTERED' || code === 'SENDER_ID_MISMATCH') return true;
  return status === 400 && code === 'INVALID_ARGUMENT'
    && /registration token|installation id|fid/i.test(body.error.message || '');
}
