/* ---------- bebé: próxima mamada, soneca, extração, sons e relatório ----------
   Perfil: extra.fi = intervalo entre mamadas em minutos (0/vazio = média dela), extra.fnot = avisar os dois.
   O aviso é um lembrete normal (kind 'reminder', extra.bbfeed) que se move sozinho a cada mamada registada.
   Extração: kind 'baby', extra.t = 'pump', extra.ml, extra.sd ('E'|'D'|'A'), extra.st ('frig'|'cong'|'logo').
   Biberão de leite materno com extra.res = true veio do frio; extra.rs = [[id da extração, ml], …] diz de que leite saiu e quanto.
   Os registos antigos, sem extra.rs, descontam do mais antigo; extra.rs vazio não desconta nada. */
const bbFem=()=>{const p=BB();return !!(p&&p.extra&&p.extra.sex==='f')};
const bbMed=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const bbHM=d=>{const m=Math.max(0,Math.round(d/MIN));return Math.floor(m/60)+':'+pad(m%60)};

/* --- próxima mamada --- */
function bbFeedAvg(){const f=BL().filter(x=>bbIsFeed(x)&&ms(x.at)>Date.now()-DAY).map(x=>ms(x.at)).sort((a,b)=>a-b),g=[];
  for(let i=1;i<f.length;i++){const d=f[i]-f[i-1];if(d>=20*MIN&&d<=8*3600000)g.push(d)}return g.length>=3?bbMed(g):null}
function bbFeedPlan(){const p=BB(),e=(p&&p.extra)||{},lf=bbLast('feed',x=>!bbIsCup(x));if(!lf)return null;const iv=e.fi?e.fi*MIN:bbFeedAvg();return {lf,iv,auto:!e.fi,next:iv?ms(lf.at)+iv:null}}
function bbRing(){const pl=bbFeedPlan();if(!pl)return '';const now=Date.now(),a=ms(pl.lf.at),R=54,C=2*Math.PI*R;
  if(!pl.iv)return `<div class="bbcd"><div class="bbrg"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R}" class="bg"/></svg><div class="bbrt"><b data-agohm="${a}">${bbHM(now-a)}</b><small>desde a mamada</small></div></div>
    <div class="bbcdi"><b>Próxima mamada</b><small>Para a contagem, escolhe o intervalo ou regista mais umas mamadas para usar a média dela.</small><button class="sbtn" data-act="bbfi">${bbI('clock')}Intervalo</button></div></div>`;
  const left=pl.next-now,late=left<0,frac=Math.max(0,Math.min(1,(now-a)/pl.iv)),e=(BB().extra)||{};
  return `<div class="bbcd${late?' late':''}"><div class="bbrg"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R}" class="bg"/><circle cx="66" cy="66" r="${R}" class="fg" data-cd0="${a}" data-cd1="${pl.next}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-frac)).toFixed(1)}" transform="rotate(-90 66 66)"/></svg>
    <div class="bbrt"><b data-cd="${pl.next}">${late?'+'+bbHM(-left):bbHM(left)}</b><small>${late?'passou da hora':'até à mamada'}</small><span>≈ ${hm(pl.next)}</span></div></div>
    <div class="bbcdi"><b>Próxima mamada</b><small>Última às ${hm(a)}${pl.lf.extra.how==='bib'?' · '+bbViaN(pl.lf).toLowerCase():''}</small><small>A cada ${bbHM(pl.iv)}${pl.auto?' (média dela)':''}</small>
    <div class="bbcda"><button class="sbtn" data-act="bbfi" aria-label="Mudar o intervalo">${bbI('clock')}${pl.auto?'Média':bbHM(pl.iv)}</button><button class="sbtn${e.fnot?' on':''}" data-act="bbfnot" aria-pressed="${!!e.fnot}">${bbI('bell')}${e.fnot?'Avisa':'Avisar'}</button></div></div></div>`}
// «a cada 3h», escrito nos sítios onde se muda o intervalo: cartão da próxima mamada, mamada a decorrer e lembrete
const bbIvF=v=>{const t=Math.round(v/MIN),h=Math.floor(t/60),m=t%60;return h?h+'h'+(m?String(m).padStart(2,'0'):''):m+' min'};
function bbIvT(){const pl=bbFeedPlan(),e=(BB()&&BB().extra)||{},iv=pl?pl.iv:e.fi?e.fi*MIN:bbFeedAvg();if(!iv)return 'escolher intervalo';return 'a cada '+bbIvF(iv)+(e.fi?'':' (média)')}
function bbFiSheet(){const e=(BB().extra)||{},avg=bbFeedAvg(),cur=e.fi||0;
  sheet(shHead('Intervalo entre mamadas')+`<p class="note" style="margin-top:8px">Conta do início de uma mamada ao início da seguinte. Usa o que o pediatra ou a enfermeira vos disseram.</p>
  <div class="bbml" style="margin-top:12px">${[120,150,180,210,240].map(v=>`<button class="${cur===v?'on':''}" data-act="bbfiset" data-v="${v}">${bbIvF(v*MIN)}</button>`).join('')}<button class="${!cur?'on':''}" data-act="bbfiset" data-v="0">Média${avg?' '+bbIvF(avg):''}</button></div>
  <div class="row2" style="margin-top:10px"><div><label class="f" for="bbfih">Outro (h)</label><input id="bbfih" type="number" inputmode="numeric" min="0" max="8" placeholder="3"></div><div><label class="f" for="bbfim">min</label><input id="bbfim" type="number" inputmode="numeric" min="0" max="59" step="5" placeholder="0"></div></div>
  <p class="note" style="margin-top:10px">${avg?'A média dela nas últimas 24 horas é '+bbIvF(avg)+'.':'A média aparece quando houver pelo menos 4 mamadas nas últimas 24 horas.'}</p>
  <div class="actions"><button class="btn y" data-act="bbfiset">Guardar</button></div>`)}
