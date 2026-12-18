// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: teal; icon-glyph: baby;

// Couple · Bebé — widgets para o ecrã bloqueado, o ecrã principal e o app Atalhos.
// Este script foi copiado da app Couple e tem o teu link secreto: não o partilhes.
//
// Parameter do widget (toca no widget em modo de edição → Parameter):
//   (vazio)  estado da mamada; ao tocar abre o painel
//   mama     começa a mamada, ou termina se já estiver a decorrer
//   lado     muda de lado (ou começa pelo lado sugerido)
//   parar    termina a mamada
//   xixi · coco · ambos   regista a fralda
//   painel   só abre o painel
// No app Atalhos: ação «Run Script» do Scriptable, script com este nome, parâmetro igual aos de cima.

const CFG = { url: '__URL__', key: '__KEY__', token: '__TOKEN__' }

const SIDE = { E: 'Esquerda', D: 'Direita' }
const ALIAS = { 'cocó': 'coco', 'os dois': 'ambos', dois: 'ambos', terminar: 'parar', trocar: 'lado', mudar: 'lado', 'começar': 'mama', estado: '', ver: '' }
const norm = v => { const s = String(v == null ? '' : v).trim().toLowerCase(); return ALIAS[s] != null ? ALIAS[s] : s }

const fm = FileManager.local()
const CACHE = fm.joinPath(fm.documentsDirectory(), 'couple-bebe.json')

/* ---------- servidor ---------- */
async function api(acao, lado) {
  const r = new Request(CFG.url + '/rest/v1/rpc/bb_widget')
  r.method = 'POST'
  r.timeoutInterval = 15
  r.headers = { apikey: CFG.key, 'Content-Type': 'application/json' }
  r.body = JSON.stringify({ p_token: CFG.token, p_acao: acao || 'estado', p_lado: lado || null })
  const j = await r.loadJSON()
  if (!j || typeof j !== 'object') throw new Error('Resposta vazia do servidor.')
  if (j.erro) throw new Error(j.erro)
  if (!j.ok) throw new Error(j.message || j.hint || 'O servidor recusou o pedido.')
  j.dt = Date.now() - j.agora // diferença entre o relógio do telemóvel e o do servidor
  try { fm.writeString(CACHE, JSON.stringify(j)) } catch (e) {}
  return j
}
function cached() { try { return fm.fileExists(CACHE) ? JSON.parse(fm.readString(CACHE)) : null } catch (e) { return null } }

/* ---------- texto ---------- */
const pad = n => String(n).padStart(2, '0')
const L = (s, ms) => ms == null ? null : ms + (s.dt || 0) // hora do servidor → hora do telemóvel
const hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()) }
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + pad(m % 60) }
const other = l => l === 'E' ? 'D' : 'E'
function diaperTxt(s) {
  const p = []
  if (s.xixi) p.push('💧 ' + hm(L(s, s.xixi)))
  if (s.coco) p.push('💩 ' + hm(L(s, s.coco)))
  return p.join('  ') || 'Sem fraldas registadas'
}
function nextTxt(s) {
  if (!s.proxima) return s.proximo_lado ? 'Começar pela ' + SIDE[s.proximo_lado].toLowerCase() : ''
  const t = L(s, s.proxima), late = t < Date.now()
  return (late ? 'Mamada atrasada (' + hm(t) + ')' : 'Próxima ≈ ' + hm(t)) + (s.proximo_lado ? ' · ' + SIDE[s.proximo_lado].toLowerCase() : '')
}
function lastTxt(s) {
  const u = s.ultima
  if (!u) return 'Ainda sem mamadas'
  const a = L(s, u.inicio), b = L(s, u.fim)
  return 'Última às ' + hm(a) + ' · ' + (u.tipo === 'bib' ? 'biberão' + (u.ml ? ' ' + u.ml + ' ml' : '') : (u.lados || '') + ' ' + dur(b - a))
}
function summary(s) {
  if (s.mama) { const m = s.mama; return 'A mamar na ' + SIDE[m.lado].toLowerCase() + (m.pausa ? ' (em pausa)' : '') + ' · total ' + dur(m.total * 1000 + (m.pausa ? 0 : Date.now() - L(s, s.agora))) }
  return lastTxt(s) + '. ' + nextTxt(s)
}

