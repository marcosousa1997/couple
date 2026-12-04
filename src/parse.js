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
const _norm = s => ' ' + String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const SKWL = Object.entries(SKW).flatMap(([s, ws]) => ws.map(w => [' ' + w + ' ', s])).sort((a, b) => b[0].length - a[0].length);
// secção pelo nome (ou pela categoria do Continente)
function secOf(t, cat) {
  const n = _norm(t);
  for (const [w, s] of SKWL) if (n.includes(w)) return s;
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
  const R = { kind: null, title: '', at: null, all_day: false, rep: null, who: null, items: null, alerts: null };

  // --- compras ---
  const shopRe = /(?:^|\s)(?:(?:a|à|na|nas|para a|para as|as|às|pra|para)\s+)?(?:lista (?:de |das )?compras|compras)\b\s*:?/;
  const shopVerb = /^(?:por favor\s+)?(?:acrescenta|acrescentar|adiciona|adicionar|junta|juntar|poe|por|coloca|colocar|mete|meter|precisamos de|falta|faltam|compra|comprar)\b/;
  const hasDateWords = /\b(hoje|amanha|segunda|terca|quarta|quinta|sexta|sabado|domingo|dia \d|as \d|\d+h|daqui a)\b/.test(N);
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

  // --- tipo e pessoa pelo início da frase ---
  const nameRe = mems.filter(m => m.name).map(m => [m.user_id, _norm(m.name).trim().split(' ')[0]]).filter(x => x[1]);
  const whoByName = nm => { const x = nameRe.find(([, n]) => n === nm); return x ? x[0] : null; };
  let m;
  const take = (re, fn) => { const x = find(re, false); if (!x) return false; const r = fn(x); if (r === false) return false; cut(x.index, x[0].length); return true; };
  take(/^(?:lembra|avisa|lembrar)\s+(?:a |o )?([a-z]+)\s+(?:de |que |para )?/, x => { const u = whoByName(x[1]); if (!u) return false; R.kind = 'reminder'; R.who = u; })
  || take(/^(?:lembra-?\s?nos|lembrar-?nos)\s+(?:de |que )?/, () => { R.kind = 'reminder'; R.who = 'both'; })
  || take(/^(?:lembra-?\s?me|lembrar-?me|lembrete:?|avisa-?\s?me|lembra|lembrar)\s+(?:de |que |para )?/, () => { R.kind = 'reminder'; R.who = me; })
  || take(/^tarefa:?\s*/, () => { R.kind = 'task'; })
  || take(/^(?:tenho de|tenho que|preciso de)\s+/, () => { R.kind = 'task'; R.who = me; })
  || take(/^(?:temos de|temos que|precisamos de|e preciso|e necessario)\s+/, () => { R.kind = 'task'; R.who = 'both'; })
  || take(/^(?:a |o )?([a-z]+)\s+(?:tem de|tem que|precisa de)\s+/, x => { const u = whoByName(x[1]); if (!u) return false; R.kind = 'task'; R.who = u; });
  if ((m = find(/^(?:evento:?|marcar|marca|agenda|agendar)\s+/))) R.kind = 'event';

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

  // --- repetição ---
  const wdName = w => PWD[w.replace(/s$/, '').replace(/-feira$/, '')];
  if ((m = find(/\b(?:todos os dias|diariamente|todos os dias uteis|dias uteis)\b/))) R.rep = /uteis/.test(m[0]) ? { f: 'w', n: 1, wd: [1, 2, 3, 4, 5] } : { f: 'd', n: 1 };
  else if ((m = find(/\b(?:todas as|todos os|as|aos)\s+((?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?(?:(?:,\s*|\s+e\s+)(?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?)*)\b/))) {
    R.rep = { f: 'w', n: 1, wd: m[1].split(/,\s*|\s+e\s+/).map(x => wdName(x.replace(/-feiras$/, ''))).filter(x => x !== undefined).sort() };
  }
  else if ((m = find(/\b(?:todas as semanas|semanalmente|toda a semana)\b/))) R.rep = { f: 'w', n: 1 };
  else if ((m = find(/\b(?:todos os meses|mensalmente|todo o mes)\b/))) R.rep = { f: 'm', n: 1 };
  else if ((m = find(/\b(?:todos os anos|anualmente|todo o ano)\b/))) R.rep = { f: 'y', n: 1 };
  else if ((m = find(/\b(?:de (\d+|duas|dois|tres|quatro|quinze) em \1|a cada (\d+|duas|dois|tres|quatro|quinze))\s+(dias|semanas|meses|anos)\b/))) {
    const nn = m[1] || m[2]; R.rep = { f: { dias: 'd', semanas: 'w', meses: 'm', anos: 'y' }[m[3]], n: +nn || PNUM[nn] || 1 };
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
  if (!day && (m = find(/\b(?:(?:n[oa]|est[ea]|n[oa] proxim[oa]|proxim[oa])\s+)?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?(?:\s+que vem)?\b/))) {
    const wd = PWD[m[1]]; let k = (wd - t0.wd + 7) % 7; if (k === 0) k = 7; plus(k);
  }
  if (!day && (m = find(/\b(?:n[oa] |est[ea] )?(?:proximo )?fim de semana\b/))) { const k = (6 - t0.wd + 7) % 7; plus(k === 0 && t0.h >= 18 ? 7 : k); }
  if (!day && (m = find(/\b(?:n[oa] |para a )?proxima semana\b/))) { const k = ((1 - t0.wd + 7) % 7) || 7; plus(k); }
  if (!day && (m = find(/\b(?:no |ate ao )?(?:fim|final) do mes\b/))) { const d = REC.dim(t0.y, t0.m); setDay(t0.y, t0.m, d); }
  if (!day && (m = find(new RegExp('\\b(?:(?:n?o |para o |a |em |ate )?dia\\s+)?(\\d{1,2})(?:\\s+de\\s+(' + PMES.join('|') + ')|/(\\d{1,2}))(?:(?:\\s+de\\s+|/)(\\d{4}))?\\b')))) {
    const d = +m[1], mo = m[2] ? PMES.indexOf(m[2]) + 1 : +m[3]; let y = m[4] ? +m[4] : t0.y;
    if (!m[4] && (mo < t0.m || (mo === t0.m && d < t0.d))) y++;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) setDay(y, mo, d);
  }
  if (!day && (m = find(/\b(?:n?o |para o |a |ate )?dia\s+(\d{1,2})\b/))) {
    const d = +m[1]; let y = t0.y, mo = t0.m; if (d < t0.d) { mo++; if (mo > 12) { mo = 1; y++; } }
    if (d >= 1 && d <= 31) setDay(y, mo, d);
  }
  // --- hora ---
  if ((m = find(/\b(?:a |ao |pelo )?meio[- ]dia(?: e meia)?\b/))) time = [12, /meia/.test(m[0]) ? 30 : 0];
  else if ((m = find(/\b(?:a )?meia[- ]noite\b/))) time = [23, 59];
  else if ((m = find(/\b(?:as|a|pelas|por volta das|ate as|ate a)\s+(\d{1,2})(?:[:h.](\d{2})|\s*h(?:oras)?)?(?:\s+e\s+(meia|um quarto|quinze|trinta))?(?:\s+(da manha|da tarde|da noite|da madrugada))?\b/) || find(/\b(\d{1,2})(?:[:h](\d{2})|h)(?:\s+(da manha|da tarde|da noite))?\b/))) {
    let h = +m[1], mi = m[2] ? +m[2] : 0; const extra = m[3] && !/^da /.test(m[3]) ? m[3] : null, per = (m[4] || (m[3] && /^da /.test(m[3]) ? m[3] : '') || '');
    if (extra) mi = /meia|trinta/.test(extra) ? 30 : 15;
    if (/tarde|noite/.test(per) && h < 12) h += 12;
    if (h <= 23 && mi <= 59) time = [h, mi];
  }
  else if ((m = find(/\b(?:de manha|pela manha|ao almoco|a hora de almoco|a tarde|ao fim da tarde|ao final da tarde|a noite|ao jantar|a hora de jantar|ao pequeno almoco)\b/, false))) {
    const k = m[0]; time = /pequeno/.test(k) ? [8, 30] : /manha/.test(k) ? [9, 0] : /almoco/.test(k) ? [13, 0] : /fim da tarde|final da tarde/.test(k) ? [18, 0] : /tarde/.test(k) ? [15, 0] : /jantar/.test(k) ? [20, 0] : [21, 0];
    cut(m.index, m[0].length);
  }

  // --- tipo por defeito ---
  const evWord = new RegExp('\\b(' + EVW + ')').test(N);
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
    .replace(/^(?:de|que|para|:|-|,)\s+/i, '').replace(/\s+(?:no|na|em|para|ao|à|a|às|as|dia|de|e|,|-)$/i, '')
    .replace(/\s+(?:no|na|em|para|ao|à|a|às|as|dia|de|e|,|-)$/i, '').replace(/^[,:;\-\s]+|[,:;\-\s.!?]+$/g, '').trim();
  R.title = _cap(title) || 'Sem título';
  // aniversário sem hora: dia todo e todos os anos
  if (R.kind === 'event' && R.all_day && /^aniversario\b/.test(_norm(R.title).trim()) && !R.rep) R.rep = { f: 'y', n: 1 };
  R.alerts = R.kind === 'event' ? (R.all_day ? [0, 1440] : [1440, 60]) : R.kind === 'task' ? (R.at ? [0] : []) : [0];
  return R;
}
const PARSE = { SECS, SKW, secOf, parseShop, parseText, norm: _norm };
