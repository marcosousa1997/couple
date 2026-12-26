/* ---------- bebé 6.0: Agora · Dia · Semana · Mais, barra de registo, «Quando?», modo noite ----------
   Formato dos registos igual ao de antes. Novidades guardadas no mesmo item:
     mamada: extra.pz = [{a, b}] pausas (b vazio enquanto está em pausa), extra.cup = ml do copo coletor
     biberão: extra.src = 'copo' quando é o leite do copo coletor */
const BBIC={
  mama:'<path d="M12 3c-3.5 4.5-6 7.6-6 10.5a6 6 0 0 0 12 0C18 10.6 15.5 7.5 12 3z"/>',
  bib:'<path d="M9 2h6M10 2v3L8 8v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8l-2-3V2M8 13h8"/>',
  dia:'<path d="M3 7h18v2a9 9 0 0 1-18 0V7zM8 7v3M16 7v3"/>',
  sono:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  mais:'<path d="M12 5v14M5 12h14"/>',
  temp:'<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
  med:'<path d="M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM8.5 8.5l7 7"/>',
  pump:'<path d="M7 3h10v4H7zM6 7h12l-1 13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM9 12h6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'};
const bbSvg=(k,s)=>`<svg class="ic" width="${s||22}" height="${s||22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BBIC[k]}</svg>`;
const bbTxt=x=>bbLabel(x).replace(/^[^\wÀ-ÿ]+\s*/,'');
const bbMinOf=(t,d0)=>(t-d0)/MIN;
const bbSexA=()=>bbFem()?'Acordada':'Acordado';

/* --- modo noite: escuro e só o essencial, sozinho das 21h às 7h --- */
const bbNightAuto=()=>{const h=new Date().getHours();return h>=21||h<7};
function bbNight(){const o=lget('bbnight');if(o&&o.until>Date.now())return o.v==='on';return bbNightAuto()}
function bbNightToggle(){const on=!bbNight(),b=new Date();b.setMinutes(0,0,0);do{b.setHours(b.getHours()+1)}while(b.getHours()!==7&&b.getHours()!==21);lset('bbnight',{v:on?'on':'off',until:+b});render();toast(on?'Modo noite ligado':'Modo noite desligado')}
// barra de registo fixa e modo noite: fora do #main, para não mexerem com a animação das vistas
function bbChrome(){const show=S.view==='bebe'&&bbOn()&&!bbPre(),root=document.documentElement;
  root.classList.toggle('bbn',show&&bbNight());root.classList.toggle('bbv',show);const old=document.getElementById('bbbar');if(old)old.remove();if(!show)bbDialClose()}
