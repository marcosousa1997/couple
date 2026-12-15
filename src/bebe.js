/* ---------- bebé ----------
   Registos: items kind 'baby', com extra.t = feed | diaper | sleep | temp | med
     feed:   at = início, end_at = fim (null enquanto decorre), extra.how = 'mama' | 'bib'
             mama: extra.seg = [{s:'E'|'D', a:iso}]   biberão: extra.ml, extra.lk = 'mat' | 'form'
     diaper: extra.d = 'xixi' | 'coco' | 'ambos'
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
const DIAP={xixi:['💧','Xixi'],coco:['💩','Cocó'],ambos:['💧💩','Xixi e cocó']};
const bbI=k=>IC[k].replace('<svg','<svg class="ic"');
const bbPre=()=>{const p=BB();return !!(p&&p.extra&&p.extra.born===false)};
function bbAge(p){if(!p||!p.at)return '';if(p.extra&&p.extra.born===false){const d=Math.round((dayStart(ms(p.at))-dayStart(Date.now()))/DAY);return d>1?'nasce daqui a cerca de '+d+' dias':d===1?'data prevista: amanhã':d===0?'data prevista: hoje':'a data prevista foi há '+(-d)+(d===-1?' dia':' dias')}const d=Math.floor((dayStart(Date.now())-dayStart(ms(p.at)))/DAY);if(d<0)return 'ainda não nasceu';if(d===0)return 'nasceu hoje';if(d<14)return d+(d===1?' dia':' dias');if(d<60)return Math.floor(d/7)+' semanas'+(d%7?' e '+d%7+(d%7===1?' dia':' dias'):'');
  const a=lp(ms(p.at)),n=lp(Date.now());let mo=(n.y-a.y)*12+n.m-a.m;if(n.d<a.d)mo--;return mo<24?mo+' meses':Math.floor(mo/12)+' anos'}
const bbFeedSide=x=>{const s=(x.extra&&x.extra.seg)||[];return s.length?s[s.length-1].s:null};
const bbSides=x=>[...new Set(((x.extra&&x.extra.seg)||[]).map(y=>y.s))];
const bbRunning=t=>BL().find(x=>bbt(x)===t&&!x.end_at&&(t==='sleep'||(x.extra||{}).how==='mama'));
// tempo por lado numa mamada
function bbSegDur(x){const s=(x.extra&&x.extra.seg)||[],end=x.end_at?ms(x.end_at):Date.now(),o={E:0,D:0};s.forEach((y,i)=>{const a=ms(y.a),b=i+1<s.length?ms(s[i+1].a):end;o[y.s]+=Math.max(0,b-a)});return o}
function bbNextSide(){const l=BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='mama');const s=l&&bbFeedSide(l);return s==='E'?'D':s==='D'?'E':null}
function bbLabel(x){const e=x.extra||{};switch(e.t){
  case 'feed':if(e.how==='bib')return `🍼 Biberão${e.ml?' · '+e.ml+' ml':''}${e.lk==='form'?' · fórmula':e.lk==='mat'?' · leite materno':''}`;{const sd=bbSides(x);return `🤱 Mama · ${sd.length>1?sd.map(s=>SIDEs[s]).join(' → '):SIDE[sd[0]]||''}`}
  case 'diaper':{const d=DIAP[e.d]||DIAP.xixi;return d[0]+' '+d[1]+(e.cor?' · '+bbCorN(e.cor):'')+(e.tex?' · '+e.tex:'')+((e.ph||[]).length?' · 📷':'')}
  case 'sleep':return '😴 Sono';
  case 'temp':return `🌡️ ${String(e.c).replace('.',',')} °C`;
  case 'med':return `💊 ${e.n||'Medicamento'}${e.dose?' · '+e.dose:''}`;
  case 'pump':return `🫙 Extração${e.ml?' · '+e.ml+' ml':''}${e.sd&&BBSD[e.sd]?' · '+BBSD[e.sd]:''}${e.st&&e.st!=='logo'?' · '+BBST[e.st].toLowerCase():''}`}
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
function bbDiaper(d){const it=bbLog({t:'diaper',d},'Fralda'),a=bbStockCheck(true);bbUndoNew(it,DIAP[d][1]+' registado'+bbShopTxt(a));if(d!=='xixi'&&lget('bbdask')!=='0')bbDiaDet(it.id)}

/* --- folhas --- */
function bbBottleSheet(){const lk=lget('bblk')||'form',last=BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='bib'),dm=last&&last.extra.ml;
  sheet(shHead('🍼 Biberão')+`<label class="f">Leite</label><div class="seg bbseg">${[['form','Fórmula'],['mat','Materno']].map(([k,l])=>`<button data-act="bblk" data-k="${k}" aria-pressed="${lk===k}">${l}</button>`).join('')}</div>
  ${(()=>{const R=bbReserve();return R.tot?`<div id="bbresw"${lk==='mat'?'':' hidden'}><label class="f">Leite da reserva (${R.tot} ml)?</label><div class="seg bbseg">${[['1','Da reserva'],['0','Acabado de tirar']].map(([k,l])=>`<button data-act="bbbres" data-k="${k}" aria-pressed="${(lget('bbbres')??'1')===k}">${l}</button>`).join('')}</div></div>`:''})()}
  <label class="f">Quantidade (ml)</label><div class="bbml">${[30,60,90,120,150,180].map(v=>`<button class="${dm===v?'on':''}" data-act="bbbib" data-v="${v}">${v}</button>`).join('')}</div>
  <div class="addbar" style="margin:10px 0 0"><input id="bbmli" type="number" inputmode="numeric" min="5" max="400" placeholder="Outra quantidade" value=""><button class="btn y" data-act="bbbib">Registar</button></div>
  <p class="note" style="margin-top:10px">Regista agora. Para outra hora, toca no registo depois de o criar.</p>`)}