// o lembrete da mamada acompanha a última mamada registada (os dois telemóveis recebem o aviso)
function bbFeedNotifySync(){const p=BB();if(!p)return;const e=p.extra||{},pl=bbFeedPlan(),r=all('reminder').find(x=>x.extra&&x.extra.bbfeed);
  if(!e.fnot||!pl||!pl.next||pl.next<Date.now()){if(r&&!r.done_at&&(!e.fnot||!pl||!pl.next)){S.items.delete(r.id);OB[r.id]={op:'del',g:++G};persist();flushSoon()}return}
  const title=`🍼 Hora da mamada ${bbFem()?'da':'do'} ${p.title}`;
  if(r){if(Math.abs(ms(r.at)-pl.next)<MIN&&!r.done_at&&r.title===title)return;const n=snap(r);n.at=toIso(pl.next);n.done_at=null;n.title=title;put(n,true)}
  else put({id:rid(),kind:'reminder',title,at:toIso(pl.next),alerts:[],extra:{bbfeed:1}},true)}

/* --- previsão da soneca (pelo padrão dela nos últimos 3 dias) --- */
function bbWakeMed(){const s=BL().filter(x=>bbt(x)==='sleep'&&x.end_at&&ms(x.at)>Date.now()-3*DAY).sort((a,b)=>ms(a.at)-ms(b.at)),g=[];
  for(let i=1;i<s.length;i++){const d=ms(s[i].at)-ms(s[i-1].end_at);if(d>=10*MIN&&d<=6*3600000)g.push(d)}return {n:g.length,m:g.length>=3?bbMed(g):null}}
function bbNap(){if(bbRunning('sleep'))return '';const ls=bbLast('sleep');if(!ls||!ls.end_at)return '';const now=Date.now(),aw=now-ms(ls.end_at);if(aw>8*3600000)return '';
  const w=bbWakeMed(),A=bbFem()?'Acordada':'Acordado';
  if(!w.m)return `<div class="bbnap"><div class="bbnt"><span>${A} há <b data-agohm="${ms(ls.end_at)}">${bbHM(aw)}</b></span><small>Previsão da soneca: faltam ${3-w.n>1?(3-w.n)+' sonos':'1 sono'} registados</small></div></div>`;
  const left=w.m-aw,fr=Math.max(0,Math.min(1,aw/w.m));
  return `<div class="bbnap"><div class="bbnt"><span>${A} há <b data-agohm="${ms(ls.end_at)}">${bbHM(aw)}</b></span><small>${left>0?'Soneca prevista em ~'+bbDur(left):'Já passou da vigília habitual ('+bbHM(w.m)+')'}</small></div><div class="bbnb"><i style="width:${Math.round(fr*100)}%"></i></div></div>`}

/* --- extração de leite e reserva --- */
const BBST={frig:'Frigorífico',cong:'Congelador',logo:'Usado logo'},BBSD={E:'esq.',D:'dir.',A:'ambas'};
// extra.out = ml que saíram da reserva sem passar por um biberão (acertado à mão)
const BBFRIG=4*DAY; // SNS 24: leite materno no frigorífico (4 ºC) até 4 dias
// ex = biberão a ignorar nas contas (o que está a ser editado)
function bbReserve(ex){const P=BL().filter(x=>bbt(x)==='pump'&&x.extra.st&&x.extra.st!=='logo'&&x.extra.ml>0).sort((a,b)=>ms(a.at)-ms(b.at)).map(x=>({x,left:Math.max(0,+x.extra.ml-(+x.extra.out||0))}));
  const bi=BL().filter(x=>x.id!==ex&&bbt(x)==='feed'&&x.extra.how==='bib'&&x.extra.lk==='mat'&&x.extra.res&&x.extra.ml>0);
  for(const x of bi)for(const [id,ml] of x.extra.rs||[]){const q=P.find(y=>y.x.id===id);if(q)q.left=Math.max(0,q.left-ml)}
  let use=bi.filter(x=>!x.extra.rs).reduce((s,x)=>s+(+x.extra.ml),0);
  for(const q of P){const t=Math.min(q.left,use);q.left-=t;use-=t;if(!use)break}
  const L=P.filter(q=>q.left>0),tot=L.reduce((s,q)=>s+q.left,0),by={frig:0,cong:0};L.forEach(q=>{by[q.x.extra.st]+=q.left;q.lim=q.x.extra.st==='frig'?ms(q.x.at)+BBFRIG:null});
  return {tot,by,oldest:L.length?ms(L[0].x.at):null,n:L.length,L}}
