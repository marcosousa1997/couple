/* ---------- bebé ----------
   Registos: items kind 'baby', com extra.t = feed | diaper | sleep | temp | med
     feed:   at = início, end_at = fim (null enquanto decorre), extra.how = 'mama' | 'bib'
             mama: extra.seg = [{s:'E'|'D', a:iso}]   biberão: extra.ml, extra.lk = 'mat' | 'form'
     diaper: extra.d = 'xixi' | 'coco' | 'ambos' | 'seca' (trocada sem nada ou estragada: só conta para o stock)
     sleep:  at = adormeceu, end_at = acordou (null enquanto dorme)
     temp:   extra.c = graus
     med:    extra.m = id do medicamento, extra.n = nome, extra.dose = texto
   Perfil: um item kind 'babyp' (title = nome, at = nascimento),
     extra.meds  = [{id, n, dose, h (intervalo mínimo em horas), max (tomas em 24 h)}]
     extra.stock = [{id, t, n, at, use: 'fralda' | 'bib' | 'dia', per, warn, auto, added}]
   Os intervalos e doses dos medicamentos são escritos pelos pais (pediatra / folheto): a app só faz contas. */
const BB=()=>all('babyp').sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||'')))[0]||null;
const bbOn=()=>!!BB()&&!lget('bbhide');
const bbt=x=>(x.extra||{}).t;
const BL=()=>all('baby').filter(x=>x.at).sort((a,b)=>ms(b.at)-ms(a.at));
const bbAgo=t=>{const m=Math.max(0,Math.floor((Date.now()-t)/MIN));return m<1?'agora':m<60?`há ${m} min`:`há ${Math.floor(m/60)}h${pad(m%60)}`};
const bbDur=d=>{const m=Math.max(0,Math.round(d/MIN));return m<60?`${m} min`:`${Math.floor(m/60)}h${pad(m%60)}`};
const bbClk=d=>{const s=Math.max(0,Math.floor(d/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+':'+pad(m):m)+':'+pad(s%60)};
const SIDE={E:'Esquerda',D:'Direita'},SIDEs={E:'esq.',D:'dir.'};
const DIAP={xixi:['xixi','Xixi'],coco:['coco','Cocó'],ambos:['fralda','Xixi e cocó'],seca:['fralda','Fralda seca']};
const bbWet=x=>['xixi','ambos'].includes((x.extra||{}).d),bbPoo=x=>['coco','ambos'].includes((x.extra||{}).d);
const bbI=k=>IC[k].replace('<svg','<svg class="ic"');
/* ícones do Bebé no mesmo estilo de linha da app (24×24, traço 2) */
const BBG={
  baby:'<path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
  mama:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  bib:'<path d="M8 2h8M9 2v2.8a4 4 0 0 1-.7 2.2l-.6 1A4 4 0 0 0 7 10.2V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.8a4 4 0 0 0-.7-2.2l-.6-1A4 4 0 0 1 15 4.8V2"/><path d="M7 15a6.5 6.5 0 0 1 5 0 6.5 6.5 0 0 0 5 0"/>',
  fralda:'<path d="M3 7h18v2a9 9 0 0 1-18 0V7zM8 7v3M16 7v3"/>',
  xixi:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  coco:'<path d="M11 4c2 0 3.5 1.5 3.5 4h.164a2.5 2.5 0 0 1 2.196 3.32 3 3 0 0 1 1.615 3.063 3 3 0 0 1-1.299 5.607L17 20H7a3 3 0 0 1-1.474-5.613 3 3 0 0 1 1.615-3.062A2.5 2.5 0 0 1 9.336 8H9.5C11 8 12 6 11 4z"/>',
  sono:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  temp:'<path d="M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  med:'<path d="m10.5 20.5 10-10a5 5 0 1 0-7-7l-10 10a5 5 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  pump:'<path d="M4.5 3h15M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3M6 14h12"/>',
  nota:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  diario:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  foto:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3"/>',
  som:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  doc:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8"/>',
  pdf:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M12 18v-6M9 15l3 3 3-3"/>',
  stock:'<path d="M11 21.7a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7z"/><path d="M12 22V12M3.3 7 12 12l8.7-5"/>',
  saude:'<path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  vacina:'<path d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6"/>',
  tel:'<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  regua:'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
  cresc:'<path d="M22 7 13.5 15.5l-5-5L2 17"/><path d="M16 7h6v6"/>',
  aviso:'<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4M12 17h.01"/>',
  mais:'<path d="M12 5v14M5 12h14"/>',
  estrela:'<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  sorriso:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  riso:'<circle cx="12" cy="12" r="10"/><path d="M18 13a6 6 0 0 1-12 0Z"/><path d="M9 9h.01M15 9h.01"/>',
  roda:'<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8"/><path d="M21 3v5h-5"/>',
  banho:'<path d="M10 4 8 6M17 19v2M2 12h20M7 19v2"/><path d="M9 5 7.6 3.6A2.1 2.1 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  arvore:'<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17ZM12 22v-3"/>',
  dente:'<path d="M7 3C4.5 3 3 5 3 7.5c0 3 1.5 4 2 7 .4 2.5 1 6.5 2.5 6.5S9.5 17 12 17s3 4 4.5 4 2.1-4 2.5-6.5c.5-3 2-4 2-7C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3Z"/>',
  cadeira:'<path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3"/><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0zM5 18v2M19 18v2"/>',
  papa:'<path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9ZM7 21h10M19.5 12 22 6"/>',
  pata:'<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1Q6.5 17.5 4.5 16.8A3.5 3.5 0 0 1 5.5 10Z"/>',
  depe:'<circle cx="12" cy="5" r="1.5"/><path d="m9 20 3-6 3 6M6 8l6 2 6-2M12 10v4"/>',
  passos:'<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0ZM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4"/>',
  fala:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  aviao:'<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  vento:'<path d="M12.8 19.6A2 2 0 1 0 14 16H2M17.5 8a2.5 2.5 0 1 1 2 4H2M9.8 4.4A2 2 0 1 1 11 8H2"/>',
  ondas:'<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  grave:'<path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"/>',
  chuva:'<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M16 14v6M8 14v6M12 16v6"/>',
  coracao:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7ZM3.2 12h4.3l1-2 2 4 1.5-3h4"/>',
  shh:'<path d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7"/>',
  cal:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  relogio:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  editar:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>'
};
const bbG=(k,s)=>`<svg class="ic bbg" width="${s||20}" height="${s||20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BBG[k]||BBG.estrela}</svg>`;
// quadrado com cor, como os ícones das listas da app (Ajustes, Adicionar)
const bbTl=(k,tone,s)=>`<span class="bbico t-${tone||'bb'}" aria-hidden="true">${bbG(k,s||18)}</span>`;
const BBTONE={feed:'bb',mama:'bb',bib:'bb',sleep:'sl',sono:'sl',xixi:'xi',coco:'co',ambos:'co',diaper:'co',temp:'sh',med:'sh',pump:'bb',saude:'sh',vacina:'sh',doc:'ta',stock:'re',diary:'re'};

const bbPre=()=>{const p=BB();return !!(p&&p.extra&&p.extra.born===false)};
function bbAge(p){if(!p||!p.at)return '';if(p.extra&&p.extra.born===false){const d=Math.round((dayStart(ms(p.at))-dayStart(Date.now()))/DAY);return d>1?'nasce daqui a cerca de '+d+' dias':d===1?'data prevista: amanhã':d===0?'data prevista: hoje':'a data prevista foi há '+(-d)+(d===-1?' dia':' dias')}const d=Math.floor((dayStart(Date.now())-dayStart(ms(p.at)))/DAY);if(d<0)return 'ainda não nasceu';if(d===0)return 'nasceu hoje';if(d<14)return d+(d===1?' dia':' dias');if(d<60)return Math.floor(d/7)+' semanas'+(d%7?' e '+d%7+(d%7===1?' dia':' dias'):'');
  const a=lp(ms(p.at)),n=lp(Date.now());let mo=(n.y-a.y)*12+n.m-a.m;if(n.d<a.d)mo--;return mo<24?mo+' meses':Math.floor(mo/12)+' anos'}
const bbFeedSide=x=>{const s=(x.extra&&x.extra.seg)||[];return s.length?s[s.length-1].s:null};
const bbSides=x=>[...new Set(((x.extra&&x.extra.seg)||[]).map(y=>y.s))];
const bbRunning=t=>BL().find(x=>bbt(x)===t&&!x.end_at&&(t==='sleep'||(x.extra||{}).how==='mama'));
// tempo por lado numa mamada
function bbSegDur(x){const s=(x.extra&&x.extra.seg)||[],end=x.end_at?ms(x.end_at):Date.now(),o={E:0,D:0},pz=((x.extra&&x.extra.pz)||[]).map(p=>[ms(p.a),p.b?ms(p.b):end]);
  s.forEach((y,i)=>{const a=ms(y.a),b=i+1<s.length?ms(s[i+1].a):end;let d=Math.max(0,b-a);for(const [p,q] of pz)d-=Math.max(0,Math.min(b,q)-Math.max(a,p));o[y.s]+=Math.max(0,d)});return o}
function bbNextSide(){const l=BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='mama');const s=l&&bbFeedSide(l);return s==='E'?'D':s==='D'?'E':null}
function bbLabel(x){const e=x.extra||{};switch(e.t){
  case 'feed':if(e.how==='bib')return `Biberão${e.ml?' · '+e.ml+' ml':''}${e.lk==='form'?' · fórmula':e.lk==='mat'?' · leite materno':''}`;{const sd=bbSides(x);return `Mama · ${sd.length>1?sd.map(s=>SIDEs[s]).join(' → '):SIDE[sd[0]]||''}`}
  case 'diaper':{const d=DIAP[e.d]||DIAP.xixi;return d[1]+(e.cor?' · '+bbCorN(e.cor):'')+(e.tex?' · '+e.tex:'')+((e.ph||[]).length?' · com foto':'')}
  case 'sleep':return 'Sono';
  case 'temp':return `${String(e.c).replace('.',',')} °C`;
  case 'bath':return e.k==='esp'?'Banho de esponja':'Banho';
  case 'med':return `${e.n||'Medicamento'}${e.dose?' · '+e.dose:''}`;
  case 'pump':return `${e.src==='copo'?'Leite do copo':'Extração'}${e.ml?' · '+e.ml+' ml':''}${e.sd&&BBSD[e.sd]&&e.src!=='copo'?' · '+BBSD[e.sd]:''}${e.st&&e.st!=='logo'?' · '+BBST[e.st].toLowerCase():''}`}
  return x.title}