/* ---------- widgets ---------- */
const runURL = (acao, lado) => 'scriptable:///run/' + encodeURIComponent(Script.name()) + '?acao=' + encodeURIComponent(acao || 'painel') + (lado ? '&lado=' + lado : '')
const TEAL = Color.dynamic(new Color('#2f7d8a'), new Color('#86c1cc'))
const INK = Color.dynamic(new Color('#1f1a17'), new Color('#eadfd2'))
const MUTE = Color.dynamic(new Color('#7a6e64'), new Color('#a29587'))
const BG = Color.dynamic(new Color('#fbf8f4'), new Color('#1a1411'))
const BTN = Color.dynamic(new Color('#efe8e0'), new Color('#2a221d'))

function txt(st, s, size, bold, color) {
  const t = st.addText(s)
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size)
  if (color) t.textColor = color
  t.lineLimit = 1
  t.minimumScaleFactor = 0.6
  return t
}
function timer(st, ms, size, bold, color) {
  const d = st.addDate(new Date(ms))
  d.applyTimerStyle()
  d.font = bold ? Font.boldMonospacedSystemFont(size) : Font.monospacedSystemFont(size)
  if (color) d.textColor = color
  d.lineLimit = 1
  d.minimumScaleFactor = 0.6
  return d
}
function center(t) { if (t && t.centerAlignText) t.centerAlignText(); return t }

function circular(w, s, p) {
  w.addAccessoryWidgetBackground = true
  const c = w.addStack(); c.layoutVertically(); c.centerAlignContent()
  const row = () => { const r = c.addStack(); r.layoutHorizontally(); r.addSpacer(); return r }
  const end = r => r.addSpacer()
  const line = (text, size, bold) => { const r = row(); txt(r, text, size, bold); end(r) }
  const m = s.mama
  if (p === 'xixi' || p === 'coco' || p === 'ambos') {
    line(p === 'xixi' ? '💧' : p === 'coco' ? '💩' : '💧💩', p === 'ambos' ? 14 : 20)
    line(p === 'xixi' ? 'Xixi' : p === 'coco' ? 'Cocó' : 'Ambos', 11, true)
    const last = p === 'xixi' ? s.xixi : p === 'coco' ? s.coco : Math.max(s.xixi || 0, s.coco || 0) || null
    line(last ? hm(L(s, last)) : '—', 10)
    w.url = runURL(p)
  } else if (p === 'lado') {
    if (m) { line(m.lado, 24, true); line('⇄ ' + other(m.lado), 11) }
    else { line(s.proximo_lado || 'E', 24, true); line('começar', 10) }
    w.url = runURL('lado')
  } else if (p === 'parar' || p === 'mama' || p === 'pausa') {
    if (m) {
      line(p === 'mama' || p === 'parar' ? '⏹ ' + m.lado : (m.pausa ? '▶' : '⏸'), 11, true)
      if (m.pausa) line('pausa', 12, true)
      else { const r = row(); center(timer(r, L(s, m.base), 12, true)); end(r) }
    } else if (p === 'mama') { line('🤱', 16); line('▶ ' + (s.proximo_lado || 'E'), 12, true) }
    else { line('⏹', 16); line('—', 12) }
    w.url = runURL(p === 'parar' ? 'parar' : p)
  } else {
    if (m) { line('🤱 ' + m.lado, 11, true); if (m.pausa) line('pausa', 12, true); else { const r = row(); center(timer(r, L(s, m.base), 12, true)); end(r) } }
    else { const late = s.proxima && L(s, s.proxima) < Date.now(); line('🍼', 14); line(s.proxima ? hm(L(s, s.proxima)) : '—', 13, true); if (late) line('atrasada', 9) }
    w.url = runURL(p || 'painel')
  }
}

