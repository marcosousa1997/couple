// @ts-nocheck
// Couple: função única do servidor (Supabase Edge Function "couple").
//   GET  ?key            -> chave pública para ativar notificações
//   GET  ?cal=<token>    -> calendário (.ics) para subscrever no iPhone
//   POST ?run            -> envia as notificações em atraso (chamado pelo cron a cada minuto)
//   POST ?test           -> notificação de teste para quem está com sessão iniciada
//   POST ?precos         -> atualiza os preços que interessam e manda o aviso diário da lista (cron)
//   GET  ?ref=<id>       -> atualiza já o preço de um produto (app)
//   GET  ?due=<token>    -> produtos com preço por atualizar (atalho do iPhone)
//   POST ?html=<token>&id=<produto> -> recebe a página lida no iPhone e grava o preço
// Gerado a partir de src/ (não editar à mão no GitHub; está igual no painel do Supabase).
import { createClient } from 'npm:@supabase/supabase-js@2';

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


// ---- Web Push (VAPID + aes128gcm, RFC 8291/8292) só com WebCrypto, sem dependências ----
const _te = new TextEncoder();
const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), u = new Uint8Array(n); let o = 0; for (const x of a) { u.set(x, o); o += x.length; } return u; };
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
// novas chaves VAPID: { pub (base64url, 65 bytes), jwk (privada) }
async function vapidGenerate() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), jwk: await crypto.subtle.exportKey('jwk', kp.privateKey) };
}
async function vapidHeader(endpoint, vapid, subject) {
  const aud = new URL(endpoint).origin, exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const unsigned = b64u(_te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64u(_te.encode(JSON.stringify({ aud, exp, sub: subject })));
  const key = await crypto.subtle.importKey('jwk', vapid.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, _te.encode(unsigned));
  return `vapid t=${unsigned}.${b64u(sig)}, k=${vapid.pub}`;
}
// cifra a mensagem para uma subscrição {endpoint, keys:{p256dh, auth}}
async function encryptPayload(sub, text) {
  const uaPub = ub64(sub.keys.p256dh), auth = ub64(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, cat(_te.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(_te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(_te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(_te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
// envia; devolve o código HTTP (404/410 = subscrição já não existe)
async function sendPush(sub, payload, vapid, subject, ttl = 86400) {
  const body = await encryptPayload(sub, JSON.stringify(payload));
  const r = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high',
    Authorization: await vapidHeader(sub.endpoint, vapid, subject) } });
  return r.status;
}
const WEBPUSH = { b64u, ub64, vapidGenerate, vapidHeader, encryptPayload, sendPush };


// ---- Secções do supermercado e interpretação de texto livre em português (igual na app e no servidor) ----
const SECS = ['Frutas e legumes', 'Talho e peixaria', 'Laticínios e ovos', 'Charcutaria', 'Padaria', 'Mercearia', 'Congelados', 'Bebidas', 'Bebé', 'Limpeza', 'Higiene', 'Outros'];
const SKW = {
  'Bebé': ['fralda', 'fraldas', 'toalhitas', 'papa', 'papas', 'leite em po', 'biberao', 'chupeta', 'creme de fralda'],
  'Higiene': ['champo', 'shampoo', 'gel de banho', 'gel banho', 'pasta de dentes', 'pasta dentes', 'escova de dentes', 'desodorizante', 'papel higienico', 'algodao', 'cotonetes', 'sabonete', 'creme', 'pensos', 'lamina', 'laminas', 'condicionador', 'fio dental', 'elixir', 'lencos', 'lencos de papel', 'tampoes', 'pensos higienicos', 'gilete', 'espuma de barbear', 'protetor solar', 'dentifrico', 'colgate', 'cotonetes', 'discos desmaquilhantes', 'gel duche'],
  'Limpeza': ['detergente', 'lixivia', 'esponja', 'esponjas', 'guardanapos', 'rolo de cozinha', 'papel de cozinha', 'sacos do lixo', 'sacos lixo', 'amaciador', 'limpa vidros', 'pastilhas maquina', 'sal maquina', 'abrilhantador', 'desinfetante', 'pano', 'panos', 'luvas', 'vassoura', 'tira nodoas', 'ambientador', 'cif', 'bolor', 'bolores', 'anti bolor', 'antibolor', 'papel cozinha', 'rolo cozinha', 'rolos de cozinha', 'lava loica', 'lava louca', 'detergente loica', 'fairy', 'sonasol', 'domestos', 'lava tudo', 'limpa tudo', 'multiusos', 'anticalcario', 'anti calcario', 'wc', 'pato wc', 'sacos', 'toalhetes', 'aluminio', 'papel aluminio', 'pelicula aderente', 'papel vegetal', 'pilhas', 'lampada', 'lampadas', 'velas', 'fosforos', 'isqueiro', 'inseticida', 'insecticida', 'tira manchas', 'lava roupa', 'detergente roupa', 'skip', 'ariel', 'x tra', 'xtra', 'neutrex', 'vanish', 'calgon', 'limpa vidros', 'esfregao', 'esfregoes', 'mopa', 'balde'],
  'Congelados': ['congelado', 'congelados', 'gelado', 'gelados', 'pizza', 'douradinhos', 'ervilhas', 'batata frita congelada', 'nuggets', 'lasanha'],
  'Bebidas': ['agua', 'sumo', 'sumos', 'cerveja', 'vinho', 'refrigerante', 'coca cola', 'cola', 'ice tea', 'leite de aveia', 'bebida de aveia', 'bebida de soja', 'espumante', 'gin', 'whisky', 'tonica'],
  'Padaria': ['pao', 'paes', 'broa', 'tostas', 'croissant', 'croissants', 'bolo', 'bolos', 'pao de forma', 'regueifa', 'baguete'],
  'Charcutaria': ['fiambre', 'chourico', 'presunto', 'salpicao', 'mortadela', 'paio', 'bacon'],
  'Laticínios e ovos': ['leite', 'iogurte', 'iogurtes', 'queijo', 'queijos', 'manteiga', 'natas', 'ovos', 'ovo', 'requeijao', 'mozzarella', 'margarina', 'kefir', 'skyr'],
  'Talho e peixaria': ['frango', 'carne', 'bife', 'bifes', 'porco', 'vaca', 'peru', 'picada', 'costeletas', 'entrecosto', 'lombo', 'peixe', 'bacalhau', 'salmao', 'pescada', 'dourada', 'robalo', 'camarao', 'polvo', 'lulas', 'febras', 'hamburguer', 'hamburgueres', 'salsichas frescas', 'coxas', 'perna'],
  'Frutas e legumes': ['banana', 'bananas', 'maca', 'macas', 'laranja', 'laranjas', 'pera', 'peras', 'limao', 'limoes', 'tomate', 'tomates', 'alface', 'cebola', 'cebolas', 'alho', 'alhos', 'batata', 'batatas', 'cenoura', 'cenouras', 'courgette', 'pepino', 'brocolos', 'espinafres', 'fruta', 'legumes', 'kiwi', 'kiwis', 'morango', 'morangos', 'uva', 'uvas', 'abacate', 'pimento', 'pimentos', 'cogumelos', 'salsa', 'coentros', 'abobora', 'couve', 'couves', 'feijao verde', 'melao', 'melancia', 'ananas', 'manga', 'mirtilos', 'framboesas', 'rucula', 'agriao', 'beringela', 'alho frances', 'gengibre', 'tangerina', 'tangerinas', 'nabo', 'grelos'],
  'Mercearia': ['arroz', 'massa', 'massas', 'esparguete', 'feijao', 'grao', 'azeite', 'oleo', 'sal', 'acucar', 'farinha', 'cafe', 'cha', 'cereais', 'bolachas', 'atum', 'salsichas', 'molho', 'ketchup', 'maionese', 'mostarda', 'conserva', 'conservas', 'mel', 'compota', 'chocolate', 'cacau', 'aveia', 'flocos', 'vinagre', 'especiarias', 'pimenta', 'oregaos', 'caldo', 'polpa de tomate', 'tomate pelado', 'grao de bico', 'lentilhas', 'quinoa', 'pao ralado', 'fermento', 'granola', 'manteiga de amendoim', 'nutella', 'batatas fritas', 'frutos secos', 'amendoins', 'nozes', 'amendoas', 'cuscuz', 'tortilhas', 'leite condensado', 'gelatina', 'pipocas', 'capsulas']
};
const _plain = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// vocabulário extra (nomes típicos do Continente) — junta-se ao SKW; plurais são gerados automaticamente
const SKX = {
  'Frutas e legumes': ['abobora', 'abobrinha', 'aipo', 'ameixa', 'ananas', 'beterraba', 'cereja', 'cerejas', 'couve', 'couves', 'couve flor', 'feijao verde', 'figo', 'framboesa', 'framboesas', 'goiaba', 'grelos', 'hortela', 'laranja', 'lima', 'mamao', 'manga', 'melancia', 'melao', 'mirtilo', 'mirtilos', 'nectarina', 'nabo', 'pessego', 'rabanete', 'repolho', 'rucula', 'salada', 'tangerina', 'tangerinas', 'clementina', 'clementinas', 'toranja', 'alho francês', 'alho frances', 'alho porro', 'cebolinho', 'gengibre', 'cogumelo', 'cogumelos', 'ervas aromaticas', 'manjericao', 'agriao', 'endro', 'aboboras', 'batata doce', 'inhame', 'ervilha fresca', 'favas', 'milho doce', 'canonigos', 'mistura de cogumelos', 'zero desperdicio', 'bio fruta', 'romã', 'roma', 'physalis', 'pomelo', 'dióspiro', 'diospiro', 'ameixas'],
  'Talho e peixaria': ['acem', 'alheira fresca', 'almondegas', 'anca', 'bochechas', 'borrego', 'cabrito', 'carne picada', 'chispe', 'coelho', 'costela', 'costelas', 'fraldinha', 'galinha', 'garoupa', 'lingua', 'lombinho', 'mexilhao', 'mexilhoes', 'ameijoa', 'ameijoas', 'amêijoas', 'peito de frango', 'pato', 'peixe espada', 'perna de frango', 'pernas', 'pregado', 'salmonete', 'sardinha', 'sardinhas', 'sardinha fresca', 'sobrecoxa', 'sobrecoxas', 'tamboril', 'tiras de frango', 'truta', 'vitela', 'vitelao', 'bifinhos', 'espetadas', 'frango do campo', 'asas', 'asa', 'cachaço', 'cachaco', 'secretos', 'plumas', 'filetes de pescada', 'filete', 'filetes', 'lagosta', 'caranguejo', 'sepia', 'choco', 'lulas', 'carapau', 'cavala', 'atum fresco', 'linguado', 'solha', 'raia', 'bacalhau fresco', 'rojões', 'rojoes', 'moelas', 'figado', 'rim', 'tripas', 'peru', 'perdiz'],
  'Laticínios e ovos': ['bebida vegetal refrigerada', 'cottage', 'creme de leite', 'doce de leite', 'danone', 'gelatina', 'lacteo', 'lacteos', 'leite achocolatado', 'leite gordo', 'leite magro', 'leite meio gordo', 'mascarpone', 'natas culinarias', 'parmesao', 'pudim', 'queijo fresco', 'queijo ralado', 'ricotta', 'sobremesa lactea', 'batido', 'activia', 'yogurt', 'iogurte grego', 'iogurte liquido', 'queijo flamengo', 'queijo creme', 'queijo de cabra', 'queijo fatiado', 'fatiado', 'ovos de galinha', 'ovos m', 'ovos l', 'ovos camponeses', 'chantilly', 'creme vegetal', 'leite uht', 'leite fresco', 'leite condensado', 'leite sem lactose'],
  'Charcutaria': ['alheira', 'alheiras', 'butifarra', 'cabeca de xara', 'farinheira', 'linguica', 'morcela', 'peito de peru fiambre', 'fiambre de peru', 'fiambre de frango', 'queijo de porco', 'salame', 'salsicha fresca', 'salsichao', 'tabua de frios', 'chourico de carne', 'chourica', 'prosciutto', 'serrano', 'bacon fatiado', 'lombo fumado', 'delicias do mar', 'surimi', 'terrina', 'paté', 'pate'],
  'Padaria': ['bolo rei', 'bolo de arroz', 'brioche', 'broa de milho', 'cacete', 'carcaca', 'folhado', 'folhados', 'pao de leite', 'pao integral', 'pao ralado', 'pao de cereais', 'pastel de nata', 'pasteis de nata', 'queque', 'queques', 'torrada', 'torradas', 'wrap', 'wraps', 'tortilha', 'tortilhas', 'bola de berlim', 'donut', 'donuts', 'muffin', 'muffins', 'pizza base', 'massa folhada fresca', 'tarte', 'tartes', 'pao de ló', 'pao de lo', 'panettone', 'pao de hamburguer', 'pao de cachorro', 'bao'],
  'Mercearia': ['acucar', 'amendoas', 'amendoim', 'amendoins', 'atum', 'avela', 'avelas', 'azeitonas', 'batata frita', 'batatas fritas', 'bolacha', 'bolachas', 'bombons', 'cacahuetes', 'caju', 'cajus', 'canela', 'caril', 'cereais', 'chips', 'cha', 'chocolates', 'cogumelos em conserva', 'corn flakes', 'cuscuz', 'doce', 'doces', 'esparguete', 'farinha', 'feijao', 'fiambre vegetal', 'frutos secos', 'gomas', 'granola', 'grao', 'hummus', 'lentilhas', 'macarrao', 'manteiga de amendoim', 'massa', 'milho', 'molho', 'noodles', 'nozes', 'nutella', 'oleo', 'pasta de amendoim', 'pipocas', 'pistachios', 'polpa', 'puré', 'pure', 'quinoa', 'ramen', 'readymeal', 'refeicao pronta', 'salsichas em lata', 'sardinhas em lata', 'sopa', 'sopas', 'tâmaras', 'tamaras', 'tapioca', 'tomate frito', 'tortilhas de milho', 'tostas', 'uvas passas', 'sementes', 'chia', 'linhaça', 'linhaca', 'barra de cereais', 'barras', 'snack', 'snacks', 'bolachas maria', 'pao de forma', 'temperos', 'tempero', 'colorau', 'piri piri', 'sal grosso', 'fermento', 'bicarbonato', 'gelatina em po', 'creme pasteleiro', 'pre misturas', 'natas vegetais', 'molho de soja', 'wasabi', 'sushi', 'alga', 'algas', 'leite de coco', 'coco', 'paladin', 'tahini', 'ovo cozido', 'mel de', 'geleia', 'geleias', 'marmelada', 'doce de ovos', 'adocante', 'xarope', 'cafe moido', 'capsulas', 'capsulas de cafe', 'descafeinado', 'chicoria', 'tisana', 'infusao', 'infusoes', 'bolachas de arroz', 'tostas de arroz', 'pastilhas elasticas', 'rebucados', 'caramelos', 'nougat', 'torrao', 'marshmallow', 'pizza fresca', 'lasanha fresca', 'massa fresca', 'gnocchi', 'ravioli', 'tortellini', 'tortelloni', 'pesto', 'tomate seco', 'pickles', 'pepinos', 'alcaparras', 'cebolinhas', 'milho em lata', 'ervilhas em lata', 'cogumelos laminados'],
  'Congelados': ['iglo', 'crocantes', 'crocante', 'douradinhos', 'bolinhas de peixe', 'pickers', 'findus', 'gelados', 'acai', 'batata frita congelada', 'croquetes', 'empadas', 'hamburguer congelado', 'legumes congelados', 'pasteis de bacalhau', 'pescada congelada', 'rissois', 'gelado de', 'sorvete', 'sorvetes', 'cornetto', 'magnum', 'ben jerry', 'feijao verde congelado', 'camaroes congelados', 'panados', 'bifes de frango panados', 'peixe congelado', 'pizzas', 'tarte congelada', 'massa congelada', 'espinafres congelados'],
  'Bebidas': ['aguas', 'agua com gas', 'agua mineral', 'agua tonica', 'aperitivo', 'bebida energetica', 'bebida isotonica', 'bebida vegetal', 'cidra', 'cerveja sem alcool', 'cerveja', 'cervejas', 'compal', 'licor', 'licores', 'limonada', 'nectar', 'nectares', 'pepsi', 'sangria', 'sidra', 'sumo natural', 'sumol laranja', 'sumol ananas', 'sumol manga', 'sumol maracuja', 'sumol limao', 'compal laranja', 'compal maca', 'vinho do porto', 'super bock', 'sagres', 'vodka', 'vinho tinto', 'vinho branco', 'vinho rose', 'vinho verde', 'prosecco', 'champanhe', 'fanta', 'sprite', 'sumol', '7up', 'red bull', 'monster', 'lipton', 'ice tea', 'kombucha', 'tonic', 'brandy', 'aguardente', 'amaretto', 'martini', 'cognac', 'tequila', 'campari', 'aperol', 'bebida de arroz', 'bebida de amendoa', 'bebida de coco', 'smoothie', 'smoothies', 'cafe frio', 'cafe pronto', 'leite de soja', 'leite de amendoa', 'vichy', 'pedras', 'luso', 'monchique', 'vidago', 'sao pedro do sul', 'fontelas', 'curia', 'agua das pedras'],
  'Limpeza': ['pato', 'pato wc', 'bref', 'ambi pur', 'glade', 'airwick', 'bom ar', 'mistolin', 'scotch brite', 'spontex', 'sanytol', 'lisoform', 'harpic', 'kh7', 'mr musculo', 'cif', 'wc', 'bloco sanita', 'bloco wc', 'odorizante wc', 'gel wc', 'detergente', 'eliminador de odores', 'agua sanitaria', 'alcool', 'anti calcario', 'desengordurante', 'detergente roupa', 'detergente loica', 'detergente da loica', 'esfregao', 'escova de lavar', 'escovas', 'filtros', 'insecticida', 'inseticida', 'limpa', 'limpador', 'limpeza', 'loica', 'maquina de lavar', 'maquina da loica', 'multiusos', 'palha de aco', 'pastilhas', 'papel de alumínio', 'papel de aluminio', 'papel aluminio', 'pelicula aderente', 'pelicula', 'sacos congelacao', 'sacos de congelacao', 'sacos de plastico', 'saco do lixo', 'toalhetes', 'vileda', 'zoflora', 'vim', 'fairy', 'skip', 'ariel', 'persil', 'dixan', 'neoblanc', 'domestos', 'ajax', 'cloro', 'velas', 'velas de', 'pilhas', 'lampada', 'lampadas', 'fita cola', 'papel vegetal', 'papel de forno', 'forminhas', 'palitos', 'copos descartaveis', 'pratos descartaveis', 'talheres descartaveis', 'toalhas de papel', 'rolos de papel', 'amaciadores', 'perfume roupa', 'cápsulas roupa', 'capsulas de lavagem', 'sal para maquina', 'repelente', 'raticida', 'naftalina', 'cabide', 'cabides', 'molas', 'tabua de engomar', 'recarga', 'recargas', 'refil', 'purificador', 'odorizante', 'pastilhas wc', 'wc', 'sanita', 'desentupidor', 'ponto verde'],
  'Higiene': ['gillette', 'elvive', 'kerastase', 'wella', 'schwarzkopf', 'l oreal', 'loreal', 'maybelline', 'rexona', 'axe', 'sanex', 'palmolive', 'protex', 'lux', 'old spice', 'prestobarba', 'laminas de barbear', 'alisador', 'secador', 'prancha', 'incontinencia', 'cueca noite', 'pants', 'resguardos', 'fralda adulto', 'absorventes', 'after shave', 'aftershave', 'amaciador de cabelo', 'balsamo', 'batom', 'blush', 'cabelo', 'coloracao', 'corretor', 'creme corpo', 'creme de maos', 'creme facial', 'creme hidratante', 'creme solar', 'desmaquilhante', 'depilacao', 'discos de algodao', 'escova de cabelo', 'esmalte', 'fio dentario', 'gel de duche', 'gel duche', 'gel intimo', 'hidratante', 'locao', 'mascara', 'mascara de pestanas', 'maquilhagem', 'perfume', 'pestanas', 'pos solar', 'rimel', 'sabao', 'sabonete liquido', 'serum', 'shampoo', 'tinta de cabelo', 'toalhitas', 'toalhetes desmaquilhantes', 'tampao', 'verniz', 'vaselina', 'dove', 'nivea', 'pantene', 'head shoulders', 'elvive', 'garnier', 'always', 'tena', 'oral b', 'listerine', 'scholl', 'proteção solar', 'protecao solar', 'bronzeador', 'gel de barbear', 'espuma de banho', 'sais de banho', 'cotonete', 'pensos rapidos', 'penso rapido', 'compressas', 'termometro', 'preservativo', 'preservativos', 'durex', 'copo menstrual', 'pente', 'escova', 'lixa', 'cortador de unhas', 'acetona', 'dissolvente', 'laca', 'gel cabelo', 'cera cabelo', 'spray cabelo', 'creme de rosto', 'sérum', 'tónico', 'tonico', 'agua micelar', 'esfoliante', 'mascara facial', 'hidratante labial', 'baton labial', 'protetor labial', 'vitaminas', 'suplemento', 'suplementos', 'magnesio', 'omega', 'multivitaminico', 'probiotico', 'melatonina', 'paracetamol', 'ibuprofeno'],
  'Bebé': ['aptamil', 'nestle bebe', 'nan', 'cerelac', 'gerber', 'hipp', 'blevit', 'cuecas descartaveis', 'fraldas pampers', 'pampers', 'dodot', 'huggies', 'lenços humedecidos', 'lencos humedecidos', 'leite de transicao', 'leite de crescimento', 'leite infantil', 'puré de fruta bebe', 'tetina', 'tetinas', 'babete', 'babetes', 'cueiros', 'trapo', 'cotonete bebe', 'sabonete bebe', 'champo bebe', 'oleo bebe', 'creme bebe', 'cereais infantis', 'papas lacteas', 'papa lactea', 'boiao', 'boioes']
};
for (const [k, ws] of Object.entries(SKX)) SKW[k] = (SKW[k] || []).concat(ws);
// plurais automáticos: "banana" -> "bananas", "limao" -> "limoes" ficam por conta da lista
for (const k of Object.keys(SKW)) { const set = new Set(SKW[k].map(w => _plain(w))); for (const w of [...set]) { if (!/s$/.test(w) && w.length > 3 && !w.includes(' ')) { set.add(w + 's'); if (/[rzl]$/.test(w)) set.add(w + 'es'); } } SKW[k] = [...set]; }
const _norm = s => ' ' + String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const SKWL = Object.entries(SKW).flatMap(([s, ws]) => ws.map(w => [' ' + w + ' ', s])).sort((a, b) => b[0].length - a[0].length);
// secção pelo nome (ou pela categoria do Continente)
function secOf(t, cat) {
  const n = _norm(t);
  // várias secções podem casar (ex.: «Pato WC Limão» → Frutas por «limão», Limpeza por «wc»); frutas e carnes aparecem muitas vezes como aroma ou sabor,
  // por isso só ganham se nada mais casar
  let first = null;
  for (const [w, s] of SKWL) if (n.includes(w)) { if (!first) first = s; if (first !== 'Frutas e legumes' && first !== 'Talho e peixaria') return first; if (s !== 'Frutas e legumes' && s !== 'Talho e peixaria') return s; }
  if (first) return first;
  const c = _norm(cat || '');
  const CM = [[' bebe ', 'Bebé'], [' higiene ', 'Higiene'], [' beleza ', 'Higiene'], [' limpeza ', 'Limpeza'], [' congelad', 'Congelados'], [' bebidas ', 'Bebidas'], [' padaria ', 'Padaria'], [' charcutaria ', 'Charcutaria'], [' laticinios ', 'Laticínios e ovos'], [' talho ', 'Talho e peixaria'], [' peixaria ', 'Talho e peixaria'], [' frutas ', 'Frutas e legumes'], [' legumes ', 'Frutas e legumes'], [' mercearia ', 'Mercearia']];
  for (const [w, s] of CM) if (c.includes(w.trimEnd())) return s;
  return 'Outros';
}
const _cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
// "2 kg de batatas" -> {title:'Batatas', qty:'2 kg'}
function parseShop(txt) {
  let t = String(txt).trim(), q = '', m;
  if ((m = t.match(/^(\d+(?:[.,]\d+)?\s*(?:kg|quilos?|g|gramas|l|litros?|ml|cl|un|uni|unid|unidades|pacotes?|latas?|garrafas?|embalagens?|dúzias?|duzias?|cx|caixas?|frascos?|sacos?)?|uma?|duas|dois|três|tres|quatro|cinco|seis|meia dúzia|meia duzia)\s+(?:de\s+)?(.+)$/i))) { q = m[1].trim(); t = m[2].trim(); }
  else if ((m = t.match(/^(.+?)\s*(?:x\s*(\d+)|(\d+)\s*x)$/i))) { t = m[1].trim(); q = m[2] || m[3]; }
  const W = { um: '1', uma: '1', dois: '2', duas: '2', 'três': '3', tres: '3', quatro: '4', cinco: '5', seis: '6' };
  if (W[q.toLowerCase()]) q = W[q.toLowerCase()];
  if (/^(um|uma|1)$/i.test(q)) q = '';
  return { title: _cap(t.replace(/[.!?]+$/, '').trim()), qty: q };
}

const PMES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const PWD = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const PNUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, vinte: 20, trinta: 30 };
const EVW = 'jantar|jantarada|almoco|consulta|aniversario|reuniao|festa|batizado|casamento|comunhao|dentista|medico|pediatra|cinema|viagem|ferias|exame|entrevista|encontro|visita|missa|treino|jogo|concerto|teatro|lanche|evento|vacina|ecografia|analises|cabeleireiro|voo|almocarada|piquenique|churrasco';

/* Interpreta uma frase. ctx = { now, me: uid, members: [{user_id, name}] }
   Devolve { kind, title, at (ms|null), all_day, rep, who ('both'|'priv'|uid), items:[{title,qty}] (compras), alerts } */
function parseText(input, ctx) {
  const now = ctx.now || Date.now(), me = ctx.me, mems = ctx.members || [];
  let src = String(input || '').replace(/\s+/g, ' ').trim();
  // versão sem acentos e em minúsculas, com o mesmo comprimento (para saber o que apagar do título)
  const low = [...src].map(ch => { const c = ch.toLowerCase(); const d = c.normalize('NFD')[0]; return d.length === 1 ? d : c; }).join('');
  const N = low, mask = new Array(src.length).fill(false);
  const cut = (i, len) => { for (let k = i; k < i + len && k < mask.length; k++) mask[k] = true; };
  // procura só em texto ainda não usado
  const find = (re, rm = true) => {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); let m;
    while ((m = g.exec(N))) { if (!mask.slice(m.index, m.index + m[0].length).some(Boolean)) { if (rm) cut(m.index, m[0].length); return m; } if (!m[0].length) g.lastIndex++; }
    return null;
  };
  const R = { kind: null, title: '', at: null, all_day: false, rep: null, who: null, items: null, alerts: null, loc: null, warn: null };

  // --- compras ---
  const shopRe = /(?:^|\s)(?:(?:a|à|na|nas|para a|para as|as|às|pra|para)\s+)?(?:lista (?:de |das )?compras|compras)\b\s*:?/;
  const shopVerb = /^(?:por favor\s+)?(?:acrescenta|acrescentar|adiciona|adicionar|junta|juntar|poe|por|coloca|colocar|mete|meter|precisamos de|falta|faltam|compra|comprar)\b/;
  const hasDateWords = /\b(hoje|amanha|segunda|terca|quarta|quinta|sexta|sabado|domingo|dia \d+|as \d+|\d+h|daqui a|ate)\b/.test(N);
  if (shopRe.test(N) || (/^(?:comprar|compra)\b/.test(N) && !hasDateWords)) {
    let t = N.replace(shopRe, ' ').replace(shopVerb, ' ');
    const ss = src.slice(0); // títulos a partir do original (com acentos)
    // usa as mesmas posições: apaga no original o que foi apagado na versão simples
    let orig = '', j = 0; const t2 = N.replace(shopRe, m => '\u0000'.repeat(m.length)).replace(shopVerb, m => '\u0001'.repeat(m.length));
    for (let k = 0; k < ss.length; k++) orig += (t2[k] === '\u0000' || t2[k] === '\u0001') ? ' ' : ss[k];
    const parts = orig.split(/\s*[,;]\s*|\s+e\s+/i).map(x => x.trim()).filter(Boolean);
    R.kind = 'shop'; R.items = parts.map(parseShop).filter(x => x.title);
    R.title = R.items.map(x => x.title).join(', ');
    return R;
  }

  // «6 ovos», «manteiga, pão e leite»: lista de produtos sem verbo
  if (!hasDateWords && !/^(?:lembra|avisa|tarefa|tenho|temos|preciso|precisamos|evento|marca)/.test(N)) {
    const parts = src.split(/\s*[,;]\s*|\s+e\s+/i).map(x => x.trim()).filter(Boolean);
    const prod = x => secOf(parseShop(x).title) !== 'Outros';
    const verb = w => /^[a-z]+(ar|er|ir|or)$/.test(w) && !/^(?:acucar|bolachar|cha)$/.test(w);
    const one = parts.length === 1 && N.trim().split(' ').length <= 3 && !verb(N.trim().split(' ')[0]);
    if (((/^\d+\s+\S/.test(N) || one) && parts.length === 1 && prod(parts[0])) || (parts.length >= 2 && parts.every(prod))) {
      R.kind = 'shop'; R.items = parts.map(parseShop).filter(x => x.title); R.title = R.items.map(x => x.title).join(', '); return R;
    }
  }
  // --- tipo e pessoa pelo início da frase ---
  const nameRe = mems.filter(m => m.name).map(m => [m.user_id, _norm(m.name).trim().split(' ')[0]]).filter(x => x[1]);
  const whoByName = nm => { const x = nameRe.find(([, n]) => n === nm); return x ? x[0] : null; };
  let m;
  const take = (re, fn) => { const x = find(re, false); if (!x) return false; const r = fn(x); if (r === false) return false; cut(x.index, x[0].length); return true; };
  take(/^(?:lembra|avisa|lembrar)\s+(?:a |o )?([a-z]+)\s+(?:de |que |para )?/, x => { const u = whoByName(x[1]); if (!u) return false; R.kind = 'reminder'; R.who = u; })
  || take(/^(?:lembra-?\s?nos|lembrar-?nos)\s+(?:de |que )?/, () => { R.kind = 'reminder'; R.who = 'both'; })
  || take(/^(?:lembra-?\s?me|lembrar-?me|lembrete:?|avisa-?\s?me|lembra|lembrar)\s+(?:de |que |para )?/, () => { R.kind = 'reminder'; R.who = me; })
  || take(/^tarefa:?\s*/, () => { R.kind = 'task'; })
  || take(/^(?:eu\s+)?(?:tenho de|tenho que|preciso de)\s+/, () => { R.kind = 'task'; R.who = me; })
  || take(/^(?:temos de|temos que|precisamos de|e preciso|e necessario)\s+/, () => { R.kind = 'task'; R.who = 'both'; })
  || take(/^(?:a |o )?([a-z]+)\s+(?:tem de|tem que|precisa de)\s+/, x => { const u = whoByName(x[1]); if (!u) return false; R.kind = 'task'; R.who = u; });
  if ((m = find(/^(?:evento:?|agenda|agendar)\s+/))) R.kind = 'event';
  const marcar = !R.kind && /^marca(?:r)?\s/.test(N);   // «marcar o dentista» é tarefa; com hora passa a evento

  // pessoa em qualquer parte
  if ((m = find(/\s(?:so |apenas )?para mim\b|\s(?:e )?privado\b/))) R.who = /privado|so |apenas /.test(m[0]) ? 'priv' : me;
  else if ((m = find(/\s(?:para |com )?(?:os dois|ambos|nos dois)\b/))) R.who = 'both';
  else {
    for (const [uid, n] of nameRe) {
      const re = new RegExp('\\s(?:para|pra|da|do|com)\\s+(?:a |o )?' + n + '\\b');
      if ((m = find(re, false))) {
        if (/\s(?:da|do)\s/.test(m[0])) continue;            // "aniversário da Inês" fica no título
        cut(m.index, m[0].length); R.who = uid; break;
      }
    }
  }

  // --- aviso ---
  if ((m = find(/\s(?:e\s+)?(?:avisa(?:-?\s?me|-?\s?nos)?|avisar|lembra(?:-?\s?me)?)\s+(\d+|um|uma|duas|dois|tres|meia)\s*(minutos?|min|horas?|h|dias?|semanas?)\s+antes\b/))) {
    const k = m[1] === 'meia' ? 0.5 : (+m[1] || PNUM[m[1]] || 1), u = m[2];
    R.alerts = [Math.round(u.startsWith('mi') ? k : u.startsWith('h') ? k * 60 : u.startsWith('d') ? k * 1440 : k * 10080)];
  } else if ((m = find(/\s(?:sem aviso|sem avisos|nao avises|nao me avises)\b/))) R.alerts = [];
  // --- repetição ---
  const wdName = w => PWD[w.replace(/s$/, '').replace(/-feira$/, '')];
  if ((m = find(/\b(?:todos os dias|diariamente|todos os dias uteis|dias uteis)\b/))) R.rep = /uteis/.test(m[0]) ? { f: 'w', n: 1, wd: [1, 2, 3, 4, 5] } : { f: 'd', n: 1 };
  else if ((m = find(/\b(?:todas as|todos os|as|aos)\s+((?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?(?:(?:,\s*|\s+e\s+)(?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?)*)\b/))) {
    R.rep = { f: 'w', n: 1, wd: m[1].split(/,\s*|\s+e\s+/).map(x => wdName(x.replace(/-feiras$/, ''))).filter(x => x !== undefined).sort() };
  }
  else if ((m = find(/\b(?:todas as semanas|semanalmente|toda a semana)\b/))) R.rep = { f: 'w', n: 1 };
  else if ((m = find(/\b(?:todos os meses|mensalmente|todo o mes)\b/))) R.rep = { f: 'm', n: 1 };
  else if ((m = find(/\b(?:todos os anos|anualmente|todo o ano)\b/))) R.rep = { f: 'y', n: 1 };
  else if ((m = find(/\b(?:de (\d+|duas|dois|tres|quatro|seis|oito|doze|quinze) em \1|a cada (\d+|duas|dois|tres|quatro|seis|oito|doze|quinze))\s+(horas|dias|semanas|meses|anos)\b/))) {
    const nn = m[1] || m[2]; R.rep = { f: { horas: 'h', dias: 'd', semanas: 'w', meses: 'm', anos: 'y' }[m[3]], n: +nn || PNUM[nn] || 1 };
  }
  else if ((m = find(/\b(?:de hora a hora|a cada hora)\b/))) R.rep = { f: 'h', n: 1 };
  // «segunda, quarta e sexta» sem «todas as»: repete nesses dias
  else if ((m = find(/\b((?:segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?(?:(?:,\s*|\s+e\s+|\s+)(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?)+)\b/))) {
    const ws = m[1].split(/,\s*|\s+e\s+|\s+/).map(x => PWD[x.replace(/-feira$/, '')]).filter(x => x !== undefined);
    if (new Set(ws).size >= 2) R.rep = { f: 'w', n: 1, wd: [...new Set(ws)].sort() }; else { for (let k = m.index; k < m.index + m[0].length; k++) mask[k] = false; }
  }

  // --- data ---
  const t0 = REC.lp(now);
  let day = null, time = null, rel = null;   // day = {y,m,d}
  const setDay = (y, mo, d) => { day = { y, m: mo, d }; };
  const plus = k => { const p = REC.lp(REC.lt(t0.y, t0.m, t0.d + k, 12)); setDay(p.y, p.m, p.d); };
  if ((m = find(/\b(?:daqui a|dentro de|em)\s+(\d+|um|uma|duas|dois|tres|quatro|cinco|dez|quinze|vinte|trinta|meia)\s*(minutos?|min|horas?|h|dias?|semanas?|meses?)\b/))) {
    const k = m[1] === 'meia' ? 0.5 : (+m[1] || PNUM[m[1]] || 1), u = m[2][0] === 'm' && m[2].startsWith('mi') ? 'min' : m[2].startsWith('h') ? 'h' : m[2].startsWith('d') ? 'd' : m[2].startsWith('s') ? 'w' : 'mo';
    if (u === 'min') rel = now + k * 60000; else if (u === 'h') rel = now + (m[1] === 'meia' ? 30 : k * 60) * 60000;
    else if (u === 'd') plus(k); else if (u === 'w') plus(7 * k); else { const p = REC.lp(REC.lt(t0.y, t0.m + k, t0.d, 12)); setDay(p.y, p.m, p.d); }
  }
  if ((m = find(/\b(?:depois de amanha)\b/))) plus(2);
  else if ((m = find(/\b(?:amanha)\b/))) plus(1);
  else if ((m = find(/\b(?:hoje|esta noite|logo a noite|esta tarde|logo)\b/))) { plus(0); if (/noite/.test(m[0])) time = time || [21, 0]; if (/tarde/.test(m[0])) time = time || [15, 0]; }
  if (!day && (m = find(/\b(?:(?:n[oa]|est[ea]|n[oa] proxim[oa]|proxim[oa]|ate (?:a |ao )?(?:proxim[oa] )?)\s*)?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?(?:\s+que vem)?\b/))) {
    if (/^ate/.test(m[0].trim())) R.deadline = true;
    const wd = PWD[m[1]]; let k = (wd - t0.wd + 7) % 7; if (k === 0) k = 7; plus(k);
  }
  if (!day && (m = find(/\b(?:n[oa] |est[ea] )?(?:proximo )?fim de semana\b/))) { const k = (6 - t0.wd + 7) % 7; plus(k === 0 && t0.h >= 18 ? 7 : k); }
  if (!day && (m = find(/\b(?:n[oa] |para a )?proxima semana\b/))) { const k = ((1 - t0.wd + 7) % 7) || 7; plus(k); }
  if (!day && (m = find(/\b(?:no |ate ao )?(?:fim|final) do mes\b/))) { const d = REC.dim(t0.y, t0.m); setDay(t0.y, t0.m, d); }
  if (!day && (m = find(new RegExp('\\b(?:(?:n?o |para o |a |em |ate )?dia\\s+)?(\\d{1,2})(?:\\s+de\\s+(' + PMES.join('|') + ')|/(\\d{1,2}))(?:(?:\\s+de\\s+|/)(\\d{4}))?\\b')))) {
    const d = +m[1], mo = m[2] ? PMES.indexOf(m[2]) + 1 : +m[3]; let y = m[4] ? +m[4] : t0.y;
    if (!m[4] && (mo < t0.m || (mo === t0.m && d < t0.d))) y++;
    if (/^\s*ate/.test(m[0])) R.deadline = true;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= REC.dim(y, mo)) setDay(y, mo, d);
    else if (mo >= 1 && mo <= 12) R.warn = `O dia ${d} de ${['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][mo - 1]}${mo === 2 ? ' de ' + y : ''} não existe.`;
  }
  if (!day && (m = find(/\b(?:n?o |para o |a |ate (?:ao )?)?dia\s+(\d{1,2})\b/))) {
    if (/^\s*ate/.test(m[0])) R.deadline = true;
    const d = +m[1]; let y = t0.y, mo = t0.m; if (d < t0.d) { mo++; if (mo > 12) { mo = 1; y++; } }
    if (d >= 1 && d <= REC.dim(y, mo)) setDay(y, mo, d); else R.warn = `O dia ${d} não existe nesse mês.`;
  }
  // --- hora ---
  if ((m = find(/\b(?:a |ao |pelo )?meio[- ]dia(?: e meia)?\b/))) time = [12, /meia/.test(m[0]) ? 30 : 0];
  else if ((m = find(/\b(?:a )?meia[- ]noite\b/))) time = [23, 59];
  else if ((m = find(/\b(?:as|a|pelas|por volta das|ate as|ate a)\s+(\d{1,2})(?:[:h.](\d{2})|\s*h(?:oras)?)?(?:\s+e\s+(meia|um quarto|quinze|trinta))?(?:\s+(da manha|da tarde|da noite|da madrugada))?\b/) || find(/\b(\d{1,2})(?:[:h](\d{2})|h)(?:\s+(da manha|da tarde|da noite))?\b/))) {
    let h = +m[1], mi = m[2] ? +m[2] : 0; const extra = m[3] && !/^da /.test(m[3]) ? m[3] : null, per = (m[4] || (m[3] && /^da /.test(m[3]) ? m[3] : '') || '');
    if (extra) mi = /meia|trinta/.test(extra) ? 30 : 15;
    if (/tarde|noite/.test(per) && h < 12) h += 12;
    if (h <= 23 && mi <= 59) time = [h, mi]; else R.warn = `A hora ${h}:${String(mi).padStart(2, '0')} não existe.`;
  }
  else if ((m = find(/\b(?:de manha|pela manha|ao almoco|a hora de almoco|a tarde|ao fim da tarde|ao final da tarde|a noite|ao jantar|a hora de jantar|ao pequeno almoco)\b/, false))) {
    const k = m[0]; time = /pequeno/.test(k) ? [8, 30] : /manha/.test(k) ? [9, 0] : /almoco/.test(k) ? [13, 0] : /fim da tarde|final da tarde/.test(k) ? [18, 0] : /tarde/.test(k) ? [15, 0] : /jantar/.test(k) ? [20, 0] : [21, 0];
    cut(m.index, m[0].length);
  }

  // --- local: «em casa da Ana», «no restaurante», «na escola» ---
  const LOCW = 'restaurante|cafe|hospital|centro de saude|centro|clinica|escola|colegio|creche|ginasio|piscina|igreja|parque|praia|shopping|cinema|teatro|estadio|aeroporto|estacao|biblioteca|pavilhao|camara|junta|loja|farmacia|escritorio|trabalho';
  if ((m = find(/\s(em casa d[aoe]s?\s+[a-z]+(?:\s+e\s+d[aoe]s?\s+[a-z]+)?)\b/, false)) || (m = find(new RegExp('\\s(?:n[oa]s?|em)\\s+((?:' + LOCW + ')(?:\\s+d[aoe]s?\\s+[a-z]+)?)\\b'), false))) {
    const st = m.index + m[0].indexOf(m[1]); R.loc = _cap(src.slice(st, st + m[1].length).replace(/^em\s+/i, '')); cut(m.index, m[0].length);
  }
  // --- tipo por defeito ---
  const evWord = new RegExp('\\b(' + EVW + ')').test(N);
  if (!R.kind && marcar) R.kind = time ? 'event' : 'task';
  if (!R.kind && R.deadline && !time) R.kind = 'task';
  if (!R.kind && R.rep && R.rep.f === 'h') R.kind = 'reminder';
  if (!R.kind) R.kind = evWord ? 'event' : (time || rel) ? 'reminder' : 'task';
  if (R.kind === 'reminder' && !R.who) R.who = me;
  if (!R.who) R.who = 'both';

  // --- montar a data ---
  if (rel) { R.at = Math.ceil(rel / 60000) * 60000; }
  else if (day || time || R.rep) {
    if (!day && R.rep && R.rep.f === 'w' && R.rep.wd && R.rep.wd.length) {
      const hh = time ? time[0] * 60 + time[1] : -1;
      for (let k = 0; k < 8; k++) { const p = REC.lp(REC.lt(t0.y, t0.m, t0.d + k, 12)); if (R.rep.wd.includes(p.wd) && (k > 0 || hh < 0 || hh > t0.h * 60 + t0.mi)) { setDay(p.y, p.m, p.d); break; } }
    }
    if (!day) { // só hora: hoje, ou amanhã se já passou
      if (time && time[0] * 60 + time[1] <= t0.h * 60 + t0.mi) plus(1); else plus(0);
    }
    if (time) R.at = REC.lt(day.y, day.m, day.d, time[0], time[1]);
    else if (R.kind === 'reminder') R.at = REC.lt(day.y, day.m, day.d, 9, 0);
    else { R.at = REC.lt(day.y, day.m, day.d); R.all_day = true; }
  }
  if (R.kind === 'reminder' && !R.at) { R.at = Math.ceil((now + 3600000) / 900000) * 900000; }
  if (R.kind === 'event' && !R.at) { plus(0); R.at = REC.lt(day.y, day.m, day.d); R.all_day = true; }

  // --- título ---
  let title = ''; for (let k = 0; k < src.length; k++) title += mask[k] ? ' ' : src[k];
  title = title.replace(/\s+/g, ' ').trim()
    .replace(/^(?:de|que|para|:|-|,)\s+/i, '').replace(/\s+(?:no|na|em|para|ao|à|a|às|as|dia|de|e|até|ate|,|-)$/i, '')
    .replace(/\s+(?:no|na|em|para|ao|à|a|às|as|dia|de|e|,|-)$/i, '').replace(/^[,:;\-\s]+|[,:;\-\s.!?]+$/g, '').trim();
  if (marcar && R.kind === 'event') title = title.replace(/^marca(?:r)?\s+/i, '');
  R.title = _cap(title) || 'Sem título';
  // aniversário sem hora: dia todo e todos os anos
  if (R.kind === 'event' && R.all_day && /^aniversario\b/.test(_norm(R.title).trim()) && !R.rep) R.rep = { f: 'y', n: 1 };
  if (R.alerts === null) R.alerts = R.kind === 'event' ? (R.all_day ? [0, 1440] : [1440, 60]) : R.kind === 'task' ? (R.at ? [0] : []) : [0];
  return R;
}
const PARSE = { SECS, SKW, secOf, parseShop, parseText, norm: _norm };

// Interpreta o que o atalho "Juntar às compras" envia do Continente (página de produto ou de resultados).
// Entrada: { url, title, ld, text, tiles:[{n,img,href,t}] }. Gerado para a função e testável em Node.
const CNT = (() => {
  const num = s => { const n = parseFloat(String(s).replace(/\s/g, '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : null; };
  const pid = href => { const m = String(href || '').match(/-(\d+)\.html/); return m ? m[1] : null; };
  const small = u => u ? u.replace(/\?.*$/, '') + '?sw=280&sh=280' : null;
  const un = s => { const m = s.match(/(\d+,\d{2})\s*€\s*\/\s*([A-Za-z]+)/); return m ? { preco: num(m[1]), por: m[2].toLowerCase() } : null; };
  const EMB = /emb\.\s*(\d+(?:[.,]\d+)?(?:\s*x\s*\d+(?:[.,]\d+)?)?\s*(?:kg|gr|g|ml|lt|l|cl|un|dz|m)(?:\s*\([^)]*\))?)/i;

  // Depósito das embalagens (garrafas e latas): «+ 0,10€ depósito» não é o preço do artigo
  const semDep = t => t.replace(/\+\s*\d+,\d{2}\s*€(?!\s*\/)(?:\s*(?:de\s+)?dep[oó]sito)?/gi, ' ').replace(/\d+,\d{2}\s*€\s*(?:de\s+)?dep[oó]sito(?!\s*:?\s*\+?\s*\d+,\d{2}\s*€)/gi, ' ')
    .replace(/dep[oó]sito\s*:?\s*\+?\s*\d+,\d{2}\s*€(?!\s*\/)/gi, ' ').replace(/\s+/g, ' ').trim();
  // Litros ou quilos da embalagem («2 x 1,75 lt» -> 3.5), para conferir o preço com o preço por unidade
  const quant = (emb, por) => {
    const m = String(emb || '').match(/^(\d+(?:[.,]\d+)?)(?:\s*x\s*(\d+(?:[.,]\d+)?))?\s*(kg|gr|g|ml|lt|l|cl)\b/i); if (!m) return null;
    const f = { kg: ['kg', 1], gr: ['kg', .001], g: ['kg', .001], lt: ['lt', 1], l: ['lt', 1], cl: ['lt', .01], ml: ['lt', .001] }[m[3].toLowerCase()], d = x => parseFloat(x.replace(',', '.'));
    return f[0] === (por === 'l' ? 'lt' : por) ? d(m[1]) * (m[2] ? d(m[2]) : 1) * f[1] : null;
  };

  // Página de produto: preço fiável do JSON-LD, extras do texto
  function produto(p) {
    let prod = null;
    for (const raw of String(p.ld || '').split(/\n(?=\s*\{)/)) {
      try { const j = JSON.parse(raw.trim()); const c = Array.isArray(j) ? j : [j]; prod = c.find(x => x && x['@type'] === 'Product') || prod; } catch (_) {}
    }
    if (!prod) return null;
    const offer = Array.isArray(prod.offers) ? prod.offers[0] : prod.offers || {};
    const preco = offer.price != null ? parseFloat(offer.price) : null;
    const t = String(p.text || ''), a = t.indexOf(prod.name), b = t.indexOf('Adicionar ao Carrinho');
    const bloco = a >= 0 && b > a ? t.slice(a, b) : t.slice(0, 600);
    const pv = bloco.match(/PVPR\s*(\d[\d.]*,\d{2})\s*€/), pvpr = pv ? num(pv[1]) : null;
    const img = Array.isArray(prod.image) ? prod.image[0] : prod.image;
    return { loja: 'continente', ext_id: String(prod.sku || pid(offer.url || p.url) || ''), nome: prod.name, marca: prod.brand && prod.brand.name || null,
      emb: (bloco.match(EMB) || [])[1] || null, preco, pvpr, promo: pvpr && preco && pvpr > preco ? Math.round((1 - preco / pvpr) * 100) : null,
      unidade: un(bloco), valido_ate: offer.priceValidUntil || null, online: /Exclusivo Online/i.test(bloco), imagem: small(img), url: offer.url || p.url };
  }

  // Cartão da página de resultados
  function tile(x) {
    const t = semDep(String(x.t || '').replace(/\s+/g, ' ').replace(/(\d)\s+,(\d{2})/g, '$1,$2')), id = pid(x.href);
    if (!id) return null;
    // 1) formato certo: termina no preço (com PVPR e preço por unidade opcionais)
    let m = t.match(/(?:PVPR\s*(\d[\d.]*,\d{2})\s*€\s+)?(\d+)\s*,(\d{2})\s*€(?:\s+\d+,\d{2}\s*€\s*\/\s*[A-Za-z]+)?\s*$/);
    let preco = null, pvpr = null;
    // artigos vendidos ao peso: '… 6,99€/kg 4,75€/un' -> o preço do artigo é o '€/un'
    const w = t.match(/(?:PVPR\s*(\d[\d.]*,\d{2})\s*€\s+)?(\d+,\d{2})\s*€\s*\/\s*[A-Za-z]+\s+(\d+),(\d{2})\s*€\s*\/\s*un\s*$/i);
    if (w) { preco = parseFloat(w[3] + '.' + w[4]); pvpr = w[1] ? num(w[1]) : null; }
    else if (m) { preco = parseFloat(m[2] + '.' + m[3]); pvpr = m[1] ? num(m[1]) : null; }
    else {
      // 2) texto com ruído (selos, "Poupa", botões…): o preço é o último valor em € que não é "€/unidade" nem "PVPR"
      const sem = t.replace(/PVPR\s*\d[\d.]*,\d{2}\s*€/gi, ' ').replace(/(?:poupa|desconto|cashback|cartão)[^€]{0,20}\d+,\d{2}\s*€/gi, ' ');
      const ps = [...sem.matchAll(/(\d+)\s*,(\d{2})\s*€(?!\s*\/)/g)];
      const kg = t.match(/(\d+),(\d{2})\s*€\s*\/\s*[A-Za-z]+\s*$/);
      if (!ps.length && !kg) return null;
      const l = ps.length ? ps[ps.length - 1] : kg; preco = parseFloat(l[1] + '.' + l[2]);
      const pv = t.match(/PVPR\s*(\d[\d.]*,\d{2})\s*€/i); pvpr = pv ? num(pv[1]) : null;
    }
    // 3) rede de segurança nas bebidas: preço muito abaixo do que dá o preço por litro (apanhou o depósito) -> usa o valor que bate certo.
    //    Só litros: no €/kg das conservas conta o peso escorrido e a conta não bate.
    const u = un(t), q = u && /^(lt|l)$/.test(u.por) && quant((t.match(EMB) || [])[1], u.por), esp = q ? u.preco * q : null;
    if (esp && preco < esp / 2) {
      const c = [...t.matchAll(/(PVPR\s*)?(\d+),(\d{2})\s*€(?!\s*\/)/gi)].filter(y => !y[1]).map(y => parseFloat(y[2] + '.' + y[3])).filter(v => Math.abs(v - esp) <= .1 * esp);
      if (!c.length) return null;
      preco = c[0];
    }
    return { loja: 'continente', ext_id: id, nome: x.n, marca: null, emb: (t.match(EMB) || [])[1] || null, preco, pvpr,
      promo: pvpr && pvpr > preco ? Math.round((1 - preco / pvpr) * 100) : null, unidade: un(t), valido_ate: null, online: false, imagem: small(x.img), url: x.href };
  }

  // Secção a partir do endereço da página: /supermercado/<departamento>/<subcategoria>/…
  const SEC_URL = [[/alimentacao-infantil|(^|\/)bebe(\/|$)/, 'Bebé'], [/congelad|gelados/, 'Congelados'], [/frutas|legumes/, 'Frutas e legumes'], [/talho|peixaria|carnes/, 'Talho e peixaria'],
    [/padaria|pastelaria/, 'Padaria'], [/charcutaria|queijos/, 'Charcutaria'], [/laticinios|ovos|manteigas|cremes-culinarios/, 'Laticínios e ovos'], [/bebidas|garrafeira|cervejas|vinhos|aguas|sumos/, 'Bebidas'],
    [/limpeza|lavandaria|papel-e-descartaveis/, 'Limpeza'], [/higiene|cuidado-pessoal|beleza|suplementos|nutricao|saude/, 'Higiene'], [/mercearia|chocolate|azeite|arroz|massa|conservas|molhos|batatas-fritas|aperitivos|compotas|cereais|bolachas|cafe|chas/, 'Mercearia'], [/animais/, 'Outros']];
  function secUrl(u) {
    const m = String(u || '').match(/^https:\/\/www\.continente\.pt\/supermercado\/([^?#]*)/);
    if (!m) return null;
    const path = m[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const [re, sec] of SEC_URL) if (re.test(path)) return sec;
    return null;
  }

  // Subcategoria: segundo nível do endereço (/supermercado/frutas-e-legumes/frutas/ -> «Frutas»)
  function subUrl(u) {
    const m = String(u || '').match(/^https:\/\/www\.continente\.pt\/supermercado\/[^/?#]+\/([^/?#]+)/);
    if (!m) return null;
    const t = decodeURIComponent(m[1]).replace(/-/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : null;
  }

  function ler(p) {
    const pr = produto(p);
    if (pr) return { tipo: 'produto', produtos: [pr] };
    const ts = p.tiles || [], ps = [], falhas = [];
    for (const x of ts) { const r = tile(x); if (r) ps.push(r); else if (falhas.length < 3) falhas.push(String(pid(x.href) ? x.t : 'sem-id ' + x.href).replace(/\s+/g, ' ').slice(0, 140)); }
    return ps.length ? { tipo: 'lista', produtos: ps, falhas } : { tipo: 'nada', produtos: [], falhas };
  }
  return { ler, produto, tile, secUrl, subUrl };
})();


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
    const nudge = it.extra && it.extra.nudge && it.extra.nudge === it.extra.ping;
    const at = it.at ? Date.parse(it.at) : null;
    const body = it.title + (at ? ' · ' + when(it.kind === 'reminder' ? (it.snooze_until ? Date.parse(it.snooze_until) : at) : at, it.all_day, now).replace(/^Hoje/, 'hoje').replace(/^Amanhã/, 'amanhã') : '');
    const { data: subs } = await sb.from('push_subs').select('endpoint,sub').eq('user_id', r.to_user);
    for (const s of subs || []) {
      try { const st = await WEBPUSH.sendPush(s.sub, { title: nudge ? `${who} lembra-te` : head, body, tag: 'ping:' + it.id, id: it.id, kind: it.kind }, v, SUBJECT, 6 * 3600);
        if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint); else if (st < 300) sent++; } catch (e) { console.warn('ping', e); }
    }
  }
  return sent;
}

async function run() {
  const now = Date.now(), v = await vapid();
  const pinged = await pings(v, now);
  const summaries = await morning(v, now);
  const { data: due, error } = await sb.from('items').select('*').not('next_alert_at', 'is', null).lte('next_alert_at', new Date(now + 20000).toISOString()).limit(200);
  if (error) throw error;
  if (!due.length) return { sent: 0, pinged, summaries };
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
      let next = REC.nagNext(upd.at ? { ...it, done_at: null } : it, nag, now);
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
  return { sent, pinged, summaries, due: due.length };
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


// ---- resumo da manhã ----
const ymdL = ms => { const p = REC.lp(ms); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
async function morning(v, now) {
  const p = REC.lp(now), today = ymdL(now), nowMin = p.h * 60 + p.mi;
  const { data: mems, error } = await sb.from('members').select('user_id,household_id,name,prefs,summary_sent');
  if (error) { console.warn('members', error.message); return 0; }
  let n = 0;
  for (const m of mems || []) {
    const pr = m.prefs || {}; if (pr.sum === false) continue;
    const [hh, mm] = String(pr.sumAt || '08:00').split(':').map(Number), at = (hh || 0) * 60 + (mm || 0);
    if (m.summary_sent === today || nowMin < at) continue;
    const { data: claimed } = await sb.from('members').update({ summary_sent: today }).eq('user_id', m.user_id).or(`summary_sent.is.null,summary_sent.neq.${today}`).select('user_id');
    if (!claimed || !claimed.length) continue;
    if (nowMin - at > 180) continue;                       // servidor parado: não manda resumo atrasado
    const { data: items } = await sb.from('items').select('*').eq('household_id', m.household_id).in('kind', ['event', 'task', 'reminder']);
    const mine = it => it.private ? it.created_by === m.user_id : !it.assignee || it.assignee === m.user_id;
    const vis = (items || []).filter(it => (!it.private || it.created_by === m.user_id));
    const d0 = REC.dayStart(now), d1 = REC.addDays(d0, 1), lines = [];
    const evs = []; for (const it of vis.filter(i => i.kind === 'event')) for (const o of REC.occ(it, d0, d1, 5)) evs.push({ t: it.all_day ? -1 : o, s: (it.all_day ? '' : `${REC.lp(o).h}:${pad(REC.lp(o).mi)} `) + it.title });
    const rems = vis.filter(i => i.kind === 'reminder' && mine(i) && !i.done_at && i.at && Date.parse(i.at) < d1).map(i => ({ t: Date.parse(i.at), s: (Date.parse(i.at) >= d0 ? `${REC.lp(Date.parse(i.at)).h}:${pad(REC.lp(Date.parse(i.at)).mi)} ` : '') + i.title }));
    const tasks = vis.filter(i => i.kind === 'task' && mine(i) && !i.done_at && i.at && Date.parse(i.at) < d1);
    const late = tasks.filter(i => Date.parse(i.at) < d0).length;
    const all = [...evs, ...rems].sort((a, b) => a.t - b.t).map(x => x.s);
    if (tasks.length) all.push(tasks.length === 1 ? 'Tarefa: ' + tasks[0].title : `${tasks.length} tarefas${late ? ` (${late} atrasada${late > 1 ? 's' : ''})` : ''}`);
    const { count } = await sb.from('items').select('id', { count: 'exact', head: true }).eq('household_id', m.household_id).eq('kind', 'shop').is('done_at', null);
    if (!all.length) continue;                              // dia livre: não incomoda
    if (count) all.push(`${count} na lista de compras`);
    const { data: subs } = await sb.from('push_subs').select('endpoint,sub').eq('user_id', m.user_id);
    for (const s of subs || []) {
      try { const st = await WEBPUSH.sendPush(s.sub, { title: `Bom dia, ${m.name}! Hoje:`, body: all.slice(0, 6).join(' · '), tag: 'resumo-' + today, id: '' }, v, SUBJECT, 4 * 3600);
        if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint); else if (st < 300) n++; } catch (e) { console.warn('resumo', e); }
    }
  }
  return n;
}

// ---- Siri / Atalhos: POST ?add=<token> com {"text": "..."} ----
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function falar(o, allDay, now) {
  const p = REC.lp(o), diff = Math.round((REC.dayStart(o) - REC.dayStart(now)) / REC.DAY);
  const d = diff === 0 ? 'hoje' : diff === 1 ? 'amanhã' : diff === 2 ? 'depois de amanhã' : diff < 7 ? DIAS[p.wd] : `${DIAS[p.wd]}, ${p.d} de ${MESES[p.m - 1]}`;
  return allDay ? d : `${d} às ${p.h}${p.mi ? ':' + pad(p.mi) : ' horas'}`;
}
const txt = (t, st = 200) => new Response(t, { status: st, headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' } });
// ---- Perguntar à Siri: «o que falta comprar?», «o que tenho amanhã?», «que tarefas tenho?» ----
const lista = (a: string[]) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
async function perguntar(text, me, mems, now) {
  const n = PARSE.norm(text).replace(/[?¿!.]/g, ' ').replace(/\s+/g, ' ').trim();
  const q = /\?\s*$/.test(text) || /^(o que|que|quais|qual|quanto|quantos|quantas|ha |tenho alguma|temos alguma|falta)\b/.test(n) || /^(diz-me|diz me|le|lê) /.test(n);
  if (!q) return null;
  const eurS = (x: number) => x.toFixed(2).replace('.', ',') + ' euros';
  const { data: items } = await sb.from('items').select('*').eq('household_id', me.household_id);
  const vis = (items || []).filter(it => !it.private || it.created_by === me.user_id);
  const mine = it => it.private ? it.created_by === me.user_id : !it.assignee || it.assignee === me.user_id;
  const hm = (t: number) => { const p = REC.lp(t); return `${p.h}${p.mi ? ':' + pad(p.mi) : 'h'}`; };
  // compras
  if (/(compr|lista|supermercado|continente|falta (em casa|comprar))/.test(n) && !/(tarefa|lembrete|agenda)/.test(n)) {
    const sh = vis.filter(i => i.kind === 'shop' && !i.done_at);
    if (/quanto/.test(n)) { const wp = sh.filter(i => i.extra && i.extra.cnt && i.extra.cnt.price); const tot = wp.reduce((a, i) => a + i.extra.cnt.price * (parseFloat(String(i.qty || '1').replace(',', '.')) || 1), 0);
      return sh.length ? `A lista tem ${sh.length} artigos${wp.length ? `, cerca de ${eurS(tot)}${wp.length < sh.length ? ` (${sh.length - wp.length} sem preço)` : ''}` : ''}.` : 'A lista de compras está vazia.'; }
    if (!sh.length) return 'Não falta nada: a lista de compras está vazia.';
    const t = sh.map(i => (i.qty && /^\d/.test(i.qty) && i.qty !== '1' ? i.qty + ' ' : '') + i.title);
    return `Faltam ${sh.length} ${sh.length > 1 ? 'coisas' : 'coisa'}: ${lista(t.slice(0, 15))}${t.length > 15 ? ` e mais ${t.length - 15}` : ''}.`;
  }
  // tarefas
  if (/tarefa|por fazer|tenho de fazer|temos de fazer/.test(n)) {
    const ts = vis.filter(i => i.kind === 'task' && !i.done_at && mine(i)).sort((a, b) => (a.at ? Date.parse(a.at) : 9e15) - (b.at ? Date.parse(b.at) : 9e15));
    if (!ts.length) return 'Não tens tarefas por fazer.';
    const late = ts.filter(i => i.at && Date.parse(i.at) < REC.dayStart(now));
    return `Tens ${ts.length} ${ts.length > 1 ? 'tarefas' : 'tarefa'}${late.length ? `, ${late.length} em atraso` : ''}: ${lista(ts.slice(0, 6).map(i => i.title + (i.at ? ' (' + (Date.parse(i.at) < REC.dayStart(now) ? 'atrasada' : falar(Date.parse(i.at), true, now)) + ')' : '')))}${ts.length > 6 ? ` e mais ${ts.length - 6}` : ''}.`;
  }
  // lembretes
  if (/lembrete/.test(n)) {
    const rs = vis.filter(i => i.kind === 'reminder' && !i.done_at && mine(i) && i.at).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    if (!rs.length) return 'Não tens lembretes.';
    return `Tens ${rs.length} ${rs.length > 1 ? 'lembretes' : 'lembrete'}: ${lista(rs.slice(0, 6).map(i => i.title + ', ' + falar(Date.parse(i.at), false, now)))}.`;
  }
  // agenda de um dia ou da semana
  const d0n = REC.dayStart(now);
  let from = d0n, days = 1, quando = 'hoje';
  if (/depois de amanha/.test(n)) { from = REC.addDays(d0n, 2); quando = 'depois de amanhã'; }
  else if (/amanha/.test(n)) { from = REC.addDays(d0n, 1); quando = 'amanhã'; }
  else if (/fim de semana/.test(n)) { const wd = REC.lp(now).wd; from = wd === 0 ? d0n : REC.addDays(d0n, (6 - wd + 7) % 7); days = wd === 0 ? 1 : 2; quando = 'no fim de semana'; }
  else if (/semana/.test(n)) { days = 7; quando = 'nos próximos 7 dias'; }
  else { const k = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].findIndex(d => new RegExp('\\b' + d).test(n)); if (k >= 0) { const wd = REC.lp(now).wd; from = REC.addDays(d0n, (k - wd + 7) % 7 || 7); quando = (k === 0 || k === 6 ? 'no ' : 'na ') + DIAS[k]; } else if (!/hoje|agenda|tenho|temos|marcado|planos/.test(n)) return null; }
  const to = REC.addDays(from, days), out = [];
  for (const it of vis.filter(i => i.kind === 'event')) for (const o of REC.occ(it, from, to, 20)) out.push({ t: o, s: (days > 1 ? DIAS[REC.lp(o).wd] + ' ' : '') + (it.all_day ? '' : hm(o) + ' ') + it.title });
  for (const it of vis.filter(i => (i.kind === 'reminder' || i.kind === 'task') && !i.done_at && mine(i) && i.at)) { const t = Date.parse(it.at); if (t >= from && t < to) out.push({ t, s: (days > 1 ? DIAS[REC.lp(t).wd] + ' ' : '') + (it.all_day || it.kind === 'task' ? '' : hm(t) + ' ') + it.title }); }
  if (!out.length) return `Nada marcado ${quando}.`;
  out.sort((a, b) => a.t - b.t);
  return `${quando[0].toUpperCase() + quando.slice(1)}: ${lista(out.slice(0, 8).map(x => x.s))}${out.length > 8 ? ` e mais ${out.length - 8}` : ''}.`;
}
async function addFromText(token, req) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return txt('Link do atalho inválido.', 404);
  const { data: me } = await sb.from('members').select('user_id,household_id,name').eq('siri_token', token).maybeSingle();
  if (!me) return txt('Link do atalho inválido.', 404);
  let text = '';
  try { const ct = req.headers.get('content-type') || ''; if (ct.includes('json')) { const j = await req.json(); text = j.text || j.texto || j.t || ''; } else text = await req.text(); } catch (_) {}
  text = String(text || new URL(req.url).searchParams.get('t') || '').trim().slice(0, 300);
  if (!text) return txt('Não percebi nada. Tenta outra vez.');
  const { data: mems } = await sb.from('members').select('user_id,name').eq('household_id', me.household_id);
  { const resp = await perguntar(text, me, mems || [], Date.now()); if (resp) return txt(resp); }
  const now = Date.now(), r = PARSE.parseText(text, { now, me: me.user_id, members: mems });
  const nameOf = id => (mems.find(m => m.user_id === id) || {}).name || '';
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  if (r.kind === 'shop') {
    const { data: cur } = await sb.from('items').select('id,title,done_at').eq('household_id', me.household_id).eq('kind', 'shop');
    const added = [];
    for (const x of r.items) {
      const ex = (cur || []).find(c => PARSE.norm(c.title) === PARSE.norm(x.title));
      if (ex && !ex.done_at) { added.push(x.title); continue; }
      if (ex) await sb.from('items').update({ done_at: null, qty: x.qty }).eq('id', ex.id);
      else await sb.from('items').insert({ id: rid(), household_id: me.household_id, created_by: me.user_id, kind: 'shop', title: x.title, qty: x.qty, section: PARSE.secOf(x.title) });
      added.push(x.title);
    }
    if (!added.length) return txt('Não percebi o que juntar às compras.');
    return txt(`Juntei às compras: ${added.join(', ')}.`);
  }
  const it = { id: rid(), household_id: me.household_id, created_by: me.user_id, kind: r.kind, title: r.title, at: r.at ? new Date(r.at).toISOString() : null, all_day: !!r.all_day, rep: r.rep, alerts: r.alerts, location: r.loc || '',
    private: r.who === 'priv', assignee: r.who === 'priv' ? me.user_id : r.who === 'both' ? null : r.who, nag: 0 };
  if (it.assignee && it.assignee !== me.user_id) it.extra = { ping: new Date().toISOString() };
  const na = REC.nextAlert(it, now); it.next_alert_at = na ? new Date(na).toISOString() : null;
  const { error } = await sb.from('items').insert(it);
  if (error) return txt('Não consegui guardar: ' + error.message, 500);
  const k = { event: 'Evento', reminder: 'Lembrete', task: 'Tarefa' }[r.kind];
  const para = it.private ? ' (privado)' : it.assignee && it.assignee !== me.user_id ? ' para ' + nameOf(it.assignee) : !it.assignee && r.kind !== 'event' ? ' para os dois' : '';
  return txt(`${k} «${it.title}»${para}${r.at ? ', ' + falar(r.at, r.all_day, now) : ''}${r.loc ? ', em ' + r.loc : ''}. Feito.${r.warn ? ' Atenção: ' + r.warn + ' Corrige na app.' : ''}`);
}


// ---- Atalho "Juntar às compras": POST ?cap=<token> com {url,title,ld,text,tiles} da página do Continente ----
async function capturar(token, req) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return txt('Link do atalho inválido.', 404);
  const { data: me } = await sb.from('members').select('user_id,household_id,pending_item,pending_at').eq('siri_token', token).maybeSingle();
  if (!me) return txt('Link do atalho inválido.', 404);
  let p; try { p = await req.json(); } catch (_) { return txt('Não recebi a página.', 400); }
  if (!/^https:\/\/www\.continente\.pt\//.test(String(p.url || ''))) return txt('Abre uma página do Continente e volta a partilhar.', 400);
  const r = CNT.ler(p);
  if (!r.produtos.length) return txt('Não encontrei produtos nesta página.' + (r.falhas && r.falhas.length ? ' Não percebi: ' + r.falhas.join(' | ') : ''));
  const now = new Date().toISOString(), saved = [], secUrl = CNT.secUrl(p.url), subUrl = CNT.subUrl(p.url);
  let semSecao = false, semSub = false;
  for (const x of r.produtos) {
    const row = { household_id: me.household_id, loja: x.loja, ext_id: x.ext_id, nome: x.nome, marca: x.marca, emb: x.emb, imagem: x.imagem, url: x.url,
      preco: x.preco, pvpr: x.pvpr, promo: x.promo, unidade: x.unidade, valido_ate: x.valido_ate, online: x.online, lido_em: now };
    if (!row.marca) delete row.marca;
    if (r.tipo === 'lista' && secUrl && !semSecao) row.secao = secUrl;
    if (r.tipo === 'lista' && subUrl && !semSub) row.subcat = subUrl;
    let { data: pr, error } = await sb.from('products').upsert(row, { onConflict: 'household_id,loja,ext_id' }).select('id,preco').single();
    for (let k = 0; k < 2 && error && /secao|subcat/.test(error.message); k++) {
      if (/subcat/.test(error.message)) { semSub = true; delete row.subcat; } else { semSecao = true; delete row.secao; }
      ({ data: pr, error } = await sb.from('products').upsert(row, { onConflict: 'household_id,loja,ext_id' }).select('id,preco').single());
    }
    if (error) return txt('Não consegui guardar: ' + error.message, 500);
    const { data: last } = await sb.from('price_history').select('preco,pvpr').eq('product_id', pr.id).order('lido_em', { ascending: false }).limit(1);
    if (!last || !last.length || +last[0].preco !== x.preco || (last[0].pvpr == null ? null : +last[0].pvpr) !== x.pvpr)
      await sb.from('price_history').insert({ product_id: pr.id, preco: x.preco, pvpr: x.pvpr, promo: x.promo, lido_em: now });
    saved.push({ ...x, id: pr.id });
  }
  if (r.tipo === 'lista') return txt(`Guardei ${saved.length} preços do Continente (recebi ${(p.tiles || []).length} cartões da página).${r.falhas && r.falhas.length && saved.length < (p.tiles || []).length ? ' Não percebi: ' + r.falhas.join(' | ') : ''} Abre o produto que queres e volta a partilhar para o ligar à lista.`);
  const eur = n => n.toFixed(2).replace('.', ',') + ' €', fresh = me.pending_at && Date.now() - Date.parse(me.pending_at) < 90 * 60000;
  const cnt = x => ({ id: x.ext_id, pid: x.id, name: x.nome, brand: x.marca || '', price: x.preco, old: x.pvpr && x.pvpr > x.preco ? x.pvpr : null, promo: x.promo || null,
    unit: x.unidade ? x.unidade.preco.toFixed(2).replace('.', ',') + '€/' + x.unidade.por : '', size: x.emb || '', img: x.imagem || '', url: x.url || '', until: x.valido_ate || null, at: now });
  // 1) liga ao item marcado com "Procurar" (só numa página de produto)
  let ligado = null;
  if (r.tipo === 'produto' && me.pending_item && fresh) {
    const { data: it } = await sb.from('items').select('id,title,extra').eq('id', me.pending_item).eq('household_id', me.household_id).maybeSingle();
    if (it) { await sb.from('items').update({ extra: { ...(it.extra || {}), cnt: cnt(saved[0]) } }).eq('id', it.id); ligado = it; }
    await sb.from('members').update({ pending_item: null, pending_at: null }).eq('user_id', me.user_id);
  }
  // 1a) o "Procurar" também deixa uma marca no próprio artigo (extra.seek): usa a mais recente, de quem partilhou, nos últimos 90 min
  if (r.tipo === 'produto' && !ligado) {
    const { data: ab0 } = await sb.from('items').select('id,title,extra').eq('household_id', me.household_id).eq('kind', 'shop').is('done_at', null).not('extra', 'is', null);
    const sk = (ab0 || []).filter(it => it.extra && it.extra.seek && it.extra.seek.by === me.user_id && Date.now() - Date.parse(it.extra.seek.at) < 90 * 60000 && !it.extra.cnt)
      .sort((a, b) => Date.parse(b.extra.seek.at) - Date.parse(a.extra.seek.at))[0];
    if (sk) { const { seek, ...rest } = sk.extra; await sb.from('items').update({ extra: { ...rest, cnt: cnt(saved[0]) } }).eq('id', sk.id); ligado = sk; }
  }
  // 1b) sem marca: liga ao único artigo aberto e sem produto cujo nome está todo no nome do produto
  if (r.tipo === 'produto' && !ligado) {
    const nrm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim();
    const STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'para', 'com', 'um', 'uma']), EQ: Record<string, string> = { papel: 'rolo', rolo: 'papel' };
    const tok = (s: string) => nrm(s).split(/\s+/).filter(w => w.length >= 3 && !STOP.has(w)).map(w => w.replace(/s$/, ''));
    const pn = new Set(tok(saved[0].nome + ' ' + (saved[0].marca || '')));
    const { data: ab } = await sb.from('items').select('id,title,extra').eq('household_id', me.household_id).eq('kind', 'shop').is('done_at', null);
    const rk = (ab || []).filter(it => !(it.extra && it.extra.cnt)).map(it => { const w = tok(it.title); return { it, s: w.length ? w.filter(x => pn.has(x) || (EQ[x] && pn.has(EQ[x]))).length / w.length : 0 }; }).filter(x => x.s > 0.5).sort((a, b) => b.s - a.s);
    if (rk.length && (rk.length === 1 || rk[0].s > rk[1].s)) { await sb.from('items').update({ extra: { ...(rk[0].it.extra || {}), cnt: cnt(saved[0]) } }).eq('id', rk[0].it.id); ligado = rk[0].it; }
  }
  // 2) atualiza o preço de todos os itens da casa já ligados a estes produtos
  const { data: todos } = await sb.from('items').select('id,extra').eq('household_id', me.household_id).eq('kind', 'shop').not('extra', 'is', null);
  let atual = 0;
  for (const it of todos || []) {
    const c = it.extra && it.extra.cnt, x = c && saved.find(y => y.ext_id === c.id);
    if (!x || (ligado && it.id === ligado.id)) continue;
    await sb.from('items').update({ extra: { ...it.extra, cnt: { ...c, ...cnt(x) } } }).eq('id', it.id); atual++;
  }
  if (r.tipo === 'lista') return txt(`Guardei ${saved.length} preços do Continente${atual ? ' e atualizei ' + atual + (atual > 1 ? ' artigos' : ' artigo') + ' da lista' : ''}. Abre o produto que queres e volta a partilhar para o ligar à lista.`);
  const x = saved[0], promo = x.promo ? ` (promoção −${x.promo}%, antes ${eur(x.pvpr)})` : '';
  if (ligado) return txt(`«${ligado.title}» ligado a ${x.nome}: ${eur(x.preco)}${promo}.`);
  return txt(`${x.nome}: ${eur(x.preco)}${promo}.${atual ? ' Preço atualizado na lista.' : ' Guardado no catálogo. Para o ligar a um artigo, abre o artigo na app e toca em «Ver catálogo».'}`);
}

// ---- Continente: pesquisa de produtos (nome, marca, preço, foto) ----
const MARK = { acute: '́', grave: '̀', tilde: '̃', circ: '̂', cedil: '̧', uml: '̈' };
const NAMED = { euro: '€', nbsp: ' ', ordm: 'º', ordf: 'ª', deg: '°', middot: '·', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const unent = s => String(s || '')
  .replace(/&([A-Za-z])(acute|grave|tilde|circ|cedil|uml);/g, (_, l, k) => (l + MARK[k]).normalize('NFC'))
  .replace(/&([a-z]+);/g, (x, k) => k === 'quot' ? '"' : k === 'lt' ? '<' : k === 'gt' ? '>' : k === 'apos' ? "'" : k === 'amp' ? '&amp;' : NAMED[k] ?? x)
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const bigImg = u => { try { const x = new URL(u); x.searchParams.set('sw', '240'); x.searchParams.set('sh', '240'); return x.toString(); } catch (_) { return u; } };
function parseContinente(html) {
  const out = [], re = /data-product-tile-impression=(['"])([\s\S]*?)\1/g; let m; const pos = [];
  while ((m = re.exec(html))) pos.push([m.index, m[2]]);
  const clean = x => x ? unent(x.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';
  for (let i = 0; i < pos.length; i++) {
    const [at, raw] = pos[i], chunk = html.slice(at, i + 1 < pos.length ? pos[i + 1][0] : at + 20000);
    let j; try { j = JSON.parse(unent(raw)); } catch (_) { continue; }
    if (!j || !j.id || !j.name) continue;
    let img = (chunk.match(/class="[^"]*ct-tile-image[^"]*"[\s\S]{0,600}?data-src="([^"]+)"/) || [])[1];
    if (!img) { const c = (chunk.match(/data-confirmation-image="([^"]+)"/) || [])[1]; if (c) { try { img = JSON.parse(unent(c)).url; } catch (_) {} } }
    const unit = (chunk.match(/class="pwc-tile--price-secondary"[^>]*>([\s\S]*?)<\/div>/) || [])[1];
    const size = (chunk.match(/class="pwc-tile--quantity"[^>]*>([\s\S]*?)<\/p>/) || [])[1];
    const old = (chunk.match(/<div class="list">([\s\S]*?)<\/div>/) || [])[1];
    const href = (chunk.match(/href="([^"]*\/produto\/[^"]+)"/) || [])[1];
    const oldTxt = clean(old), oldP = oldTxt && /\d/.test(oldTxt) ? +(oldTxt.match(/(\d+)[,.](\d{2})/) || [0, 0, 0]).slice(1).join('.') : null;
    out.push({ id: String(j.id), name: clean(String(j.name)), brand: clean(String(j.brand || '')), price: +j.price || null, old: oldP && oldP > (+j.price || 0) ? oldP : null,
      cat: clean(String(j.category || '')), unit: clean(unit), size: clean(size), img: img ? bigImg(unent(img)) : '',
      url: href ? (href.startsWith('http') ? href : 'https://www.continente.pt' + href) : '' });
    if (out.length >= 24) break;
  }
  return out;
}
async function continente(req, q) {
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data, error } = await sb.auth.getUser(jwt);
  if (error || !data.user) return json({ error: 'Sessão inválida' }, 401);
  q = String(q || '').trim().slice(0, 80);
  if (q.length < 2) return json({ items: [] });
  const u = 'https://www.continente.pt/on/demandware.store/Sites-continente-Site/default/Search-ShowAjax?' + new URLSearchParams({ q, cgid: 'col-produtos', start: '0', sz: '24', pmin: '0.01' });
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Accept': 'text/html,*/*', 'Accept-Language': 'pt-PT,pt;q=0.9' } });
  if (!r.ok) return json({ error: 'O Continente respondeu ' + r.status }, 502);
  const items = parseContinente(await r.text());
  return json({ items, sec: items.length ? PARSE.secOf(q, items[0].cat) : '' });
}

// ---- Preços: atualização diária (cron ?precos), a pedido (?ref=<id>) e avisos da lista ----
const UA = { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'Accept': 'text/html,*/*', 'Accept-Language': 'pt-PT,pt;q=0.9' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€' };
const deEnt = s => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));
async function lerProduto(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) return { erro: r.status };
  return lerHtml(await r.text(), url);
}
function lerHtml(html, url) {
  const ld = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m => { try { return JSON.stringify(JSON.parse(m[1].trim())); } catch (_) { return ''; } }).filter(Boolean).join('\n');
  const text = deEnt(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
  const p = CNT.produto({ ld, text, url });
  return p && p.preco != null ? p : { erro: 'sem preço' };
}
const cntFrom = (x, id, old) => ({ ...(old || {}), id: x.ext_id || (old || {}).id, pid: id, price: x.preco, old: x.pvpr && x.pvpr > x.preco ? x.pvpr : null, promo: x.promo || null,
  unit: x.unidade ? x.unidade.preco.toFixed(2).replace('.', ',') + '€/' + x.unidade.por : (old || {}).unit || '', size: x.emb || (old || {}).size || '', until: x.valido_ate || null, at: new Date().toISOString() });
// grava a leitura nova: produto, histórico (só se mudou), artigos da lista e favoritos ligados a ele
async function aplicar(prod, x) {
  const now = new Date().toISOString(), upd = { preco: x.preco, pvpr: x.pvpr, promo: x.promo, valido_ate: x.valido_ate, lido_em: now };
  if (x.emb) upd.emb = x.emb; if (x.unidade) upd.unidade = x.unidade; if (x.imagem && !prod.imagem) upd.imagem = x.imagem;
  await sb.from('products').update(upd).eq('id', prod.id);
  const { data: last } = await sb.from('price_history').select('preco,pvpr,promo').eq('product_id', prod.id).order('lido_em', { ascending: false }).limit(1);
  const l = last && last[0], mudou = !l || +l.preco !== x.preco || (l.pvpr == null ? null : +l.pvpr) !== x.pvpr;
  if (mudou) await sb.from('price_history').insert({ product_id: prod.id, preco: x.preco, pvpr: x.pvpr, promo: x.promo, lido_em: now });
  const { data: its } = await sb.from('items').select('id,kind,extra').eq('household_id', prod.household_id).in('kind', ['shop', 'list']).not('extra', 'is', null);
  for (const it of its || []) {
    const e = it.extra || {};
    if (it.kind === 'shop' && e.cnt && (e.cnt.pid === prod.id || e.cnt.id === prod.ext_id)) {
      if (e.cnt.price === x.preco && (e.cnt.old || null) === (x.pvpr && x.pvpr > x.preco ? x.pvpr : null)) continue;
      const nc = cntFrom(x, prod.id, e.cnt);
      const { error: re } = await sb.rpc('set_item_cnt', { p_id: it.id, p_cnt: nc });   // só mexe em extra.cnt
      if (re) await sb.from('items').update({ extra: { ...e, cnt: nc } }).eq('id', it.id);
    } else if (it.kind === 'list' && e.habit && Array.isArray(e.items) && e.items.some(y => y.c && (y.c.pid === prod.id || y.c.id === prod.ext_id) && y.c.price !== x.preco)) {
      await sb.from('items').update({ extra: { ...e, items: e.items.map(y => y.c && (y.c.pid === prod.id || y.c.id === prod.ext_id) ? { ...y, c: cntFrom(x, prod.id, y.c) } : y) } }).eq('id', it.id);
    }
  }
  return { mudou, promoNova: !!(x.promo && (!l || !l.promo)) };
}
// ---- categorias a partir da página de cada produto (migalhas de pão), sem ter de voltar a importar ----
function categoriaDe(html) {
  const abs = (h) => h.startsWith('http') ? h : 'https://www.continente.pt' + (h.startsWith('/') ? '' : '/') + h;
  const urls: string[] = [];
  // 1) JSON-LD BreadcrumbList
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1].trim()); for (const o of [].concat(j['@graph'] || j)) if (o && o['@type'] === 'BreadcrumbList') for (const e of o.itemListElement || []) { const u = typeof e.item === 'string' ? e.item : e.item && e.item['@id']; if (u) urls.push(abs(u)); } } catch (_) { /* ignora */ }
  }
  // 2) ligações dentro do bloco «breadcrumb» da página
  if (!urls.length) {
    const i = html.search(/breadcrumb/i);
    if (i >= 0) for (const m of html.slice(i, i + 2500).matchAll(/href="([^"]*\/supermercado\/[^"]*)"/gi)) urls.push(abs(deEnt(m[1])));
  }
  const ok = urls.filter(u => CNT.secUrl(u));
  const fundo = ok.sort((a, b) => b.length - a.length)[0];   // a ligação mais funda é a categoria do produto
  return fundo ? { secao: CNT.secUrl(fundo), subcat: CNT.subUrl(fundo), url: fundo } : null;
}
async function categorias(n = 40, debug = false) {
  const t0 = Date.now();
  const { data: ps } = await sb.from('products').select('id,url,secao').is('subcat', null).not('url', 'is', null).order('id').limit(debug ? 3 : n);
  let feitos = 0, sem = 0, erros = 0; const amostra: unknown[] = [];
  for (const p of ps || []) {
    if (Date.now() - t0 > 100000) break;
    try {
      const r = await fetch(p.url, { headers: UA });
      if (!r.ok) { erros++; if (debug) amostra.push({ url: p.url, status: r.status }); continue; }
      const html = await r.text(), c = categoriaDe(html);
      if (debug) { const i = html.search(/breadcrumb/i); amostra.push({ url: p.url, achou: c, breadcrumb: i >= 0 ? html.slice(i, i + 700) : null, ld: [...html.matchAll(/"@type"\s*:\s*"([A-Za-z]+)"/g)].map(m => m[1]).slice(0, 8), cat: [...html.matchAll(/"(?:item_category\d?|category)"\s*:\s*"([^"]{2,60})"/g)].map(m => m[1]).slice(0, 6) }); continue; }
      if (c) { await sb.from('products').update({ secao: c.secao, subcat: c.subcat || '' }).eq('id', p.id); feitos++; }
      else { await sb.from('products').update({ subcat: '' }).eq('id', p.id); sem++; }   // '' = já tentado, sem categoria
    } catch (e) { erros++; console.warn('categoria', p.id, String(e)); }
    await new Promise(r => setTimeout(r, 700));
  }
  const { count } = await sb.from('products').select('id', { count: 'exact', head: true }).is('subcat', null).not('url', 'is', null);
  return debug ? { amostra, restam: count } : { feitos, semCategoria: sem, erros, restam: count };
}
// preço de um cabaz em cada dia, desde o dia mais antigo (mesmos artigos e quantidades, preços de cada dia)
function cabaz(linhas, hist, desde, ate) {
  const dias = [], DAY = 86400000;
  for (let d = Math.floor(desde / DAY) * DAY; d <= ate; d += DAY) dias.push(d);
  return dias.map(d => {
    const fim = d + DAY; let t = 0;
    for (const l of linhas) {
      const h = (hist[l.pid] || []); let p = null;
      for (const r of h) { if (Date.parse(r.lido_em) < fim) p = +r.preco; else break; }
      if (p == null) p = h.length ? +h[0].preco : l.price;
      t += p * l.q;
    }
    return { d, t: Math.round(t * 100) / 100 };
  });
}
const qnS = q => { const m = String(q || '').match(/^(\d+(?:[.,]\d+)?)(?:\s*(?:un|uni|unid|unidades|x|pacotes?|latas?|garrafas?|embalagens?|caixas?|frascos?))?$/i); return m ? +m[1].replace(',', '.') : 1; };
const eurS = n => n.toFixed(2).replace('.', ',') + ' €';
async function precos() {
  const t0 = Date.now(), DAY = 86400000, stale = new Date(t0 - 18 * 3600000).toISOString();
  // produtos que interessam: lista aberta, favoritos e o que foi comprado nas últimas 6 semanas
  const { data: its } = await sb.from('items').select('household_id,kind,done_at,extra').in('kind', ['shop', 'list']).not('extra', 'is', null);
  const pids = new Set();
  for (const it of its || []) {
    const e = it.extra || {};
    if (it.kind === 'shop' && e.cnt && e.cnt.pid) pids.add(e.cnt.pid);
    if (it.kind === 'list' && e.habit) for (const y of e.items || []) if (y.c && y.c.pid) pids.add(y.c.pid);
  }
  const { data: tr } = await sb.from('trips').select('items').gte('at', new Date(t0 - 42 * DAY).toISOString());
  for (const t of tr || []) for (const l of t.items || []) if (l.pid) pids.add(l.pid);
  let feitos = 0, falhas = 0, restam = 0; const novas = {}; const motivos = {};
  if (pids.size) {
    const { data: ps } = await sb.from('products').select('id,household_id,ext_id,url,imagem,lido_em').in('id', [...pids]).lt('lido_em', stale).order('lido_em', { ascending: true }).limit(200);
    restam = (ps || []).length;
    for (const p of (ps || []).slice(0, 40)) {
      if (Date.now() - t0 > 110000) break;
      try {
        const x = p.url ? await lerProduto(p.url) : { erro: 'sem endereço' };
        if (x.erro) { falhas++; motivos[x.erro] = (motivos[x.erro] || 0) + 1; await sb.from('products').update({ lido_em: new Date().toISOString() }).eq('id', p.id); }
        else { const r = await aplicar(p, x); feitos++; if (r.promoNova) (novas[p.household_id] = novas[p.household_id] || []).push(p.id); }
      } catch (e) { falhas++; motivos['exceção'] = (motivos['exceção'] || 0) + 1; console.warn('preço', p.id, String(e)); }
      restam--;
      await new Promise(r => setTimeout(r, 400));
    }
  }
  // promoções novas ficam guardadas até ao aviso do dia
  for (const [hh, ids] of Object.entries(novas)) {
    const { data: w } = await sb.from('list_watch').select('promos').eq('household_id', hh).maybeSingle();
    await sb.from('list_watch').upsert({ household_id: hh, promos: [...new Set([...((w && w.promos) || []), ...ids])] });
  }
  const avisos = await avisosListas(restam);
  return { feitos, falhas, restam, avisos, motivos };
}
async function avisosListas(restam) {
  const now = Date.now(), p = REC.lp(now), hoje = ymdL(now), min = p.h * 60 + p.mi, DAY = 86400000;
  if (min < 8 * 60 + 30 || (restam > 0 && min < 9 * 60 + 30)) return 0;      // depois das 8h30, com os preços já lidos
  const v = await vapid();
  const { data: mems } = await sb.from('members').select('user_id,household_id');
  const hhs = [...new Set((mems || []).map(m => m.household_id))];
  let n = 0;
  for (const hh of hhs) {
    const { data: w0 } = await sb.from('list_watch').select('*').eq('household_id', hh).maybeSingle();
    if (w0 && w0.day === hoje) continue;
    const { data: claimed } = await sb.from('list_watch').upsert({ household_id: hh, day: hoje, promos: (w0 && w0.promos) || [], notified_total: w0 ? w0.notified_total : null }).select('household_id');
    if (!claimed) continue;
    const partes = [];
    const { data: its } = await sb.from('items').select('title,qty,created_at,extra,kind').eq('household_id', hh).in('kind', ['shop', 'list']).is('done_at', null);
    const lista = (its || []).filter(i => i.kind === 'shop' && i.extra && i.extra.cnt && i.extra.cnt.pid && i.extra.cnt.price);
    let notified = w0 ? w0.notified_total : null;
    if (lista.length) {
      const linhas = lista.map(i => ({ pid: i.extra.cnt.pid, q: qnS(i.qty), price: +i.extra.cnt.price }));
      const { data: ph } = await sb.from('price_history').select('product_id,preco,lido_em').in('product_id', [...new Set(linhas.map(l => l.pid))]).order('lido_em', { ascending: true });
      const hist = {}; for (const r of ph || []) (hist[r.product_id] = hist[r.product_id] || []).push(r);
      const desde = Math.max(Math.min(...lista.map(i => Date.parse(i.created_at))), now - 30 * DAY);
      const s = cabaz(linhas, hist, desde, now), hj = s[s.length - 1].t, ini = s[0].t, ant = s.slice(0, -1).map(x => x.t);
      if (s.length > 1 && hj < Math.min(...ant) - 0.005 && ini - hj >= Math.max(1, ini * 0.03) && (notified == null || hj < notified - 0.5)) {
        const d0 = REC.lp(s[0].d); partes.push(`Lista no valor mais baixo: ${eurS(hj)} (−${eurS(ini - hj)} desde ${d0.d}/${d0.m})`); notified = hj;
      }
      const amanha = ymdL(now + DAY), fim = lista.filter(i => String(i.extra.cnt.until || '').slice(0, 10) === amanha).length;
      if (fim) partes.push(fim === 1 ? '1 promoção da lista acaba amanhã' : `${fim} promoções da lista acabam amanhã`);
    } else notified = null;
    const pr = (w0 && w0.promos) || [];
    if (pr.length) {
      const fav = new Set(); for (const i of its || []) if (i.kind === 'list' && i.extra && i.extra.habit) for (const y of i.extra.items || []) if (y.c && y.c.pid) fav.add(y.c.pid);
      const { data: ps } = await sb.from('products').select('id,nome,promo').in('id', pr.filter(id => fav.has(id))).gt('promo', 0);
      if (ps && ps.length) partes.push('Em promoção: ' + ps.slice(0, 3).map(x => `${x.nome.replace(/\s+Continente$/,'')} −${x.promo}%`).join(', ') + (ps.length > 3 ? ` e mais ${ps.length - 3}` : ''));
    }
    await sb.from('list_watch').update({ promos: [], notified_total: notified }).eq('household_id', hh);
    if (!partes.length) continue;
    const ids = (mems || []).filter(m => m.household_id === hh).map(m => m.user_id);
    const { data: subs } = await sb.from('push_subs').select('endpoint,sub').in('user_id', ids);
    for (const sx of subs || []) {
      try { const st = await WEBPUSH.sendPush(sx.sub, { title: 'Compras', body: partes.join(' · '), tag: 'precos-' + hoje, id: '', kind: 'shop' }, v, SUBJECT, 8 * 3600);
        if (st === 404 || st === 410) await sb.from('push_subs').delete().eq('endpoint', sx.endpoint); else if (st < 300) n++; } catch (e) { console.warn('aviso preços', e); }
    }
  }
  return n;
}

// ---- Preços lidos pelo iPhone (atalho automático): o servidor não consegue (o Continente responde 403) ----
async function membroSiri(token) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return null;
  const { data } = await sb.from('members').select('user_id,household_id').eq('siri_token', token).maybeSingle();
  return data || null;
}
// GET ?due=<token> -> lista dos produtos (da lista, favoritos e compras recentes) com preço por atualizar, os mais antigos primeiro
async function porAtualizar(token, req) {
  const me = await membroSiri(token); if (!me) return txt('Link do atalho inválido.', 404);
  const n = Math.min(+(new URL(req.url).searchParams.get('n') || 25), 40), DAY = 86400000, t0 = Date.now();
  // prioridade: 1 = lista de compras aberta, 2 = favoritos, 3 = histórico (compras das últimas 6 semanas e artigos já comprados)
  const prio = new Map(); const marca = (pid, t) => { if (pid && (!prio.has(pid) || prio.get(pid) > t)) prio.set(pid, t); };
  const { data: its } = await sb.from('items').select('kind,done_at,extra').eq('household_id', me.household_id).in('kind', ['shop', 'list']).not('extra', 'is', null);
  for (const it of its || []) {
    const e = it.extra || {};
    if (it.kind === 'shop' && e.cnt && e.cnt.pid) marca(e.cnt.pid, it.done_at ? 3 : 1);
    if (it.kind === 'list' && e.habit) for (const y of e.items || []) if (y.c && y.c.pid) marca(y.c.pid, 2);
  }
  const { data: tr } = await sb.from('trips').select('items').eq('household_id', me.household_id).gte('at', new Date(t0 - 42 * DAY).toISOString());
  for (const t of tr || []) for (const l of t.items || []) marca(l.pid, 3);
  if (!prio.size) return json({ n: 0, produtos: [] });
  const { data: ps } = await sb.from('products').select('id,url,lido_em').in('id', [...prio.keys()]).eq('household_id', me.household_id).not('url', 'is', null)
    .lt('lido_em', new Date(t0 - 18 * 3600000).toISOString()).order('lido_em', { ascending: true }).limit(500);
  const ord = (ps || []).sort((x, y) => prio.get(x.id) - prio.get(y.id) || Date.parse(x.lido_em) - Date.parse(y.lido_em)).slice(0, n);
  const por = { lista: 0, favoritos: 0, historico: 0 }; for (const p of ord) por[['', 'lista', 'favoritos', 'historico'][prio.get(p.id)]]++;
  return json({ n: ord.length, por, produtos: ord.map(p => ({ id: p.id, url: p.url })) });
}
// POST ?html=<token>&id=<produto> com a página do produto no corpo -> grava preço, promoção e histórico
async function receberHtml(token, id, req) {
  const me = await membroSiri(token); if (!me) return txt('Link do atalho inválido.', 404);
  const { data: p } = await sb.from('products').select('*').eq('id', +id).eq('household_id', me.household_id).maybeSingle();
  if (!p) return txt('Produto não encontrado.', 404);
  const html = await req.text();
  if (html.length < 2000) return txt('Página vazia ou bloqueada.', 400);
  const x = lerHtml(html, p.url);
  if (x.erro) return txt('Não percebi o preço desta página (' + x.erro + ').', 422);
  const r = await aplicar(p, x);
  if (r.promoNova) { const { data: w } = await sb.from('list_watch').select('promos').eq('household_id', p.household_id).maybeSingle();
    await sb.from('list_watch').upsert({ household_id: p.household_id, promos: [...new Set([...((w && w.promos) || []), p.id])] }); }
  return txt('ok ' + x.preco);
}
async function refProduto(req, id) {
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data, error } = await sb.auth.getUser(jwt);
  if (error || !data.user) return json({ error: 'Sessão inválida' }, 401);
  const { data: me } = await sb.from('members').select('household_id').eq('user_id', data.user.id).maybeSingle();
  const { data: p } = await sb.from('products').select('*').eq('id', +id).eq('household_id', me && me.household_id).maybeSingle();
  if (!p) return json({ error: 'Produto não encontrado' }, 404);
  if (Date.now() - Date.parse(p.lido_em) < 6 * 3600000) return json({ product: p, fresh: true });
  const x = p.url ? await lerProduto(p.url) : { erro: 'sem endereço' };
  if (x.erro) return json({ product: p, error: 'O Continente não respondeu (' + x.erro + ')' });
  await aplicar(p, x);
  const { data: p2 } = await sb.from('products').select('*').eq('id', p.id).maybeSingle();
  return json({ product: p2 });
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
    if (u.searchParams.has('add')) return await addFromText(u.searchParams.get('add'), req);
    if (u.searchParams.has('cap') && req.method === 'POST') return await capturar(u.searchParams.get('cap'), req);
    if (u.searchParams.has('cnt')) return await continente(req, u.searchParams.get('cnt'));
    if (u.searchParams.has('test') && req.method === 'POST') return await test(req);
    // pedidos do agendador: se houver CRON_SECRET nos segredos da função, só passam com o mesmo valor no cabeçalho x-cron
    const cronOk = () => { const k = Deno.env.get('CRON_SECRET'); return !k || req.headers.get('x-cron') === k; };
    if (u.searchParams.has('run')) return cronOk() ? json(await run()) : json({ error: 'não autorizado' }, 401);
    if (u.searchParams.has('precos')) return cronOk() ? json(await precos()) : json({ error: 'não autorizado' }, 401);
    if (u.searchParams.has('categorias')) return cronOk() || u.searchParams.get('k') === Deno.env.get('CRON_SECRET') ? json(await categorias(+(u.searchParams.get('n') || 40), u.searchParams.has('debug'))) : json({ error: 'não autorizado' }, 401);
    if (u.searchParams.has('due')) return await porAtualizar(u.searchParams.get('due'), req);
    if (u.searchParams.has('html') && req.method === 'POST') return await receberHtml(u.searchParams.get('html'), u.searchParams.get('id'), req);
    if (u.searchParams.has('ref')) return await refProduto(req, u.searchParams.get('ref'));
    return json({ ok: true, app: 'couple' });
  } catch (e) { console.error(e); return json({ error: String(e && e.message || e) }, 500); }
});