function bbLog(extra,title,at,end){const it={id:rid(),kind:'baby',title:title||'Registo',at:toIso(at||Date.now()),end_at:end?toIso(end):null,alerts:[],extra};put(it,true);if(extra.t==='feed')bbFeedNotifySync();return it}
function bbUndoNew(it,msg){render();toast(msg,()=>{S.items.delete(it.id);OB[it.id]={op:'del',g:++G};persist();flushSoon();if(bbt(it)==='feed')bbFeedNotifySync();render()})}
function bbSaveProf(p){put(p,true)}
function bbStop(t,when){const r=bbRunning(t);if(!r)return null;const n=snap(r);n.end_at=toIso(Math.max(ms(n.at)+MIN/2,when||Date.now()));put(n,true);return n}

/* --- ações rápidas --- */
function bbMama(side){
  const r=bbRunning('feed');
  if(r){if(bbFeedSide(r)===side)return;const n=snap(r);n.extra={...n.extra,seg:[...(n.extra.seg||[]),{s:side,a:toIso(Date.now())}]};put(n);toast('Trocou para a '+SIDE[side].toLowerCase());return}
  const sl=bbStop('sleep');
  const it=bbLog({t:'feed',how:'mama',seg:[{s:side,a:toIso(Date.now())}]},'Mama');
  bbUndoNew(it,'Mamada a começar · '+SIDE[side].toLowerCase()+(sl?' · sono terminado':''));
}
function bbFeedEnd(){const n=bbStop('feed');if(!n)return;render();const d=bbSegDur(n);toast('Mamada de '+bbDur(ms(n.end_at)-ms(n.at))+(d.E&&d.D?` (esq. ${bbDur(d.E)}, dir. ${bbDur(d.D)})`:''))}
function bbSleep(){if(bbRunning('sleep')){const n=bbStop('sleep');render();if(n)toast('Dormiu '+bbDur(ms(n.end_at)-ms(n.at)));return}const it=bbLog({t:'sleep'},'Sono');bbUndoNew(it,'A dormir')}
function bbDiaper(d){const it=bbLog({t:'diaper',d},'Fralda'),a=bbStockCheck(true);bbUndoNew(it,DIAP[d][1]+' registado'+bbShopTxt(a));if(bbPoo(it)&&lget('bbdask')!=='0')bbDiaDet(it.id)}

/* --- folhas --- */
function bbBottleSheet(){const lk=lget('bblk')||'form',last=BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='bib'),dm=last&&last.extra.ml;
  sheet(shHead('Biberão')+`<label class="f">Leite</label><div class="seg bbseg">${[['form','Fórmula'],['mat','Materno']].map(([k,l])=>`<button data-act="bblk" data-k="${k}" aria-pressed="${lk===k}">${l}</button>`).join('')}</div>
  ${(()=>{const R=bbReserve();return R.tot?`<div id="bbresw"${lk==='mat'?'':' hidden'}><label class="f">Leite da reserva (${R.tot} ml)?</label><div class="seg bbseg">${[['1','Da reserva'],['0','Acabado de tirar']].map(([k,l])=>`<button data-act="bbbres" data-k="${k}" aria-pressed="${(lget('bbbres')??'1')===k}">${l}</button>`).join('')}</div></div>`:''})()}
  <label class="f">Quantidade (ml)</label><div class="bbml">${[30,60,90,120,150,180].map(v=>`<button class="${dm===v?'on':''}" data-act="bbbib" data-v="${v}">${v}</button>`).join('')}</div>
  <div class="addbar" style="margin:10px 0 0"><input id="bbmli" type="number" inputmode="numeric" min="5" max="400" placeholder="Outra quantidade" value=""><button class="btn y" data-act="bbbib">Registar</button></div>
  <p class="note" style="margin-top:10px">Regista agora. Para outra hora, toca no registo depois de o criar.</p>`)}
function bbTempSheet(){const l=BL().find(x=>bbt(x)==='temp'),v=l&&Date.now()-ms(l.at)<DAY?+l.extra.c:37;
  sheet(shHead('Temperatura')+`<div class="bbtemp"><button data-act="bbtd" data-d="-0.1" aria-label="Menos">${bbI('minus')}</button><output id="bbtv">${v.toFixed(1).replace('.',',')}</output><span>°C</span><button data-act="bbtd" data-d="0.1" aria-label="Mais">${bbI('plus')}</button></div>
  <div class="bbml" style="margin-top:6px">${[-0.5,-0.2,0.2,0.5].map(d=>`<button data-act="bbtd" data-d="${d}">${d>0?'+':'−'}${String(Math.abs(d)).replace('.',',')}</button>`).join('')}</div>
  <p class="note" id="bbtn" style="margin-top:12px"></p><div class="actions"><button class="btn y" data-act="bbtsave">Registar</button></div>`);bbTempNote()}
function bbTempNote(){const o=$('#bbtv'),n=$('#bbtn');if(!o||!n)return;const v=parseFloat(o.textContent.replace(',','.'));o.classList.toggle('hot',v>=38);n.textContent=v>=38?'Em caso de dúvida, liga para o SNS 24 (808 24 24 24) ou para o pediatra.':''}
// próxima toma possível, segundo o intervalo que os pais escreveram
function bbMedInfo(m){const gs=BL().filter(x=>bbt(x)==='med'&&x.extra.m===m.id),last=gs[0],n24=gs.filter(x=>ms(x.at)>Date.now()-DAY).length;
  const next=last&&m.h?ms(last.at)+m.h*3600000:null;let nx24=null;if(m.max&&n24>=m.max){const old=gs.filter(x=>ms(x.at)>Date.now()-DAY);nx24=ms(old[old.length-1].at)+DAY}
  const when=Math.max(next||0,nx24||0)||null;return {last,n24,when:when&&when>Date.now()?when:null}}
