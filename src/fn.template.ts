// @ts-nocheck
// Couple: função única do servidor (Supabase Edge Function "couple").
//   GET  ?key            -> chave pública para ativar notificações
//   GET  ?cal=<token>    -> calendário (.ics) para subscrever no iPhone
//   POST ?run            -> envia as notificações em atraso (chamado pelo cron a cada minuto)
//   POST ?test           -> notificação de teste para quem está com sessão iniciada
// Gerado a partir de src/ (não editar à mão no GitHub; está igual no painel do Supabase).
import { createClient } from 'npm:@supabase/supabase-js@2';

/*REC*/

/*WEBPUSH*/

const SUBJECT = 'https://marcosousa1997.github.io/couple/';
const SKEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'); return k.default || Object.values(k)[0]; } catch (_) { return ''; } })();
const sb = createClient(Deno.env.get('SUPABASE_URL'), SKEY, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

let _vapid = null;
async function vapid() {
  if (_vapid) return _vapid;
  const { data, error } = await sb.from('app_secrets').select('v').eq('k', 'vapid').maybeSingle();
  if (error) throw new Error('app_secrets: ' + error.message);
  if (data) return (_vapid = JSON.parse(data.v));
  const v = await WEBPUSH.vapidGenerate();
  const { error: e1 } = await sb.from('app_secrets').upsert({ k: 'vapid', v: JSON.stringify(v) }, { onConflict: 'k', ignoreDuplicates: true });
  if (e1) throw new Error('app_secrets (gravar): ' + e1.message);
  const { data: d2, error: e2 } = await sb.from('app_secrets').select('v').eq('k', 'vapid').maybeSingle();
  if (e2 || !d2) throw new Error('app_secrets (ler): ' + (e2 ? e2.message : 'sem permissão'));
  return (_vapid = JSON.parse(d2.v));
}

const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MC = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const pad = n => String(n).padStart(2, '0');
function when(o, allDay, now) {
  const p = REC.lp(o), d0 = REC.dayStart(now), diff = Math.round((REC.dayStart(o) - d0) / REC.DAY);
  const day = diff === 0 ? 'Hoje' : diff === 1 ? 'Amanhã' : diff > 1 && diff < 7 ? DS[p.wd][0].toUpperCase() + DS[p.wd].slice(1) : `${p.d} ${MC[p.m - 1]}`;
  return allDay ? day : `${day} às ${p.h}:${pad(p.mi)}`;
}
// ocorrência a que corresponde um aviso disparado em t
function occFor(item, t) {
  const al = item.alerts && item.alerts.length ? item.alerts : [0], lead = Math.max(...al) * REC.MIN + REC.DAY;
  for (const o of REC.occ(item, t - lead, t + lead + REC.DAY, 60)) for (const a of al) if (Math.abs(REC.alertBase(item, o) - a * REC.MIN - t) < 90000) return o;
  return Date.parse(item.at);
}

// avisos imediatos pedidos na app ("Avisar a Inês agora")
async function pings(v, now) {
  const { data: q } = await sb.from('notify_queue').select('*').order('id').limit(100);
  if (!q || !q.length) return 0;
  await sb.from('notify_queue').delete().in('id', q.map(r => r.id));
  const { data: mems } = await sb.from('members').select('user_id,name');
  const nameOf = id => (mems.find(m => m.user_id === id) || {}).name || 'Alguém';
  let sent = 0;
  for (const r of q) {
    const { data: it } = await sb.from('items').select('*').eq('id', r.item_id).maybeSingle();
    if (!it || it.private) continue;
    const who = nameOf(r.from_user), mine = it.assignee === r.to_user;
    const head = { task: mine ? `${who} deu-te uma tarefa` : `${who} juntou uma tarefa`, reminder: mine ? `${who} criou-te um lembrete` : `${who} criou um lembrete`, event: `${who} marcou um evento`, shop: `${who} juntou às compras` }[it.kind] || who;
    const at = it.at ? Date.parse(it.at) : null;
    const body = it.title + (at ? ' · ' + when(it.kind === 'reminder' ? (it.snooze_until ? Date.parse(it.snooze_until) : at) : at, it.all_day, now).replace(/^Hoje/, 'hoje').replace(/^Amanhã/, 'amanhã') : '');
    const { data: subs } = await sb.from('push_subs').select('endpoint,sub').eq('user_id', r.to_user);
    for (const s of subs || []) {
      try { const st = await WEBPUSH.sendPush(s.sub, { title: head, body, tag: 'ping:' + it.id, id: it.id, kind: it.kind }, v, SUBJECT, 6 * 3600);
        if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint); else if (st < 300) sent++; } catch (e) { console.warn('ping', e); }
    }
  }
  return sent;
}