const bbLim=q=>q.lim==null?'':q.lim<Date.now()?'passou os 4 dias':'usar até '+relDay(q.lim).toLowerCase()+' às '+hm(q.lim);
/* --- biberão com leite do frio ---
   o é S.bbB (biberão novo) ou S.bbEb (editor): {lk, ml, q, ex}
   q = id da extração escolhida; vazio = a mais antiga dentro do prazo; 'no' = não descontar */
const bbColdOld=q=>q.lim!=null&&q.lim<Date.now();
const bbColdPick=(o,R)=>o.q==='no'?null:R.L.find(q=>o.q?q.x.id===o.q:!bbColdOld(q))||null;
// de onde sai o leite: primeiro o escolhido, depois os mais antigos do mesmo sítio, dentro do prazo
function bbColdTake(o){const R=bbReserve(o.ex),p=bbColdPick(o,R),rs=[];if(!p)return rs;let n=o.ml;
  for(const q of [p,...R.L.filter(q=>q!==p&&q.x.extra.st===p.x.extra.st&&!bbColdOld(q))]){const t=Math.min(q.left,n);if(t>0)rs.push([q.x.id,t]);n-=t;if(n<=0)break}return rs}
function bbColdNote(o){const R=bbReserve(o.ex);
  if(o.q==='no')return 'Fica escrito que veio do frio, sem mexer no que está guardado.';
  if(!R.tot)return 'Não há leite guardado na app: fica escrito que veio do frio, sem descontar nada.';
  const p=bbColdPick(o,R);if(!p)return 'Este leite já passou os 4 dias. Toca nele só se foi mesmo o que deram.';
  const rs=bbColdTake(o),got=rs.reduce((s,r)=>s+r[1],0),miss=o.ml-got,oth=got-(rs.length?rs[0][1]:0);
  return (oth?`Este só tem ${p.left} ml: ${oth===1?'sai':'saem'} mais ${oth} ml do seguinte no ${BBST[p.x.extra.st].toLowerCase()}. `:'')+(miss>0?`Os outros ${miss} ml não são descontados. `:'')+`No frio ${R.tot-got===1?'fica':'ficam'} ${R.tot-got} ml.`}
function bbColdIn(o){if(o.lk!=='res')return '';const R=bbReserve(o.ex),p=bbColdPick(o,R);
  const row=(k,on,a,b,c,late)=>`<button class="bbcdr" data-act="bbcdq" data-k="${esc(k)}" aria-pressed="${on}"><span class="q">${a}</span><span class="i"><span>${b}</span>${c?`<small class="${late?'late':''}">${c}</small>`:''}</span><i class="r"></i></button>`;
  const L=R.L.map(q=>row(q.x.id,q===p,q.left+' ml',BBST[q.x.extra.st]+' · '+esc(bbDay(ms(q.x.at)))+', '+hm(ms(q.x.at)),esc(bbLim(q)),bbColdOld(q)));
  if(o.ex&&R.tot)L.push(row('no',o.q==='no','—','Não descontar','Se já acertaste o que há no frio'));
  return (L.length?`<label class="f">Que leite foi?</label><div class="bbcds">${L.join('')}</div>`:'')+`<p class="note bbcdn">${bbColdNote(o)}</p>`}
const bbColdBox=ref=>`<div id="bbcold" data-ref="${ref}">${bbColdIn(S[ref])}</div>`;
const bbColdO=()=>{const w=$('#bbcold');return w?S[w.dataset.ref]:null};
function bbColdSync(full){const w=$('#bbcold'),o=bbColdO();if(!o)return;if(full){w.innerHTML=bbColdIn(o);return}const n=w.querySelector('.bbcdn');if(n)n.textContent=bbColdNote(o)}
const bbColdLeft=()=>{const R=bbReserve();return R.tot?'no frio ficam '+R.tot+' ml':'já não há leite no frio'};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="bbcdq"],[data-act="bbrsgive"]');if(!b)return;const d=b.dataset;
  if(d.act==='bbrsgive'){const q=bbReserve().L.find(y=>y.x.id===d.id);if(!q)return;bbWReset();S.bbB={lk:'res',ml:Math.min(400,q.left),q:d.id};return bbShBib()}
  const o=bbColdO();if(!o)return;o.q=d.k;o.ch=1;const q=bbReserve(o.ex).L.find(y=>y.x.id===d.k);
  if(!o.ex&&!o.mt&&q)bbBibMl(Math.min(400,q.left));bbColdSync(true)});
