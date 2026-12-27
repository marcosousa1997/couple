/* ---------- Medicamentos, com toma diária (vitamina D) ----------
   m.day=1: uma toma por dia à hora m.hr. O aviso é um lembrete normal que se repete todos os dias (extra.bbvd = id do medicamento);
   ao registar a toma passa para o dia seguinte, e «Feito» no lembrete regista a toma. */
const bbVdGs=m=>BL().filter(x=>bbt(x)==='med'&&x.extra.m===m.id);
const bbVdMed=id=>((BB()&&BB().extra&&BB().extra.meds)||[]).find(m=>m.id===id);
const bbVdIs=id=>{const m=bbVdMed(id);return !!(m&&m.day)};
const bbVdAt=(m,t)=>{const p=lp(t),h=String(m.hr||'10:00').split(':');return lt(p.y,p.m,p.d,+h[0],+h[1])};
const bbVdD=i=>dayStart(dayStart(Date.now())-i*DAY+12*3600000); // início do dia, i dias antes de hoje (i<0: depois)
const bbVdOn=(m,d)=>bbVdGs(m).filter(x=>dayStart(ms(x.at))===d);
const bbVdToday=m=>bbVdOn(m,bbVdD(0))[0];
const bbVdRem=m=>all('reminder').find(r=>r.extra&&r.extra.bbvd===m.id);
const bbVdBy=x=>x.created_by===S.uid?'registado por ti':'registado por '+esc(nm(x.created_by));
const bbVdTt=m=>`${m.n} ${bbFem()?'da':'do'} ${BB().title}${m.dose?' · '+m.dose:''}`;
const bbVdKill=id=>{S.items.delete(id);OB[id]={op:'del',g:++G};persist();flushSoon()};
// acerta a hora do aviso: hoje se ainda falta dar, amanhã se já foi dada (também quando foi o outro telemóvel a registar)
function bbVdSync(){const p=BB();if(!p)return;const now=Date.now(),t0=bbVdD(0),t1=bbVdD(-1);
  for(const m of (p.extra&&p.extra.meds)||[]){if(!m.day)continue;const r=bbVdRem(m);if(!r)continue;const a=ms(r.at),h=bbVdAt(m,t0+DAY/2),tm=bbVdAt(m,t1+DAY/2);
    const to=bbVdToday(m)?tm:now<h?h:a>=t1?tm:h,tt=bbVdTt(m);if(to===a&&!r.done_at&&r.title===tt)continue;
    const n=snap(r);n.title=tt;n.done_at=null;n.done_by=null;if(to!==a){n.at=toIso(to);n.nag=0;n.snooze_until=null}put(n,true)}}
function bbGive(mid,force){const m=bbVdMed(mid);if(!m)return;const i=bbMedInfo(m),g=m.day?bbVdToday(m):null;
  if((g||i.when)&&!force){if(!$('#bbmc'))bbMedSheet();const c=$('#bbmc');if(!c)return;
    c.innerHTML=`<div class="cfm bbcfm"><span>${g?`Já foi registada uma toma hoje às ${hm(ms(g.at))} (${bbVdBy(g)}).`:i.last&&m.max&&i.n24>=m.max?`Já deram ${i.n24} tomas nas últimas 24 h (máx. ${m.max}).`:`Ainda não passou o intervalo de ${String(m.h).replace('.',',')} h desde a última toma (${hm(ms(i.last.at))}).`} Registar mesmo assim?</span><span class="acts"><button class="sbtn" data-act="bbmcx">Cancelar</button><button class="sbtn y" data-act="bbmgive" data-m="${esc(mid)}" data-f="1">Registar</button></span></div>`;c.scrollIntoView({block:'nearest'});return}
  if(m.day)return bbVdLog(m,Date.now(),true);
  const it=bbLog({t:'med',m:m.id,n:m.n,dose:m.dose||''},m.n);closeSheet(true);bbUndoNew(it,m.n+' registado'+(m.h?' · próxima a partir das '+hm(Date.now()+m.h*3600000):''))}