async function run() {
  const now = Date.now(), v = await vapid();
  const pinged = await pings(v, now);
  const { data: due, error } = await sb.from('items').select('*').not('next_alert_at', 'is', null).lte('next_alert_at', new Date(now + 20000).toISOString()).limit(200);
  if (error) throw error;
  if (!due.length) return { sent: 0, pinged };
  const { data: mems } = await sb.from('members').select('user_id,household_id,name');
  const nameOf = id => (mems.find(m => m.user_id === id) || {}).name || '';
  let sent = 0;
  for (const it of due) {
    const t = Date.parse(it.next_alert_at), upd = {};
    let title = it.title, body = '', o = null;
    if (it.kind === 'reminder') {
      const sn = it.snooze_until && Math.abs(Date.parse(it.snooze_until) - t) < 90000;
      let at = Date.parse(it.at), nag = sn ? 0 : it.nag;
      if (it.rep && !sn) {
        const past = REC.occ(it, at, now + 20001, 400), last = past.length ? past[past.length - 1] : at;
        if (last > at) { at = last; nag = 0; upd.at = new Date(at).toISOString(); upd.done_at = null; upd.done_by = null; }
      }
      upd.snooze_until = null;
      nag += 1; upd.nag = nag;
      let next = nag < 3 ? now + 15 * REC.MIN : null;
      if (it.rep) { const no = REC.nextOcc({ ...it, at: new Date(at).toISOString() }, now); if (no && (next === null || no < next)) next = no; }
      upd.next_alert_at = next ? new Date(next).toISOString() : null;
      const from = it.created_by !== (it.assignee || it.created_by) ? ' · da parte de ' + nameOf(it.created_by) : '';
      body = (nag > 1 ? `Lembrete (${nag}.º aviso)` : 'Lembrete') + from;
    } else if (it.kind === 'task') {
      upd.snooze_until = null;
      const n = REC.nextAlert({ ...it, snooze_until: null }, now + 20000);
      upd.next_alert_at = n ? new Date(n).toISOString() : null;
      o = Date.parse(it.at);
      body = 'Tarefa · ' + (o < now && !it.all_day ? 'era para ' : 'para ') + when(o, it.all_day, now).replace(/^Hoje/, 'hoje').replace(/^Amanhã/, 'amanhã');
    } else {
      o = occFor(it, t);
      const n = REC.nextAlert(it, now + 20000);
      upd.next_alert_at = n ? new Date(n).toISOString() : null;
      body = when(o, it.all_day, now) + (it.location ? ' · ' + it.location : '');
    }
    // reserva o envio (se a app alterou o item entretanto, fica para a próxima volta)
    const { data: claimed } = await sb.from('items').update(upd).eq('id', it.id).eq('next_alert_at', it.next_alert_at).select('id');
    if (!claimed || !claimed.length) continue;
    if (it.done_at && it.kind !== 'event' && !it.rep) continue;
    if (now - t > 3 * 3600000) continue;          // muito atrasado (servidor parado): não incomoda
    const targets = it.private ? [it.created_by] : it.assignee ? [it.assignee] : mems.filter(m => m.household_id === it.household_id).map(m => m.user_id);
    const { data: subs } = await sb.from('push_subs').select('endpoint,sub').in('user_id', targets);
    for (const s of subs || []) {
      try {
        const st = await WEBPUSH.sendPush(s.sub, { title, body, tag: it.id + (it.kind === 'reminder' ? '' : ':' + (o || '')), id: it.id, kind: it.kind }, v, SUBJECT);
        if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint);
        else if (st < 300) sent++;
        else console.warn('push', st, s.endpoint.slice(0, 40));
      } catch (e) { console.warn('push erro', e); }
    }
  }
  return { sent, pinged, due: due.length };
}