function bbTempSheet(){const l=BL().find(x=>bbt(x)==='temp'),v=l&&Date.now()-ms(l.at)<DAY?+l.extra.c:37;
  sheet(shHead('🌡️ Temperatura')+`<div class="bbtemp"><button data-act="bbtd" data-d="-0.1" aria-label="Menos">${bbI('minus')}</button><output id="bbtv">${v.toFixed(1).replace('.',',')}</output><span>°C</span><button data-act="bbtd" data-d="0.1" aria-label="Mais">${bbI('plus')}</button></div>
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
  sheet(shHead('💊 Medicamentos')+(rows||'<p class="note" style="margin:14px 0">Ainda não há medicamentos. Junta os que o pediatra indicou, com a dose e o intervalo mínimo entre tomas.</p>')+`<div id="bbmc"></div>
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
function bbStockInfo(s){const since=ms(s.at),now=Date.now(),D7=now-7*DAY;
  const evs=s.use==='fralda'?BL().filter(x=>bbt(x)==='diaper'):s.use==='bib'?BL().filter(x=>bbt(x)==='feed'&&x.extra.how==='bib'&&x.extra.lk!=='mat'):[];
  const used=s.use==='dia'?(s.per||0)*(now-since)/DAY:evs.filter(x=>ms(x.at)>=since).length;
  let rate=s.use==='dia'?(s.per||0):0;if(s.use!=='dia'){const r=evs.filter(x=>ms(x.at)>=D7),first=evs.length?ms(evs[evs.length-1].at):now,span=Math.max(1,Math.min(7,(now-Math.max(first,D7))/DAY));rate=r.length>=3?r.length/span:0}
  const left=Math.max(0,Math.round((s.n||0)-used)),days=rate?left/rate:null;return {left,rate,days,low:days!=null&&days<=(s.warn||4)||(s.n>0&&left===0)}}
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
function bbStockSheet(){const p=BB(),ss=(p.extra&&p.extra.stock)||[];
  sheet(shHead('📦 Stock do bebé')+(ss.length?ss.map(s=>{const i=bbStockInfo(s),inl=findShop(s.t,null,true);return `<div class="bbmr"><div class="bbmt"><b>${esc(s.t)}${i.low?' <em class="bblow">a acabar</em>':''}</b><small>${esc(bbStockLine(s))}</small><small>${s.use==='fralda'?'Desconta cada fralda registada':s.use==='bib'?'Desconta cada biberão de fórmula':'Gasta '+String(s.per||0).replace('.',',')+' por dia'}${s.auto?' · junta sozinho às compras':''}</small></div>
    <div class="bbma"><button class="sbtn" data-act="bbsed" data-s="${esc(s.id)}" aria-label="Editar">${bbI('edit')}</button><button class="sbtn" data-act="bbsshop" data-s="${esc(s.id)}" ${inl?'disabled':''}>${bbI('cart')}${inl?'Na lista':'Comprar'}</button><button class="sbtn y" data-act="bbsadd" data-s="${esc(s.id)}">Chegou</button></div></div>`}).join(''):'<p class="note" style="margin:14px 0">Diz quantas fraldas (ou biberões de leite) têm em casa. A app desconta o que registam e avisa quando estiver a acabar.</p>')+
  `<div id="bbsc"></div><div class="actions"><button class="btn" data-act="bbsed" style="flex:1">${bbI('plus')} Juntar artigo</button></div>`)}
function bbStockEdit(id){const p=BB(),s=((p.extra&&p.extra.stock)||[]).find(x=>x.id===id),nw=!s,x=s||{use:'fralda',warn:4,auto:true},i=s?bbStockInfo(s):{left:''};
  sheet(shHead(nw?'Novo artigo':'Editar artigo')+`<label class="f" for="bbst">Nome (como na lista de compras)</label><input id="bbst" value="${esc(x.t||'')}" placeholder="Ex.: Fraldas Dodot T2" maxlength="60">
  <label class="f">Gasta-se com</label><div class="seg bbseg">${[['fralda','Fraldas'],['bib','Biberões'],['dia','Por dia']].map(([k,l])=>`<button data-act="bbsuse" data-k="${k}" aria-pressed="${x.use===k}">${l}</button>`).join('')}</div>
  <div class="row2"><div><label class="f" for="bbsn">Quantas há agora</label><input id="bbsn" type="number" inputmode="numeric" min="0" max="5000" value="${i.left}" placeholder="${x.use==='bib'?'Biberões que dá':'Ex.: 44'}"></div><div id="bbspw"${x.use==='dia'?'':' hidden'}><label class="f" for="bbsp">Quantas por dia</label><input id="bbsp" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" value="${x.per||''}"></div><div id="bbswb"${x.use==='dia'?' hidden':''}><label class="f" for="bbsw">Avisar com (dias)</label><input id="bbsw" type="number" inputmode="numeric" min="1" max="30" value="${x.warn||4}"></div></div>
  <label class="tgl"><span>Juntar sozinho às compras<small>Quando faltar pouco</small></span><input type="checkbox" id="bbsa"${x.auto?' checked':''}><i></i></label>
  <p class="note" id="bbsnt">${x.use==='bib'?'Para leite em pó, conta em biberões (ex.: uma lata que dá para 30 biberões = 30).':''}</p><p class="err" id="bbserr" role="alert"></p>
  <div class="actions">${nw?'':`<button class="btn r" data-act="bbsdel" data-s="${esc(s.id)}">Apagar</button>`}<button class="btn y" data-act="bbssave" data-s="${esc(nw?'':s.id)}" data-u="${esc(x.use)}">Guardar</button></div>`)}
function bbStockArrive(id){const p=BB(),s=((p.extra&&p.extra.stock)||[]).find(x=>x.id===id);if(!s)return;
  const c=$('#bbsc');if(!c)return;c.innerHTML=`<div class="card" style="box-shadow:none;background:var(--plane);margin-top:12px"><b>Chegaram mais ${esc(s.t)}</b><div class="addbar" style="margin:10px 0 0"><input id="bbsq" type="number" inputmode="numeric" min="1" max="5000" placeholder="Quantas ${bbUnit(s)}"><button class="btn y" data-act="bbsaddgo" data-s="${esc(id)}">Somar</button></div></div>`;setTimeout(()=>{const q=$('#bbsq');if(q)q.focus()},50)}

/* --- perfil --- */
function bbProfSheet(){const p=BB();
  sheet(shHead(p?'Bebé':'Ativar o separador Bebé')+`${p?'':'<p class="note" style="margin-top:8px">Mamadas, fraldas, sono, febre e medicamentos, partilhados entre os dois e a tempo real.</p>'}
  <label class="f" for="bbpn">Nome</label><input id="bbpn" value="${esc(p?p.title:'')}" placeholder="Nome do bebé" maxlength="40" autocomplete="off">
  <label class="f">Já nasceu?</label><div class="seg bbseg" id="bbpbn">${[['0','Ainda não'],['1','Já nasceu']].map(([k,l])=>`<button data-act="bbpbn" data-k="${k}" aria-pressed="${(p&&p.extra&&p.extra.born===false?'0':'1')===k}">${l}</button>`).join('')}</div>
  <label class="f" for="bbpd" id="bbpdl">${p&&p.extra&&p.extra.born===false?'Data prevista do parto':'Data de nascimento'}</label><input id="bbpd" type="date" value="${p&&p.at?ymd(ms(p.at)):ymd(Date.now())}">
  <label class="f">Menina ou menino</label><div class="seg bbseg" id="bbpsx">${[['f','Menina'],['m','Menino']].map(([k,l])=>`<button data-act="bbpsx" data-k="${k}" aria-pressed="${!!(p&&p.extra&&p.extra.sex===k)}">${l}</button>`).join('')}</div><p class="note" style="margin-top:6px">Só para as curvas de crescimento da OMS.</p>
  <p class="err" id="bbperr" role="alert"></p>
  <div class="actions"><button class="btn y" data-act="bbpsave">${p?'Guardar':'Ativar'}</button></div>
  ${p?`<div class="acd" style="margin-top:18px"><button class="arow" data-act="bbmeds0">${'<span class="aic" style="background:var(--bbB);color:var(--bb)">'+bbI('list')+'</span>'}<span class="atx"><b>Medicamentos</b><small>Doses e intervalos</small></span><span class="av2">${bbI('chevr')}</span></button><button class="arow" data-act="bbstock">${'<span class="aic" style="background:var(--tShB);color:var(--tSh)">'+bbI('cart')+'</span>'}<span class="atx"><b>Stock</b><small>Fraldas, leite e o que se gasta</small></span><span class="av2">${bbI('chevr')}</span></button></div>
  <button class="link" data-act="bbhide" style="margin:14px 2px 0">Esconder o separador neste telemóvel</button>`:''}`)}

/* --- editar um registo --- */
function bbEdit(id){const x=S.items.get(id);if(!x)return;const e=x.extra||{},t=e.t,a=ms(x.at),b=x.end_at?ms(x.end_at):null,sd=bbSides(x);
  const sideOpt=t==='feed'&&e.how==='mama'?`<label class="f">Lado</label><div class="seg bbseg" id="bbes">${[['E','Esq.'],['D','Dir.'],['ED','Esq. → dir.'],['DE','Dir. → esq.']].map(([k,l])=>`<button data-act="bbes" data-k="${k}" aria-pressed="${sd.join('')===k}">${l}</button>`).join('')}</div>`:'';
  const f=t==='feed'&&e.how==='bib'?`<div class="row2"><div><label class="f" for="bbeml">ml</label><input id="bbeml" type="number" inputmode="numeric" value="${e.ml||''}"></div><div><label class="f">Leite</label><div class="seg bbseg">${[['form','Fórmula'],['mat','Materno']].map(([k,l])=>`<button data-act="bbelk" data-k="${k}" aria-pressed="${(e.lk||'form')===k}">${l}</button>`).join('')}</div></div></div>`
    :t==='pump'?`<label class="f" for="bbeml">ml</label><input id="bbeml" type="number" inputmode="numeric" value="${e.ml||''}"><label class="f">Onde fica</label><div class="seg bbseg">${Object.entries(BBST).map(([k,l])=>`<button data-act="bbest" data-k="${k}" aria-pressed="${(e.st||'logo')===k}">${l}</button>`).join('')}</div>`
    :t==='diaper'?`<label class="f">Tipo</label><div class="seg bbseg">${Object.entries(DIAP).map(([k,v])=>`<button data-act="bbed" data-k="${k}" aria-pressed="${e.d===k}">${v[1]}</button>`).join('')}</div><button class="sbtn bbsrc" data-act="bbddet" data-id="${esc(id)}">💩 Cor, textura e foto${e.cor?' · '+bbCorN(e.cor):''}${(e.ph||[]).length?' · 📷':''}</button>`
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
  const t2=$('#bbet2');if(t2){if(t2.value){let b=fromYmd($('#bbed1').value,t2.value);if(b<=a)b+=DAY;if(b>Date.now()+5*MIN){err.textContent='A hora do fim não pode ser no futuro.';return}n.end_at=toIso(b)}else n.end_at=x.end_at?toIso(Math.max(ms(x.end_at)+dt,a+MIN)):null}
  if(e.seg){const pk=(document.querySelector('#bbes [aria-pressed=true]')||{}).dataset,k=pk&&pk.k;const end=n.end_at?ms(n.end_at):Date.now();
    if(k&&k!==bbSides(x).join(''))e.seg=k.length===1?[{s:k,a:n.at}]:[{s:k[0],a:n.at},{s:k[1],a:toIso(a+(end-a)/2)}];else e.seg=e.seg.map(y=>({...y,a:toIso(ms(y.a)+dt)}))}
  const ml=$('#bbeml');if(ml)e.ml=Math.max(0,parseInt(ml.value)||0)||null;
  const lk=document.querySelector('.sheet [data-act=bbelk][aria-pressed=true]');if(lk)e.lk=lk.dataset.k;
  const dd=document.querySelector('.sheet [data-act=bbed][aria-pressed=true]');if(dd)e.d=dd.dataset.k;
  const es=document.querySelector('.sheet [data-act=bbest][aria-pressed=true]');if(es)e.st=es.dataset.k;
  const c=$('#bbec');if(c){const v=parseFloat(c.value.replace(',','.'));if(!(v>=34&&v<=43)){err.textContent='Temperatura entre 34 e 43 °C.';return}e.c=Math.round(v*10)/10}
  const dose=$('#bbedo');if(dose)e.dose=dose.value.trim();
  n.notes=$('#bben').value.trim();put(n,true);if(e.t==='feed')bbFeedNotifySync();closeSheet();toast('Registo atualizado')}

/* --- ecrã --- */
function bbToday(){const t0=dayStart(Date.now()),now=Date.now(),L=BL().filter(x=>ms(x.at)>=t0-DAY);
  const fe=L.filter(x=>bbt(x)==='feed'&&ms(x.at)>=t0),di=L.filter(x=>bbt(x)==='diaper'&&ms(x.at)>=t0);
  const sl=L.filter(x=>bbt(x)==='sleep').reduce((s,x)=>s+Math.max(0,Math.min(x.end_at?ms(x.end_at):now,now)-Math.max(ms(x.at),t0)),0);
  const ml=fe.reduce((s,x)=>s+((x.extra.how==='bib'&&x.extra.ml)||0),0);
  return {fe:fe.length,ml,di:di.length,co:di.filter(x=>x.extra.d!=='xixi').length,sl}}
function bbLast(t,f){return BL().find(x=>bbt(x)===t&&(!f||f(x)))}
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
function vBebe(){const p=BB();if(!p)return `<div class="hero"><p class="big">Ainda sem bebé</p><span class="note">Ativa o separador para registar mamadas, fraldas e sono.</span><div class="actions"><button class="btn y" data-act="bbprof">Ativar</button></div></div>`;
  const tab=S.bbTab!=null?S.bbTab:(S.bbTab=lget('bbtab')||'');
  const tabs=`<div class="seg bbtabs" role="tablist">${[['','Registos'],['saude','Saúde'],['diario','Diário'],['papeis','Papéis']].map(([k,l])=>`<button role="tab" data-act="bbtab" data-k="${k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`;
  if(tab==='saude')return tabs+vBbSaude();if(tab==='diario')return tabs+vBbDiario();if(tab==='papeis')return tabs+vBbPapeis();
  const now=Date.now(),rf=bbRunning('feed'),rs=bbRunning('sleep'),nx=bbNextSide(),T=bbToday();
  let h=tabs;
  if(rf){const d=bbSegDur(rf),cur=bbFeedSide(rf),o=cur==='E'?'D':'E';
    h+=`<div class="bblive"><div class="bblh"><span>🤱 Mamada · ${SIDE[cur].toLowerCase()}</span><b data-since="${ms(rf.at)}">${bbClk(now-ms(rf.at))}</b></div>${d.E&&d.D||bbSides(rf).length>1?`<small>Esq. ${bbDur(d.E)} · dir. ${bbDur(d.D)}</small>`:''}<div class="bbla"><button class="btn" data-act="bbmama" data-s="${o}">Passar à ${SIDEs[o]}</button><button class="btn y" data-act="bbfend">Terminar</button></div>${now-ms(rf.at)>2*3600000?'<p class="note" style="margin:8px 0 0">Esqueceram-se de terminar? Toca em Terminar e acerta a hora no registo.</p>':''}</div>`}
  if(rs)h+=`<div class="bblive sl"><div class="bblh"><span>😴 A dormir desde as ${hm(ms(rs.at))}</span><b data-since="${ms(rs.at)}">${bbClk(now-ms(rs.at))}</b></div><div class="bbla"><button class="btn y" data-act="bbsleep">Acordou</button></div></div>`;
  if(bbPre())h+=`<div class="bblive bbpre"><div class="bblh"><span>👶 ${esc(p.title)} ainda não nasceu</span></div><small>Data prevista: ${esc(relDay(ms(p.at),true).toLowerCase())}. Vacinas, consultas e prazos estão calculados a partir desta data. Quando nascer, confirma o dia e tudo é recalculado.</small><div class="bbla"><button class="btn y" data-act="bbborn">Nasceu! 🎉</button></div></div>`;
  if(bbPre())return h+`<p class="note" style="margin:14px 6px 0;text-align:center">Os botões de mamadas, fraldas e sono aparecem quando ela nascer.<br>Entretanto, Saúde e Papéis já mostram as datas previstas.</p>`;
  setTimeout(bbPhotoGC,1500);
  const ring=rf?'':bbRing();h+=bbSndBar()+bbDiaWarn()+ring+bbNap();
  h+=bbStat(!!ring);
  const Q=(act,big,lbl,extra,cls)=>`<button class="bbq${cls?' '+cls:''}" data-act="${act}"${extra||''}><span>${big}</span><small>${lbl}</small></button>`;
  const QF=' bbkf',QD=' bbkd',QS=' bbks',QH=' bbkh';
  h+=`<div class="bbqs">${Q('bbmama','E','Mama esq.',' data-s="E"',(rf&&bbFeedSide(rf)==='E'?'on':!rf&&nx==='E'?'sug':'')+' side'+QF)}${Q('bbmama','D','Mama dir.',' data-s="D"',(rf&&bbFeedSide(rf)==='D'?'on':!rf&&nx==='D'?'sug':'')+' side'+QF)}${Q('bbbib','🍼','Biberão','',QF)}
  ${Q('bbdia','💧','Xixi',' data-k="xixi"',QD)}${Q('bbdia','💩','Cocó',' data-k="coco"',QD)}${Q('bbdia','💧💩','Os dois',' data-k="ambos"',QD)}
  ${Q('bbsleep','😴',rs?'Acordou':'Dormiu','',(rs?'on':'')+QS)}${Q('bbtemp','🌡️','Temperatura','',QH)}${Q('bbmedx','💊','Medicamento','',QH)}
  ${Q('bbpumpx','🫙','Extração','',QF)}${Q('bbsndx','🎵',BBAk?'A tocar':'Sons','',(BBAk?'on':'')+QS)}${Q('bbrepx','📄','Relatório','',' bbkr')}</div>`;
  {const R=bbReserve();if(R.tot)h+=`<button class="bbal" data-act="bbpumpx"><span>🫙</span><span class="t"><b>Reserva de leite: ${R.tot} ml</b><small>${[R.by.frig?'frigorífico '+R.by.frig+' ml':'',R.by.cong?'congelador '+R.by.cong+' ml':''].filter(Boolean).join(' · ')}${R.oldest?' · mais antigo de '+bbDay(R.oldest):''}</small></span>${bbI('chevr')}</button>`}
  // avisos: stock a acabar e medicamento com próxima toma
  const st=((p.extra&&p.extra.stock)||[]).map(s=>({s,i:bbStockInfo(s)})).filter(x=>x.i.low);
  for(const {s} of st){const inl=findShop(s.t,null,true);h+=`<div class="bbal"><span>📦</span><span class="t"><b>${esc(s.t)} a acabar</b><small>${esc(bbStockLine(s))}</small></span>${inl?`<em>Na lista</em>`:`<button class="sbtn y" data-act="bbsshop" data-s="${esc(s.id)}">Comprar</button>`}</div>`}
  for(const m of (p.extra&&p.extra.meds)||[]){const i=bbMedInfo(m);if(i.when)h+=`<button class="bbal" data-act="bbmedx"><span>💊</span><span class="t"><b>${esc(m.n)}</b><small>Última às ${hm(ms(i.last.at))} · próxima a partir das ${hm(i.when)}</small></span>${bbI('chevr')}</button>`}
  if(!bbPre())for(const u of bbUpcoming())h+=`<button class="bbal" data-act="bbtab" data-k="${u.ic==='📄'?'papeis':'saude'}"><span>${u.ic}</span><span class="t"><b>${esc(u.x.t)}</b><small>${esc(u.st.txt)}</small></span>${bbI('chevr')}</button>`;
  h+=`<h2>Hoje</h2><div class="bbsum"><span><b>${T.fe}</b>mamadas${T.ml?' · '+T.ml+' ml':''}</span><span><b>${T.di}</b>fraldas${T.co?' · '+T.co+' com cocó':''}</span><span><b>${T.sl?bbDur(T.sl):'0'}</b>de sono</span></div>`;
  const days=S.bbAll?7:1,L=BL().filter(x=>BBLOG.has(bbt(x))&&ms(x.at)>=now-days*DAY);
  let tl='',lastD=null;for(const x of L.slice(0,S.bbAll?400:40)){const d=dayStart(ms(x.at));if(S.bbAll&&d!==lastD){if(tl)tl+='</div>';tl+=`<h3 class="bbdh">${relDay(d,true)}</h3><div class="list">`;lastD=d}tl+=bbRow(x)}if(S.bbAll&&tl)tl+='</div>';
  h+=`<h2 style="justify-content:space-between"><span>${S.bbAll?'Últimos 7 dias':'Últimas 24 horas'}</span><button class="link" data-act="bball" style="padding:0 6px;min-height:0">${S.bbAll?'Menos':'Ver 7 dias'}</button></h2>`+(L.length?(S.bbAll?tl:`<div class="list">${tl}</div>`):'<p class="note" style="margin:0 6px">Ainda sem registos. Toca num botão acima: fica registado com a hora de agora.</p>');
  h+=`<div class="sumg"><button class="sumc" data-act="bbstock"><small>Stock</small><b>${((p.extra&&p.extra.stock)||[]).length?esc(((p.extra.stock)||[]).map(s=>bbStockInfo(s).left+' '+s.t.split(' ')[0].toLowerCase()).slice(0,2).join(' · ')):'Configurar'}</b><span>fraldas e leite</span></button><button class="sumc" data-act="bbmedx"><small>Medicamentos</small><b>${((p.extra&&p.extra.meds)||[]).length||'Juntar'}</b><span>doses e intervalos</span></button></div>`;
  return h}
// cartão no ecrã Hoje
function bbHoje(){if(!bbOn()){return BB()||lget('bbintro')?'':`<div class="bbal"><span>👶</span><span class="t"><b>Novo: separador Bebé</b><small>Mamadas, fraldas, sono e medicamentos, a dois</small></span><button class="sbtn y" data-act="bbprof">Ativar</button><button class="sbtn" data-act="bbintrox" aria-label="Agora não">${bbI('x')}</button></div>`}
  const lf=bbLast('feed'),ld=bbLast('diaper'),rf=bbRunning('feed'),rs=bbRunning('sleep'),p=BB(),low=((p.extra&&p.extra.stock)||[]).filter(s=>bbStockInfo(s).low&&!findShop(s.t,null,true));
  const bits=[rf?'a mamar há '+bbDur(Date.now()-ms(rf.at)):lf?'mamou '+bbAgo(ms(lf.at)):'',rs?'a dormir há '+bbDur(Date.now()-ms(rs.at)):'',ld?'fralda '+bbAgo(ms(ld.at)):''].filter(Boolean);
  if(bbPre())return `<a class="bbal bbhj" href="#bebe"><span>👶</span><span class="t"><b>${esc(p.title)}</b><small>${esc(cap(bbAge(p)))}</small></span>${bbI('chevr')}</a>`;
  return `<a class="bbal bbhj" href="#bebe"><span>👶</span><span class="t"><b>${esc(p.title)}${p.at?' · '+esc(bbAge(p)):''}</b><small>${esc(bits.join(' · ')||'Sem registos hoje')}${low.length?' · <i>'+esc(low[0].t)+' a acabar</i>':''}</small></span>${bbI('chevr')}</a>`}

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
    case 'bbsaddgo':{const q=parseInt($('#bbsq').value);if(!(q>0)){toast('Diz quantas chegaram');return}const p=snap(BB());
      p.extra.stock=(p.extra.stock||[]).map(x=>x.id===d.s?{...x,n:bbStockInfo(x).left+q,at:toIso(Date.now()),added:null}:x);bbSaveProf(p);toast('Somado ao stock');return bbStockSheet()}
    case 'bbsshop':{const inSheet=!!b.closest('.sheet');bbToShop(d.s);return inSheet?bbStockSheet():null}
    case 'bball':S.bbAll=!S.bbAll;return render();
    case 'bbedit':return bbEdit(d.id);
    case 'bbes':case 'bbelk':case 'bbed':case 'bbpsx':case 'bbest':return press();
    case 'bbpbn':{press();const l=$('#bbpdl');if(l)l.textContent=d.k==='1'?'Data de nascimento':'Data prevista do parto';return}
    case 'bbesave':return bbEditSave(d.id);
    case 'bbedel':closeSheet(true);return delItem(d.id);
  }
});
// relógios a contar sem redesenhar o ecrã
let bbTick=0;
setInterval(()=>{if(document.hidden)return;const now=Date.now();document.querySelectorAll('[data-since]').forEach(el=>{el.textContent=bbClk(now-+el.dataset.since)});
  if(++bbTick%20===0)document.querySelectorAll('[data-ago]').forEach(el=>{el.textContent=bbAgo(+el.dataset.ago)})},1000);