// botão + do Bebé: abre as ações por cima dele, com a Mama mais perto do polegar
function bbDialClose(){const d=document.getElementById('bbdial');if(d)d.remove();const f=$('#fab');if(f)f.classList.remove('open')}
function bbDial(){bbDialClose();bbRegSheet()}
document.addEventListener('click',e=>{if(e.target.closest('#bbdial'))setTimeout(bbDialClose,0)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')bbDialClose()});
/* --- «Quando?» --- */
function bbWReset(){S.bbW={off:0,custom:false}}
function bbWhen(){const w=S.bbW||{};if(w.custom){const d=$('#bbwd'),t=$('#bbwt');if(d&&t&&d.value&&t.value)return fromYmd(d.value,t.value);return w.at||Date.now()}return Date.now()-(w.off||0)*MIN}
function bbWNote(){const t=bbWhen(),r=relDay(t);return 'Fica registado '+(r==='Hoje'?'às ':r.toLowerCase()+' às ')+hm(t)+(t>Date.now()+MIN?' · não pode ser no futuro':'')}
function bbWhenHTML(q){const w=S.bbW||{off:0},t=bbWhen();
  return `<label class="f">${q}</label><div class="chips">${[['Agora',0],['há 5 min',5],['há 15 min',15],['há 30 min',30]].map(([l,v])=>`<button class="chip" data-act="bbw" data-v="${v}" aria-pressed="${!w.custom&&w.off===v}">${l}</button>`).join('')}<button class="chip" data-act="bbw" data-v="-1" aria-pressed="${!!w.custom}">${bbI('clock')}Outra hora</button></div>
  <div class="bbwx" id="bbwx"${w.custom?'':' hidden'}><input type="time" id="bbwt" value="${hm(t)}" aria-label="Hora"><input type="date" id="bbwd" value="${ymd(t)}" aria-label="Dia"></div><div class="bbwn" id="bbwn">${esc(bbWNote())}</div>`}
const bbWOk=()=>{if(bbWhen()>Date.now()+MIN){toast('A hora não pode ser no futuro');return false}return true};
document.addEventListener('input',e=>{if(e.target.id==='bbwt'||e.target.id==='bbwd'){const n=$('#bbwn');if(n)n.textContent=bbWNote()}});

/* --- folhas de registo --- */
function bbShMama(){const M=S.bbM||(S.bbM={mode:'agora',e:10,d:10,first:bbNextSide()||'E',cup:0,cupDest:'bib',cupSt:'frig',cupBib:0}),nx=bbNextSide(),ag=M.mode==='agora';
  const big=s=>`<button class="bbsdb${nx===s?' sug':''}" data-act="bbmstart" data-s="${s}"><b>${s}</b><span>${SIDE[s]}</span><small>${nx===s?'a seguir':''}</small></button>`;
  const step=(k,l,v,u)=>`<div class="bbstp"><span>${l}</span><div><button data-act="bbmstep" data-k="${k}" data-v="-1" aria-label="Menos">−</button><b id="bbm-${k}">${v} ${u}</b><button data-act="bbmstep" data-k="${k}" data-v="1" aria-label="Mais">+</button></div></div>`;
  sheet(shHead('Mamada')+`<div class="seg bbseg" style="margin-top:10px"><button data-act="bbmmode" data-k="agora" aria-pressed="${ag}">Começar agora</button><button data-act="bbmmode" data-k="feita" aria-pressed="${!ag}">Já terminou</button></div>
  ${ag?`<div class="bbsdbs">${big('E')}${big('D')}</div>`:`<div class="bbstps">${step('e','Esquerda',M.e,'min')}${step('d','Direita',M.d,'min')}
    <div class="seg bbseg" id="bbmord"${M.e&&M.d?'':' hidden'}><button data-act="bbmord" data-k="E" aria-pressed="${M.first==='E'}">Esq. → dir.</button><button data-act="bbmord" data-k="D" aria-pressed="${M.first==='D'}">Dir. → esq.</button></div>
    ${bbCupBox('bbM','Copo coletor')}</div>`}
  ${bbWhenHTML('Quando começou?')}${ag?'':`<div class="actions"><button class="btn y" data-act="bbm2save" style="flex:1">Guardar mamada</button></div>`}`)}
function bbStartFeed(side){if(!bbWOk())return;const at=bbWhen(),sl=bbStop('sleep',at);
  const it=bbLog({t:'feed',how:'mama',seg:[{s:side,a:toIso(at)}]},'Mama',at);closeSheet(true);S.bbTab='';bbUndoNew(it,'Mamada a contar · '+SIDE[side].toLowerCase()+(sl?' · sono terminado':''))}
function bbSaveFeita(){if(!bbWOk())return;const M=S.bbM,a=bbWhen(),tm=M.e+M.d;if(!tm)return toast('Põe os minutos de pelo menos um lado');
  const first=M.e&&M.d?M.first:(M.e?'E':'D'),seg=[{s:first,a:toIso(a)}];if(M.e&&M.d)seg.push({s:first==='E'?'D':'E',a:toIso(a+(first==='E'?M.e:M.d)*MIN)});
  const its=[bbLog({t:'feed',how:'mama',seg,...(M.cup?{cup:M.cup}:{})},'Mama',a,a+tm*MIN)];
  bbCupFix(M);const ch=M.cup?bbCupApply(its[0],M.cup,M.cupDest,M.cupSt,M.cupBib):{add:[],old:[]};
  closeSheet(true);S.bbM=null;render();
  toast('Mamada das '+hm(a)+' registada'+(M.cup?' · '+bbCupTxt(M.cupDest,M.cupSt,M.cup,M.cupBib):''),()=>{bbCupUndo(ch);its.forEach(it=>{S.items.delete(it.id);OB[it.id]={op:'del',g:++G}});persist();flushSoon();bbFeedNotifySync();render()})}
function bbShDia(){const F=S.bbF||(S.bbF={d:null,cor:null,tex:null});
  sheet(shHead('Fralda')+`<div class="bbk3 bbk4">${[['xixi','Xixi','xixi'],['coco','Cocó','coco'],['ambos','Os dois',''],['seca','Seca','fralda']].map(([k,l,ic])=>`<button class="k-${k}" data-act="bbfk" data-k="${k}" aria-pressed="${F.d===k}">${ic?bbG(ic,22):`<i class="bbdi2">${bbG('xixi',22)}${bbG('coco',22)}</i>`}<span>${l}</span></button>`).join('')}</div>
  <p class="note" id="bbfsn" style="margin:8px 2px 0"${F.d==='seca'?'':' hidden'}>Trocada sem nada ou estragada: só desconta no stock.</p>
  <div id="bbfc"${bbPoo({extra:F})?'':' hidden'}><label class="f">Cor (opcional)</label><div class="bbcor">${BBCOR.map(([k,l,c])=>`<button data-act="bbfcor" data-k="${k}" aria-pressed="${F.cor===k}"><i style="background:${c}"></i>${l}</button>`).join('')}</div>
  <label class="f">Textura (opcional)</label><div class="seg bbseg">${BBTEX.map(([k,l])=>`<button data-act="bbftex" data-k="${k}" aria-pressed="${F.tex===k}">${l}</button>`).join('')}</div></div>
  ${bbWhenHTML('Quando?')}<div class="actions"><button class="btn" data-act="bbfsave" data-ph="1" id="bbfph"${bbPoo({extra:F})?'':' hidden'}>${bbG('foto',18)} Com foto</button><button class="btn y" data-act="bbfsave" style="flex:1">Registar fralda</button></div>`)}
function bbSaveDia(photo){const F=S.bbF||{};if(!F.d)return toast('Escolhe como estava a fralda');if(!bbWOk())return;const at=bbWhen();
  const ex={t:'diaper',d:F.d};if(bbPoo({extra:F})){if(F.cor)ex.cor=F.cor;if(F.tex)ex.tex=F.tex}
  const it=bbLog(ex,'Fralda',at),a=bbStockCheck(true);closeSheet(true);S.bbF=null;bbUndoNew(it,DIAP[F.d][1]+' às '+hm(at)+bbShopTxt(a));
  if(bbCorAlert(ex.cor)||photo)bbDiaDet(it.id)}
function bbShBib(){const R=bbReserve(),B=S.bbB||(S.bbB={lk:lget('bblk')||'form',ml:(BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='bib')||{extra:{}}).extra.ml||60});
  const opts=[['form','Fórmula'],['mat','Materno'],['res','Do frio']];
  sheet(shHead('Biberão')+`<div class="seg bbseg" style="margin-top:10px">${opts.map(([k,l])=>`<button data-act="bbblk" data-k="${k}" aria-pressed="${B.lk===k}">${l}</button>`).join('')}</div>
  <p class="note" id="bbbrn" style="margin:8px 2px 0"${R.tot&&B.lk!=='res'?'':' hidden'}>No frio: ${R.tot} ml. Se o biberão veio de lá, escolhe «Do frio».</p>${bbColdBox('bbB')}<div class="bbml" style="margin-top:12px">${[30,60,90,120,150,180].map(v=>`<button data-act="bbbml" data-v="${v}" class="${B.ml===v?'on':''}">${v}</button>`).join('')}</div>
  <div class="bbstp" style="margin-top:8px"><span>Quantidade</span><div class="bbfm"><button data-act="bbbml" data-d="-5" aria-label="Menos 5 ml">−</button><label class="bbadjv"><input id="bbbmlv" type="number" inputmode="numeric" min="1" max="400" value="${B.ml}" aria-label="Quantidade, em ml">ml</label><button data-act="bbbml" data-d="5" aria-label="Mais 5 ml">+</button></div></div>
  ${bbWhenHTML('Quando?')}<div class="actions"><button class="btn y" data-act="bbbsave" style="flex:1" id="bbbsv">Registar ${B.ml} ml</button></div>`)}
// muda os ml do biberão novo sem redesenhar a folha (inp = está a escrever no campo)
function bbBibMl(v,inp){const B=S.bbB;B.ml=v;document.querySelectorAll('.sheet .bbml button').forEach(x=>x.classList.toggle('on',+x.dataset.v===v));if(!inp)$('#bbbmlv').value=v;$('#bbbsv').textContent=v?'Registar '+v+' ml':'Registar';bbColdSync()}
document.addEventListener('input',e=>{if(e.target.id==='bbbmlv'){S.bbB.mt=1;bbBibMl(Math.max(0,Math.min(400,parseInt(e.target.value)||0)),true)}});
document.addEventListener('focusout',e=>{if(e.target.id==='bbbmlv'&&S.bbB)e.target.value=S.bbB.ml||''});
function bbSaveBib(){const B=S.bbB;if(!(B.ml>0))return toast('Escreve quantos ml foram');if(!bbWOk())return;const at=bbWhen(),res=B.lk==='res',rs=res?bbColdTake(B):null;
  const it=bbLog({t:'feed',how:'bib',ml:B.ml,lk:B.lk==='form'?'form':'mat',...(res?{res:true,rs}:{})},'Biberão',at),sa=bbStockCheck(true);if(B.lk!=='res')lset('bblk',B.lk);
  closeSheet(true);S.bbB=null;bbUndoNew(it,'Biberão de '+B.ml+' ml às '+hm(at)+(rs&&rs.length?' · '+bbColdLeft():'')+bbShopTxt(sa))}
function bbShSono(){const rs=bbRunning('sleep'),ls=bbLast('sleep');
  sheet(shHead(rs?'Acordou':'Adormeceu')+`<p class="note" style="margin:8px 0 0">${rs?'A dormir desde as '+hm(ms(rs.at))+' ('+bbDur(Date.now()-ms(rs.at))+').':ls&&ls.end_at?bbSexA()+' há '+bbDur(Date.now()-ms(ls.end_at))+'.':''}</p>
  ${bbWhenHTML(rs?'Quando acordou?':'Quando adormeceu?')}<div class="actions"><button class="btn y" data-act="bbs2save" style="flex:1">${rs?'Registar que acordou':'Registar que adormeceu'}</button></div>`)}
function bbSaveSono(){if(!bbWOk())return;const at=bbWhen(),rs=bbRunning('sleep');closeSheet(true);
  if(rs){if(at<=ms(rs.at))return toast('Acordou antes de adormecer? Confirma a hora.');const n=bbStop('sleep',at);render();if(n)toast('Dormiu '+bbDur(ms(n.end_at)-ms(n.at)));return}
  const it=bbLog({t:'sleep'},'Sono',at);bbUndoNew(it,'A dormir desde as '+hm(at))}
function bbShOutros(){const T=(act,ic,tone,l)=>`<button data-act="${act}">${bbTl(ic,tone,17)}${l}</button>`;
  sheet(shHead('Outros registos')+`<div class="pick4 bbpick3">${T('bbtemp','temp','sh','Temperatura')}${T('bbmedx','med','sh','Medicamento')}${T('bbpumpx','pump','bb','Extração')}${T('bbdnew','nota','re','Nota ou foto')}${T('bbsndx','som','sl','Sons')}${T('bbrepx','pdf','ta','Relatório')}</div>`)}

/* --- mamada a decorrer (com pausa e copo coletor) --- */
const bbPaused=x=>{const p=(x.extra&&x.extra.pz)||[];return !!(p.length&&!p[p.length-1].b)};
function bbLive(rf){const d=bbSegDur(rf),cur=bbFeedSide(rf),pz=bbPaused(rf),cup=rf.extra.cup||0;
  const sb=s=>`<button data-act="bbmama" data-s="${s}" aria-pressed="${cur===s}"><b>${SIDE[s]}</b><span data-fd="${s}">${bbClk(d[s])}</span></button>`;
  return `<div class="bblv${pz?' pz':''}"><div class="bblvh"><span>${pz?'Em pausa':'A mamar'} · ${SIDE[cur].toLowerCase()}</span><small>desde as ${hm(ms(rf.at))}</small></div>
  <b class="bblvt" data-fd="T">${bbClk(d.E+d.D)}</b><div class="bblvs">${sb('E')}${sb('D')}</div>
  <div class="bbstp bbcup"><span>Copo coletor</span><div><button data-act="bbcup" data-v="-5" aria-label="Menos 5 ml">−</button><b>${cup} ml</b><button data-act="bbcup" data-v="5" aria-label="Mais 5 ml">+</button></div></div>
  <div class="bbla"><button class="btn" data-act="bbpause">${pz?'Continuar':'Pausa'}</button><button class="btn y" data-act="bbfend2">Terminar</button></div>
  <button class="link bblvx" data-act="bbedit" data-id="${esc(rf.id)}">Corrigir hora ou tempos</button></div>`}
function bbPause(){const r=bbRunning('feed');if(!r)return;const n=snap(r),pz=[...((n.extra&&n.extra.pz)||[])],now=toIso(Date.now());
  if(pz.length&&!pz[pz.length-1].b)pz[pz.length-1]={...pz[pz.length-1],b:now};else pz.push({a:now,b:null});n.extra={...n.extra,pz};put(n)}
function bbCup(dv){const r=bbRunning('feed');if(!r)return;const n=snap(r);n.extra={...n.extra,cup:Math.max(0,Math.min(400,(n.extra.cup||0)+dv))};put(n)}
function bbFeedEnd2(){const r=bbRunning('feed');if(!r)return;const now=Date.now(),n=snap(r),pz=[...((n.extra&&n.extra.pz)||[])];if(pz.length&&!pz[pz.length-1].b){pz[pz.length-1]={...pz[pz.length-1],b:toIso(now)};n.extra={...n.extra,pz}}
  n.end_at=toIso(Math.max(ms(n.at)+MIN/2,now));{const d0=bbSegDur(n);if(d0.E+d0.D<MIN&&!(n.extra.cup>0)){const old=snap(r);remove(n.id);bbFeedNotifySync();render();return toast('Mamada com menos de 1 minuto: não ficou registada',()=>{put(old,true);bbFeedNotifySync();render()})}}
  put(n,true);bbFeedNotifySync();render();const d=bbFeedMins(n),cup=n.extra.cup||0;
  const msg='Mamada de '+bbMinT(d.tot)+(d.E&&d.D?` (esq. ${bbMinT(d.E)}, dir. ${bbMinT(d.D)})`:'')+(cup?' · copo '+cup+' ml':'');
  if(cup)bbCupSheet(n.id,msg);else toast(msg)}

/* --- Agora --- */
function bbStatus(){const pl=bbFeedPlan(),now=Date.now(),e=(BB().extra)||{},nx=bbNextSide(),rs=bbRunning('sleep'),ls=bbLast('sleep');
  let h='<div class="bbsc">';
  if(!pl)h+=`<div class="bbsct"><b>Ainda sem mamadas</b><small>Usa o botão + para registar a primeira.</small></div>`;
  else{const a=ms(pl.lf.at),R=44,C=2*Math.PI*R,left=pl.next?pl.next-now:null,late=left!=null&&left<0,frac=pl.iv?Math.max(0,Math.min(1,(now-a)/pl.iv)):0;
    h+=`<div class="bbscr"><div class="bbrg2${late?' bblate':''}"><svg viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="${R}" class="bg"/>${pl.iv?`<circle cx="52" cy="52" r="${R}" class="fg" data-cd0="${a}" data-cd1="${pl.next}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-frac)).toFixed(1)}" transform="rotate(-90 52 52)"/>`:''}</svg>
      <div>${pl.iv?`<b data-cd="${pl.next}">${late?'+'+bbHM(-left):bbHM(left)}</b><small>${late?'atrasada':'em falta'}</small>`:`<b data-agohm="${a}">${bbHM(now-a)}</b><small>desde a última</small>`}</div></div>
      <div class="bbsct"><small>Próxima mamada</small>${pl.next?`<b class="bbbg">≈ ${hm(pl.next)}</b>`:'<b>Sem intervalo</b>'}<small>Última às ${hm(a)} · ${pl.lf.extra.how==='bib'?'biberão '+(pl.lf.extra.ml||'')+' ml':bbTxt(pl.lf).replace('Mama · ','')}</small>
      <div class="bbscb">${nx?`<span class="bbchip">Começar pela ${SIDE[nx].toLowerCase()}</span>`:''}<button class="bbib" data-act="bbfi" aria-label="Intervalo entre mamadas: ${pl.auto?'média':bbHM(pl.iv||0)}">${bbI('clock')}</button><button class="bbib${e.fnot?' on':''}" data-act="bbfnot" aria-pressed="${!!e.fnot}" aria-label="Avisar os dois na hora da mamada">${bbI('bell')}</button></div></div></div>`}
  // sono
  if(rs)h+=`<div class="bbscl"><div><span>A dormir há <b data-agohm="${ms(rs.at)}">${bbHM(now-ms(rs.at))}</b></span><small>desde as ${hm(ms(rs.at))}</small></div><div class="bbnb"><i style="width:100%"></i></div></div>`;
  else if(ls&&ls.end_at&&now-ms(ls.end_at)<8*3600000){const aw=now-ms(ls.end_at),w=bbWakeMed();
    h+=`<div class="bbscl"><div><span>${bbSexA()} há <b data-agohm="${ms(ls.end_at)}">${bbHM(aw)}</b></span><small>${w.m?(w.m-aw>0?'soneca em ~'+bbDur(w.m-aw):'já costuma dormir'):'previsão após mais sonos'}</small></div>${w.m?`<div class="bbnb"><i style="width:${Math.round(Math.max(0,Math.min(1,aw/w.m))*100)}%"></i></div>`:''}</div>`}
  return h+'</div>'}
function bbStrip(){const now=Date.now(),W0=now-12*3600000,P=t=>Math.max(0,Math.min(100,(t-W0)/(12*36000))).toFixed(2),L=BL().filter(x=>BBLOG.has(bbt(x)));
  const fe=L.filter(x=>bbIsFeed(x)&&(x.end_at?ms(x.end_at):x.extra.how==='bib'?ms(x.at)+6*MIN:now)>W0),sl=L.filter(x=>bbt(x)==='sleep'&&(x.end_at?ms(x.end_at):now)>W0),di=L.filter(x=>bbt(x)==='diaper'&&ms(x.at)>W0);
  const blk=(x,end,cls)=>`<i class="${cls}" style="left:${P(ms(x.at))}%;width:${Math.max(1.2,P(end)-P(ms(x.at))).toFixed(2)}%"></i>`;
  const marks=[];{const d=new Date(W0);d.setMinutes(0,0,0);while(+d<now){d.setHours(d.getHours()+1);if(d.getHours()%3===0&&+d<now)marks.push(+d)}}
  return `<button class="bbstr" data-act="bbtab" data-k="dia"><div class="bbsth"><b>Últimas 12 horas</b><small>Ver o dia ›</small></div><div class="bbstt">
  <div class="r1">${fe.map(x=>blk(x,x.end_at?ms(x.end_at):x.extra.how==='bib'?ms(x.at)+6*MIN:now,x.extra.how==='bib'?'bi':'fe')).join('')}</div>
  <div class="r2">${sl.map(x=>blk(x,x.end_at?ms(x.end_at):now,'sl')).join('')}</div>
  <div class="r3">${di.map(x=>`<i style="left:${P(ms(x.at))}%;background:${x.extra.d==='seca'?'var(--con)':x.extra.d==='xixi'?'var(--tRe)':(BBCOR.find(c=>c[0]===x.extra.cor)||[0,0,'#8b5a2b'])[2]}"></i>`).join('')}</div></div>
  <div class="bbstm">${marks.map(t=>`<span style="left:${P(t)}%">${new Date(t).getHours()}h</span>`).join('')}</div>
  <div class="bbstl"><span><i class="fe"></i>Mamadas</span><span><i class="sl"></i>Sono</span><span><i class="di"></i>Fraldas</span></div></button>`}
const BBTI={feed:'mama',diaper:'dia',sleep:'sono',temp:'temp',med:'med',pump:'pump',bath:'banho'};
function bbRow2(x,last){const e=x.extra||{},t=bbt(x),a=ms(x.at),b=x.end_at?ms(x.end_at):null,m=mem(x.created_by);let sub='';
  if(t==='feed'&&e.how==='mama'){const d=bbSegDur(x);sub=b?bbDur(d.E+d.D)+(d.E&&d.D?` · esq. ${bbDur(d.E)}, dir. ${bbDur(d.D)}`:''):'a decorrer';if(e.cup)sub+=' · copo '+e.cup+' ml'}
  else if(t==='feed')sub=e.src==='copo'?'leite do copo coletor':e.res?'do frio':e.lk==='mat'?'leite materno':'fórmula';
  else if(t==='sleep')sub=b?bbDur(b-a)+' · até às '+hm(b):'a dormir';
  else if(t==='temp'&&e.c>=38)sub='febre';
  if(x.notes)sub=[sub,x.notes].filter(Boolean).join(' · ');
  const ttl=t==='feed'&&e.how==='bib'?'Biberão · '+(e.ml||'')+' ml':t==='sleep'?'Sono':bbTxt(x).replace(/ · (leite materno|fórmula)$/,'');
  return `<button class="bbr2" data-act="bbedit" data-id="${esc(x.id)}"><span class="bbtm">${hm(a)}</span><span class="ic2 k-${t==='feed'?'feed':t}">${bbSvg(t==='feed'&&e.how==='bib'?'bib':BBTI[t]||'mais',18)}</span><span class="tx"><b>${esc(ttl)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${m?avH(m,22):''}</button>`}
function vBbAgora(p){const rf=bbRunning('feed'),night=bbNight();let h=bbSndBar()+bbDiaWarn();
  h+=rf?bbLive(rf):bbStatus();
  if(night)return h+bbNextHTML(true)+`<p class="note bbnn">Modo noite: escuro e só o essencial. Liga-se sozinho das 21h às 7h.</p><div class="bbpad"></div>`;
  h+=bbHojeRow()+bbNextHTML();
  const rec=BL().filter(x=>BBLOG.has(bbt(x))&&ms(x.at)>Date.now()-DAY).slice(0,20);
  if(rec.length)h+=`<div class="bbnxh"><b>Últimos registos</b><button class="link" data-act="bbtab" data-k="dia">Ver em Registos</button></div><div class="bblist">${bbGroupsHTML(rec,3)}</div>`;
  setTimeout(bbWidSync,1500);
  return h+'<div class="bbpad"></div>'}

/* --- Dia --- */
function vBbDia(){const off=S.bbDay||0,d0=dayStart(Date.now())-off*DAY,d1=d0+DAY,now=Date.now(),b=bbBirth(),PX=30,NH=off?24:Math.min(24,Math.max(6,Math.ceil((now-d0)/3600000)+1));
  const ov=x=>{const a=ms(x.at),z=x.end_at?ms(x.end_at):(bbt(x)==='feed'&&x.extra.how==='bib'?a+10*MIN:(bbt(x)==='sleep'||bbt(x)==='feed'?now:a));return z>=d0&&a<d1};
  const L=BL().filter(x=>BBLOG.has(bbt(x))&&ov(x)),fe=L.filter(x=>bbIsFeed(x)),sl=L.filter(x=>bbt(x)==='sleep'),di=L.filter(x=>bbt(x)==='diaper'),ot=L.filter(x=>['temp','med','pump','bath'].includes(bbt(x)));
  const inDay=x=>ms(x.at)>=d0&&ms(x.at)<d1,feD=fe.filter(inDay),diD=di.filter(inDay),ml=feD.filter(x=>x.extra.how==='bib').reduce((s,x)=>s+(+x.extra.ml||0),0);
  const clip=(a,z)=>Math.max(0,Math.min(z,Math.min(d1,now))-Math.max(a,d0)),slT=sl.reduce((s,x)=>s+clip(ms(x.at),x.end_at?ms(x.end_at):now),0),slL=sl.reduce((m,x)=>Math.max(m,(x.end_at?ms(x.end_at):now)-ms(x.at)),0);
  const Y=t=>(Math.max(0,bbMinOf(Math.max(t,d0),d0))/60*PX).toFixed(1),H=(a,z,mn)=>Math.max(mn||14,bbMinOf(Math.min(z,d1),Math.max(a,d0))/60*PX).toFixed(1);
  const canPrev=b==null||d0>b;
  let h=`<div class="bbdn"><button class="bbib" data-act="bbday" data-v="1"${canPrev?'':' disabled'} aria-label="Dia anterior">‹</button><b>${off===0?'Hoje':off===1?'Ontem':cap(DS[new Date(d0).getDay()])} · ${esc(bbDay(d0))}</b><button class="bbib" data-act="bbday" data-v="-1"${off?'':' disabled'} aria-label="Dia seguinte">›</button></div>
  <div class="bbtot"><div><small>Mamadas</small><b class="c-fe">${feD.length}</b><span>${feD.filter(x=>x.extra.how==='mama').length} ao peito${ml?' · '+ml+' ml biberão':''}</span></div><div><small>Sono</small><b class="c-sl">${bbDur(slT)}</b><span>${sl.length} ${sl.length===1?'sono':'sonos'}${slL?' · maior '+bbDur(slL):''}</span></div>
  <div><small>${bbG('xixi',13)}Xixi</small><b class="c-di">${diD.filter(bbWet).length}</b><span>${diD.length} ${diD.length===1?'fralda':'fraldas'}</span></div><div><small>${bbG('coco',13)}Cocó</small><b class="c-co">${diD.filter(bbPoo).length}</b><span>${(()=>{const c=diD.find(bbPoo);return c?'último às '+hm(ms(c.at)):(off?'nenhum':'ainda nenhum')})()}</span></div></div>
  <div class="seg bbseg bbdv"><button data-act="bbdv" data-k="lista" aria-pressed="${S.bbDv!=='graf'}">Lista</button><button data-act="bbdv" data-k="graf" aria-pressed="${S.bbDv==='graf'}">Gráfico</button></div>`;
  if(S.bbDv!=='graf'){h+=bbDayStrip(d0)+(L.filter(inDay).length?bbDayList(L.filter(inDay)):`<p class="note" style="margin:10px 6px 0">Sem registos neste dia.</p>`);return h+'<div class="bbpad"></div>'}
  h+=bbDayChart(L,d0,off);
  if(!L.length)h+=`<p class="note" style="margin:10px 6px 0">Sem registos neste dia.</p>`;
  return h+'<div class="bbpad"></div>'}

/* --- Semana --- */
function vBbSemana(){const b=bbBirth(),t0=dayStart(Date.now()),now=Date.now(),n=b!=null?Math.max(1,Math.min(7,Math.round((t0-b)/DAY)+1)):7,days=[];
  for(let i=n-1;i>=0;i--)days.push(t0-i*DAY);
  const L=BL().filter(x=>BBLOG.has(bbt(x))),sl=L.filter(x=>bbt(x)==='sleep');
  const per=d=>{const z=d+DAY,inD=x=>ms(x.at)>=d&&ms(x.at)<z;return {fe:L.filter(x=>bbIsFeed(x)&&inD(x)).length,di:L.filter(x=>bbt(x)==='diaper'&&inD(x)).length,
    sl:sl.reduce((s,x)=>s+Math.max(0,Math.min(x.end_at?ms(x.end_at):now,z,now)-Math.max(ms(x.at),d)),0)/3600000}};
  const V=days.map(per),full=V.slice(0,-1),f1=v=>String(Math.round(v*10)/10).replace('.',','),avg=k=>full.length?full.reduce((s,v)=>s+v[k],0)/full.length:null;
  const dl=d=>d===t0?'Hoje':DS[new Date(d).getDay()].slice(0,3)+' '+new Date(d).getDate();
  const chart=(title,k,fmt,cls,unit)=>{const mx=Math.max(1,...V.map(v=>v[k])),a=avg(k);return `<div class="bbwk"><div class="bbwkh"><b>${title}</b><small>${a!=null?'média '+fmt(a)+unit:''}</small></div>
    <div class="bbwkb" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${V.map((v,i)=>`<div><span>${fmt(v[k])}</span><i class="${i===n-1?'td':cls}" style="height:${Math.round(6+66*v[k]/mx)}px"></i></div>`).join('')}</div>
    <div class="bbwkd" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${days.map(d=>`<span>${dl(d)}</span>`).join('')}</div></div>`};
  let h=`<p class="note" style="margin:0 6px 10px">${n<7?'Desde que nasceu':'Últimos 7 dias'} · hoje até às ${hm(now)}${full.length?'':'. As médias aparecem a partir de amanhã.'}</p>`;
  h+=chart('Mamadas por dia','fe',v=>String(Math.round(v)),'fe','')+chart('Sono por dia','sl',f1,'sl',' h')+chart('Fraldas por dia','di',v=>String(Math.round(v)),'di','');
  h+=`<div class="bbwk"><div class="bbwkh"><b>Padrão do sono</b></div><div class="bbpat">${days.map(d=>{const z=d+DAY,P=t=>((Math.max(d,Math.min(z,t))-d)/DAY*100).toFixed(2);
    return `<div><span>${dl(d)}</span><div class="tr">${sl.filter(x=>(x.end_at?ms(x.end_at):now)>d&&ms(x.at)<z).map(x=>`<i class="s" style="left:${P(ms(x.at))}%;width:${(P(x.end_at?ms(x.end_at):now)-P(ms(x.at))).toFixed(2)}%"></i>`).join('')}${L.filter(x=>bbIsFeed(x)&&ms(x.at)>=d&&ms(x.at)<z).map(x=>`<i class="f" style="left:${P(ms(x.at))}%"></i>`).join('')}</div></div>`}).join('')}</div>
    <div class="bbpatx"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div><div class="bbstl"><span><i class="sl"></i>Sono</span><span><i class="fe"></i>Mamada</span></div></div>`;
  return h+'<div class="bbpad"></div>'}

/* --- Mais --- */
/* --- cliques --- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,d=b.dataset;if(!a.startsWith('bb'))return;
  const press=()=>{b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
  switch(a){
    case 'bbnight':return bbNightToggle();
    case 'bbday':S.bbDay=Math.max(0,(S.bbDay||0)+(+d.v));return render();
    case 'bbdv':S.bbDv=d.k;return render();
    case 'bbsh-mama':{if(bbRunning('feed')){closeSheet(true);S.bbTab='';render();window.scrollTo({top:0,behavior:'smooth'});return toast('A mamada está a decorrer: está no cartão de cima')}bbWReset();S.bbM=null;return bbShMama()}
    case 'bbsh-bib':bbWReset();S.bbB=null;return bbShBib();
    case 'bbsh-dia':bbWReset();S.bbF=null;return bbShDia();
    case 'bbsh-sono':bbWReset();return bbShSono();
    case 'bbsh-outros':return bbShOutros();
    case 'bbw':{const v=+d.v;S.bbW=v<0?{off:0,custom:true,at:Date.now()-(S.bbW&&S.bbW.off||0)*MIN}:{off:v,custom:false};press();const x=$('#bbwx');if(x)x.hidden=v>=0;if(v<0){$('#bbwt').value=hm(S.bbW.at);$('#bbwd').value=ymd(S.bbW.at)}const n=$('#bbwn');if(n)n.textContent=bbWNote();return}
    case 'bbmmode':{if(S.bbW&&S.bbW.custom)S.bbW.at=bbWhen();S.bbM.mode=d.k;if(d.k==='feita'&&!S.bbW.custom&&!S.bbW.off)S.bbW.off=30;return bbShMama()}
    case 'bbmstart':return bbStartFeed(d.s);
    case 'bbmstep':{const M=S.bbM,k=d.k;M[k]=Math.max(0,Math.min(120,M[k]+(+d.v)));const el=$('#bbm-'+k);if(el)el.textContent=M[k]+' min';
      const o=$('#bbmord');if(o)o.hidden=!(M.e&&M.d);return}
    case 'bbmord':S.bbM.first=d.k;return press();
    case 'bbm2save':return bbSaveFeita();
    case 'bbfk':{S.bbF.d=d.k;press();const c=$('#bbfc'),p=$('#bbfph');const np=!bbPoo({extra:{d:d.k}}),sn=$('#bbfsn');if(c)c.hidden=np;if(p)p.hidden=np;if(sn)sn.hidden=d.k!=='seca';return}
    case 'bbfcor':S.bbF.cor=S.bbF.cor===d.k?null:d.k;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k===S.bbF.cor));if(bbCorAlert(S.bbF.cor))toast(BBSNS);return;
    case 'bbftex':S.bbF.tex=S.bbF.tex===d.k?null:d.k;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k===S.bbF.tex));return;
    case 'bbfsave':return bbSaveDia(!!d.ph);
    case 'bbblk':{const B=S.bbB,R=bbReserve(),n=$('#bbbrn');B.lk=d.k;press();if(n)n.hidden=!R.tot||d.k==='res';
      if(d.k==='res'&&!B.mt){const p=bbColdPick(B,R);if(p&&B.ml>p.left)bbBibMl(p.left)}return bbColdSync(true)}
    case 'bbbml':S.bbB.mt=1;return bbBibMl(d.v?+d.v:Math.max(5,Math.min(400,S.bbB.ml+(+d.d))));
    case 'bbbsave':return bbSaveBib();
    case 'bbs2save':return bbSaveSono();
    case 'bbpause':return bbPause();
    case 'bbcup':return bbCup(+d.v);
    case 'bbfend2':return bbFeedEnd2();
  }
});
// relógio da mamada a decorrer (desconta as pausas)
setInterval(()=>{if(document.hidden||S.view!=='bebe')return;const els=document.querySelectorAll('[data-fd]');if(!els.length)return;const r=bbRunning('feed');if(!r)return;const x=bbSegDur(r);
  els.forEach(el=>{const k=el.dataset.fd;el.textContent=bbClk(k==='T'?x.E+x.D:x[k])})},1000);
// o modo noite liga e desliga sozinho às 21h e às 7h
setInterval(()=>{if(S.view==='bebe'&&document.documentElement.classList.contains('bbn')!==bbNight())render(true)},60000);

/* --- acertar o tempo de cada lado (mamada a decorrer ou já terminada) ---
   A hora de início fica igual. Se um lado passa a ter menos tempo, o intervalo até ao lado seguinte fica como pausa.
   Na mamada a decorrer, mudar o lado atual muda a hora em que se trocou de lado. */
function bbAdjRows(x){const s=x.extra.seg||[],run=!x.end_at,end=run?Date.now():ms(x.end_at),pz=(x.extra.pz||[]).map(p=>[ms(p.a),p.b?ms(p.b):end]);
  return s.map((y,i)=>{const a=ms(y.a),b=i+1<s.length?ms(s[i+1].a):end;let d=Math.max(0,b-a);for(const [p,q] of pz)d-=Math.max(0,Math.min(b,q)-Math.max(a,p));return {s:y.s,a,d:Math.max(0,d),live:run&&i===s.length-1}})}
function bbAdjPlan(x){const R=S.bbAdj.rows,run=!x.end_at,P=x.extra.pz||[],open=run&&bbPaused(x)?ms(P[P.length-1].a):null,ref=open||Date.now(),dur=r=>r.ch?r.t*MIN:r.d;
  let start=ms(x.at),cur=start,seg=[],pz=[];const k=run?R.length-1:R.length;
  for(let i=0;i<k;i++){const r=R[i];if(i>0&&r.a>cur+20000){pz.push([cur,r.a]);cur=r.a}seg.push([r.s,cur]);cur+=dur(r)}
  let end=null;
  if(run){const r=R[k],ak=r.ch?ref-r.t*MIN:r.a;
    // trocou de lado mais cedo ou mais tarde: o lado anterior acaba quando começou o atual
    if(r.ch&&k>0&&!R[k-1].ch&&ak>seg[k-1][1]){if(pz.length&&pz[pz.length-1][1]===cur)pz.pop();cur=ak}
    if(cur>ak){const sh=cur-ak;start-=sh;seg=seg.map(([s,a])=>[s,a-sh]);pz=pz.map(([a,b])=>[a-sh,b-sh])}else if(ak-cur>20000&&k>0)pz.push([cur,ak]);
    if(!k)start=ak;seg.push([r.s,ak]);
    for(const p of P){const a=ms(p.a);if(r.ch?(open&&a===open):a>=r.a)pz.push([a,p.b?ms(p.b):null])}}
  else end=cur;
  const now=Date.now(),z=run?now:end,ds=seg.map(([s,a],i)=>{const b=i+1<seg.length?seg[i+1][1]:z;let d=b-a;for(const [p,q] of pz)d-=Math.max(0,Math.min(b,q==null?now:q)-Math.max(a,p));return Math.max(0,d)});
  return {start,seg,pz,end,run,ds}}
function bbAdjTxt(x,pl){const now=Date.now(),z=pl.run?now:pl.end,ev=[];
  pl.seg.forEach(([s,a],i)=>{const b=i+1<pl.seg.length?pl.seg[i+1][1]:z;let d=b-a;for(const [p,q] of pl.pz)d-=Math.max(0,Math.min(b,q==null?now:q)-Math.max(a,p));ev.push([a,pl.run&&i===pl.seg.length-1?SIDE[s]+' a decorrer':SIDE[s]+' '+bbDur(Math.max(0,d))])});
  for(const [a,b] of pl.pz)if(b!=null&&b-a>=MIN)ev.push([a,'pausa '+bbDur(b-a)]);
  ev.sort((p,q)=>p[0]-q[0]);
  return 'Fica: início às '+hm(pl.start)+' · '+ev.map(e=>e[1]).join(' → ')+(pl.run?'':' · fim às '+hm(pl.end))}
function bbAdjNote(){const A=S.bbAdj,x=A&&S.items.get(A.id),n=$('#bbadjn');if(!x||!n)return;const pl=bbAdjPlan(x);n.textContent=bbAdjTxt(x,pl);A.rows.forEach((r,i)=>{if(!r.ch&&!r.live){const el=$('#bbadj'+i);if(el)el.value=Math.round(pl.ds[i]/MIN)}})}
function bbAdjSave(){const A=S.bbAdj,x=A&&S.items.get(A.id);if(!x)return;const pl=bbAdjPlan(x),err=$('#bbadjerr');
  if(pl.start>Date.now()+MIN){err.textContent='Assim a mamada começaria no futuro. Confirma os minutos.';return}
  if(!pl.run&&pl.end-pl.start<MIN/2){err.textContent='Põe os minutos de pelo menos um lado.';return}
  const old=snap(x),n=snap(x);n.at=toIso(pl.start);n.extra={...n.extra,seg:pl.seg.map(([s,a])=>({s,a:toIso(a)}))};
  if(pl.pz.length)n.extra.pz=pl.pz.map(([a,b])=>({a:toIso(a),b:b==null?null:toIso(b)}));else delete n.extra.pz;
  if(!pl.run)n.end_at=toIso(Math.max(pl.end,pl.start+MIN/2));
  put(n,true);bbFeedNotifySync();closeSheet(true);S.bbAdj=null;render();
  const d=bbSegDur(n);toast('Tempos acertados'+(d.E&&d.D?` · esq. ${bbDur(d.E)}, dir. ${bbDur(d.D)}`:''),()=>{put(old,true);bbFeedNotifySync();render()})}
document.addEventListener('input',e=>{const t=e.target;if(!t.id||!t.id.startsWith('bbadj')||!S.bbAdj)return;const r=S.bbAdj.rows[+t.dataset.i];if(!r)return;r.t=Math.max(0,Math.min(240,parseInt(t.value)||0));r.ch=true;bbAdjNote()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='bbadj')return bbAdjSheet(b.dataset.id);
  if(a==='bbadjok')return bbAdjSave();
  if(a==='bbadjs'&&S.bbAdj){const i=+b.dataset.i,r=S.bbAdj.rows[i];r.t=Math.max(0,Math.min(240,r.t+(+b.dataset.v)));r.ch=true;const el=$('#bbadj'+i);if(el)el.value=r.t;bbAdjNote()}
});

