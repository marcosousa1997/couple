// ---- Datas, repetições e avisos (igual na app e no servidor; gerado a partir de src/rec.js) ----
const TZ = 'Europe/Lisbon', MIN = 60000, DAY = 86400000, ALLDAY_HOUR = 9;
const _fmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
// instante (ms) -> partes na hora de Lisboa
function lp(ms) {
  const o = {}; for (const p of _fmt.formatToParts(new Date(ms))) o[p.type] = p.value;
  const y = +o.year, m = +o.month, d = +o.day;
  return { y, m, d, h: +o.hour % 24, mi: +o.minute, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}
// partes na hora de Lisboa -> instante (ms); normaliza dias/meses fora do intervalo
function lt(y, m, d, h = 0, mi = 0) {
  const g = Date.UTC(y, m - 1, d, h, mi);
  const off = t => { const p = lp(t); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - Math.floor(t / MIN) * MIN; };
  let t = g - off(g); const o2 = off(t); if (g - o2 !== t) t = g - o2;
  return t;
}
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
// início do dia (Lisboa) de um instante
function dayStart(ms) { const p = lp(ms); return lt(p.y, p.m, p.d); }
function addDays(ms, n) { const p = lp(ms); return lt(p.y, p.m, p.d + n, p.h, p.mi); }
// k-ésima ocorrência a partir do início (k >= 0); meses curtos ficam no último dia
function nth(start, rep, k) {
  const p = lp(start), n = Math.max(1, rep.n | 0 || 1);
  if (rep.f === 'h') return start + k * n * 3600000;
  if (rep.f === 'd') return lt(p.y, p.m, p.d + k * n, p.h, p.mi);
  if (rep.f === 'm' || rep.f === 'y') {
    const tot = p.m - 1 + (rep.f === 'm' ? k * n : k * n * 12), y = p.y + Math.floor(tot / 12), m = (tot % 12) + 1;
    return lt(y, m, Math.min(p.d, dim(y, m)), p.h, p.mi);
  }
  return null;
}
// ocorrências com início em [from, to), no máximo `max`
function occ(item, from, to, max = 200) {
  const start = Date.parse(item.at); if (!isFinite(start)) return [];
  const rep = item.rep, out = [];
  if (!rep || !rep.f) { if (start >= from && start < to) out.push(start); return out; }
  const until = rep.until ? lt(...rep.until.split('-').map(Number), 23, 59) : Infinity;
  const n = Math.max(1, rep.n | 0 || 1);
  if (rep.f === 'w') {
    const p = lp(start), wds = (rep.wd && rep.wd.length ? rep.wd : [p.wd]).slice().sort();
    const week0 = lt(p.y, p.m, p.d - p.wd);                     // domingo da semana do início
    let w = Math.max(0, Math.floor((from - week0) / (7 * DAY * n)) - 1);
    for (let guard = 0; guard < 2000 && out.length < max; guard++, w++) {
      const ws = lp(week0);
      for (const wd of wds) {
        const t = lt(ws.y, ws.m, ws.d + w * 7 * n + wd, p.h, p.mi);
        if (t < start || t < from) continue;
        if (t >= to || t > until) return out;
        out.push(t); if (out.length >= max) return out;
      }
    }
    return out;
  }
  let k = 0;
  if (rep.f === 'd' && from > start) k = Math.max(0, Math.floor((from - start) / (DAY * n)) - 1);
  if (rep.f === 'h' && from > start) k = Math.max(0, Math.floor((from - start) / (3600000 * n)) - 1);
  for (let guard = 0; guard < 5000 && out.length < max; guard++, k++) {
    const t = nth(start, rep, k);
    if (t >= to || t > until) break;
    if (t >= from) out.push(t);
  }
  return out;
}
// próxima ocorrência estritamente depois de `after`
function nextOcc(item, after) { const r = occ(item, after + 1, after + 400 * 5 * DAY, 1); return r.length ? r[0] : null; }
// momento base dos avisos: hora do item, ou 9h do dia se for "todo o dia"
function alertBase(item, o) { if (!item.all_day) return o; const p = lp(o); return lt(p.y, p.m, p.d, ALLDAY_HOUR); }
// insistência de um lembrete: extra.av = {n: 1} (só um aviso) ou {m: minutos, q: 1 se para de noite} (até estar feito); sem nada, 3 avisos de 15 em 15 min
const NQ = [22, 8]; // de noite, das 22h às 8h
const nagCfg = item => { const v = item.extra && item.extra.av; return v && v.m > 0 ? { m: +v.m, n: Infinity, q: !!v.q } : v && v.n === 1 ? { m: 15, n: 1 } : { m: 15, n: 3 }; };
// aviso seguinte, contado a partir de `from`, quando já saíram `sent`; null se não há mais
function nagNext(item, sent, from) {
  const c = nagCfg(item); if (item.done_at || sent >= c.n) return null;
  const t = c.m % 1440 === 0 ? addDays(from, c.m / 1440) : from + c.m * MIN; if (!c.q) return t;
  const p = lp(t); return p.h >= NQ[0] ? lt(p.y, p.m, p.d + 1, NQ[1]) : p.h < NQ[1] ? lt(p.y, p.m, p.d, NQ[1]) : t;
}
// lembrete alterado depois da hora: retoma a insistência na cadência certa
function nagResume(item, at, now) {
  const c = nagCfg(item), sent = Math.max(1, item.nag | 0); if (item.done_at || sent >= c.n) return null;
  const step = c.m * MIN, k = Math.floor((now - at) / step); if (c.n !== Infinity && k >= c.n - 1) return null;
  return nagNext(item, sent, at + k * step);
}
// próxima notificação depois de `now` (ms) ou null
function nextAlert(item, now) {
  if (item.kind === 'shop' || !item.at) return null;
  const sn = item.snooze_until ? Date.parse(item.snooze_until) : 0;
  if (item.kind === 'reminder') {
    if (item.done_at && !item.rep) return null;
    if (sn > now) return sn;
    const at = Date.parse(item.at);
    if (at > now) return at;
    const no = item.rep ? nextOcc(item, now) : null, ng = nagResume(item, at, now);
    return no && ng ? Math.min(no, ng) : no || ng;
  }
  if (item.kind === 'task') {
    if (item.done_at && !item.rep) return null;
    if (sn > now) return sn;
    const at = Date.parse(item.at), al = item.alerts && item.alerts.length ? item.alerts : [0];
    const ts = al.map(a => alertBase(item, at) - a * MIN).filter(t => t > now);
    return ts.length ? Math.min(...ts) : null;
  }
  // evento
  const al = item.alerts || []; if (!al.length) return null;
  const lead = Math.max(...al) * MIN + DAY;
  let best = null;
  for (const o of occ(item, now - DAY, now + lead + 400 * DAY, 30)) {
    for (const a of al) { const t = alertBase(item, o) - a * MIN; if (t > now && (best === null || t < best)) best = t; }
    if (best !== null && o - lead > best) break;
  }
  return best;
}
const REC = { TZ, MIN, DAY, lp, lt, dim, dayStart, addDays, occ, nextOcc, nagNext, nextAlert, alertBase };