function rectangular(w, s, p) {
  const m = s.mama, c = w.addStack(); c.layoutVertically()
  if (m) {
    txt(c, '🤱 ' + (m.pausa ? 'Em pausa · ' : 'A mamar · ') + SIDE[m.lado].toLowerCase(), 13, true)
    const r = c.addStack(); r.layoutHorizontally(); r.centerAlignContent()
    if (m.pausa) txt(r, 'Total ' + dur(m.total * 1000), 13)
    else { txt(r, SIDE[m.lado].slice(0, 3) + '. ', 12); timer(r, L(s, m.base_lado), 13, true); txt(r, '  total ', 12); timer(r, L(s, m.base), 13) }
    txt(c, p === 'lado' ? 'Toca para mudar para a ' + SIDE[other(m.lado)].toLowerCase() : p === 'parar' || p === 'mama' ? 'Toca para terminar' : diaperTxt(s), 11)
  } else {
    txt(c, '🍼 ' + lastTxt(s), 12, true)
    txt(c, nextTxt(s), 12)
    txt(c, diaperTxt(s), 11)
  }
  w.url = runURL(p || 'painel')
}

function inline(w, s, p) {
  const m = s.mama
  w.addText(m ? '🤱 ' + SIDE[m.lado] + ' desde ' + hm(L(s, m.inicio)) : '🍼 ' + (s.proxima ? 'próxima ≈ ' + hm(L(s, s.proxima)) : lastTxt(s)) + (s.proximo_lado ? ' · ' + SIDE[s.proximo_lado].toLowerCase() : ''))
  w.url = runURL(p || 'painel')
}

function status(st, s, big) {
  const m = s.mama
  txt(st, s.nome, big ? 13 : 12, true, TEAL)
  st.addSpacer(2)
  if (m) {
    txt(st, (m.pausa ? 'Em pausa · ' : 'A mamar · ') + SIDE[m.lado].toLowerCase(), 13, true, INK)
    if (m.pausa) txt(st, dur(m.total * 1000), 26, true, INK)
    else timer(st, L(s, m.base), 26, true, INK)
    const r = st.addStack(); r.layoutHorizontally()
    if (m.pausa) txt(r, 'esq. ' + dur(m.e * 1000) + ' · dir. ' + dur(m.d * 1000), 11, false, MUTE)
    else { txt(r, SIDE[m.lado].slice(0, 3).toLowerCase() + '. ', 11, false, MUTE); timer(r, L(s, m.base_lado), 11, false, MUTE) }
  } else {
    txt(st, 'Próxima mamada', 11, false, MUTE)
    txt(st, s.proxima ? '≈ ' + hm(L(s, s.proxima)) : '—', 26, true, s.proxima && L(s, s.proxima) < Date.now() ? new Color('#d0603a') : INK)
    txt(st, (s.proximo_lado ? 'pela ' + SIDE[s.proximo_lado].toLowerCase() + ' · ' : '') + (s.ultima ? 'última ' + hm(L(s, s.ultima.inicio)) : ''), 11, false, MUTE)
  }
  st.addSpacer(4)
  txt(st, diaperTxt(s), 11, false, MUTE)
}