// regista a toma (agora ou num dia esquecido) e volta a pôr o aviso como estava se desfizerem
function bbVdLog(m,t,close){const r=bbVdRem(m),old=r&&snap(r),it=bbLog({t:'med',m:m.id,n:m.n,dose:m.dose||''},m.n,t),re=()=>{if($('.bbvd'))bbMedSheet();render()};
  bbVdSync();if(close)closeSheet(true);re();
  toast(m.n+' · toma de '+(dayStart(t)===bbVdD(0)?'hoje':bbDay(t))+' às '+hm(t),()=>{bbVdKill(it.id);if(old)restore(old);re()})}
function bbVdDone(mid){const m=bbVdMed(mid);if(!m||!m.day)return false;const g=bbVdToday(m);
  if(g){bbVdSync();render();toast('A toma de hoje já estava registada, às '+hm(ms(g.at)))}else bbVdLog(m,Date.now());return true}
// últimos 7 dias: tocar num dia por preencher junta a toma esquecida
function bbVdWeek(m){const gs=bbVdGs(m),st=Math.min(m.since?dayStart(ms(m.since)):1e15,...gs.map(x=>dayStart(ms(x.at)))),L=['D','S','T','Q','Q','S','S'];
  return `<div class="bbvdw">${[6,5,4,3,2,1,0].map(i=>{const d=bbVdD(i),n=bbVdOn(m,d).length,c=n>1?'dup':n?'on':d<st?'na':i?'no':'td';
    return `<button class="${c}${i?'':' hj'}" ${c==='na'?'disabled':`data-act="bbvdd" data-m="${esc(m.id)}" data-v="${i}"`} aria-label="${esc(bbDay(d+DAY/2))}: ${n>1?n+' tomas':n?'registada':c==='na'?'antes de começar':'sem registo'}">${i?L[lp(d+DAY/2).wd]:'Hoje'}<i>${n>1?n:n?bbI('chk'):''}</i></button>`}).join('')}</div>`}
function bbVdCard(m){const g=bbVdToday(m),r=bbVdRem(m);
  return `<div class="bbvd"><div class="t"><div><b>${esc(m.n)}</b><small>${[m.dose?esc(m.dose):'',`todos os dias às ${esc(m.hr)}`,r?'com aviso':'sem aviso'].filter(Boolean).join(' · ')}</small></div><button data-act="bbmed" data-m="${esc(m.id)}" aria-label="Editar ${esc(m.n)}">${bbI('edit')}</button></div>${bbVdWeek(m)}
  <div class="bbvds">${g?`<span class="ok">${bbI('chk')}<span>Hoje às ${hm(ms(g.at))} <small>· ${bbVdBy(g)}</small></span></span>`:`<span>Ainda por dar hoje</span><button class="btn y" data-act="bbmgive" data-m="${esc(m.id)}">Dar agora</button>`}</div></div>`}
function bbMedSheet(){const p=BB(),meds=(p.extra&&p.extra.meds)||[],b=bbBirth(),vd=!meds.some(m=>/vitamina\s*d/i.test(m.n))&&(b==null||Date.now()-b<365*DAY);
  const rows=meds.map(m=>{if(m.day)return bbVdCard(m);const i=bbMedInfo(m),rem=i.when&&all('reminder').find(r=>!r.done_at&&r.extra&&r.extra.bbmed===m.id&&Math.abs(ms(r.at)-i.when)<MIN*2);
    return `<div class="bbmr"><div class="bbmt"><b>${esc(m.n)}</b><small>${esc([m.dose,m.h?'intervalo '+String(m.h).replace('.',',')+' h':'',m.max?'máx. '+m.max+' em 24 h':''].filter(Boolean).join(' · ')||'Sem dose nem intervalo')}</small>
    <small>${i.last?'Última: '+relDay(ms(i.last.at)).toLowerCase()+' às '+hm(ms(i.last.at))+' ('+bbAgo(ms(i.last.at))+')'+(i.n24?' · '+i.n24+' em 24 h':''):'Ainda sem tomas registadas'}</small>
    ${i.when?`<small class="bbwait">Próxima a partir de ${relDay(i.when)==='Hoje'?'':relDay(i.when).toLowerCase()+' '}${hm(i.when)}</small>`:''}</div>
    <div class="bbma">${i.when?`<button class="sbtn" data-act="bbmrem" data-m="${esc(m.id)}" ${rem?'disabled':''}>${bbI('bell')}${rem?'Avisa às '+hm(i.when):'Avisar'}</button>`:''}<button class="sbtn y" data-act="bbmgive" data-m="${esc(m.id)}">Dar agora</button></div></div>`}).join('');
  sheet(shHead('Medicamentos')+(rows||'<p class="note" style="margin:14px 0 0">Ainda não há medicamentos. Junta os que o pediatra indicou, com a dose e a frequência.</p>')+`<div id="bbmc"></div>
  <div class="actions">${vd?`<button class="btn y" data-act="bbmed" data-p="vd" style="flex:1 1 100%">${bbI('plus')}Juntar vitamina D diária</button>`:''}<button class="btn" data-act="bbmed" style="flex:1">${bbI('plus')}Juntar ${vd?'outro':'medicamento'}</button>${meds.some(m=>!m.day)?`<button class="btn" data-act="bbmeds" aria-label="Editar medicamentos">${bbI('edit')}</button>`:''}</div>`)}
