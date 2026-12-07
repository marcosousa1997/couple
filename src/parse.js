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