document.addEventListener('input',e=>{if(e.target.id!=='bbeml')return;const o=bbColdO();if(o){o.ml=Math.max(0,parseInt(e.target.value)||0);bbColdSync()}});
function bbResSheet(id){const q=bbReserve().L.find(y=>y.x.id===id);if(!q)return;const x=q.x;
  sheet(shHead('Acertar a reserva')+`<p class="note" style="margin:0 0 4px">${x.extra.src==='copo'?'Leite do copo':'Extração'} de ${esc(bbDay(ms(x.at)))}, às ${hm(ms(x.at))}. A app conta ${q.left} ml.</p>
  <label class="f" for="bbrsl">Quanto há agora (ml)</label><input id="bbrsl" type="number" inputmode="numeric" min="0" max="600" value="${q.left}">
  <label class="f">Onde está</label><div class="seg bbseg" id="bbrss">${['frig','cong'].map(k=>`<button data-act="bbresst" data-k="${k}" aria-pressed="${x.extra.st===k}">${BBST[k]}</button>`).join('')}</div>
  <p class="err" id="bbrse" role="alert"></p><div class="actions"><button class="btn" data-act="bbresok" data-id="${esc(id)}" data-v="0">Já não há</button><button class="btn y" data-act="bbresok" data-id="${esc(id)}">Guardar</button></div>`)}
function bbResSave(id,v){const q=bbReserve().L.find(y=>y.x.id===id);if(!q)return closeSheet(true);const raw=v!=null?v:($('#bbrsl')||{}).value,n=raw===''?NaN:Math.round(+raw);
  if(!(n>=0&&n<=600)){$('#bbrse').textContent='Escreve uma quantidade entre 0 e 600 ml.';return}
  const st=($('#bbrss [aria-pressed=true]')||{dataset:{}}).dataset.k||q.x.extra.st,old=snap(q.x),it=snap(q.x);
  it.extra={...it.extra,st,out:(+it.extra.out||0)+q.left-n};if(!it.extra.out)delete it.extra.out;put(it,true);closeSheet(true);render();const R=bbReserve();
  toast(R.tot?'Reserva: '+R.tot+' ml':'Reserva vazia',()=>{put(old,true);render()})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const d=b.dataset;
  switch(d.act){case 'bbreslot':return bbResSheet(d.id);
    case 'bbresst':b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b));return;
    case 'bbresok':return bbResSave(d.id,d.v)}});
function bbPumpSheet(){const sd=lget('bbpsd')||'A',st=lget('bbpst')||'frig',R=bbReserve(),last=bbLast('pump');
  sheet(shHead('Extração e reserva')+(R.tot?`<div class="bbres"><b>${R.tot} ml</b><span>na reserva${R.by.frig&&R.by.cong?` · frigorífico ${R.by.frig} · congelador ${R.by.cong}`:''}</span>${R.L.map(q=>`<div class="bbrsr"><span class="q">${q.left} ml</span><span class="i"><span>${BBST[q.x.extra.st]} · ${esc(bbDay(ms(q.x.at)))}, ${hm(ms(q.x.at))}</span>${q.lim?`<small class="${q.lim<Date.now()?'late':''}">${esc(bbLim(q))}</small>`:''}</span>${bbColdOld(q)?'':`<button class="sbtn y" data-act="bbrsgive" data-id="${esc(q.x.id)}" aria-label="Dar ${q.left} ml no biberão">Dar</button>`}<button class="bbib" data-act="bbreslot" data-id="${esc(q.x.id)}" aria-label="Acertar ${q.left} ml">${bbI('edit')}</button></div>`).join('')}</div>${R.by.frig?`<p class="note" style="margin:6px 2px 0">No frigorífico, o <a href="https://www.sns24.gov.pt/pt/tema/saude-da-mulher/amamentacao/" target="_blank" rel="noopener">SNS 24</a> indica até 4 dias.</p>`:''}`:'')+
  `<label class="f">Lado</label><div class="seg bbseg">${Object.entries(BBSD).map(([k,l])=>`<button data-act="bbpsd" data-k="${k}" aria-pressed="${sd===k}">${l==='ambas'?'Ambas':l==='esq.'?'Esquerda':'Direita'}</button>`).join('')}</div>
  <label class="f">Onde fica</label><div class="seg bbseg">${Object.entries(BBST).map(([k,l])=>`<button data-act="bbpst" data-k="${k}" aria-pressed="${st===k}">${l}</button>`).join('')}</div>
  <label class="f">Quantidade (ml)</label><div class="bbml">${[30,60,90,120,150,180].map(v=>`<button class="${last&&last.extra.ml===v?'on':''}" data-act="bbpump" data-v="${v}">${v}</button>`).join('')}</div>
  <div class="addbar" style="margin:10px 0 0"><input id="bbpml" type="number" inputmode="numeric" min="1" max="600" placeholder="Outra quantidade"><button class="btn y" data-act="bbpump">Registar</button></div>
  <p class="note" style="margin-top:10px">«Dar» regista o que ela bebeu, por biberão ou sonda, e desconta-o daqui.</p>`)}
function bbPumpLog(v){const sd=lget('bbpsd')||'A',st=lget('bbpst')||'frig',it=bbLog({t:'pump',ml:v,sd,st},'Extração');closeSheet(true);bbUndoNew(it,'Extração de '+v+' ml'+(st==='logo'?'':' · '+BBST[st].toLowerCase()))}

