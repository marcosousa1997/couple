// Interpreta o que o atalho "Juntar às compras" envia do Continente (página de produto ou de resultados).
// Entrada: { url, title, ld, text, tiles:[{n,img,href,t}] }. Gerado para a função e testável em Node.
const CNT = (() => {
  const num = s => { const n = parseFloat(String(s).replace(/\s/g, '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : null; };
  const pid = href => { const m = String(href || '').match(/-(\d+)\.html/); return m ? m[1] : null; };
  const small = u => u ? u.replace(/\?.*$/, '') + '?sw=280&sh=280' : null;
  const un = s => { const m = s.match(/(\d+,\d{2})\s*€\s*\/\s*([A-Za-z]+)/); return m ? { preco: num(m[1]), por: m[2].toLowerCase() } : null; };
  const EMB = /emb\.\s*(\d+(?:[.,]\d+)?(?:\s*x\s*\d+(?:[.,]\d+)?)?\s*(?:kg|gr|g|ml|lt|l|cl|un|dz|m)(?:\s*\([^)]*\))?)/i;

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
    const t = String(x.t || '').replace(/\s+/g, ' ').replace(/(\d)\s+,(\d{2})/g, '$1,$2'), id = pid(x.href);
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