function bbMedSheet(){const p=BB(),meds=(p.extra&&p.extra.meds)||[];
  const rows=meds.map(m=>{const i=bbMedInfo(m),rem=i.when&&all('reminder').find(r=>!r.done_at&&r.extra&&r.extra.bbmed===m.id&&Math.abs(ms(r.at)-i.when)<MIN*2);
    return `<div class="bbmr"><div class="bbmt"><b>${esc(m.n)}</b><small>${esc([m.dose,m.h?'intervalo '+String(m.h).replace('.',',')+' h':'',m.max?'máx. '+m.max+' em 24 h':''].filter(Boolean).join(' · ')||'Sem dose nem intervalo')}</small>
    <small>${i.last?'Última: '+relDay(ms(i.last.at)).toLowerCase()+' às '+hm(ms(i.last.at))+' ('+bbAgo(ms(i.last.at))+')'+(i.n24?' · '+i.n24+' em 24 h':''):'Ainda sem tomas registadas'}</small>
    ${i.when?`<small class="bbwait">Próxima a partir de ${relDay(i.when)==='Hoje'?'':relDay(i.when).toLowerCase()+' '}${hm(i.when)}</small>`:''}</div>
    <div class="bbma">${i.when?`<button class="sbtn" data-act="bbmrem" data-m="${esc(m.id)}" ${rem?'disabled':''}>${bbI('bell')}${rem?'Avisa às '+hm(i.when):'Avisar'}</button>`:''}<button class="sbtn y" data-act="bbmgive" data-m="${esc(m.id)}">Dar agora</button></div></div>`}).join('');
  sheet(shHead('Medicamentos')+(rows||'<p class="note" style="margin:14px 0">Ainda não há medicamentos. Junta os que o pediatra indicou, com a dose e o intervalo mínimo entre tomas.</p>')+`<div id="bbmc"></div>
  <div class="actions"><button class="btn" data-act="bbmed" style="flex:1">${bbI('plus')} Juntar medicamento</button>${meds.length?`<button class="btn" data-act="bbmeds">${bbI('edit')}</button>`:''}</div>`)}
function bbMedEdit(id){const p=BB(),m=((p.extra&&p.extra.meds)||[]).find(x=>x.id===id)||{};
  sheet(shHead(m.id?'Editar medicamento':'Novo medicamento')+`<label class="f" for="bbmn">Nome</label><input id="bbmn" value="${esc(m.n||'')}" placeholder="Ex.: Paracetamol xarope" maxlength="60">
  <label class="f" for="bbmd">Dose</label><input id="bbmd" value="${esc(m.dose||'')}" placeholder="Como indicado pelo pediatra" maxlength="40">
  <div class="row2"><div><label class="f" for="bbmh">Intervalo mínimo (h)</label><input id="bbmh" type="number" inputmode="decimal" min="0.5" max="48" step="0.5" value="${m.h||''}"></div><div><label class="f" for="bbmx">Máx. em 24 h</label><input id="bbmx" type="number" inputmode="numeric" min="1" max="12" value="${m.max||''}"></div></div>
  <p class="note" style="margin-top:10px">Usa os valores do pediatra ou do folheto. A app só avisa se tentarem dar antes do intervalo ou acima do máximo.</p><p class="err" id="bbmerr" role="alert"></p>
  <div class="actions">${m.id?`<button class="btn r" data-act="bbmdel" data-m="${esc(m.id)}">Apagar</button>`:''}<button class="btn y" data-act="bbmsave" data-m="${esc(m.id||'')}">Guardar</button></div>`)}
function bbMedList(){const p=BB(),meds=(p.extra&&p.extra.meds)||[];sheet(shHead('Editar medicamentos')+`<div class="list" style="box-shadow:none;padding:0">${meds.map(m=>`<div class="it"><button class="bd" data-act="bbmed" data-m="${esc(m.id)}"><b>${esc(m.n)}</b><small>${esc(m.dose||'')}</small></button><span class="av2">${bbI('chevr')}</span></div>`).join('')}</div><div class="actions"><button class="btn" data-act="bbmeds0" style="flex:1">Voltar</button></div>`)}
function bbGive(mid,force){const p=BB(),m=((p.extra&&p.extra.meds)||[]).find(x=>x.id===mid);if(!m)return;const i=bbMedInfo(m);
  if(i.when&&!force){const c=$('#bbmc');if(c){c.innerHTML=`<div class="cfm bbcfm"><span>${i.last&&m.max&&i.n24>=m.max?`Já deram ${i.n24} tomas nas últimas 24 h (máx. ${m.max}).`:`Ainda não passou o intervalo de ${String(m.h).replace('.',',')} h desde a última toma (${hm(ms(i.last.at))}).`} Registar mesmo assim?</span><span class="acts"><button class="sbtn" data-act="bbmcx">Cancelar</button><button class="sbtn y" data-act="bbmgive" data-m="${esc(mid)}" data-f="1">Registar</button></span></div>`;c.scrollIntoView({block:'nearest'})}return}
  const it=bbLog({t:'med',m:m.id,n:m.n,dose:m.dose||''},m.n);closeSheet(true);bbUndoNew(it,m.n+' registado'+(m.h?' · próxima a partir das '+hm(Date.now()+m.h*3600000):''))}
function bbMedRem(mid){const p=BB(),m=((p.extra&&p.extra.meds)||[]).find(x=>x.id===mid);if(!m)return;const i=bbMedInfo(m);if(!i.when)return;
  put({id:rid(),kind:'reminder',title:`${m.n}: já pode dar a ${p.title}`,at:toIso(i.when),alerts:[],extra:{bbmed:m.id}},true);toast('Avisa os dois às '+hm(i.when));bbMedSheet()}

/* --- stock (fraldas, leite, toalhitas…) --- */
function bbStockInfo(s){const since=ms(s.at),now=Date.now(),W=s.use==='fralda'?3:7,D7=now-W*DAY; // as fraldas mudam depressa: conta o ritmo dos últimos 3 dias
  const evs=s.use==='fralda'?BL().filter(x=>bbt(x)==='diaper'):s.use==='bib'?BL().filter(x=>bbt(x)==='feed'&&x.extra.how==='bib'&&x.extra.lk!=='mat'):[];
  const used=s.use==='dia'?(s.per||0)*(now-since)/DAY:evs.filter(x=>ms(x.at)>=since).length;
  let rate=s.use==='dia'?(s.per||0):0;if(s.use!=='dia'){const r=evs.filter(x=>ms(x.at)>=D7),first=evs.length?ms(evs[evs.length-1].at):now,span=Math.max(1,Math.min(W,(now-Math.max(first,D7))/DAY));rate=r.length>=3?r.length/span:0}
  const left=Math.max(0,Math.round((s.n||0)-used)),days=rate?left/rate:null;return {left,rate,days,today:evs.filter(x=>ms(x.at)>=dayStart(now)).length,end:days!=null?now+days*DAY:null,low:days!=null&&days<=(s.warn||4)||(s.n>0&&left===0)}}
const bbUnit=s=>s.use==='fralda'?'fraldas':s.use==='bib'?'biberões':'unid.';
function bbStockLine(s){const i=bbStockInfo(s);return `${i.left} ${bbUnit(s)}${i.days!=null?' · dá para '+(i.days<1?'menos de 1 dia':Math.floor(i.days)+(Math.floor(i.days)===1?' dia':' dias')):''}`}
function bbToShop(sid,quiet){const p=BB(),s=((p.extra&&p.extra.stock)||[]).find(x=>x.id===sid);if(!s)return false;
  const ex=findShop(s.t,null,false);if(ex&&!ex.done_at){if(!quiet)toast('«'+s.t+'» já está nas compras');return false}
  if(ex){const n=snap(ex);n.done_at=null;put(n,true)}else put({id:rid(),kind:'shop',title:s.t,qty:'',section:guessSec(s.t),alerts:[]},true);
  const np=snap(p);np.extra={...np.extra,stock:np.extra.stock.map(x=>x.id===sid?{...x,added:toIso(Date.now())}:x)};bbSaveProf(np);
  if(!quiet){render(true);toast('«'+s.t+'» juntado às compras')}return true}