/* --- widgets do iPhone (Scriptable): o script vai com o link secreto da Siri de quem o copia --- */
const BBWID=/*BBWID*/'';
function bbWidScript(){const m=meM();if(!m||!m.siri_token)return null;return BBWID.replace('__URL__',SB_URL).replace('__KEY__',SB_KEY).replace('__TOKEN__',m.siri_token)}
function bbWidSheet(){const ok=!!bbWidScript(),P=[['','Estado da mamada; ao tocar abre o painel'],['mama','Começa a mamada, ou termina se já estiver a decorrer'],['lado','Muda de lado (ou começa pelo lado sugerido)'],['parar','Termina a mamada'],['xixi','Regista xixi'],['coco','Regista cocó'],['ambos','Regista xixi e cocó']];
  sheet(shHead('Widgets do iPhone')+`<p class="note" style="margin:6px 0 2px">Mamadas e fraldas no ecrã bloqueado, com a app grátis Scriptable. Cada um copia o script no seu iPhone: os registos ficam com o nome de quem os fez.</p>
  <p class="note bbwnew">Novo na versão 5.9: símbolos em vez de emojis e «A seguir» no widget grande. Se já tinham o script, copiem-no outra vez e substituam o antigo no Scriptable.</p>
  <ol class="bbsteps"><li><b>Instala o Scriptable</b><a class="sbtn bbsrc" href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noopener">Abrir na App Store</a></li>
  <li><b>Copia o script</b>${ok?`<button class="btn y" data-act="bbwidcp" style="margin-top:8px;width:100%">Copiar script</button>`:'<small>Falta o link secreto da Siri nesta conta. Abre Ajustes → Siri uma vez e volta aqui.</small>'}</li>
  <li><b>Cola no Scriptable</b><small>Abre o Scriptable, carrega em <b>+</b> (em cima, à direita), cola e dá ao script o nome «Bebé».</small></li>
  <li><b>Põe os widgets</b><small>Ecrã bloqueado: mantém o dedo no ecrã → Personalizar → Ecrã bloqueado → toca na zona dos widgets → Scriptable. Ecrã principal: o widget médio tem todos os botões; o grande mostra também o resumo de hoje e o que vem a seguir (medicamentos, consultas e prazos). Depois toca no widget e escolhe Script «Bebé» e o Parameter:</small></li></ol>
  <div class="bbwt">${P.map(([k,l])=>`<div><code>${k||'(vazio)'}</code><span>${l}</span></div>`).join('')}</div>
  <p class="note">No ecrã bloqueado, ao tocar o iPhone pede o Face ID e abre o Scriptable: o registo fica feito e aparece um painel com as outras ações e «Desfazer». O tempo da mamada conta sozinho no widget; o resto atualiza-se a cada poucos minutos.</p>
  <p class="note">Sem abrir apps: no app Atalhos cria um atalho com a ação do Scriptable «Run Script» (script «Bebé», parâmetro por exemplo <code>xixi</code>) e põe-no no Centro de Controlo ou no botão de ação.</p>
  <p class="note">O script leva o teu link secreto da Siri: não o partilhes. Se gerares um link novo da Siri, copia o script outra vez.</p>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='bbwid')return bbWidSheet();
  if(a==='bbwidcp'){const t=bbWidScript();if(!t)return;const done=()=>{b.textContent='Copiado ✓';toast('Script copiado. Agora cola-o no Scriptable.')};
    const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='width:100%;height:120px;margin-top:8px;font:12px ui-monospace,monospace';b.after(ta);ta.select();try{document.execCommand('copy');done()}catch(_){toast('Seleciona o texto e copia à mão')}};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,fb);else fb()}
});

/* ---------- editar uma mamada ao peito: tudo num só ecrã ----------
   Mamada terminada: começa à hora escolhida e os lados seguem-se pela ordem, sem pausas; o fim é calculado.
   Mamada a decorrer: o último lado continua a contar; se um lado anterior fica mais curto, o intervalo fica como pausa. */
function bbFeedEdit(id){const x=S.items.get(id);if(!x)return;const e=x.extra||{},run=!x.end_at,cb=run?null:bbCupOf(x);
  S.bbFe={id,run,rows:bbAdjRows(x).map(r=>({...r,t:Math.round(r.d/MIN),ch:false})),dirty:false,cup:e.cup||0,cupDest:run?'':bbCupDest(x),cupSt:(bbCupRes(x)||{extra:{}}).extra.st||'frig',cupBib:cb?cb.extra.ml||0:0};
  const F=S.bbFe,a=ms(x.at);F.cup0=bbCupKey(F);
  sheet(shHead(run?'Mamada a decorrer':'Mamada')+`<div class="row2" style="margin-top:6px"><div><label class="f" for="bbfd">Começou no dia</label><input id="bbfd" type="date" value="${ymd(a)}"></div><div><label class="f" for="bbft">Às</label><input id="bbft" type="time" value="${hm(a)}"></div></div>
  <label class="f">Lados, pela ordem</label><div id="bbfrows"></div>
  <div class="bbwn" id="bbfn"></div>
  <label class="f">Copo coletor</label>${bbCupBox('bbFe','Leite no copo',run)}
  <label class="f" for="bbfnt">Notas</label><input id="bbfnt" value="${esc(x.notes||'')}" maxlength="200" placeholder="Opcional">
  <p class="note" style="margin-top:10px">Registado por ${esc(nm(x.created_by))}.</p><p class="err" id="bbferr" role="alert"></p>
  <div class="actions bbkpst"><button class="btn r" data-act="bbedel" data-id="${esc(id)}">Apagar</button><button class="btn y" data-act="bbfsave2" style="flex:1">Guardar</button></div>`);
  bbFeRows();bbFeNote()}
function bbFeRows(){const F=S.bbFe,el=$('#bbfrows');if(!F||!el)return;
  el.innerHTML=F.rows.map((r,i)=>`<div class="bbfr"><div class="seg bbseg"><button data-act="bbfes" data-i="${i}" data-k="E" aria-pressed="${r.s==='E'}">Esq.</button><button data-act="bbfes" data-i="${i}" data-k="D" aria-pressed="${r.s==='D'}">Dir.</button></div>
    <div class="bbfm"><button data-act="bbfem" data-i="${i}" data-v="-1" aria-label="Menos 1 minuto">−</button><label class="bbadjv"><input id="bbfm${i}" type="number" inputmode="numeric" min="0" max="240" value="${r.t}" data-i="${i}" aria-label="Minutos">min</label><button data-act="bbfem" data-i="${i}" data-v="1" aria-label="Mais 1 minuto">+</button></div>
    ${r.live?'<small class="bbadjl">a decorrer</small>':F.rows.length>1?`<button class="bbfx" data-act="bbfdel" data-i="${i}" aria-label="Tirar este lado">${bbI('x')}</button>`:'<span></span>'}</div>`).join('')+
    (!F.run&&F.rows.length<4?`<button class="link bbfadd" data-act="bbfadd">+ Juntar ${F.rows.length===1?'o outro lado':'mais um lado'}</button>`:'')}
const bbFeDur=r=>r.ch?r.t*MIN:r.d;
function bbFeStart(){const d=$('#bbfd'),t=$('#bbft'),x=S.items.get(S.bbFe.id);return d&&t&&d.value&&t.value?fromYmd(d.value,t.value):ms(x.at)}
// devolve {start, seg:[[s,a]], pz:[[a,b]], end} sem gravar
function bbFePlan(){const F=S.bbFe,x=S.items.get(F.id),start=bbFeStart(),dt=start-ms(x.at),e=x.extra||{};
  if(!F.dirty){const sh=t=>t==null?null:t+dt;return {start,seg:(e.seg||[]).map(y=>[y.s,ms(y.a)+dt]),pz:(e.pz||[]).map(p=>[ms(p.a)+dt,p.b?ms(p.b)+dt:null]),end:x.end_at?ms(x.end_at)+dt:null}}
  const R=[];for(const r of F.rows){const l=R[R.length-1];if(l&&l.s===r.s&&!r.live&&!l.live){l.d=bbFeDur(l)+bbFeDur(r);l.ch=false}else R.push({...r})}
  if(!F.run){let cur=start;const seg=[];for(const r of R){seg.push([r.s,cur]);cur+=bbFeDur(r)}return {start,seg,pz:[],end:cur}}
  // a decorrer: o lado atual mantém a hora a que começou, a não ser que se mude o tempo dele
  const P=e.pz||[],open=bbPaused(x)?ms(P[P.length-1].a):null,ref=open||Date.now(),k=R.length-1,lv=R[k];let st=start,cur=start,seg=[],pz=[];
  for(let i=0;i<k;i++){seg.push([R[i].s,cur]);cur+=bbFeDur(R[i])}
  const ak=lv.ch?ref-lv.t*MIN:lv.a;
  if(lv.ch&&k>0&&!R[k-1].ch&&ak>seg[k-1][1])cur=ak;
  if(cur>ak){const sh=cur-ak;st-=sh;seg=seg.map(([s,a])=>[s,a-sh])}else if(ak-cur>20000&&k>0)pz.push([cur,ak]);
  if(!k)st=ak;seg.push([lv.s,ak]);
  for(const p of P){const a=ms(p.a);if(lv.ch?(open&&a===open):a>=lv.a)pz.push([a,p.b?ms(p.b):null])}
  return {start:st,seg,pz,end:null}}
function bbFeNote(){const F=S.bbFe,n=$('#bbfn');if(!F||!n)return;const pl=bbFePlan(),now=Date.now(),z=pl.end||now;
  const ds=pl.seg.map(([s,a],i)=>{const b=i+1<pl.seg.length?pl.seg[i+1][1]:z;let d=b-a;for(const [p,q] of pl.pz)d-=Math.max(0,Math.min(b,q==null?now:q)-Math.max(a,p));return Math.max(0,d)});
  const tot=ds.reduce((s,v)=>s+v,0),gap=pl.pz.filter(([a,b])=>b!=null).reduce((s,[a,b])=>s+(b-a),0);
  const tr=bbMinT(F.rows.reduce((s,r)=>s+(+r.t||0),0)); // soma dos minutos à vista
  n.textContent=pl.end?`Das ${hm(pl.start)} às ${hm(pl.end)} · ${tr} a mamar${gap>=MIN?' · '+bbDur(gap)+' de pausa':''}`:`Começou às ${hm(pl.start)} · ${tr} a mamar até agora${gap>=MIN?' · '+bbDur(gap)+' de pausa':''}`;
  F.rows.forEach((r,i)=>{if(!r.ch&&!r.live&&F.dirty){const el=$('#bbfm'+i);if(el&&ds[i]!=null&&F.rows.length===pl.seg.length)el.value=Math.round(ds[i]/MIN)}})}
function bbFeSave(){const F=S.bbFe,x=F&&S.items.get(F.id);if(!x)return;const err=$('#bbferr'),pl=bbFePlan(),now=Date.now();
  if(isNaN(pl.start)){err.textContent='Escolhe o dia e a hora.';return}
  if(pl.start>now+MIN){err.textContent='A mamada não pode começar no futuro.';return}
  if(pl.end&&pl.end>now+5*MIN){err.textContent='Assim a mamada acabaria às '+hm(pl.end)+', no futuro. Confirma os minutos ou a hora de início.';return}
  if(pl.end&&pl.end-pl.start<MIN/2){err.textContent='Põe os minutos de pelo menos um lado.';return}
  bbCupFix(F);const old=snap(x),n=snap(x);n.at=toIso(pl.start);n.extra={...n.extra,seg:pl.seg.map(([s,a])=>({s,a:toIso(a)}))};
  if(pl.pz.length)n.extra.pz=pl.pz.map(([a,b])=>({a:toIso(a),b:b==null?null:toIso(b)}));else delete n.extra.pz;
  if(pl.end)n.end_at=toIso(pl.end);
  if(F.cup>0)n.extra.cup=F.cup;else delete n.extra.cup;
  n.notes=($('#bbfnt')||{value:''}).value.trim();put(n,true);
  // biberão com o leite do copo
  // sem mexer no copo nem na hora, o que já estava registado fica como está
  const ch=F.run||(F.cup0===bbCupKey(F)&&ms(n.end_at)===ms(old.end_at))?{add:[],old:[]}:bbCupApply(n,F.cup,F.cup?F.cupDest:'nada',F.cupSt,F.cupBib);
  bbFeedNotifySync();closeSheet(true);S.bbFe=null;render();
  const d=bbFeedMins(n);toast('Mamada atualizada'+(d.E&&d.D?` · esq. ${bbMinT(d.E)}, dir. ${bbMinT(d.D)}`:` · ${bbMinT(d.tot)}`),()=>{bbCupUndo(ch);put(old,true);bbFeedNotifySync();render()})}
document.addEventListener('input',e=>{const t=e.target;if(!S.bbFe)return;
  if(t.id&&t.id.startsWith('bbfm')){const r=S.bbFe.rows[+t.dataset.i];if(!r)return;r.t=Math.max(0,Math.min(240,parseInt(t.value)||0));r.ch=true;S.bbFe.dirty=true;bbFeNote()}
  else if(t.id==='bbfd'||t.id==='bbft')bbFeNote()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!S.bbFe)return;const a=b.dataset.act,F=S.bbFe,i=+b.dataset.i;
  if(a==='bbfes'){const r=F.rows[i];if(r.s!==b.dataset.k){r.s=b.dataset.k;F.dirty=true;bbFeRows();bbFeNote()}return}
  if(a==='bbfem'){const r=F.rows[i];r.t=Math.max(0,Math.min(240,r.t+(+b.dataset.v)));r.ch=true;F.dirty=true;const el=$('#bbfm'+i);if(el)el.value=r.t;return bbFeNote()}
  if(a==='bbfdel'){F.rows.splice(i,1);F.dirty=true;F.rows.forEach(r=>{if(!r.live)r.ch=true});bbFeRows();return bbFeNote()}
  if(a==='bbfadd'){const l=F.rows[F.rows.length-1];F.rows.forEach(r=>{r.ch=true});F.rows.push({s:l&&l.s==='E'?'D':'E',t:10,ch:true,a:null,d:10*MIN,live:false});F.dirty=true;bbFeRows();return bbFeNote()}
  if(a==='bbfsave2')return bbFeSave();
});
// o antigo «Acertar tempos» abre o mesmo ecrã
function bbAdjSheet(id){return bbFeedEdit(id)}

/* ---------- linhas da lista: mamadas, fraldas e o resto ---------- */
const BBDE={xixi:['xixi','Xixi'],coco:['coco','Cocó'],ambos:['fralda','Xixi e cocó'],seca:['fralda','Fralda seca']};
// agrupa por mamada: fraldas, temperatura e medicamentos até 1 hora antes ou depois de uma mamada ficam no cartão dela
const BBJOIN=new Set(['diaper','temp','med']);
function bbGroups(L){const now=Date.now(),fe=L.filter(bbIsFeed),span=f=>[ms(f.at),f.end_at?ms(f.end_at):f.extra.how==='bib'?ms(f.at)+10*MIN:now],G=fe.map(f=>({f,t:ms(f.at),sub:[]})),out=[...G];
  for(const x of L){if(bbIsFeed(x)||bbIsLinked(x))continue;const a=ms(x.at);
    if(BBJOIN.has(bbt(x))){let best=null,bd=Infinity;for(const g of G){const [p,q]=span(g.f),d=a<p?p-a:a>q?a-q:0;if(d<bd){bd=d;best=g}}if(best&&bd<=60*MIN){best.sub.push(x);continue}}
    out.push({x,t:a})}
  out.forEach(g=>g.sub&&g.sub.sort((p,q)=>ms(p.at)-ms(q.at)));return out.sort((p,q)=>q.t-p.t)}
// símbolos da fralda: gota, poio, ou os dois lado a lado
const bbDiK=d=>d==='ambos'?['xixi','coco']:[d==='coco'?'coco':d==='seca'?'fralda':'xixi'];
const bbDiB=(d,sz)=>bbDiK(d).map(k=>`<i class="k-diaper ${k}">${bbG(k,sz||18)}</i>`).join('');
const bbDiTx=x=>{const e=bbPoo(x)?x.extra:{ph:(x.extra||{}).ph},c=e.cor&&BBCOR.find(z=>z[0]===e.cor);return [c?`<i class="bbdot" style="background:${c[2]}"></i>${esc(c[1])}`:'',e.tex?esc((BBTEX.find(z=>z[0]===e.tex)||[0,e.tex])[1]).toLowerCase():'',(e.ph||[]).length?'com foto':'',x.notes?esc(x.notes):''].filter(Boolean).join(' · ')};
// anel com os minutos: cada arco é um lado, pela ordem em que mamou
function bbRing(per,tot,live){let acc=0;const sum=per.reduce((s,[,v])=>s+v,0),gp=per.filter(([,v])=>v>0).length>1?1.6:0;
  const arcs=sum?per.filter(([,v])=>v>0).map(([k,v])=>{const w=v/sum*100,o=acc;acc+=w;return `<circle class="s${k}" cx="29" cy="29" r="24" pathLength="100" stroke-dasharray="${Math.max(.5,w-gp).toFixed(2)} 100" stroke-dashoffset="${(-o).toFixed(2)}"/>`}).join(''):'';
  return `<span class="bbca-r${live?' live':''}" aria-hidden="true"><svg viewBox="0 0 58 58"><circle class="tr" cx="29" cy="29" r="24"/><g transform="rotate(-90 29 29)">${arcs}</g></svg><b>${tot}</b><small>min</small></span>`}
function bbCupLine(x){const ml=x.extra.cup;if(!ml||!x.end_at)return '';const d=bbCupDest(x),r=d==='res'||d==='div'?bbCupRes(x):null,on=r&&r.extra.st==='cong'?'no congelador':'no frigorífico';
  const t=d==='bib'?'dado no biberão':d==='res'?on:d==='nada'?'não usado':d==='div'?`${bbCupOf(x).extra.ml||0} ml no biberão<br>${r.extra.ml||0} ml ${on}`:'';
  return `<button class="bbca-l cup${t?'':' ask'}${d==='nada'?' no':''}${d==='div'?' two':''}" data-act="bbcupask" data-id="${esc(x.id)}">${bbG('bib',18)}<b>${ml} ml</b><span>do copo</span><em>${t||'Indicar destino'}</em></button>`}
function bbSubLine(x){const e=x.extra||{},t=bbt(x),T=t==='temp';return `<button class="bbca-l k-${t}" data-act="bbedit" data-id="${esc(x.id)}">${bbG(T?'temp':'med',18)}<b>${T?String(e.c).replace('.',',')+' °C':esc(e.n||'Medicamento')}</b><span>${esc([T?(e.c>=38?'febre':''):e.dose||'',x.notes||''].filter(Boolean).join(' · '))}</span><em>${hm(ms(x.at))}</em></button>`}
function bbFeedCard(f,sub){const e=f.extra||{},a=ms(f.at),b=f.end_at?ms(f.end_at):null,bib=e.how==='bib',di=sub.filter(x=>bbt(x)==='diaper'),ot=sub.filter(x=>bbt(x)!=='diaper');let L,s,rt='';
  if(bib){L=`<span class="bbca-c k-feed">${bbG('bib',24)}</span>`;s=`<small>${e.src==='copo'?'Leite do copo':e.res?'Leite do frio':e.lk==='mat'?'Leite materno':'Fórmula'}</small>`;rt=`<b class="v">${e.ml||'?'} ml</b>`}
  else{const m=bbFeedMins(f),per=m.per.length?m.per:bbSides(f).map(k=>[k,0]);L=bbRing(m.per,m.tot,!b);
    s=`<span class="bbca-s">${per.map(([k,v])=>`<i class="s${k}">${k==='E'?'Esq.':'Dir.'}${m.per.length?' '+v:''}</i>`).join('<em>→</em>')}</span>`+(b?'':'<small class="live">a decorrer</small>')}
  const n=di.reduce((c,x)=>c+bbDiK(x.extra.d).length,0),dh=di.map(x=>`<button class="bbca-d" data-act="bbedit" data-id="${esc(x.id)}" aria-label="${esc((BBDE[x.extra.d]||BBDE.xixi)[1])} às ${hm(ms(x.at))}"><span>${bbDiB(x.extra.d)}</span><small>${hm(ms(x.at))}</small></button>`).join('');
  const wide=n>(bib?2:3),det=di.map(x=>[x,bbDiTx(x)]).filter(z=>z[1]).map(([x,t])=>`<button class="bbca-n" data-act="bbedit" data-id="${esc(x.id)}">${di.length>1?hm(ms(x.at)):bbPoo(x)?'Cocó':'Fralda'}: ${t.replace(/^([A-ZÀ-Ý])/,c=>c.toLowerCase()).replace(/(<\/i>)([A-ZÀ-Ý])/,(m,i,c)=>i+c.toLowerCase())}</button>`).join('');
  return `<div class="bbca"><div class="bbca-h"><button class="bbca-m" data-act="bbedit" data-id="${esc(f.id)}">${L}<span class="tx"><span class="t"><b>${hm(a)}</b>${b&&!bib?`<small>– ${hm(b)}</small>`:''}</span>${s}</span>${rt}</button>${dh&&!wide?`<span class="bbca-ds">${dh}</span>`:''}</div>${dh&&wide?`<div class="bbca-ds w">${dh}</div>`:''}${det}${f.notes?`<button class="bbca-n" data-act="bbedit" data-id="${esc(f.id)}">${esc(f.notes)}</button>`:''}${bib?'':bbCupLine(f)}${ot.map(bbSubLine).join('')}</div>`}
function bbSoloCard(x){const e=x.extra||{},t=bbt(x),a=ms(x.at),b=x.end_at?ms(x.end_at):null;let L,l,v='',tm='';
  if(t==='diaper'){L=`<span class="bbca-c di">${bbDiB(e.d,17)}</span>`;l=(BBDE[e.d]||BBDE.xixi)[1];const d=bbDiTx(x);if(d)l+=' · '+d}
  else{L=`<span class="bbca-c sm k-${t}">${bbG({sleep:'sono',temp:'temp',med:'med',pump:'pump',bath:'banho'}[t]||'nota',20)}</span>`;
    if(t==='sleep'){l=b?'Sono':'A dormir';v=bbDur((b||Date.now())-a);if(b)tm=hm(b)}
    else if(t==='temp'){l=e.c>=38?'Temperatura · febre':'Temperatura';v=String(e.c).replace('.',',')+' °C'}
    else if(t==='pump'){l='Extração'+(e.sd&&BBSD[e.sd]?' · '+BBSD[e.sd]:'')+(e.st&&e.st!=='logo'?' · '+BBST[e.st].toLowerCase():'');v=e.ml?e.ml+' ml':''}
    else if(t==='feed'){L=`<span class="bbca-c sm k-feed">${bbG('bib',20)}</span>`;l='Biberão com leite do copo · mamada apagada';v=(e.ml||'?')+' ml'}
    else l=esc(bbTxt(x));
    if(x.notes)l+=' · '+esc(x.notes)}
  return `<div class="bbca solo"><button class="bbca-m" data-act="bbedit" data-id="${esc(x.id)}">${L}<span class="tx"><span class="t"><b>${hm(a)}</b>${tm?`<small>– ${tm}</small>`:''}</span><small>${l}</small></span>${v?`<b class="v">${v}</b>`:''}</button></div>`}
function bbGroupsHTML(L,lim){const fe=L.filter(bbIsFeed).sort((p,q)=>ms(p.at)-ms(q.at)),pv={};
  fe.forEach((x,i)=>{if(i)pv[x.id]=fe[i-1]});
  if(fe.length){const p=BL().find(y=>bbIsFeed(y)&&ms(y.at)<ms(fe[0].at));if(p)pv[fe[0].id]=p}
  let G=bbGroups(L);if(lim)G=G.slice(0,lim);
  // entre duas mamadas seguidas basta o tempo; com outra coisa pelo meio diz-se desde quando
  return G.map((g,i)=>{if(!g.f)return bbSoloCard(g.x);const p=pv[g.f.id],nx=G[i+1],d=p?bbDur(ms(g.f.at)-ms(p.at)):'';
    return bbFeedCard(g.f,g.sub)+(p?`<div class="bbca-g"><span>${nx&&nx.f===p?d:d+' desde a mamada das '+hm(ms(p.at))}</span></div>`:'')}).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="bbcupask"]');if(!b)return;const f=S.items.get(b.dataset.id);if(f)bbCupSheet(f.id,'Mamada das '+hm(ms(f.at)))});
function bbDayList(L){return `<div class="bblist">${bbGroupsHTML(L)}</div>`}

/* ---------- gráfico do dia: duas faixas de 12 horas, com mamadas (por lado), sono, xixi e cocó ---------- */
function bbDayChart(L,d0,off){const now=Date.now(),d1=d0+DAY,H12=12*3600000;
  const fe=L.filter(bbIsFeed),sl=L.filter(x=>bbt(x)==='sleep'),di=L.filter(x=>bbt(x)==='diaper'&&ms(x.at)>=d0&&ms(x.at)<d1);
  const panel=h0=>{const a0=d0+h0*3600000,a1=a0+H12;if(!off&&a0>now)return'';
    const P=t=>(Math.max(a0,Math.min(a1,t))-a0)/H12*100,f2=v=>v.toFixed(2),inP=(a,b)=>b>a0&&a<a1;
    const blk=(a,b,cls,lbl,id,minW)=>{const l=P(a),w=Math.max(minW||0.9,P(b)-l);return `<button class="${cls}" data-act="bbedit" data-id="${esc(id)}" style="left:${f2(l)}%;width:${f2(w)}%">${w>=5&&lbl?`<span>${lbl}</span>`:''}</button>`};
    let fh='';for(const x of fe){const a=ms(x.at),e=x.extra;
      if(e.how==='bib'){if(inP(a,a+8*MIN))fh+=blk(a,a+8*MIN,'cb bi',(e.ml||'')+'',x.id,2.2);continue}
      const b=x.end_at?ms(x.end_at):now;if(!inP(a,b))continue;const s=e.seg||[];
      // um bloco por lado, com a letra quando cabe
      s.forEach((y,i)=>{const p=ms(y.a),q=i+1<s.length?ms(s[i+1].a):b;if(inP(p,q))fh+=blk(p,q,'cb s'+y.s+(i?' nx':''),y.s,x.id,1.2)})}
    let sh='';for(const x of sl){const a=ms(x.at),b=x.end_at?ms(x.end_at):now;if(inP(a,b))sh+=blk(a,b,'cb sl',bbDur(Math.min(b,a1)-Math.max(a,a0)),x.id)}
    const dot=(x,c)=>`<button class="cd" data-act="bbedit" data-id="${esc(x.id)}" style="left:${f2(P(ms(x.at)))}%" aria-label="${esc(DIAP[x.extra.d][1])} às ${hm(ms(x.at))}"><i style="background:${c}"></i></button>`;
    const xh=di.filter(x=>bbWet(x)&&inP(ms(x.at),ms(x.at)+1)).map(x=>dot(x,'var(--xiDot)')).join('');
    const ch=di.filter(x=>bbPoo(x)&&inP(ms(x.at),ms(x.at)+1)).map(x=>dot(x,(BBCOR.find(c=>c[0]===x.extra.cor)||[0,0,'#8b5a2b'])[2])).join('');
    const lane=(ic,inner,cls)=>`<div class="bbln${cls?' '+cls:''}"><span class="bbli">${ic}</span><div class="bblt">${inner}</div></div>`;
    const fut=!off&&now<a1?`<div class="bbcf" style="left:calc(28px + (100% - 28px) * ${f2(P(now)/100)})"></div><div class="bbcn" style="left:calc(28px + (100% - 28px) * ${f2(P(now)/100)})"><span>${hm(now)}</span></div>`:'';
    return `<div class="bbcp"><div class="bbcph"><span class="bbli"></span><div class="bblt">${[0,3,6,9,12].map(i=>`<span style="left:${i/12*100}%">${pad((h0+i)%24)}h</span>`).join('')}</div></div>
      <div class="bbcpb"><div class="bbcg"><span class="bbli"></span><div class="bblt">${Array.from({length:13},(_,i)=>`<i style="left:${f2(i/12*100)}%"${i%3?'':' class="m"'}></i>`).join('')}</div></div>
      ${lane(bbG('mama',15),fh)}${lane(bbG('sono',15),sh)}${lane(bbG('xixi',15),xh,'bbdl')}${lane(bbG('coco',15),ch,'bbdl')}${fut}</div></div>`};
  // intervalos entre mamadas (a primeira do dia conta desde a última do dia anterior)
  const fs=fe.filter(x=>ms(x.at)>=d0&&ms(x.at)<d1).sort((p,q)=>ms(p.at)-ms(q.at)),iv=[];
  fs.forEach((x,i)=>{const pv=i?fs[i-1]:BL().find(y=>bbIsFeed(y)&&ms(y.at)<ms(x.at));if(pv)iv.push([x,ms(x.at)-ms(pv.at)])});
  const mx=Math.max(4*3600000,...iv.map(v=>v[1])),avg=iv.length?iv.reduce((s,v)=>s+v[1],0)/iv.length:0;
  const ivh=iv.length?`<div class="bbwk bbivs"><div class="bbwkh"><b>Intervalos entre mamadas</b><small>média ${bbDur(avg)}</small></div>${iv.map(([x,g])=>`<button class="bbiv" data-act="bbedit" data-id="${esc(x.id)}"><span>${hm(ms(x.at))}</span><div><i style="width:${(g/mx*100).toFixed(1)}%"></i></div><b>${bbDur(g)}</b></button>`).join('')}<p class="note" style="margin:8px 0 0">Cada barra é o tempo desde o início da mamada anterior.</p></div>`:'';
  return `<div class="bbwk bbchart">${panel(0)}${panel(12)}<div class="bbcleg"><span><i class="sE"></i>Esquerda</span><span><i class="sD"></i>Direita</span><span><i class="bi"></i>Biberão</span><span><i class="sl"></i>Sono</span></div></div>${ivh}`}

/* ---------- leite do copo coletor: no biberão, na reserva, dividido pelos dois ou não usado ----------
   o é S.bbM (mamada já terminada), S.bbFe (editor) ou S.bbCs (folha ao terminar): {cup, cupDest, cupSt, cupBib}
   ao dividir, o que não vai para o biberão vai para a reserva: as duas partes somam sempre o copo */
const bbCupKey=o=>[o.cup,o.cupDest,o.cupSt,o.cupDest==='div'?o.cupBib:''].join('|');
const bbCupN=v=>Math.max(0,Math.min(400,parseInt(v)||0));
// dividir com uma das partes a zero é o mesmo que dar ou guardar tudo
function bbCupFix(o){if(o.cupDest!=='div')return;o.cupBib=Math.min(o.cupBib,o.cup);if(!o.cupBib)o.cupDest='res';else if(o.cupBib>=o.cup)o.cupDest='bib'}
// proposta: o mesmo biberão da última vez que se dividiu; senão, metade
function bbCupHalf(ml){const L=BL(),r=L.find(y=>bbt(y)==='pump'&&y.extra.src==='copo'&&y.extra.of&&L.some(z=>bbIsCup(z)&&z.extra.of===y.extra.of)),b=r&&L.find(z=>bbIsCup(z)&&z.extra.of===r.extra.of),v=b?+b.extra.ml||0:0;
  return v>0&&v<ml?v:Math.min(Math.round(ml/10)*5,ml-1)||Math.floor(ml/2)}
function bbCupRow(k,l,v,ic){return `<div class="bbstp"><span>${ic?bbG(ic,18):''}${l}</span><div class="bbfm"><button data-act="bbkps" data-k="${k}" data-v="-5" aria-label="${l}: menos 5 ml">−</button><label class="bbadjv"><input id="bbkp-${k}" data-k="${k}" type="number" inputmode="numeric" min="0" max="400" value="${v}" aria-label="${l}, em ml">ml</label><button data-act="bbkps" data-k="${k}" data-v="5" aria-label="${l}: mais 5 ml">+</button></div></div>`}
const bbCupDiv=o=>`<div class="bbkpd">${bbCupRow('bib','No biberão',o.cupBib,'bib')}${bbCupRow('res','Guardado',Math.max(0,o.cup-o.cupBib),'pump')}</div>`;
const bbCupStS=o=>`<div class="seg bbseg bbcupd">${[['frig','Frigorífico'],['cong','Congelador']].map(([k,l])=>`<button data-act="bbkpt" data-k="${k}" aria-pressed="${o.cupSt===k}">${l}</button>`).join('')}</div>`;
function bbCupIn(o){if(!o.cup)return '';const dv=o.cupDest==='div';
  return `<div class="seg bbseg bbcupd bbkp4">${[['bib','No biberão'],['res','Na reserva'],['div','Dividir'],['nada','Não usado']].map(([k,l])=>`<button data-act="bbkpk" data-k="${k}" aria-pressed="${o.cupDest===k}"${k==='div'&&o.cup<2?' disabled':''}>${l}</button>`).join('')}</div>${dv?bbCupDiv(o):''}${dv||o.cupDest==='res'?bbCupStS(o):''}`}
const bbCupSig=o=>[!!o.cup,o.cupDest,o.cup<2].join();
function bbCupBox(ref,l,run){const o=S[ref];return `<div class="bbkp" data-ref="${ref}"${run?' data-run="1"':''}>${bbCupRow('cup',l,o.cup)}<div class="bbkpi" data-sig="${bbCupSig(o)}">${run?'':bbCupIn(o)}</div></div>`}
// atualiza sem trocar o campo em que se está a escrever
function bbCupSync(w,o,k){const set=(id,v)=>{const e=w.querySelector('#bbkp-'+id);if(e&&id!==k)e.value=v};
  const box=w.querySelector('.bbkpi'),sig=bbCupSig(o);if(box&&!w.dataset.run&&box.dataset.sig!==sig){box.innerHTML=bbCupIn(o);box.dataset.sig=sig}
  const b=Math.min(o.cupBib,o.cup);set('cup',o.cup);set('bib',b);set('res',o.cup-b)}
function bbCupSet(o,k,v){v=bbCupN(v);if(k==='cup')o.cup=v;else o.cupBib=k==='bib'?Math.min(v,o.cup):o.cup-Math.min(v,o.cup)}
document.addEventListener('input',e=>{const t=e.target;if(!t.id||!t.id.startsWith('bbkp-'))return;const w=t.closest('.bbkp'),o=w&&S[w.dataset.ref];if(!o)return;bbCupSet(o,t.dataset.k,t.value);bbCupSync(w,o,t.dataset.k)});
// ao sair do campo, mostra o valor que ficou (por exemplo, se passava do copo)
document.addEventListener('focusout',e=>{const t=e.target;if(!t.id||!t.id.startsWith('bbkp-'))return;const w=t.closest('.bbkp'),o=w&&S[w.dataset.ref];if(o)bbCupSync(w,o)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="bbkps"],[data-act="bbkpk"],[data-act="bbkpt"]');if(!b)return;const w=b.closest('.bbkp'),o=w&&S[w.dataset.ref];if(!o)return;const a=b.dataset.act,k=b.dataset.k;
  if(a==='bbkpt'){o.cupSt=k;b.parentElement.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z===b));return}
  if(a==='bbkpk'){if(k==='div'&&o.cupDest!=='div'&&!(o.cupBib>0&&o.cupBib<o.cup))o.cupBib=bbCupHalf(o.cup);o.cupDest=k;return bbCupSync(w,o)}
  const c=Math.min(o.cupBib,o.cup),v=k==='cup'?o.cup:k==='bib'?c:o.cup-c;bbCupSet(o,k,v+(+b.dataset.v));bbCupSync(w,o)});
const bbCupTxt=(d,st,ml,bm)=>d==='bib'?'biberão de '+ml+' ml':d==='res'?ml+' ml no '+BBST[st||'frig'].toLowerCase():d==='div'?bm+' ml no biberão e '+(ml-bm)+' ml no '+BBST[st||'frig'].toLowerCase():'copo '+ml+' ml';
function bbCupSheet(id,msg){const f=S.items.get(id);if(!f)return;document.querySelectorAll('.toast').forEach(t=>t.remove());const ml=f.extra.cup||0;
  const O=(k,st,ic,tone,l,sub)=>`<button class="arow" data-act="bbcupgo" data-id="${esc(id)}" data-k="${k}"${st?` data-st="${st}"`:''}>${bbTl(ic,tone)}<span class="atx"><b>${l}</b><small>${sub}</small></span>${k==='div'?`<span class="av2">${bbI('chevr')}</span>`:''}</button>`;
  sheet(shHead('Leite do copo · '+ml+' ml')+`<p class="note" style="margin:6px 0 10px">${esc(msg)}. O que se fez ao leite do copo?</p>
  <div class="acd">${O('bib','','bib','bb','Dado no biberão','Fica junto desta mamada')}${ml>1?O('div','','div','ta','Dividir','Uma parte no biberão, o resto guardado'):''}${O('res','frig','pump','bb','Guardado no frigorífico','Entra na reserva de leite')}${O('res','cong','pump','sl','Guardado no congelador','Entra na reserva de leite')}${O('nada','','x','re','Não foi usado','Fica só a quantidade do copo')}</div>
  <p class="note" style="margin-top:10px">Só vai para a reserva o leite que ela ainda não começou a beber.</p>`)}
function bbCupDivSheet(f){const ml=f.extra.cup||0,b=bbCupOf(f),r=bbCupRes(f);S.bbCs={id:f.id,cup:ml,cupDest:'div',cupBib:b&&b.extra.ml>0&&b.extra.ml<ml?b.extra.ml:bbCupHalf(ml),cupSt:(r&&r.extra.st)||'frig'};
  sheet(shHead('Dividir '+ml+' ml')+`<div class="bbkp" data-ref="bbCs">${bbCupDiv(S.bbCs)}${bbCupStS(S.bbCs)}</div>
  <p class="note" style="margin-top:10px">Só vai para a reserva o leite que ela ainda não começou a beber.</p>
  <div class="actions"><button class="btn y" data-act="bbkpgo" style="flex:1">Guardar</button></div>`)}
const bbCupDone=(f,k,st,bm)=>{const ml=f.extra.cup||0,ch=bbCupApply(f,ml,k,st,bm);closeSheet(true);render();
  toast(k==='bib'?'Biberão de '+ml+' ml registado':k==='res'?ml+' ml guardados no '+BBST[st].toLowerCase():k==='div'?bbCupTxt('div',st,ml,bm):'Leite do copo não usado',()=>{bbCupUndo(ch);render()})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="bbcupgo"],[data-act="bbkpgo"]');if(!b)return;
  if(b.dataset.act==='bbkpgo'){const o=S.bbCs,f=o&&S.items.get(o.id);if(!f)return;bbCupFix(o);S.bbCs=null;return bbCupDone(f,o.cupDest,o.cupSt,o.cupBib)}
  const f=S.items.get(b.dataset.id);if(!f)return;if(b.dataset.k==='div')return bbCupDivSheet(f);bbCupDone(f,b.dataset.k,b.dataset.st)});