function button(row, label, sub, url, accent) {
  const b = row.addStack(); b.layoutVertically(); b.backgroundColor = accent ? TEAL : BTN; b.cornerRadius = 12; b.setPadding(6, 6, 6, 6); b.url = url
  const r1 = b.addStack(); r1.addSpacer(); txt(r1, label, 13, true, accent ? BG : INK); r1.addSpacer()
  if (sub) { const r2 = b.addStack(); r2.addSpacer(); txt(r2, sub, 9, false, accent ? BG : MUTE); r2.addSpacer() }
  return b
}
function buttons(st, s) {
  const m = s.mama, r1 = st.addStack(), r2 = st.addStack()
  r1.layoutHorizontally(); r1.spacing = 6; st.addSpacer(6); r2.layoutHorizontally(); r2.spacing = 6
  if (m) {
    button(r1, '⇄ ' + other(m.lado), 'mudar', runURL('lado'), true)
    button(r1, m.pausa ? '▶' : '⏸', m.pausa ? 'continuar' : 'pausa', runURL('pausa'))
    button(r1, '⏹', 'terminar', runURL('parar'))
  } else {
    const n = s.proximo_lado || 'E'
    button(r1, '▶ ' + n, 'sugerido', runURL(n === 'E' ? 'esquerda' : 'direita'), true)
    button(r1, '▶ ' + other(n), SIDE[other(n)].toLowerCase(), runURL(n === 'E' ? 'direita' : 'esquerda'))
  }
  button(r2, '💧', 'xixi', runURL('xixi'))
  button(r2, '💩', 'cocó', runURL('coco'))
  button(r2, '💧💩', 'os dois', runURL('ambos'))
}

function home(w, s, fam) {
  w.backgroundColor = BG
  w.setPadding(12, 12, 12, 12)
  if (fam === 'small') { const c = w.addStack(); c.layoutVertically(); status(c, s); w.url = runURL('painel'); return }
  const main = w.addStack(); main.layoutHorizontally(); main.spacing = 10
  const left = main.addStack(); left.layoutVertically(); left.size = new Size(fam === 'medium' ? 120 : 140, 0); status(left, s, true)
  const right = main.addStack(); right.layoutVertically(); buttons(right, s)
  if (fam !== 'medium') {
    w.addSpacer(10)
    const h = s.hoje || {}
    txt(w, 'Hoje: ' + (h.mamadas || 0) + ' mamadas · ' + (h.fraldas || 0) + ' fraldas (' + (h.xixi || 0) + ' xixi, ' + (h.coco || 0) + ' cocó)', 12, false, MUTE)
    if (s.desfazer) { w.addSpacer(6); const r = w.addStack(); r.url = runURL('desfazer'); txt(r, '↩︎ Desfazer: ' + s.desfazer, 12, true, TEAL) }
  }
  w.url = runURL('painel')
}

function errorWidget(w, fam, msg) {
  if (String(fam).startsWith('accessory')) { if (fam === 'accessoryCircular') w.addAccessoryWidgetBackground = true; txt(w, fam === 'accessoryCircular' ? '⚠️' : '⚠️ ' + msg, 11) }
  else { w.backgroundColor = BG; txt(w, 'Bebé', 13, true, TEAL); w.addSpacer(4); const t = w.addText(msg); t.font = Font.systemFont(12); t.textColor = INK }
  w.url = runURL('painel')
}

async function makeWidget(fam, p) {
  const w = new ListWidget()
  let s = null, err = null
  try { s = await api('estado') } catch (e) { err = e.message; s = cached() }
  if (!s) { errorWidget(w, fam, err || 'Sem ligação'); return w }
  if (fam === 'accessoryCircular') circular(w, s, p)
  else if (fam === 'accessoryRectangular') rectangular(w, s, p)
  else if (fam === 'accessoryInline') inline(w, s, p)
  else home(w, s, fam)
  w.refreshAfterDate = new Date(Date.now() + (s.mama ? 3 : 10) * 60000)
  return w
}