// junta sozinho às compras quando falta pouco (se o artigo tiver essa opção), no máximo uma vez a cada 2 dias
function bbStockCheck(silent){const p=BB(),out=[];if(!p)return out;for(const s of (p.extra&&p.extra.stock)||[]){if(!s.auto)continue;const i=bbStockInfo(s);if(i.low&&!(s.added&&Date.now()-ms(s.added)<2*DAY)&&bbToShop(s.id,true))out.push(s.t)}if(out.length&&!silent)toast('Falta pouco: «'+out[0]+'» juntado às compras');return out}
const bbShopTxt=a=>a.length?' · «'+a[0]+'» juntado às compras':'';
const bbStD=t=>{const p=lp(t),r=relDay(t);return r==='Hoje'||r==='Amanhã'?r.toLowerCase():DSS[p.wd]+', '+p.d+' '+MC[p.m-1]};
const bbStN=v=>String(Math.round(v*10)/10).replace('.',',');
// anel: quanto resta desde a última contagem
function bbStRing(s,i){const n=Math.max(s.n||0,i.left,1),f=Math.min(100,i.left/n*100),C=2*Math.PI*36;
  return `<span class="bbsxr${i.low?' low':''}" aria-hidden="true"><svg viewBox="0 0 84 84"><circle class="tr" cx="42" cy="42" r="36"/><g transform="rotate(-90 42 42)">${f>0?`<circle class="on" cx="42" cy="42" r="36" stroke-dasharray="${(C*f/100).toFixed(1)} ${C.toFixed(1)}"/>`:''}</g></svg><b>${i.left}</b><small>${bbUnit(s)}</small></span>`}