// ---- calendário .ics ----
const VTZ = 'BEGIN:VTIMEZONE\r\nTZID:Europe/Lisbon\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0000\r\nTZOFFSETTO:+0100\r\nTZNAME:WEST\r\nDTSTART:19700329T010000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0000\r\nTZNAME:WET\r\nDTSTART:19701025T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE';
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) { const b = new TextEncoder().encode(line); if (b.length <= 74) return line; let out = '', cur = ''; for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 73) { out += cur + '\r\n '; cur = ''; } cur += ch; } return out + cur; }
const icsDate = ms => { const p = REC.lp(ms); return `${p.y}${pad(p.m)}${pad(p.d)}`; };
const icsLocal = ms => { const p = REC.lp(ms); return `${p.y}${pad(p.m)}${pad(p.d)}T${pad(p.h)}${pad(p.mi)}00`; };
const icsUtc = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const dur = m => { const s = m < 0 ? '' : '-'; m = Math.abs(m); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return `${s}P${d ? d + 'D' : ''}${h || mi ? 'T' + (h ? h + 'H' : '') + (mi ? mi + 'M' : '') : d ? '' : 'T0M'}`; };
function rrule(rep) {
  if (!rep || !rep.f) return '';
  const F = { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[rep.f], W = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  let r = `RRULE:FREQ=${F};INTERVAL=${Math.max(1, rep.n | 0 || 1)}`;
  if (rep.f === 'w' && rep.wd && rep.wd.length) r += ';BYDAY=' + rep.wd.map(d => W[d]).join(',');
  if (rep.until) r += ';UNTIL=' + rep.until.replace(/-/g, '') + 'T235959Z';
  return r;
}
async function calendar(token) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return new Response('Link inválido', { status: 404, headers: CORS });
  const { data: me } = await sb.from('members').select('user_id,household_id,name').eq('cal_token', token).maybeSingle();
  if (!me) return new Response('Link inválido', { status: 404, headers: CORS });
  const { data: mems } = await sb.from('members').select('user_id,name').eq('household_id', me.household_id);
  const { data: items } = await sb.from('items').select('*').eq('household_id', me.household_id).eq('kind', 'event').not('at', 'is', null);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Couple//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Couple', 'X-WR-TIMEZONE:Europe/Lisbon', 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M', VTZ];
  for (const it of items || []) {
    if (it.private && it.created_by !== me.user_id) continue;
    const st = Date.parse(it.at), en = it.end_at ? Date.parse(it.end_at) : null;
    const who = it.assignee && it.assignee !== me.user_id ? ' · ' + ((mems.find(m => m.user_id === it.assignee) || {}).name || '') : '';
    L.push('BEGIN:VEVENT', `UID:${it.id}@couple`, `DTSTAMP:${icsUtc(Date.parse(it.updated_at))}`, `LAST-MODIFIED:${icsUtc(Date.parse(it.updated_at))}`, fold('SUMMARY:' + icsEsc(it.title + who)));
    if (it.all_day) { L.push(`DTSTART;VALUE=DATE:${icsDate(st)}`, `DTEND;VALUE=DATE:${icsDate(REC.addDays(en && en > st ? en : st, 1))}`); }
    else { L.push(`DTSTART;TZID=Europe/Lisbon:${icsLocal(st)}`, `DTEND;TZID=Europe/Lisbon:${icsLocal(en && en > st ? en : st + 3600000)}`); }
    const rr = rrule(it.rep); if (rr) L.push(rr);
    if (it.location) L.push(fold('LOCATION:' + icsEsc(it.location)));
    if (it.notes) L.push(fold('DESCRIPTION:' + icsEsc(it.notes)));
    for (const a of it.alerts || []) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + icsEsc(it.title)), 'TRIGGER:' + dur(it.all_day ? a - REC.ALLDAY_HOUR * 60 : a), 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return new Response(L.join('\r\n') + '\r\n', { headers: { ...CORS, 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="couple.ics"', 'Cache-Control': 'no-cache' } });
}

async function test(req) {
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data, error } = await sb.auth.getUser(jwt);
  if (error || !data.user) return json({ error: 'Sessão inválida' }, 401);
  const v = await vapid();
  const { data: subs } = await sb.from('push_subs').select('endpoint,sub').eq('user_id', data.user.id);
  const res = [];
  for (const s of subs || []) {
    try { const st = await WEBPUSH.sendPush(s.sub, { title: 'Couple', body: 'As notificações estão a funcionar neste telemóvel.', tag: 'teste' }, v, SUBJECT, 600); res.push(st); if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint); }
    catch (e) { res.push(String(e)); }
  }
  return json({ devices: (subs || []).length, results: res });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const u = new URL(req.url);
  try {
    if (u.searchParams.has('cal')) return await calendar(u.searchParams.get('cal'));
    if (u.searchParams.has('key')) return json({ key: (await vapid()).pub });
    if (u.searchParams.has('test') && req.method === 'POST') return await test(req);
    if (u.searchParams.has('run')) return json(await run());
    return json({ ok: true, app: 'couple' });
  } catch (e) { console.error(e); return json({ error: String(e && e.message || e) }, 500); }
});