const BBVDN='Até aos 12 meses, a DGS recomenda 400 UI de vitamina D por dia. O número de gotas depende da marca: confirma no folheto.';
function bbMedEdit(id,pre){const m=bbVdMed(id)||(pre==='vd'?{n:'Vitamina D',day:1}:{}),ed=!!m.id,r=ed&&bbVdRem(m);
  sheet(shHead(ed?'Editar medicamento':pre==='vd'?'Vitamina D':'Novo medicamento')+`<label class="f" for="bbmn">Nome</label><input id="bbmn" value="${esc(m.n||'')}" placeholder="Ex.: Paracetamol xarope" maxlength="60">
  <label class="f" for="bbmd">Dose</label><input id="bbmd" value="${esc(m.dose||'')}" placeholder="${m.day?'Ex.: 2 gotas':'Como indicado pelo pediatra'}" maxlength="40">
  <label class="f">Quando</label><div class="seg bbseg" id="bbmf">${[['d','Todos os dias'],['p','Quando é preciso']].map(([k,l])=>`<button data-act="bbvdf" data-k="${k}" aria-pressed="${(k==='d')===!!m.day}">${l}</button>`).join('')}</div>
  <div id="bbmfd"${m.day?'':' hidden'}><label class="f" for="bbmhr">Hora</label><input id="bbmhr" type="time" value="${esc(m.hr||'10:00')}">
  <label class="tgl"><span>Avisar os dois<small>De hora a hora até estar registada, menos das 22h às 8h</small></span><input type="checkbox" id="bbmav"${!ed||!m.day||r?' checked':''}><i></i></label></div>
  <div id="bbmfp"${m.day?' hidden':''}><div class="row2"><div><label class="f" for="bbmh">Intervalo mínimo (h)</label><input id="bbmh" type="number" inputmode="decimal" min="0.5" max="48" step="0.5" value="${m.h||''}"></div><div><label class="f" for="bbmx">Máx. em 24 h</label><input id="bbmx" type="number" inputmode="numeric" min="1" max="12" value="${m.max||''}"></div></div>
  <p class="note" style="margin-top:10px">Usa os valores do pediatra ou do folheto. A app só avisa se tentarem dar antes do intervalo ou acima do máximo.</p></div>
  <p class="note" id="bbmvn" style="margin-top:10px"${/vitamina\s*d/i.test(m.n||'')?'':' hidden'}>${BBVDN}</p><p class="err" id="bbmerr" role="alert"></p>
  <div class="actions">${ed?`<button class="btn r" data-act="bbmdel" data-m="${esc(m.id)}">Apagar</button>`:''}<button class="btn y" data-act="bbmsave" data-m="${esc(m.id||'')}">Guardar</button></div>`);
  $('#bbmn').addEventListener('input',e=>{$('#bbmvn').hidden=!/vitamina\s*d/i.test(e.target.value)})}