function bbStCard(s){const i=bbStockInfo(s),inl=findShop(s.t,null,true),D=i.days==null?null:Math.floor(i.days),wa=i.end!=null?i.end-(s.warn||4)*DAY:null;
  const h=!i.left?'Acabou':D==null?'Ainda sem ritmo':D<1?'Dá para menos de 1 dia':'Dá para '+D+(D===1?' dia':' dias');
  const sub=!i.left?'Acerta a quantidade se ainda houver':D==null?'Ao fim de 3 registos a app diz até quando dá':'Até '+bbStD(i.end);
  const c=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`;
  return `<div class="bbsxc" data-sid="${esc(s.id)}"><div class="bbsxt">${bbStRing(s,i)}<div class="tx"><b>${esc(s.t)}</b><span class="${i.low?'low':''}">${h}</span><small>${sub}</small></div><button class="bbsxe" data-act="bbsed" data-s="${esc(s.id)}" aria-label="Editar ${esc(s.t)}">${bbI('edit')}</button></div>
    <div class="bbsxs">${s.use==='dia'?'':c('Hoje',i.today)}${c('Por dia',i.rate?(s.use==='dia'?'':'≈ ')+bbStN(i.rate):'—')}${c(s.auto?'Entra na lista':'Aviso',inl?'já está':i.low?'agora':wa!=null?bbStD(wa):'—')}</div>
    <div class="bbsxa"><button class="btn" data-act="bbsshop" data-s="${esc(s.id)}" ${inl?'disabled':''}>${bbI(inl?'chk':'cart')}${inl?'Nas compras':'Pôr nas compras'}</button><button class="btn y" data-act="bbsadd" data-s="${esc(s.id)}">${bbI('plus')}Comprei</button></div></div>`}
function bbStockSheet(){const p=BB(),ss=((p.extra&&p.extra.stock)||[]).map(s=>[s,bbStockInfo(s)]).sort((a,b)=>(b[1].low-a[1].low)||((a[1].days??1e9)-(b[1].days??1e9))).map(x=>x[0]);
  const u=k=>ss.some(s=>s.use===k),nt=[u('fralda')?'Cada fralda registada desconta uma, também as secas.':'',u('bib')?'Cada biberão de fórmula registado desconta um.':''].filter(Boolean).join(' ');
  sheet(shHead('Stock do bebé')+(ss.length?ss.map(bbStCard).join(''):`<div class="bbsx0">${bbG('stock',30)}<b>Ainda não há nada no stock</b><span>Diz quantas fraldas têm em casa. A app desconta as que registam e avisa antes de acabarem.</span></div>`)+
  `<button class="btn bbsxn${ss.length?'':' y'}" data-act="bbsed">${bbI('plus')}${ss.length?'Juntar outro artigo':'Juntar artigo'}</button>${nt?`<p class="note bbsxf">${nt}</p>`:''}`)}
function bbStockEdit(id){const p=BB(),s=((p.extra&&p.extra.stock)||[]).find(x=>x.id===id),nw=!s,x=s||{use:'fralda',warn:4,auto:true},i=s?bbStockInfo(s):{left:''};
  sheet(shHead(nw?'Novo artigo':'Editar artigo')+`<label class="f" for="bbst">Nome (como na lista de compras)</label><input id="bbst" value="${esc(x.t||'')}" placeholder="Ex.: Fraldas Dodot T2" maxlength="60">
  <label class="f">Gasta-se com</label><div class="seg bbseg">${[['fralda','Fraldas'],['bib','Biberões'],['dia','Por dia']].map(([k,l])=>`<button data-act="bbsuse" data-k="${k}" aria-pressed="${x.use===k}">${l}</button>`).join('')}</div>
  <div class="row2"><div><label class="f" for="bbsn">Quantas há agora</label><input id="bbsn" type="number" inputmode="numeric" min="0" max="5000" value="${i.left}" placeholder="${x.use==='bib'?'Biberões que dá':'Ex.: 44'}"></div><div id="bbspw"${x.use==='dia'?'':' hidden'}><label class="f" for="bbsp">Quantas por dia</label><input id="bbsp" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" value="${x.per||''}"></div><div id="bbswb"${x.use==='dia'?' hidden':''}><label class="f" for="bbsw">Avisar com (dias)</label><input id="bbsw" type="number" inputmode="numeric" min="1" max="30" value="${x.warn||4}"></div></div>
  <label class="tgl"><span>Juntar sozinho às compras<small>Quando faltar pouco</small></span><input type="checkbox" id="bbsa"${x.auto?' checked':''}><i></i></label>
  <p class="note" id="bbsnt">${x.use==='bib'?'Para leite em pó, conta em biberões (ex.: uma lata que dá para 30 biberões = 30).':''}</p><p class="err" id="bbserr" role="alert"></p>
  <div class="actions">${nw?'':`<button class="btn r" data-act="bbsdel" data-s="${esc(s.id)}">Apagar</button>`}<button class="btn y" data-act="bbssave" data-s="${esc(nw?'':s.id)}" data-u="${esc(x.use)}">Guardar</button></div>`)}
function bbStockArrive(id){const p=BB(),s=((p.extra&&p.extra.stock)||[]).find(x=>x.id===id),c=document.querySelector(`.bbsxc[data-sid="${CSS.escape(id)}"]`);if(!s||!c)return;
  const i=bbStockInfo(s),U=bbUnit(s),box=c.querySelector('.bbsxa');box.className='bbsxq';
  box.innerHTML=`<label for="bbsq">${s.use==='bib'?'Quantos biberões dá o que compraste?':'Quantas compraste?'}</label><div class="r"><input id="bbsq" type="number" inputmode="numeric" min="1" max="5000" value="${s.pk||''}" placeholder="Ex.: ${s.use==='bib'?30:44}"><button class="btn y" data-act="bbsaddgo" data-s="${esc(id)}">Somar</button></div><small id="bbsqt"></small>`;
  const q=$('#bbsq'),t=$('#bbsqt'),f=()=>{const v=parseInt(q.value);t.textContent=v>0?`${i.left} + ${v} = ${i.left+v} ${U}${i.rate?' · dá para '+Math.floor((i.left+v)/i.rate)+' dias':''}`:'Agora há '+i.left+' '+U};
  q.oninput=f;f();setTimeout(()=>{q.focus();q.select();box.scrollIntoView({block:'nearest'})},50)}

/* --- perfil --- */
function bbProfSheet(){const p=BB();
  sheet(shHead(p?'Bebé':'Ativar o separador Bebé')+`${p?'':'<p class="note" style="margin-top:8px">Mamadas, fraldas, sono, febre e medicamentos, partilhados entre os dois e a tempo real.</p>'}
  <label class="f" for="bbpn">Nome</label><input id="bbpn" value="${esc(p?p.title:'')}" placeholder="Nome do bebé" maxlength="40" autocomplete="off">
  <label class="f">Já nasceu?</label><div class="seg bbseg" id="bbpbn">${[['0','Ainda não'],['1','Já nasceu']].map(([k,l])=>`<button data-act="bbpbn" data-k="${k}" aria-pressed="${(p&&p.extra&&p.extra.born===false?'0':'1')===k}">${l}</button>`).join('')}</div>
  <label class="f" for="bbpd" id="bbpdl">${p&&p.extra&&p.extra.born===false?'Data prevista do parto':'Data de nascimento'}</label><input id="bbpd" type="date" value="${p&&p.at?ymd(ms(p.at)):ymd(Date.now())}">
  <label class="f">Menina ou menino</label><div class="seg bbseg" id="bbpsx">${[['f','Menina'],['m','Menino']].map(([k,l])=>`<button data-act="bbpsx" data-k="${k}" aria-pressed="${!!(p&&p.extra&&p.extra.sex===k)}">${l}</button>`).join('')}</div><p class="note" style="margin-top:6px">Só para as curvas de crescimento da OMS.</p>
  <p class="err" id="bbperr" role="alert"></p>
  <div class="actions"><button class="btn y" data-act="bbpsave">${p?'Guardar':'Ativar'}</button></div>
  ${p?`<button class="link" data-act="bbhide" style="margin:14px 2px 0">Esconder o separador neste telemóvel</button>`:''}`)}

/* --- editar um registo --- */
function bbEdit(id){const x=S.items.get(id);if(!x)return;if(bbt(x)==='feed'&&(x.extra||{}).how==='mama'&&(x.extra.seg||[]).length)return bbFeedEdit(id);const e=x.extra||{},t=e.t,a=ms(x.at),b=x.end_at?ms(x.end_at):null,sd=bbSides(x);
  // biberão: dá para dizer que veio do frio (o do copo coletor muda-se na mamada)
  const bib=t==='feed'&&e.how==='bib',cold=bib&&e.src!=='copo';if(cold){const rs=e.res&&e.rs,k=rs&&rs[0]&&rs[0][0];S.bbEb={ex:id,lk:e.lk==='mat'?(e.res?'res':'mat'):'form',ml:e.ml||0,q:rs?(k&&bbReserve(id).L.some(q=>q.x.id===k)?k:'no'):null}}
  const sideOpt=t==='feed'&&e.how==='mama'?`<label class="f">Lado</label><div class="seg bbseg" id="bbes">${[['E','Esq.'],['D','Dir.'],['ED','Esq. → dir.'],['DE','Dir. → esq.']].map(([k,l])=>`<button data-act="bbes" data-k="${k}" aria-pressed="${sd.join('')===k}">${l}</button>`).join('')}</div>`+`<button class="sbtn bbsrc" data-act="bbadj" data-id="${esc(id)}">${bbI('clock')}Acertar o tempo de cada lado</button><label class="f" for="bbecup">Copo coletor (ml)</label><input id="bbecup" type="number" inputmode="numeric" min="0" value="${e.cup||''}" placeholder="0">`:'';
  const f=cold?`<label class="f" for="bbeml">ml</label><input id="bbeml" type="number" inputmode="numeric" value="${e.ml||''}"><label class="f">Leite</label><div class="seg bbseg">${[['form','Fórmula'],['mat','Materno'],['res','Do frio']].map(([k,l])=>`<button data-act="bbelk" data-k="${k}" aria-pressed="${S.bbEb.lk===k}">${l}</button>`).join('')}</div>${bbColdBox('bbEb')}`
    :bib?`<div class="row2"><div><label class="f" for="bbeml">ml</label><input id="bbeml" type="number" inputmode="numeric" value="${e.ml||''}"></div><div><label class="f">Leite</label><div class="seg bbseg">${[['form','Fórmula'],['mat','Materno']].map(([k,l])=>`<button data-act="bbelk" data-k="${k}" aria-pressed="${(e.lk||'form')===k}">${l}</button>`).join('')}</div></div></div>`
    :t==='pump'?`<label class="f" for="bbeml">ml</label><input id="bbeml" type="number" inputmode="numeric" value="${e.ml||''}"><label class="f">Onde fica</label><div class="seg bbseg">${Object.entries(BBST).map(([k,l])=>`<button data-act="bbest" data-k="${k}" aria-pressed="${(e.st||'logo')===k}">${l}</button>`).join('')}</div>`
    :t==='diaper'?`<label class="f">Tipo</label><div class="seg bbseg">${Object.entries(DIAP).map(([k,v])=>`<button data-act="bbed" data-k="${k}" aria-pressed="${e.d===k}">${{ambos:'Os dois',seca:'Seca'}[k]||v[1]}</button>`).join('')}</div><button class="sbtn bbsrc"${bbPoo(x)?'':' hidden'} data-act="bbddet" data-id="${esc(id)}">${bbG('coco',16)}Cor, textura e foto${e.cor?' · '+bbCorN(e.cor):''}${(e.ph||[]).length?' · com foto':''}</button>`
    :t==='bath'?`<label class="f">Como foi</label><div class="seg bbseg" id="bbebk">${BBBATH.map(([k,l])=>`<button data-act="bbbathk" data-k="${k}" aria-pressed="${(e.k||'banho')===k}">${l}</button>`).join('')}</div>`
    :t==='temp'?`<label class="f" for="bbec">Temperatura (°C)</label><input id="bbec" type="number" inputmode="decimal" step="0.1" min="34" max="43" value="${e.c}">`
    :t==='med'?`<label class="f" for="bbedo">Dose</label><input id="bbedo" value="${esc(e.dose||'')}" maxlength="40">`:'';
  const hasEnd=t==='sleep'||(t==='feed'&&e.how==='mama');
  const dI=`<label class="f" for="bbed1">${hasEnd?(t==='sleep'?'Adormeceu no dia':'Começou no dia'):'Dia'}</label><input id="bbed1" type="date" value="${ymd(a)}">`,tI=`<label class="f" for="bbet1">${hasEnd?'Às':'Hora'}</label><input id="bbet1" type="time" value="${hm(a)}">`;
  sheet(shHead(esc(bbLabel(x)))+(hasEnd?`${dI}<div class="row2"><div>${tI}</div><div><label class="f" for="bbet2">${t==='sleep'?'Acordou':'Terminou'}</label><input id="bbet2" type="time" value="${b?hm(b):''}"></div></div>`:`<div class="row2"><div>${dI}</div><div>${tI}</div></div>`)+`
  ${sideOpt}${f}<label class="f" for="bben">Notas</label><input id="bben" value="${esc(x.notes||'')}" maxlength="200" placeholder="Opcional">
  <p class="note" style="margin-top:10px">Registado por ${esc(nm(x.created_by))}.</p><p class="err" id="bbeerr" role="alert"></p>
  <div class="actions"><button class="btn r" data-act="bbedel" data-id="${esc(id)}">Apagar</button><button class="btn y" data-act="bbesave" data-id="${esc(id)}">Guardar</button></div>`)}
function bbEditSave(id){const x=S.items.get(id);if(!x)return;const n=snap(x),e=n.extra={...(n.extra||{})},err=$('#bbeerr');
  const a=fromYmd($('#bbed1').value,$('#bbet1').value);if(!$('#bbed1').value||!$('#bbet1').value||isNaN(a)){err.textContent='Escolhe o dia e a hora.';return}
  if(a>Date.now()+5*MIN){err.textContent='A hora não pode ser no futuro.';return}
  const dt=a-ms(n.at);n.at=toIso(a);
  if(e.t==='bath'){const bk=document.querySelector('#bbebk [aria-pressed=true]');if(bk)e.k=bk.dataset.k}
  const t2=$('#bbet2');if(t2){if(t2.value){let b=fromYmd($('#bbed1').value,t2.value);if(b<=a)b+=DAY;if(b>Date.now()+5*MIN){err.textContent='A hora do fim não pode ser no futuro.';return}n.end_at=toIso(b)}else n.end_at=x.end_at?toIso(Math.max(ms(x.end_at)+dt,a+MIN)):null}
  if(e.seg){const pk=(document.querySelector('#bbes [aria-pressed=true]')||{}).dataset,k=pk&&pk.k;const end=n.end_at?ms(n.end_at):Date.now();
    if(k&&k!==bbSides(x).join(''))e.seg=k.length===1?[{s:k,a:n.at}]:[{s:k[0],a:n.at},{s:k[1],a:toIso(a+(end-a)/2)}];else e.seg=e.seg.map(y=>({...y,a:toIso(ms(y.a)+dt)}))}
  const ml=$('#bbeml');if(ml)e.ml=Math.max(0,parseInt(ml.value)||0)||null;
  const cu=$('#bbecup');if(cu){const v=Math.max(0,parseInt(cu.value)||0);if(v)e.cup=v;else delete e.cup}
  if(e.pz&&dt)e.pz=e.pz.map(p=>({a:toIso(ms(p.a)+dt),b:p.b?toIso(ms(p.b)+dt):null}));
  const lk=document.querySelector('.sheet [data-act=bbelk][aria-pressed=true]');if(lk){const k=lk.dataset.k,o=S.bbEb;if(k==='res'&&o){const was=x.extra.res&&x.extra.lk==='mat';e.lk='mat';e.res=true;o.ml=e.ml||0;
    if(!was||o.ch||o.ml!==(x.extra.ml||0))e.rs=bbColdTake(o)}else{e.lk=k;delete e.res;delete e.rs}}
  const dd=document.querySelector('.sheet [data-act=bbed][aria-pressed=true]');if(dd)e.d=dd.dataset.k;
  const es=document.querySelector('.sheet [data-act=bbest][aria-pressed=true]');if(es)e.st=es.dataset.k;
  const c=$('#bbec');if(c){const v=parseFloat(c.value.replace(',','.'));if(!(v>=34&&v<=43)){err.textContent='Temperatura entre 34 e 43 °C.';return}e.c=Math.round(v*10)/10}
  const dose=$('#bbedo');if(dose)e.dose=dose.value.trim();
  n.notes=$('#bben').value.trim();put(n,true);if(e.t==='feed')bbFeedNotifySync();closeSheet();toast('Registo atualizado')}

/* --- ecrã --- */
function bbToday(){const t0=dayStart(Date.now()),now=Date.now(),L=BL().filter(x=>ms(x.at)>=t0-DAY);
  const fe=L.filter(x=>bbIsFeed(x)&&ms(x.at)>=t0),di=L.filter(x=>bbt(x)==='diaper'&&ms(x.at)>=t0);
  const sl=L.filter(x=>bbt(x)==='sleep').reduce((s,x)=>s+Math.max(0,Math.min(x.end_at?ms(x.end_at):now,now)-Math.max(ms(x.at),t0)),0);
  const ml=fe.reduce((s,x)=>s+((x.extra.how==='bib'&&x.extra.ml)||0),0);
  return {fe:fe.length,ml,di:di.length,co:di.filter(bbPoo).length,sl}}
function bbLast(t,f){return BL().find(x=>bbt(x)===t&&(!f||f(x)))}
// o leite do copo coletor dado no biberão faz parte da mamada: não conta como mamada nova
const bbIsCup=x=>bbt(x)==='feed'&&(x.extra||{}).src==='copo';
const bbIsFeed=x=>bbt(x)==='feed'&&!bbIsCup(x);
// leite do copo guardado na reserva (frigorífico ou congelador)
function bbCupRes(f){if(!f)return null;return BL().find(y=>bbt(y)==='pump'&&(y.extra||{}).src==='copo'&&y.extra.of===f.id)||null}
// '' = ainda ninguém disse o que se fez ao leite; 'nada' = não foi usado (extra.cupn); 'div' = uma parte no biberão e o resto na reserva
const bbCupDest=f=>{const b=bbCupOf(f),r=bbCupRes(f);return b&&r?'div':b?'bib':r?'res':(f.extra||{}).cupn?'nada':''};
// escondido na lista porque aparece no cartão da mamada; se a mamada foi apagada, volta a aparecer sozinho
const bbIsLinked=x=>{const e=x.extra||{};return e.src==='copo'&&(!e.of||S.items.has(e.of))};
// aplica o destino do leite do copo: biberão, reserva, os dois (bm = ml do biberão) ou nada; devolve o necessário para desfazer
function bbCupApply(f,ml,dest,st,bm){const mb=dest==='bib'?ml:dest==='div'?Math.max(0,Math.min(ml,bm||0)):0,mr=dest==='res'?ml:dest==='div'?ml-mb:0;const at=(f.end_at?ms(f.end_at):Date.now())+MIN,ch={add:[],old:[]},b=bbCupOf(f),r=bbCupRes(f);
  const upd=(it,fn)=>{ch.old.push(snap(it));const n=snap(it);fn(n);put(n,true)},del=it=>{ch.old.push(snap(it));S.items.delete(it.id);OB[it.id]={op:'del',g:++G}};
  if(mb>0){if(b)upd(b,n=>{n.at=toIso(at);n.extra={...n.extra,ml:mb,of:f.id}});else ch.add.push(bbLog({t:'feed',how:'bib',ml:mb,lk:'mat',src:'copo',of:f.id},'Biberão',at))}else if(b)del(b);
  if(mr>0){if(r)upd(r,n=>{n.at=toIso(at);n.extra={...n.extra,ml:mr,st:st||n.extra.st||'frig'}});else ch.add.push(bbLog({t:'pump',ml:mr,sd:'A',st:st||'frig',src:'copo',of:f.id},'Extração',at))}else if(r)del(r);
  const no=dest==='nada'&&ml>0;if(!!(f.extra||{}).cupn!==no)upd(f,n=>{n.extra={...n.extra};if(no)n.extra.cupn=1;else delete n.extra.cupn});
  persist();flushSoon();return ch}
// minutos de cada lado, pela ordem, e o total: a soma dos lados dá sempre o total mostrado
function bbFeedMins(x){const e=x.extra||{},s=e.seg||[],now=Date.now(),b=x.end_at?ms(x.end_at):now;
  const per=s.map((y,i)=>{const a=ms(y.a),p=i+1<s.length?ms(s[i+1].a):b;let v=p-a;for(const q of e.pz||[])v-=Math.max(0,Math.min(p,q.b?ms(q.b):b)-Math.max(a,ms(q.a)));return [y.s,Math.round(Math.max(0,v)/MIN)]});
  const o={E:0,D:0};per.forEach(([k,v])=>{o[k]+=v});return {per,tot:s.length?o.E+o.D:Math.round((b-ms(x.at))/MIN),E:o.E,D:o.D}}
const bbMinT=m=>bbDur(m*MIN);
function bbCupUndo(ch){ch.add.forEach(it=>{S.items.delete(it.id);OB[it.id]={op:'del',g:++G}});ch.old.forEach(o=>put(o,true));persist();flushSoon()}
function bbCupOf(f){if(!f||!f.end_at)return null;const e=ms(f.end_at);return BL().find(y=>bbIsCup(y)&&(y.extra.of===f.id||(!y.extra.of&&ms(y.at)>=e-5*MIN&&ms(y.at)<=e+20*MIN)))||null}
function bbStat(compact){const now=Date.now(),lf=bbLast('feed'),ld=bbLast('diaper'),ls=bbLast('sleep'),rs=bbRunning('sleep');
  const c=(lb,v,sub,since)=>`<div class="bbst"><small>${lb}</small><b${since?` data-ago="${since}"`:''}>${v}</b><span>${sub}</span></div>`;
  const nx=bbNextSide(),rf=bbRunning('feed');
  // com o círculo da próxima mamada, os cartões mostram o que ele não mostra
  if(compact)return `<div class="bbsts">${c('Fralda',ld?bbAgo(ms(ld.at)):'—',ld?DIAP[ld.extra.d][1].toLowerCase():'sem registos',ld?ms(ld.at):0)}${c('Mama a seguir',nx?SIDE[nx]:'—',nx?'última: '+SIDE[nx==='E'?'D':'E'].toLowerCase():'sem registos')}${rs?c('A dormir',bbDur(now-ms(rs.at)),'desde as '+hm(ms(rs.at))):c('Último sono',ls&&ls.end_at?bbDur(ms(ls.end_at)-ms(ls.at)):'—',ls&&ls.end_at?'acordou às '+hm(ms(ls.end_at)):'sem registos')}</div>`;
  return `<div class="bbsts">${rf?c('Mamada','a decorrer',SIDE[bbFeedSide(rf)].toLowerCase()+' · desde as '+hm(ms(rf.at))):c('Mamada',lf?bbAgo(ms(lf.at)):'—',lf?(lf.extra.how==='bib'?'biberão'+(lf.extra.ml?' '+lf.extra.ml+' ml':''):bbSides(lf).map(s=>SIDEs[s]).join(' → ')+(nx?' · a seguir '+SIDEs[nx]:'')):'sem registos',lf?ms(lf.at):0)}
  ${c('Fralda',ld?bbAgo(ms(ld.at)):'—',ld?DIAP[ld.extra.d][1].toLowerCase():'sem registos',ld?ms(ld.at):0)}
  ${rs?c('A dormir',bbDur(now-ms(rs.at)),'desde as '+hm(ms(rs.at))):c(bbFem()?'Acordada':'Acordado',ls&&ls.end_at?bbDur(now-ms(ls.end_at)):'—',ls&&ls.end_at?'dormiu '+bbDur(ms(ls.end_at)-ms(ls.at)):'sem registos')}</div>`}
function bbRow(x){const e=x.extra||{},a=ms(x.at),b=x.end_at?ms(x.end_at):null;
  let sub='';if(bbt(x)==='feed'&&e.how==='mama'||bbt(x)==='sleep')sub=b?bbDur(b-a)+' · até '+hm(b):'a decorrer';
  if(bbt(x)==='feed'&&e.how==='mama'&&b){const d=bbSegDur(x);if(d.E&&d.D)sub+=` · esq. ${bbDur(d.E)}, dir. ${bbDur(d.D)}`}
  if(bbt(x)==='temp'&&e.c>=38)sub='febre';
  const m=mem(x.created_by);
  return `<div class="it bbit"><span class="tm">${hm(a)}</span><button class="bd" data-act="bbedit" data-id="${esc(x.id)}"><b>${esc(bbLabel(x))}</b>${sub||x.notes?`<small>${esc([sub,x.notes].filter(Boolean).join(' · '))}</small>`:''}</button>${m?avH(m,20):''}</div>`}
// sub-páginas: [título, pai, nome do pai]. Dia e Semana são o separador Registos; Saúde é separador próprio
function bbSubs(){return {diario:['Diário','mais','Mais'],papeis:['Papéis','mais','Mais'],boletim:['Boletim digital','saude','Saúde'],medicos:['Médicos','saude','Saúde'],consultas:['Consultas e exames','saude','Saúde'],cresc:['Crescimento','saude','Saúde'],docs:['Documentos e números','papeis','Papéis']}}
function bbTopOf(tab,pre){const SUB=bbSubs();let t=tab,n=0;while(SUB[t]&&n++<5){const par=SUB[t][1];if(par==='mais')return pre?t:'mais';t=par}return t==='dia'||t==='semana'?'reg':t}
function vBebe(){const p=BB();if(!p)return `<div class="hero"><p class="big">Ainda sem bebé</p><span class="note">Ativa o separador para registar mamadas, fraldas e sono.</span><div class="actions"><button class="btn y" data-act="bbprof">Ativar</button></div></div>`;
  let tab=S.bbTab!=null?S.bbTab:(S.bbTab=lget('bbtab')||'');const SUB=bbSubs();if(!['','dia','semana','mais','saude'].includes(tab)&&!SUB[tab])tab=S.bbTab='';
  const pre=bbPre();if(pre&&['dia','semana','mais'].includes(tab))tab=S.bbTab='';
  const sub=SUB[tab],view=()=>({saude:vBbSaude,diario:vBbDiario,papeis:vBbPapeis,boletim:vBbBoletim,medicos:vBbMedicos,consultas:vBbConsultas,cresc:vBbCresc,docs:vBbDocs}[tab])();
  const back=()=>`<button class="bbback" data-act="bbtab" data-k="${sub[1]}">‹ ${sub[2]} <b>${sub[0]}</b></button>`,top=bbTopOf(tab,pre);
  const tabs=L=>`<div class="seg bbtabs" role="tablist">${L.map(([k,l,go])=>`<button role="tab" data-act="bbtab" data-k="${go!=null?go:k}" aria-pressed="${top===k}">${l}</button>`).join('')}</div>`;
  if(pre){let h=tabs([['','Agora'],['saude','Saúde'],['diario','Diário'],['papeis','Papéis']]);
    if(tab==='saude')return h+vBbSaude();
    if(sub)return h+(sub[1]!=='mais'?back():'')+view();
    return h+`<div class="bblive bbpre"><div class="bblh">${bbTl('baby','bb')}<span>${esc(p.title)} ainda não nasceu</span></div><small>Data prevista: ${esc(bbDay(ms(p.at)))}. Vacinas, consultas e prazos estão calculados a partir desta data. Quando nascer, confirma o dia e tudo é recalculado.</small><div class="bbla"><button class="btn y" data-act="bbborn">Já nasceu</button></div></div><p class="note" style="margin:14px 6px 0;text-align:center">Os botões de mamadas, fraldas e sono aparecem quando ela nascer.<br>Entretanto, Saúde e Papéis já mostram as datas previstas.</p>`}
  setTimeout(bbPhotoGC,1500);
  let h=tabs([['','Agora'],['reg','Registos',lget('bbreg')==='semana'?'semana':'dia'],['saude','Saúde'],['mais','Mais']]);
  if(sub)return h+back()+view()+'<div class="bbpad"></div>';
  if(tab==='dia'||tab==='semana')return h+`<div class="seg bbseg bbregs" role="tablist" aria-label="Registos">${[['dia','Dia'],['semana','Semana']].map(([k,l])=>`<button role="tab" data-act="bbtab" data-k="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`+(tab==='dia'?vBbDia():vBbSemana());
  if(tab==='saude')return h+vBbSaude()+'<div class="bbpad"></div>';
  if(tab==='mais')return h+vBbMais();
  return h+vBbAgora(p)}
// cartão no ecrã Hoje
function bbHoje(){if(!bbOn()){return BB()||lget('bbintro')?'':`<div class="bbal">${bbTl('baby','bb')}<span class="t"><b>Novo: separador Bebé</b><small>Mamadas, fraldas, sono e medicamentos, a dois</small></span><button class="sbtn y" data-act="bbprof">Ativar</button><button class="sbtn" data-act="bbintrox" aria-label="Agora não">${bbI('x')}</button></div>`}
  const lf=bbLast('feed',x=>!bbIsCup(x)),ld=bbLast('diaper'),rf=bbRunning('feed'),rs=bbRunning('sleep'),p=BB(),low=((p.extra&&p.extra.stock)||[]).filter(s=>bbStockInfo(s).low&&!findShop(s.t,null,true));
  const bits=[rf?'a mamar há '+bbDur(Date.now()-ms(rf.at)):lf?'mamou '+bbAgo(ms(lf.at)):'',rs?'a dormir há '+bbDur(Date.now()-ms(rs.at)):'',ld?'fralda '+bbAgo(ms(ld.at)):''].filter(Boolean);
  if(bbPre())return `<a class="bbal bbhj" href="#bebe">${bbTl('baby','bb')}<span class="t"><b>${esc(p.title)}</b><small>${esc(cap(bbAge(p)))}</small></span>${bbI('chevr')}</a>`;
  return `<a class="bbal bbhj" href="#bebe">${bbTl('baby','bb')}<span class="t"><b>${esc(p.title)}${p.at?' · '+esc(bbAge(p)):''}</b><small>${esc(bits.join(' · ')||'Sem registos hoje')}${low.length?' · <i>'+esc(low[0].t)+' a acabar</i>':''}</small></span>${bbI('chevr')}</a>`}

/* --- cliques --- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!b.dataset.act.startsWith('bb'))return;const a=b.dataset.act,d=b.dataset;
  const press=()=>{b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
  switch(a){
    case 'bbprof':return bbProfSheet();
    case 'bbintrox':lset('bbintro',1);return render();
    case 'bbhide':lset('bbhide',1);closeSheet(true);location.hash='#hoje';render();return toast('Separador escondido. Volta a ativá-lo em Ajustes → Bebé.');
    case 'bbpsave':{const n=$('#bbpn').value.trim(),dv=$('#bbpd').value;if(!n){$('#bbperr').textContent='Escreve o nome.';return}if(!dv){$('#bbperr').textContent='Escolhe a data de nascimento.';return}
      const p=BB(),it=p?snap(p):{id:rid(),kind:'babyp',alerts:[],extra:{meds:[],stock:[]}};it.title=n;it.at=toIso(fromYmd(dv,'12:00'));it.all_day=true;{const sx=document.querySelector('#bbpsx [aria-pressed=true]');if(sx)it.extra={...it.extra,sex:sx.dataset.k}}{const bn=document.querySelector('#bbpbn [aria-pressed=true]');if(bn)it.extra={...it.extra,born:bn.dataset.k==='1'}}bbSaveProf(it);lset('bbhide',null);lset('bbintro',1);closeSheet(true);
      if(!p){location.hash='#bebe';toast('Separador Bebé ativado')}else{render();toast('Guardado')}return}
    case 'bbmama':return bbMama(d.s);
    case 'bbfend':return bbFeedEnd();
    case 'bbsleep':return bbSleep();
    case 'bbdia':return bbDiaper(d.k);
    case 'bbbib':{if(!d.v&&!$('#bbmli'))return bbBottleSheet();const v=+(d.v||$('#bbmli').value);if(!(v>=5&&v<=400)){toast('Quantidade entre 5 e 400 ml');return}
      const lk=lget('bblk')||'form',res=lk==='mat'&&bbReserve().tot>0&&(lget('bbbres')??'1')==='1';const sl=bbStop('sleep');const it=bbLog({t:'feed',how:'bib',ml:v,lk,...(res?{res:true}:{})},'Biberão'),sa=bbStockCheck(true);closeSheet(true);bbUndoNew(it,'Biberão de '+v+' ml registado'+(sl?' · sono terminado':'')+bbShopTxt(sa));return}
    case 'bblk':{lset('bblk',d.k);press();const w=$('#bbresw');if(w)w.hidden=d.k!=='mat';return}
    case 'bbtemp':return bbTempSheet();
    case 'bbtd':{const o=$('#bbtv');let v=parseFloat(o.textContent.replace(',','.'))+parseFloat(d.d);v=Math.min(42.5,Math.max(34,Math.round(v*10)/10));o.textContent=v.toFixed(1).replace('.',',');return bbTempNote()}
    case 'bbtsave':{const v=parseFloat($('#bbtv').textContent.replace(',','.'));const it=bbLog({t:'temp',c:v},'Temperatura');closeSheet(true);return bbUndoNew(it,String(v).replace('.',',')+' °C registado')}
    case 'bbmedx':return bbMedSheet();
    case 'bbmeds0':return bbMedSheet();
    case 'bbmeds':return bbMedList();
    case 'bbmed':return bbMedEdit(d.m);
    case 'bbmcx':{const c=$('#bbmc');if(c)c.innerHTML='';return}
    case 'bbmgive':return bbGive(d.m,!!d.f);
    case 'bbmrem':return bbMedRem(d.m);
    case 'bbmsave':{const n=$('#bbmn').value.trim();if(!n){$('#bbmerr').textContent='Escreve o nome do medicamento.';return}
      const h=parseFloat(($('#bbmh').value||'').replace(',','.'))||null,mx=parseInt($('#bbmx').value)||null,p=snap(BB()),ms0=p.extra.meds||[];
      const m={id:d.m||rid(),n,dose:$('#bbmd').value.trim(),h:h&&h>0?h:null,max:mx&&mx>0?mx:null};p.extra.meds=d.m?ms0.map(x=>x.id===d.m?m:x):[...ms0,m];bbSaveProf(p);toast('Medicamento guardado');return bbMedSheet()}
    case 'bbmdel':{const p=snap(BB());p.extra.meds=(p.extra.meds||[]).filter(x=>x.id!==d.m);bbSaveProf(p);toast('Medicamento apagado');return bbMedSheet()}
    case 'bbstock':return bbStockSheet();
    case 'bbsed':return bbStockEdit(d.s);
    case 'bbsuse':{press();const u=d.k;$('#bbspw').hidden=u!=='dia';$('#bbswb').hidden=u==='dia';$('[data-act=bbssave]').dataset.u=u;$('#bbsnt').textContent=u==='bib'?'Para leite em pó, conta em biberões (ex.: uma lata que dá para 30 biberões = 30).':'';return}
    case 'bbssave':{const t=$('#bbst').value.trim(),n=parseInt($('#bbsn').value),u=d.u,err=$('#bbserr');if(!t){err.textContent='Escreve o nome do artigo.';return}if(!(n>=0)){err.textContent='Diz quantas há agora.';return}
      const per=parseFloat(($('#bbsp').value||'').replace(',','.'));if(u==='dia'&&!(per>0)){err.textContent='Diz quantas se gastam por dia.';return}
      const p=snap(BB()),ss=p.extra.stock||[],old=ss.find(x=>x.id===d.s);
      const s={...(old||{}),id:d.s||rid(),t,n,at:toIso(Date.now()),use:u,per:u==='dia'?per:null,warn:parseInt($('#bbsw').value)||4,auto:$('#bbsa').checked};
      p.extra.stock=d.s?ss.map(x=>x.id===d.s?s:x):[...ss,s];bbSaveProf(p);toast('Stock guardado');return bbStockSheet()}
    case 'bbsdel':{const p=snap(BB());p.extra.stock=(p.extra.stock||[]).filter(x=>x.id!==d.s);bbSaveProf(p);toast('Artigo apagado');return bbStockSheet()}
    case 'bbsadd':return bbStockArrive(d.s);
    case 'bbsaddgo':{const q=parseInt($('#bbsq').value);if(!(q>0)){toast('Diz quantas compraste');return}const p=snap(BB()),old=(p.extra.stock||[]).find(x=>x.id===d.s);if(!old)return;
      p.extra.stock=(p.extra.stock||[]).map(x=>x.id===d.s?{...x,n:bbStockInfo(x).left+q,at:toIso(Date.now()),added:null,pk:q}:x);bbSaveProf(p);bbStockSheet();toast('Mais '+q+' '+bbUnit(old)+' no stock',()=>{const z=snap(BB());z.extra.stock=(z.extra.stock||[]).map(x=>x.id===d.s?old:x);bbSaveProf(z);if($('.bbsxc'))bbStockSheet();else render()});return}
    case 'bbsshop':{const inSheet=!!b.closest('.sheet');bbToShop(d.s);return inSheet?bbStockSheet():null}
    case 'bball':S.bbAll=!S.bbAll;return render();
    case 'bbedit':return bbEdit(d.id);
    case 'bbed':{press();const bt=document.querySelector('.sheet [data-act=bbddet]');if(bt)bt.hidden=!['coco','ambos'].includes(d.k);return}
    case 'bbelk':{press();const o=bbColdO();if(o){o.lk=d.k;bbColdSync(true)}return}
    case 'bbes':case 'bbpsx':case 'bbest':return press();
    case 'bbpbn':{press();const l=$('#bbpdl');if(l)l.textContent=d.k==='1'?'Data de nascimento':'Data prevista do parto';return}
    case 'bbesave':return bbEditSave(d.id);
    case 'bbedel':{const x=S.items.get(d.id),lk=x&&bbt(x)==='feed'&&x.extra.how==='mama'?BL().filter(y=>(y.extra||{}).src==='copo'&&y.extra.of===d.id).map(y=>y.id):[];closeSheet(true);
      if(!lk.length)return delItem(d.id);bbDelUndo([d.id,...lk],'Mamada apagada, com o leite do copo');return bbFeedNotifySync()}
  }
});
// relógios a contar sem redesenhar o ecrã
let bbTick=0;
setInterval(()=>{if(document.hidden)return;const now=Date.now();document.querySelectorAll('[data-since]').forEach(el=>{el.textContent=bbClk(now-+el.dataset.since)});
  if(++bbTick%20===0)document.querySelectorAll('[data-ago]').forEach(el=>{el.textContent=bbAgo(+el.dataset.ago)})},1000);