/* --- sons calmantes (gerados na hora, em ciclo, sem ficheiros) --- */
const BBSN=[['branco','vento','Ruído branco'],['rosa','ondas','Ruído rosa'],['castanho','grave','Ruído castanho'],['chuva','chuva','Chuva'],['coracao','coracao','Batimento'],['shh','shh','Shhh']];
let BBA=null,BBAk=null,BBAend=0,BBAt=null;const BBAu={};
function bbWav(kind,lvl){const sr=22050,secs=kind==='coracao'?12:20,n=sr*secs,x=new Float32Array(n);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,br=0,hp=0,lp=0;
  const pink=w=>{b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;const o=b0+b1+b2+b3+b4+b5+w*.5362;return o*.11};
  for(let i=0;i<n;i++){const w=Math.random()*2-1,t=i/sr;let v=0;
    if(kind==='branco')v=w*.35;
    else if(kind==='rosa')v=pink(w);
    else if(kind==='castanho'){br=(br+.02*w)/1.02;v=br*3.2*(.85+.15*Math.sin(2*Math.PI*t/10))}
    else if(kind==='chuva'){v=pink(w)*.8;if(Math.random()<.0009)hp=.6+Math.random()*.4;hp*=.993;lp=lp*.6+w*hp*.4;v+=lp*.5}
    else if(kind==='coracao'){br=(br+.02*w)/1.02;const ph=t%(60/66),beat=k=>{const d=ph-k;return d>=0&&d<.12?Math.sin(2*Math.PI*48*d)*Math.exp(-d*28):0};v=(beat(0)*.9+beat(.28)*.6)+br*1.2}
    else if(kind==='shh'){hp=w-lp;lp=lp*.7+w*.3;v=hp*.45*(.35+.65*Math.pow(Math.sin(Math.PI*t/1.3),2))}
    x[i]=v}
  const fade=Math.floor(sr*.6);for(let i=0;i<fade;i++){const k=i/fade;x[i]=x[i]*k+x[n-fade+i]*(1-k)}
  const len=n-fade,pk=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)||1,g=[.25,.5,.85][lvl]/pk;
  const buf=new ArrayBuffer(44+len*2),dv=new DataView(buf),W=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  W(0,'RIFF');dv.setUint32(4,36+len*2,true);W(8,'WAVE');W(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);W(36,'data');dv.setUint32(40,len*2,true);
  for(let i=0;i<len;i++)dv.setInt16(44+i*2,Math.max(-1,Math.min(1,x[i]*g))*32767,true);
  return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}))}
function bbPlay(kind){const lvl=+(lget('bbslv')??1),key=kind+lvl;if(!BBAu[key])BBAu[key]=bbWav(kind,lvl);
  if(!BBA){BBA=new Audio();BBA.loop=true;BBA.setAttribute('playsinline','')}
  BBA.src=BBAu[key];BBA.play().catch(()=>toast('Toca outra vez para começar o som'));BBAk=kind;
  const m=+(lget('bbstm')??30);clearTimeout(BBAt);BBAend=m?Date.now()+m*MIN:0;if(m)BBAt=setTimeout(bbStopSnd,m*MIN);
  try{if('mediaSession' in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:BBSN.find(s=>s[0]===kind)[2],artist:'Couple · sons calmantes'});navigator.mediaSession.setActionHandler('pause',bbStopSnd)}}catch(e){}
  render(true)}
function bbStopSnd(){clearTimeout(BBAt);if(BBA){const a=BBA;let v=1;const f=setInterval(()=>{v-=.1;try{a.volume=Math.max(0,v)}catch(e){}if(v<=0){clearInterval(f);a.pause();a.volume=1}},120)}BBAk=null;BBAend=0;render(true)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&BBAk&&BBAend&&Date.now()>BBAend)bbStopSnd()});
function bbSndSheet(){const lvl=+(lget('bbslv')??1),tm=+(lget('bbstm')??30);
  sheet(shHead('Sons calmantes')+`<div class="bbsn">${BBSN.map(([k,ic,l])=>`<button class="${BBAk===k?'on':''}" data-act="bbsnd" data-k="${k}"><span>${bbG(ic,22)}</span><b>${l}</b>${BBAk===k?'<small>a tocar</small>':''}</button>`).join('')}</div>
  <label class="f">Volume</label><div class="seg bbseg">${['Baixo','Médio','Alto'].map((l,i)=>`<button data-act="bbslv" data-k="${i}" aria-pressed="${lvl===i}">${l}</button>`).join('')}</div>
  <label class="f">Desligar ao fim de</label><div class="seg bbseg">${[[15,'15 min'],[30,'30 min'],[60,'1 h'],[0,'Nunca']].map(([v,l])=>`<button data-act="bbstm" data-k="${v}" aria-pressed="${tm===v}">${l}</button>`).join('')}</div>
  <p class="note" style="margin-top:10px">Põe o telemóvel longe do berço e o volume baixo. Com o ecrã bloqueado, o som pode continuar para lá do tempo escolhido: para-o no leitor do iPhone.</p>
  ${BBAk?`<div class="actions"><button class="btn" data-act="bbsstop" style="flex:1">Parar o som</button></div>`:''}`)}