/* ---------- painel (abre ao tocar num widget) ---------- */
async function panel(first, firstErr) {
  const t = new UITable()
  t.showSeparators = true
  let s = first, err = firstErr || null, busy = false
  const go = async (acao, lado) => {
    if (busy) return; busy = true
    try { s = await api(acao, lado); err = null } catch (e) { err = e.message }
    busy = false; draw()
  }
  const head = (title, sub, h) => { const r = new UITableRow(); r.isHeader = true; r.height = h || 60; const c = r.addText(title, sub); c.titleFont = Font.boldSystemFont(20); c.subtitleFont = Font.systemFont(14); c.subtitleColor = MUTE; t.addRow(r) }
  const action = (title, sub, fn, color) => {
    const r = new UITableRow(); r.height = sub ? 62 : 52; r.dismissOnSelect = false
    const c = r.addText(title, sub); c.titleFont = Font.semiboldSystemFont(18); if (color) c.titleColor = color; c.subtitleFont = Font.systemFont(13); c.subtitleColor = MUTE
    r.onSelect = fn; t.addRow(r)
  }
  const info = (title, color) => { const r = new UITableRow(); r.height = 48; const c = r.addText(title); c.titleFont = Font.systemFont(15); if (color) c.titleColor = color; t.addRow(r) }
  function draw() {
    t.removeAllRows()
    if (err) info('⚠️ ' + err, new Color('#d0603a'))
    if (!s) { action('Tentar outra vez', null, () => go('estado')); t.reload(); return }
    if (s.msg) info('✓ ' + s.msg, TEAL)
    const m = s.mama
    if (m) {
      const tot = m.total * 1000 + (m.pausa ? 0 : Date.now() - L(s, s.agora))
      head((m.pausa ? 'Em pausa · ' : 'A mamar · ') + SIDE[m.lado].toLowerCase(), 'Desde as ' + hm(L(s, m.inicio)) + ' · total ' + dur(tot) + ' · esq. ' + dur(m.e * 1000) + ', dir. ' + dur(m.d * 1000), 70)
      action('⇄  Mudar para a ' + SIDE[other(m.lado)].toLowerCase(), null, () => go('lado'), TEAL)
      action(m.pausa ? '▶  Continuar' : '⏸  Pausa', null, () => go('pausa'))
      action('⏹  Terminar a mamada', null, () => go('parar'))
    } else {
      head(s.nome, lastTxt(s) + '\n' + nextTxt(s), 76)
      const n = s.proximo_lado || 'E'
      action('▶  Começar pela ' + SIDE[n].toLowerCase(), 'Lado sugerido', () => go('comecar', n), TEAL)
      action('▶  Começar pela ' + SIDE[other(n)].toLowerCase(), null, () => go('comecar', other(n)))
    }
    head('Fralda', diaperTxt(s), 54)
    action('💧  Xixi', null, () => go('xixi'))
    action('💩  Cocó', null, () => go('coco'))
    action('💧💩  Os dois', null, () => go('ambos'))
    const h = s.hoje || {}
    info('Hoje: ' + (h.mamadas || 0) + ' mamadas · ' + (h.fraldas || 0) + ' fraldas (' + (h.xixi || 0) + ' xixi, ' + (h.coco || 0) + ' cocó)', MUTE)
    if (s.desfazer) action('↩︎  Desfazer', s.desfazer, () => go('desfazer'))
    action('↻  Atualizar', null, () => go('estado'))
    t.reload()
  }
  draw()
  await t.present(false)
}

/* ---------- arranque ---------- */
if (config.runsInWidget || config.runsInAccessoryWidget) {
  const w = await makeWidget(config.widgetFamily || 'small', norm(args.widgetParameter))
  Script.setWidget(w)
} else if (config.runsWithSiri || args.shortcutParameter != null) {
  // app Atalhos: corre sem abrir o Scriptable
  const a = norm(args.shortcutParameter != null ? args.shortcutParameter : (args.plainTexts || [])[0])
  let out
  try { const s = await api(a && a !== 'painel' ? a : 'estado'); out = s.msg || summary(s) }
  catch (e) { out = '⚠️ ' + e.message }
  Script.setShortcutOutput(out)
  const n = new Notification(); n.title = 'Bebé'; n.body = out; n.sound = null; await n.schedule()
} else {
  // aberto ao tocar num widget, ou à mão no Scriptable
  const q = args.queryParameters || {}, a = norm(q.acao)
  let s = null, err = null
  try { s = await api(a && a !== 'painel' ? a : 'estado', q.lado) } catch (e) { err = e.message; s = cached() }
  if (config.runsInApp) await panel(s, err)
  else { const w = await makeWidget('medium', ''); await w.presentMedium() }
}
Script.complete()