function bbMedSave(id){const n=$('#bbmn').value.trim(),err=$('#bbmerr');if(!n){err.textContent='Escreve o nome do medicamento.';return}
  const day=!$('#bbmfd').hidden,hr=$('#bbmhr').value,dose=$('#bbmd').value.trim(),o=bbVdMed(id)||{},p=snap(BB()),L=p.extra.meds||[];if(day&&!/^\d\d:\d\d$/.test(hr)){err.textContent='Escolhe a hora da toma.';return}
  const h=parseFloat(($('#bbmh').value||'').replace(',','.'))||null,mx=parseInt($('#bbmx').value)||null;
  const m=day?{id:id||rid(),n,dose,day:1,hr,since:o.since||toIso(Date.now())}:{id:id||rid(),n,dose,h:h&&h>0?h:null,max:mx&&mx>0?mx:null};
  p.extra.meds=id?L.map(x=>x.id===id?m:x):[...L,m];bbSaveProf(p);
  const r=bbVdRem(m),on=day&&$('#bbmav').checked;
  if(r&&!on)bbVdKill(r.id);
  else if(on&&!r){const hj=bbVdAt(m,Date.now()),am=bbVdAt(m,bbVdD(-1)+DAY/2);put({id:rid(),kind:'reminder',title:bbVdTt(m),at:toIso(!bbVdToday(m)&&hj>Date.now()?hj:am),alerts:[],rep:{f:'d',n:1},extra:{bbvd:m.id,av:{m:60,q:1}}},true)}
  else if(on&&o.hr!==hr){const z=snap(r),hj=bbVdAt(m,Date.now());z.at=toIso(!bbVdToday(m)&&hj>Date.now()?hj:bbVdAt(m,bbVdD(-1)+DAY/2));z.nag=0;z.snooze_until=null;z.title=bbVdTt(m);put(z,true)}
  else if(on)bbVdSync();
  toast('Medicamento guardado');bbMedSheet()}
function bbMedDel(id){const m=bbVdMed(id),r=m&&bbVdRem(m);if(r)bbVdKill(r.id);const p=snap(BB());p.extra.meds=(p.extra.meds||[]).filter(x=>x.id!==id);bbSaveProf(p);toast('Medicamento apagado');bbMedSheet()}
// linha em «A seguir»: por dar, ou já dada (para o outro saber)
function bbVdNext(m){const now=Date.now(),g=bbVdToday(m),h=bbVdAt(m,now),t=m.n+(m.dose?' · '+m.dose:'');
  if(g)return {o:bbVdD(-1)-1,k:'med',ok:1,tone:'sh',w1:'Hoje',w2:hm(ms(g.at)),t,s:'Já tomou · '+bbVdBy(g).replace(/&#?\w+;/g,''),btn:['Feito','',{}]};
  return {o:h,wk:'med',k:'med',tone:'sh',w1:now<h?hm(h):'Hoje',w2:now<h?'hoje':'por dar',t,s:'Uma vez por dia',btn:['Dar','bbmgive',{m:m.id}],y:1}}
// relatório: uma linha por medicamento diário, em vez de uma por toma
function bbVdRep(t0,now){return (((BB().extra||{}).meds)||[]).filter(m=>m.day).map(m=>{const gs=bbVdGs(m).filter(x=>ms(x.at)>=t0&&ms(x.at)<=now);if(!gs.length)return '';const st=Math.max(dayStart(t0),Math.min(m.since?dayStart(ms(m.since)):1e15,...bbVdGs(m).map(x=>dayStart(ms(x.at))))),n=new Set(gs.map(x=>dayStart(ms(x.at)))).size,tt=Math.max(n,Math.round((dayStart(now)-st)/DAY)+1);
  return `${m.n}${m.dose?' ('+m.dose+')':''}, toma diária: ${n} de ${tt} ${tt===1?'dia':'dias'}`}).filter(Boolean)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="bbvdf"],[data-act="bbvdd"]');if(!b)return;
  if(b.dataset.act==='bbvdf'){const d=b.dataset.k==='d';b.parentElement.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z===b));$('#bbmfd').hidden=!d;$('#bbmfp').hidden=d;return}
  const m=bbVdMed(b.dataset.m),i=+b.dataset.v;if(!m)return;if(!i)return bbGive(m.id);
  const g=bbVdOn(m,bbVdD(i));if(g.length)return bbEdit(g[0].id);bbVdLog(m,bbVdAt(m,bbVdD(i)+DAY/2))});