function bbSndBar(){if(!BBAk)return '';const s=BBSN.find(x=>x[0]===BBAk);return `<div class="bbal bbsb">${bbTl(s[1],'sl')}<span class="t"><b>${s[2]}</b><small>${BBAend?'Desliga às '+hm(BBAend):'A tocar sem parar'}</small></span><button class="sbtn" data-act="bbsndx">Sons</button><button class="sbtn y" data-act="bbsstop">Parar</button></div>`}

/* --- relatório em PDF para o médico --- */
function bbRepSheet(){sheet(shHead('Relatório para o médico')+`<p class="note" style="margin-top:8px">Um PDF com crescimento, mamadas, sono, fraldas, extrações, medicamentos, temperatura e vacinas, pronto a mostrar ou a enviar.</p>
  <label class="f">Período</label><div class="bbml">${[[1,'24 h'],[3,'3 dias'],[7,'7 dias'],[14,'14 dias'],[30,'30 dias'],[0,'Tudo']].map(([v,l])=>`<button data-act="bbrep" data-v="${v}">${l}</button>`).join('')}</div>`)}
async function bbReport(days){closeSheet(true);toast('A gerar o PDF…');
  try{await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')}catch(e){return toast('Precisa de internet para gerar o PDF desta vez')}
  const p=BB(),b=bbBirth(),now=Date.now(),t0=days?dayStart(now-(days-1)*DAY):Math.min(b??now,...BL().map(x=>ms(x.at))),nd=Math.max(1,Math.round((dayStart(now)-dayStart(t0))/DAY)+1);
  const inP=x=>ms(x.at)>=t0&&ms(x.at)<=now,L=BL().filter(inP),T=t=>L.filter(x=>bbt(x)===t);
  const fe=T('feed'),ma=fe.filter(x=>x.extra.how==='mama'&&x.end_at),bi=fe.filter(x=>x.extra.how==='bib'),di=T('diaper'),pu=T('pump'),me=T('med'),te=T('temp');
  const slp=BL().filter(x=>bbt(x)==='sleep').reduce((s,x)=>s+Math.max(0,Math.min(x.end_at?ms(x.end_at):now,now)-Math.max(ms(x.at),t0)),0);
  const longest=T('sleep').filter(x=>x.end_at).reduce((m,x)=>Math.max(m,ms(x.end_at)-ms(x.at)),0);
  const sd=ma.reduce((o,x)=>{const d=bbSegDur(x);o.E+=d.E;o.D+=d.D;return o},{E:0,D:0});
  const mlB=bi.reduce((s,x)=>s+(+x.extra.ml||0),0),mlS=bi.filter(bbSonda).reduce((s,x)=>s+(+x.extra.ml||0),0),mlF=bi.filter(x=>x.extra.lk!=='mat').reduce((s,x)=>s+(+x.extra.ml||0),0),mlP=pu.reduce((s,x)=>s+(+x.extra.ml||0),0);
  const dd=t=>{const p=lp(t);return pad(p.d)+'/'+pad(p.m)+'/'+p.y},dh=t=>dd(t)+' '+hm(t),f1=v=>String(Math.round(v*10)/10).replace('.',','),hs=d=>f1(d/3600000)+' h';
  const{jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a4'}),W=210,M=16,R=W-M;let y=0;
  const need=h=>{if(y+h>280){d.addPage();y=18}};
  const H=t=>{need(14);y+=4;d.setFont('helvetica','bold');d.setFontSize(12);d.setTextColor(47,111,124);d.text(t,M,y);d.setDrawColor(220,210,196);d.setLineWidth(.3);d.line(M,y+2,R,y+2);y+=7};
  const P=(t,bold)=>{d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(10);d.setTextColor(31,27,22);for(const l of d.splitTextToSize(t,R-M)){need(5);d.text(l,M,y);y+=5}};
  const KV=rows=>{const cw=(R-M)/rows.length;need(16);rows.forEach(([k,v],i)=>{const x=M+i*cw;d.setFillColor(244,239,231);d.roundedRect(x,y,cw-3,14,2,2,'F');d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(107,98,88);d.text(k,x+3,y+5);d.setFont('helvetica','bold');d.setFontSize(12);d.setTextColor(31,27,22);d.text(String(v),x+3,y+11)});y+=18};
  const bars=(lab,vals,fmt)=>{const n=vals.length;if(n<2)return;need(36);d.setFont('helvetica','normal');d.setFontSize(8.5);d.setTextColor(107,98,88);d.text(lab,M,y);y+=3;const h=24,mx=Math.max(...vals.map(v=>v.v),1),bw=(R-M)/n;
    vals.forEach((v,i)=>{const bh=h*v.v/mx;d.setFillColor(63,127,140);if(bh>0)d.rect(M+i*bw+bw*.15,y+h-bh,bw*.7,bh,'F');if(n<=16||i%Math.ceil(n/12)===0){d.setFontSize(6.5);d.setTextColor(140,130,120);d.text(v.l,M+i*bw+bw/2,y+h+3.5,{align:'center'})}if(n<=16&&v.v){d.setFontSize(6.5);d.setTextColor(31,27,22);d.text(fmt(v.v),M+i*bw+bw/2,y+h-bh-1,{align:'center'})}});y+=h+8};
  // cabeçalho
  d.setFillColor(47,111,124);d.roundedRect(M,14,11,11,2.5,2.5,'F');d.setFont('helvetica','bold');d.setFontSize(13);d.setTextColor(255,255,255);d.text((p.title||'?')[0].toUpperCase(),M+5.5,21.6,{align:'center'});
  d.setTextColor(31,27,22);d.setFontSize(19);d.text('Resumo para o médico',M+15,20.5);d.setFont('helvetica','normal');d.setFontSize(9.5);d.setTextColor(107,98,88);
  d.text(`${p.title}${b!=null?(bbFem()?' · nascida a ':' · nascido a ')+dd(b)+' · '+bbAge(p):''}`,M+15,25.5);
  d.text(`Período: ${dd(t0)} a ${dd(now)} (${nd} ${nd===1?'dia':'dias'}) · gerado a ${dh(now)}`,M,33);d.setDrawColor(47,111,124);d.setLineWidth(.7);d.line(M,36,R,36);y=44;
  // crescimento
  const gs=bbGrows().slice(0,5),sex=p.extra&&p.extra.sex;
  if(gs.length){H('Crescimento');for(const x of gs){const day=b!=null?Math.round((dayStart(ms(x.at))-b)/DAY):null,parts=Object.entries(GROW).filter(([k])=>x.extra[k]>0).map(([k,g])=>{const pc=sex&&day!=null?bbPct(g.ind,sex,day,+x.extra[k]):null;return g.n+' '+g.f(+x.extra[k])+' '+g.u+(pc!=null?' ('+bbPctTxt(pc)+')':'')});P(dd(ms(x.at))+' — '+parts.join(' · '))}
    if(sex)P('Percentis das curvas da OMS.',false)}
  // alimentação
  H('Alimentação');KV([['Mamadas (total)',fe.length],['Por dia',f1(fe.length/nd)],['Biberão',mlB-mlS?mlB-mlS+' ml':'—'],...(mlS?[['Por sonda',mlS+' ml']]:[]),[mlS?'Os dois por dia':'Biberão por dia',mlB?Math.round(mlB/nd)+' ml':'—']]);
  if(ma.length)P(`Ao peito: ${ma.length} mamadas, em média ${bbDur(ma.reduce((s,x)=>s+ms(x.end_at)-ms(x.at),0)/ma.length)} (esquerda ${bbDur(sd.E)}, direita ${bbDur(sd.D)} no total).`);
  if(bi.length){const so=bi.filter(bbSonda).length;P(`${so===bi.length?'Por sonda':so?'Biberão e sonda':'Biberão'}: ${bi.length}${so&&so<bi.length?`, ${so} por sonda`:''} (${mlF} ml de fórmula, ${mlB-mlF} ml de leite materno).`)}
  if(pu.length)P(`Extrações: ${pu.length}, total ${mlP} ml.`);
  const per=(fn)=>{const o=[];for(let i=0;i<nd;i++){const a=dayStart(t0)+i*DAY;o.push({l:pad(lp(a).d)+'/'+pad(lp(a).m),v:fn(a,a+DAY)})}return o};
  bars('Mamadas por dia',per((a,z)=>fe.filter(x=>ms(x.at)>=a&&ms(x.at)<z).length),v=>String(v));
  // sono
  H('Sono');KV([['Sono por dia',hs(slp/nd)],['Sono mais longo',longest?bbDur(longest):'—'],['Sonos registados',T('sleep').length]]);
  bars('Horas de sono por dia',per((a,z)=>BL().filter(x=>bbt(x)==='sleep').reduce((s,x)=>s+Math.max(0,Math.min(x.end_at?ms(x.end_at):now,z)-Math.max(ms(x.at),a)),0)/3600000),v=>f1(v));
  // fraldas
  H('Fraldas');const co=di.filter(bbPoo).length,xx=di.filter(bbWet).length,sc=di.filter(x=>x.extra.d==='seca').length;KV([['Fraldas',di.length],['Por dia',f1(di.length/nd)],['Molhadas',xx],['Com cocó',co],...(sc?[['Secas',sc]]:[])]);
  {const cc={};di.forEach(x=>{if(x.extra.cor)cc[x.extra.cor]=(cc[x.extra.cor]||0)+1});const ks=Object.keys(cc);if(ks.length)P('Cor do cocó: '+BBCOR.filter(c=>cc[c[0]]).map(c=>c[1].toLowerCase()+' '+cc[c[0]]).join(', ')+'.');
   const al=di.filter(x=>bbCorAlert(x.extra.cor));for(const x of al)P(dh(ms(x.at))+' — cocó '+bbCorN(x.extra.cor)+(x.extra.tex?', '+x.extra.tex:'')+((x.extra.ph||[]).length?' (há foto)':''),true)}
  // medicamentos e temperatura
  if(me.length||te.length){H('Medicamentos e temperatura');for(const t of bbVdRep(t0,now))P(t);const ev=[...me.filter(x=>!bbVdIs(x.extra.m)),...te].sort((a,b)=>ms(a.at)-ms(b.at));for(const x of ev)P(dh(ms(x.at))+' — '+(bbt(x)==='med'?(x.extra.n||'Medicamento')+(x.extra.dose?' '+x.extra.dose:''):'Temperatura '+String(x.extra.c).replace('.',',')+' °C')+(x.notes?' ('+x.notes+')':''));
    if(te.length)P('Temperatura máxima: '+String(Math.max(...te.map(x=>+x.extra.c))).replace('.',',')+' °C',true)}
  // vacinas
  if(b!=null&&!bbPre()){const vs=bbVacs().map(x=>({x,c:bbChk(x.k),due:bbDue(b,x)})),done=vs.filter(v=>v.c),next=vs.filter(v=>!v.c).slice(0,2);H('Vacinas (PNV)');
    for(const v of done)P(dd(ms(v.c.at))+' — '+v.x.t.replace(/^Vacinas? /,'')+': '+v.x.s.replace(/ · /g,', '));
    for(const v of next)P('Prevista ~'+dd(v.due)+' — '+v.x.t.replace(/^Vacinas? /,'')+': '+v.x.s.replace(/ · /g,', '))}
  // notas
  const nt=L.filter(x=>x.notes&&BBLOG.has(bbt(x)));if(nt.length){H('Notas dos registos');for(const x of nt.slice(0,25))P(dh(ms(x.at))+' — '+bbLabel(x).replace(/^[^\wÀ-ÿ]+/,'')+': '+x.notes)}
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFont('helvetica','normal');d.setFontSize(7.5);d.setTextColor(150,140,130);d.text('Registos feitos pelos pais na app Couple. Não substitui a avaliação médica.',M,289);d.text(i+' / '+n,R,289,{align:'right'})}
  const blob=d.output('blob'),name=`Resumo ${p.title} ${ymd(now)}.pdf`,file=new File([blob],name,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Resumo para o médico'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();toast('PDF guardado')}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!b.dataset.act.startsWith('bb'))return;const a=b.dataset.act,d=b.dataset;
  const press=()=>{b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
  switch(a){
    case 'bbfi':return bbFiSheet();
    case 'bbfiset':{let v=d.v!=null?+d.v:null;if(v==null){const h=parseInt($('#bbfih').value)||0,m=parseInt($('#bbfim').value)||0;v=h*60+m;if(v<30||v>480)return toast('Escolhe um intervalo entre 30 min e 8 h')}
      const p=snap(BB());p.extra={...p.extra,fi:v||0};put(p,true);closeSheet(true);bbFeedNotifySync();render();const pl=bbFeedPlan(),x=bbIvT();if(!v&&!(pl&&pl.iv))return toast('A média aparece com 4 mamadas em 24 horas');return toast(x[0].toUpperCase()+x.slice(1)+(pl&&pl.next>Date.now()?' · próxima ≈ '+hm(pl.next):''))}
    case 'bbfnot':{const p=snap(BB()),on=!(p.extra&&p.extra.fnot);p.extra={...p.extra,fnot:on};put(p,true);bbFeedNotifySync();render();return toast(on?'Os dois recebem um aviso na hora da mamada':'Aviso da mamada desligado')}
    case 'bbpumpx':return bbPumpSheet();
    case 'bbpsd':lset('bbpsd',d.k);return press();
    case 'bbpst':lset('bbpst',d.k);return press();
    case 'bbpump':{const v=+(d.v||($('#bbpml')||{}).value);if(!(v>=1&&v<=600))return toast('Quantidade entre 1 e 600 ml');return bbPumpLog(v)}
    case 'bbbres':lset('bbbres',d.k);return press();
    case 'bbsndx':return bbSndSheet();
    case 'bbsnd':if(BBAk===d.k){bbStopSnd();return bbSndSheet()}bbPlay(d.k);return bbSndSheet();
    case 'bbslv':lset('bbslv',d.k);press();if(BBAk)bbPlay(BBAk);return;
    case 'bbstm':lset('bbstm',d.k);press();if(BBAk){const m=+d.k;clearTimeout(BBAt);BBAend=m?Date.now()+m*MIN:0;if(m)BBAt=setTimeout(bbStopSnd,m*MIN);render(true)}return;
    case 'bbsstop':bbStopSnd();return $('.sheet [data-act=bbsstop]')?bbSndSheet():null;
    case 'bbrepx':return bbRepSheet();
    case 'bbrep':return bbReport(+d.v);
  }
});
// contagem e vigília a atualizar sem redesenhar o ecrã
setInterval(()=>{if(document.hidden)return;const now=Date.now();
  document.querySelectorAll('[data-cd]').forEach(el=>{const l=+el.dataset.cd-now;el.textContent=l<0?'+'+bbHM(-l):bbHM(l)});
  document.querySelectorAll('[data-agohm]').forEach(el=>{el.textContent=bbHM(now-+el.dataset.agohm)});
  document.querySelectorAll('circle[data-cd0]').forEach(el=>{const a=+el.dataset.cd0,z=+el.dataset.cd1,C=+el.getAttribute('stroke-dasharray');el.setAttribute('stroke-dashoffset',(C*(1-Math.max(0,Math.min(1,(now-a)/(z-a))))).toFixed(1))})},15000);
