/* ===== 5.9.0: nova arrumação — Agora · Registos · Saúde · Mais ===== */
Object.assign(BBG,{elo:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',sonda:'<path d="M8 6h7v6.5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path d="M11.5 6V2.5M9 2.5h5"/><path d="M8 9.5h2.8"/><path d="M11.5 14.5v1.2c0 3.6 7 1.4 7 5.8"/>',
 div:'<path d="M12 21v-5.5a4 4 0 0 0-1.2-2.8L4 5.5"/><path d="M13.8 12 20 5.5"/><path d="M4 10V5.5h4.5M20 10V5.5h-4.5"/>',
 fone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
  certo:'<path d="M20 6 9 17l-5-5"/>',
  banho:'<path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.7 3 4 3.7 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><path d="M10 5 8 7M2 12h20M7 19v2M17 19v2"/>'});
const BBBATH=[['banho','Banho'],['esp','Esponja']];
function bbBathLast(){const l=BL().find(x=>bbt(x)==='bath');if(!l)return '';const t=ms(l.at),d=Math.round((dayStart(Date.now())-dayStart(t))/DAY);return d===0?'hoje às '+hm(t):d===1?'ontem às '+hm(t):'há '+d+' dias · '+bbDay(t)}
function bbBathSheet(){const last=bbBathLast();
  sheet(shHead('Banho')+`${last?`<p class="note" style="margin:0 0 6px">Último banho: ${esc(last)}</p>`:''}<label class="f">Como foi</label><div class="seg bbseg" id="bbbk">${BBBATH.map(([k,l],i)=>`<button data-act="bbbathk" data-k="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div>
  <label class="f" for="bbbh">Hora</label><input id="bbbh" type="time" value="${hm(Date.now())}">
  <label class="f" for="bbbn">Notas</label><input id="bbbn" maxlength="140" placeholder="Ex.: cabelo lavado, creme, coto do umbigo">
  <div class="actions"><button class="btn y" data-act="bbbathsave">Guardar</button></div>`)}
function bbBathSave(){const v=$('#bbbh').value||hm(Date.now());let t=fromYmd(ymd(Date.now()),v);if(t>Date.now()+5*MIN)t-=DAY;
  const k=($('#bbbk [aria-pressed=true]')||{dataset:{k:'banho'}}).dataset.k,it=bbLog({t:'bath',k},'Banho',t),nt=$('#bbbn').value.trim();if(nt){it.notes=nt;put(it,true)}
  closeSheet(true);bbUndoNew(it,(k==='esp'?'Banho de esponja':'Banho')+' registado')}

/* --- botão +: uma folha com tudo --- */
function bbRegSheet(){const rf=bbRunning('feed'),rs=bbRunning('sleep'),ls=bbLast('sleep'),nx=bbNextSide(),now=Date.now(),lb=BL().find(x=>bbt(x)==='feed'&&(x.extra||{}).how==='bib'&&!bbIsLinked(x));
  const B=(act,ic,tone,l,s)=>`<button class="bbrsb t-${tone}" data-act="${act}"><span class="i">${bbG(ic,26)}</span><b>${l}</b><small>${esc(s)}</small></button>`;
  const T=(act,ic,tone,l)=>`<button class="bbrss" data-act="${act}">${bbTl(ic,tone,18)}<b>${l}</b></button>`;
  sheet(shHead('Registar')+`<div class="bbrsg">${B('bbsh-mama','mama','bb',rf?'Mamada a decorrer':'Mama',rf?'Ver o cartão':nx?'Começar pela '+SIDE[nx].toLowerCase():'Começar')}${B('bbsh-bib','bib','ev','Biberão ou sonda',lb&&lb.extra.ml?'Último: '+lb.extra.ml+' ml':'Fórmula ou leite materno')}${B('bbsh-dia','fralda','xi','Fralda','Xixi, cocó, os dois ou seca')}${B('bbsh-sono',rs?'sol':'sono','sl',rs?'Acordou':'Sono',rs?'A dormir desde as '+hm(ms(rs.at)):ls&&ls.end_at?bbSexA()+' há '+bbDur(now-ms(ls.end_at)):'Começar o sono')}</div>
  <p class="bbrsh">Outros registos</p><div class="bbrs3">${T('bbbath','banho','ev','Banho')}${T('bbtemp','temp','sh','Temperatura')}${T('bbmedx','med','sh','Medicamento')}${T('bbpumpx','pump','bb','Extração')}${T('bbgrow','regua','ta','Medição')}${T('bbzapn','esteto','ev','Consulta ou exame')}${T('bbdnew','foto','re','Nota ou foto')}</div>`)}

/* --- Agora: números de hoje e «A seguir» --- */
function bbHojeRow(){const t=bbToday(),t0=dayStart(Date.now()),xi=BL().filter(x=>bbt(x)==='diaper'&&ms(x.at)>=t0&&bbWet(x)).length;
  return `<button class="bbtd" data-act="bbtab" data-k="dia" aria-label="Ver o dia em Registos"><span><b class="c-fe">${t.fe}</b><small>${t.fe===1?'mamada':'mamadas'}</small></span><span><b class="c-sl">${t.sl?bbDur(t.sl):'0'}</b><small>sono</small></span><span><b class="c-di">${xi}</b><small>xixi</small></span><span><b class="c-co">${t.co}</b><small>cocó</small></span></button>`}
const bbWk=t=>{const r=relDay(t);return r==='Hoje'||r==='Amanhã'?r:cap(DSS[lp(t).wd])+' '+lp(t).d};
// lista única: medicamentos, consultas, plano da DGS, prazos, stock e reserva — cada linha com a sua ação
function bbNextItems(){const p=BB(),e=(p&&p.extra)||{},now=Date.now(),t0=dayStart(now),out=[];
  for(const m of e.meds||[]){if(m.day){out.push(bbVdNext(m));continue}if(!m.h)continue;const i=bbMedInfo(m);if(!i.last)continue;const due=ms(i.last.at)+m.h*3600000,nm=m.n+(m.dose?' · '+m.dose:'');
    if(!i.when)out.push({o:due,wk:'med',k:'med',tone:'sh',w1:'Agora',w2:'',t:nm,s:'Já pode dar · última às '+hm(ms(i.last.at)),btn:['Dar','bbmgive',{m:m.id}],y:1});
    else if(i.when-now<6*3600000)out.push({o:i.when,wk:'med',k:'med',tone:'sh',w1:hm(i.when),w2:'a partir',t:nm,s:'Última às '+hm(ms(i.last.at)),btn:['Ver','bbmedx',{}]})}
  for(const a of bbApptNext()){const t=ms(a.at);if(dayStart(t)-t0>7*DAY)break;const d=bbDocBy(a.extra.doc),T=BBAT[a.extra.ty]||BBAT.cons;
    out.push({o:t,wk:a.extra.ty==='vac'?'vac':'cons',k:T[1],tone:'sh',w1:bbWk(t),w2:a.all_day?'':hm(t),t:a.title,s:[a.location||(d&&d.loc),d&&d.n].filter(Boolean).join(' · ')||T[0],btn:d&&d.tel?['Ligar','tel',{tel:d.tel}]:['Ver','bbzape',{id:a.id}]})}
  const b=bbBirth();
  if(b!=null)for(const [x,k,tone,kind,ras] of [...BBC.map(x=>[x,'esteto','sh','c']),...BBR.map(x=>[x,'ouvido','sl','c',1]),...bbVacs().map(x=>[x,'vacina','sh','v']),...bbVacsX().map(x=>[x,'vacina','sh','v']),...bbPapers().filter(x=>x.dl).map(x=>[x,'doc','ta','p'])]){
    const st=bbState(x,b);if(st.c||st.ap||st.dd==null||st.dd<-3||st.dd>7)continue;
    out.push({o:st.due,wk:kind==='p'?'doc':kind==='v'?'vac':ras?'ras':'cons',d:1,k,tone,w1:st.dd<0?'Atraso':bbWk(st.due),w2:kind==='p'?'prazo':'',t:x.t,s:st.txt,late:st.dd<0,btn:kind==='c'?['Marcar','bbcal',{k:x.k}]:['Ver','bbchkd',{k:x.k,t:x.t}]})}
  for(const pp of bbMyPapers()){const st=bbPaperSt(pp);if(pp.extra.done||st.dd==null||st.dd<-3||st.dd>7)continue;
    out.push({o:st.due,wk:'doc',d:1,k:'doc',tone:'ta',w1:st.dd<0?'Atraso':bbWk(st.due),w2:'prazo',t:pp.title,s:st.txt,late:st.dd<0,btn:['Ver','bbzpe',{id:pp.id}]})}
  for(const s of e.stock||[]){const i=bbStockInfo(s);if(!i.low)continue;const inl=findShop(s.t,null,true),dd=i.days!=null?Math.floor(i.days):null;
    out.push({o:now+(i.days!=null?i.days*DAY:0),k:'stock',tone:'re',w1:dd==null?'Stock':dd<1?'Hoje':dd+(dd===1?' dia':' dias'),w2:'stock',t:s.t+' a acabar',s:bbStockLine(s),btn:inl?['Na lista','',{}]:['Comprar','bbsshop',{s:s.id}]})}
  const R=bbReserve(),so=R.L.find(q=>q.lim&&q.lim-now<DAY);
  if(so)out.push({o:so.lim,k:'pump',tone:'bb',w1:so.lim<now?'Passou':relDay(so.lim),w2:so.lim<now?'4 dias':hm(so.lim),late:so.lim<now,t:'Leite no frigorífico · '+so.left+' ml',s:'De '+bbDay(ms(so.x.at))+' às '+hm(ms(so.x.at))+' · '+bbLim(so),btn:['Ver','bbpumpx',{}]});
  else if(R.tot)out.push({o:9e15,k:'pump',tone:'bb',w1:R.tot+' ml',w2:'reserva',t:'Reserva de leite',s:[R.by.frig?'frigorífico '+R.by.frig+' ml':'',R.by.cong?'congelador '+R.by.cong+' ml':''].filter(Boolean).join(' · ')+(R.oldest?' · mais antigo de '+bbDay(R.oldest):''),btn:['Ver','bbpumpx',{}]});
  return out.sort((a,c)=>a.o-c.o)}
function bbNextHTML(night){let L=bbNextItems();if(night)L=L.filter(x=>x.k==='med'&&!x.ok);if(!L.length)return '';
  const all=!!S.bbNxAll,show=all?L:L.slice(0,4);
  const btn=x=>{const [l,act,d]=x.btn;if(act==='tel')return `<a class="sbtn bbnxb" href="${esc(bbTelH(d.tel))}">${bbG('fone',14)}${l}</a>`;if(!act)return `<em class="bbnxe">${l}</em>`;
    return `<button class="sbtn bbnxb${x.y?' y':''}" data-act="${act}"${Object.entries(d).map(([k,v])=>` data-${k}="${esc(v)}"`).join('')}>${l}</button>`};
  return `<div class="bbnxh"><b>A seguir</b>${L.length>4?`<button class="link" data-act="bbnxall">${all?'Menos':'Ver tudo · '+L.length}</button>`:''}</div>
  <div class="list bbnx">${show.map(x=>`<div class="bbnxr${x.late?' late':''}"><span class="w"><b>${esc(x.w1)}</b>${x.w2?`<small>${esc(x.w2)}</small>`:''}</span>${bbTl(x.k,x.tone)}<span class="tx"><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</span>${btn(x)}</div>`).join('')}</div>`}

// o widget grande do iPhone mostra os 3 primeiros: a app guarda-os no perfil quando muda alguma coisa
let BBWS=0;
function bbWidSync(){if(Date.now()-BBWS<30000)return;BBWS=Date.now();const p=BB();if(!p||bbPre()||!session)return;
  const L=bbNextItems().filter(x=>x.wk).slice(0,3).map(x=>{const o={t:String(x.t).slice(0,48),at:Math.round(x.o),k:x.wk};if(x.d)o.d=1;return o});
  if(JSON.stringify(L)===JSON.stringify((p.extra&&p.extra.wseg)||[]))return;bbPSet({wseg:L})}

/* --- Registos › Dia: faixa das 24 horas do dia escolhido --- */
/* --- Saúde: próxima, atalhos e calendário --- */
function bbSaudeProx(){let nx=bbApptNext()[0];const b=bbBirth(),ag=bbLkAg()[0];
  if(ag&&(!nx||ms(ag.at)<ms(nx.at))){const t=ms(ag.at),dd=Math.round((dayStart(t)-dayStart(Date.now()))/DAY);
    return `<div class="bbpx"><div class="bbpxh"><small>Próxima · só na agenda</small><span class="bbpxt">${dd===0?'Hoje':dd===1?'Amanhã':'Daqui a '+dd+' dias'}</span></div><b>${esc(ag.title)}</b><span class="w">${esc(cap(relDay(t,true))+(ag.all_day?'':' · '+hm(t)))}</span>${ag.location?`<small>${esc(ag.location)}</small>`:''}
    <div class="bbpxa"><button class="btn y" data-act="bbzlka" data-id="${esc(ag.id)}">Associar médico</button><button class="btn" data-act="open" data-id="${esc(ag.id)}">Ver detalhes</button></div></div>`}
  if(nx){const t=ms(nx.at),d=bbDocBy(nx.extra.doc),dd=Math.round((dayStart(t)-dayStart(Date.now()))/DAY),pl=[nx.location||(d&&d.loc),d&&d.n].filter(Boolean).join(' · ');
    return `<div class="bbpx"><div class="bbpxh"><small>${nx.extra.ty==='vac'?'Próxima vacina':nx.extra.ty==='exame'?'Próximo exame':'Próxima consulta'}</small><span class="bbpxt">${dd===0?'Hoje':dd===1?'Amanhã':'Daqui a '+dd+' dias'}</span></div><b>${esc(nx.title)}</b><span class="w">${esc(cap(relDay(t,true))+(nx.all_day?'':' · '+hm(t)))}</span>${pl?`<small>${esc(pl)}</small>`:''}
    <div class="bbpxa">${d&&d.tel?`<a class="btn y bbpxc" href="${esc(bbTelH(d.tel))}">${bbG('fone',17)}Ligar</a>`:!d&&bbDocs().length?`<button class="btn y" data-act="bbzlka" data-id="${esc(nx.id)}">Associar médico</button>`:''}<button class="btn" data-act="bbzape" data-id="${esc(nx.id)}">Ver detalhes</button></div></div>`}
  if(b==null)return '';
  const P=[...BBC.map(x=>[x,'c']),...BBR.map(x=>[x,'c']),...bbVacs().map(x=>[x,'v'])].map(([x,k])=>({x,k,st:bbState(x,b)})).filter(o=>!o.st.c&&!o.st.ap&&o.st.dd!=null&&o.st.dd>=-14).sort((a,c)=>a.st.due-c.st.due)[0];
  if(!P)return '';
  const doc=bbDocs().find(d=>d.tel&&/pediatr|famil|geral/i.test(d.esp||''))||bbDocs().find(d=>d.tel);
  return `<div class="bbpx"><div class="bbpxh"><small>A seguir no plano</small><span class="bbpxt">${esc(P.st.txt)}</span></div><b>${esc(P.x.t)}</b>${P.x.s?`<small>${esc(P.x.s)}</small>`:''}
  <div class="bbpxa">${P.k==='c'?`<button class="btn y" data-act="bbcal" data-k="${esc(P.x.k)}">Marcar</button>`:`<button class="btn y" data-act="bbchkd" data-k="${esc(P.x.k)}" data-t="${esc(P.x.t)}">Ver</button>`}${doc?`<a class="btn bbpxc" href="${esc(bbTelH(doc.tel))}">${bbG('fone',17)}Ligar</a>`:''}</div></div>`}
function bbSaudeTiles(){const b=bbBolVals(),nf=BOLS.filter(s=>s.show(b).some(r=>r[1]!=null&&r[1]!=='')).length,ds=bbDocs(),p=BB(),sex=p.extra&&p.extra.sex,lw=bbGrows().find(x=>x.extra.w>0),bd=bbBirth();
  let gsub='Sem medições';if(lw){const pc=sex&&bd!=null?bbPct('wfa',sex,Math.round((dayStart(ms(lw.at))-bd)/DAY),+lw.extra.w):null;gsub=GROW.w.f(+lw.extra.w)+' kg'+(pc!=null?' · '+bbPctTxt(pc):'')}
  let msub='Doses e intervalos';for(const m of (p.extra&&p.extra.meds)||[]){if(m.day){const g=bbVdToday(m);msub=esc(m.n)+(g?': hoje às '+hm(ms(g.at)):': por dar hoje');break}const i=bbMedInfo(m);if(i.last&&m.h){msub=i.when?m.n+' a partir das '+hm(i.when):m.n+': já pode dar';break}}
  const T=(act,k,ic,tn,l,s)=>`<button class="bbtil" data-act="${act}"${k?` data-k="${k}"`:''}>${bbTl(ic,tn)}<b>${l}</b><small>${esc(s)}</small></button>`;
  return `<div class="bbtils">${T('bbtab','boletim','bol','sh','Boletim digital',nf?nf+' de '+BOLS.length+' partes':'Por preencher')}${T('bbtab','medicos','esteto','ev','Médicos',ds.length?ds.length+(ds.length===1?' ficha':' fichas'):'Juntar fichas')}${T('bbtab','cresc','cresc','ta','Crescimento',gsub)}${T('bbmedx','','med','re','Medicamentos',msub)}</div>`}

const BBKT={cons:['Consulta','esteto','var(--tSh)'],vac:['Vacina','vacina','var(--tSh)'],ras:['Rastreio','ouvido','var(--tEv)'],exa:['Exame','regua','var(--tEv)'],out:['Outro','cal','var(--tEv)']};
function bbCalItems(){const b=bbBirth(),out=[],keys=new Set();
  for(const [x,ty,fora] of [...BBC.map(x=>[x,'cons']),...BBR.map(x=>[x,'ras']),...bbVacs().map(x=>[x,'vac']),...bbVacsX().map(x=>[x,'vac',1])]){keys.add(x.k);const st=bbState(x,b),done=!!st.c;
    out.push({k:x.k,ty,fora:!!fora,t:x.t,s:x.s,date:done?ms(st.c.at):st.ap?ms(st.ap.at):st.due,done,ap:st.ap||null,late:!done&&!st.ap&&st.dd!=null&&st.dd<0,st})}
  for(const a of bbAppts()){const k=a.extra.k;if(k&&keys.has(k)&&(!a.extra.done||bbChk(k)))continue;const t=ms(a.at);
    out.push({k:null,ty:{cons:'cons',vac:'vac',exame:'exa',out:'out'}[a.extra.ty]||'cons',t:a.title,date:t,done:!!a.extra.done,appt:a,mine:1,late:!a.extra.done&&dayStart(t)<dayStart(Date.now())})}
  for(const x of bbLkAg())out.push({k:null,ty:{cons:'cons',vac:'vac',exame:'exa'}[bbLkTy(x.title)],t:bbLkStrip(x.title),date:ms(x.at),done:false,evt:x,late:false});
  return out}
function bbCalRow(it){const t=it.date,p=lp(t),T=BBKT[it.ty]||BBKT.cons,cls=it.done?'ok':it.late?'late':'',now=Date.now();let sub,right='',act;
  const tags=(it.fora?'<span class="bbcxg f">fora do PNV</span>':'')+(it.mine?'<span class="bbcxg">marcada por vocês</span>':'')+(it.evt?'<span class="bbcxg">só na agenda</span>':'');
  const noDoc=a=>!a.extra.done&&!bbDocBy(a.extra.doc)&&bbDocs().length,ad=id=>`<button class="sbtn bbcxb" data-act="bbzlka" data-id="${esc(id)}">+ Médico</button>`;
  if(it.appt){const a=it.appt,d=bbDocBy(a.extra.doc);act=`data-act="bbzape" data-id="${esc(a.id)}"`;
    sub=it.done?'Feita'+(d?' · '+d.n:''):it.late?'Já foi? Toca para registar':[a.all_day?'':hm(t),a.location||(d&&d.loc),d&&d.n].filter(Boolean).join(' · ');if(noDoc(a))right=ad(a.id);else if(!it.done&&!it.late)right='<span class="bbcxg ok">Marcada</span>'}
  else if(it.evt){act=`data-act="open" data-id="${esc(it.evt.id)}"`;sub=[it.evt.all_day?'':hm(t),it.evt.location].filter(Boolean).join(' · ');right=ad(it.evt.id)}
  else if(it.ap){act=`data-act="bbzape" data-id="${esc(it.ap.id)}"`;sub=[it.ap.all_day?'':hm(t),it.ap.location,(bbDocBy(it.ap.extra.doc)||{}).n].filter(Boolean).join(' · ')||'Marcada';right=noDoc(it.ap)?ad(it.ap.id):'<span class="bbcxg ok">Marcada</span>'}
  else{act=`data-act="bbchkd" data-k="${esc(it.k)}" data-t="${esc(it.t)}"`;sub=it.done?it.st.txt+(it.st.c.notes?' · '+it.st.c.notes:''):[it.s,it.late?it.st.txt:''].filter(Boolean).join(' · ')||it.st.txt;
    if(!it.done&&(it.ty==='cons'||it.ty==='ras')&&t>now-90*DAY)right=`<button class="sbtn bbcxb" data-act="bbcal" data-k="${esc(it.k)}">Marcar</button>`}
  return `<div class="bbcxr ${cls}"><span class="bbcxd"><b>${p.d}</b><small>${MC[p.m-1]}${p.y!==lp(now).y?' '+String(p.y).slice(2):''}</small></span><button class="bd" ${act}><span class="ty" style="color:${T[2]}">${bbG(T[1],13)}<small>${T[0]}</small>${tags}</span><b>${esc(it.t)}</b>${sub?`<small>${esc(sub)}</small>`:''}</button>${right}</div>`}
function bbCalHTML(){const F=S.bbCalF||'tudo',b=bbBirth(),t0=dayStart(Date.now()),I=bbCalItems();
  const okF=it=>F==='tudo'||F==='feitos'||(F==='cons'?['cons','exa','out'].includes(it.ty):it.ty===F);
  let h=`<div class="bbnxh" style="margin-top:18px"><b>Calendário de saúde</b><button class="link" data-act="bbzapn">+ Marcar</button></div>
  <div class="chips bbcxf">${[['tudo','Tudo'],['cons','Consultas'],['vac','Vacinas'],['ras','Rastreios'],['feitos','Feitos']].map(([k,l])=>`<button class="chip" data-act="bbcalf" data-k="${k}" aria-pressed="${F===k}">${l}</button>`).join('')}</div>`;
  const done=I.filter(it=>it.done&&okF(it)).sort((a,c)=>c.date-a.date),pend=I.filter(it=>!it.done&&okF(it)&&it.date!=null).sort((a,c)=>a.date-c.date);
  if(F==='feitos')return h+(done.length?`<div class="list bbcxl">${done.map(bbCalRow).join('')}</div>`:'<p class="note" style="margin:10px 6px 0">Ainda nada registado como feito.</p>');
  const G=[],add=(key,label,right,it)=>{let g=G.find(x=>x.key===key);if(!g)G.push(g={key,label,right,its:[]});g.its.push(it)};
  for(const it of pend){const dd=Math.round((dayStart(it.date)-t0)/DAY);
    if(it.late||dd<0)add('falta','Em falta',it.appt?'por registar':'confirmar',it);
    else if(dd<7)add('sem','Esta semana','',it);
    else if(b!=null){let m=0;while(m<72&&bbAddMo(b,m+1)<=it.date+12*3600000)m++;
      add('m'+m,m===0?'Até ao 1.º mês':m<24?m+(m===1?' mês':' meses'):m%12?Math.floor(m/12)+' anos e '+(m%12)+(m%12===1?' mês':' meses'):m/12+' anos',(m===0?'até ':'')+bbDay(bbAddMo(b,m===0?1:m)),it)}
    else add('x','Mais tarde','',it)}
  const fixed=G.filter(g=>g.key==='falta'||g.key==='sem'),rest=G.filter(g=>!fixed.includes(g)),shown=S.bbCalAll?rest:rest.slice(0,3);
  for(const g of [...fixed,...shown])h+=`<div class="bbcxh"><b>${esc(g.label)}</b><small>${esc(g.right)}</small></div><div class="list bbcxl">${g.its.map(bbCalRow).join('')}</div>`;
  if(rest.length>3)h+=`<button class="link bbcxm" data-act="bbcalall">${S.bbCalAll?'Mostrar menos':'Ver até aos 5 anos · mais '+rest.slice(3).reduce((s,g)=>s+g.its.length,0)}</button>`;
  if(!G.length)h+=`<p class="note" style="margin:10px 6px 0">Nada por fazer${F!=='tudo'?' neste filtro':''}.</p>`;
  if(done.length)h+=`<div class="acd" style="margin-top:12px"><button class="arow" data-act="bbcalf" data-k="feitos"><span class="bbico t-ta">${bbG('certo',18)}</span><span class="atx"><b>Feitos · ${done.length}</b><small class="bbzsm">${esc(done.slice(0,3).map(x=>x.t).join(', ')+(done.length>3?'…':''))}</small></span><span class="av2">${bbI('chevr')}</span></button></div>`;
  return h}

/* --- Mais --- */
function bbPapSoon(){const b=bbBirth(),t0=dayStart(Date.now());let n=0;
  for(const x of bbPapers()){if(!x.dl||bbChk(x.k))continue;const st=bbState(x,b);if(st.due!=null&&Math.round((dayStart(st.due)-t0)/DAY)<=7)n++}
  for(const p of bbMyPapers()){if(p.extra.done||!p.at)continue;if(Math.round((dayStart(ms(p.at))-t0)/DAY)<=7)n++}
  return n}
function vBbMais(){const R=(act,k,ic,tone,l,sub,badge)=>`<button class="arow" data-act="${act}"${k?` data-k="${k}"`:''}>${bbTl(ic,tone)}<span class="atx"><b>${l}</b><small>${sub}</small></span>${badge?`<span class="bbbdg">${badge}</span>`:''}<span class="av2">${bbI('chevr')}</span></button>`,G=(t,rows)=>`<div class="agl">${t}</div><div class="acd">${rows}</div>`;
  const n=bbPapSoon(),p=BB(),stk=(p.extra&&p.extra.stock)||[],low=stk.find(s=>bbStockInfo(s).low),R2=bbReserve();
  return G('Acompanhamento',R('bbtab','diario','diario','re','Diário','Marcos, foto do mês e notas')+R('bbtab','papeis','doc','ta','Papéis',n?n+(n===1?' prazo':' prazos')+' esta semana · documentos e números':'Prazos, documentos e números',n))
   +G('Em casa',R('bbstock','','stock','re','Stock',low?esc(low.t)+' a acabar':stk.length?esc(bbStockLine(stk[0])):'Fraldas e leite')+R('bbpumpx','','pump','bb','Extração e reserva',R2.tot?R2.tot+' ml guardados':'Leite tirado e guardado'))
   +G('Ferramentas',R('bbrepx','','pdf','ta','Relatório PDF','Resumo para o médico')+R('bbwid','','tel','ev','Widgets do iPhone','Ecrã bloqueado e Atalhos')+R('bbsndx','','som','sl','Sons calmantes','Também no topo, ao lado da lua'))
   +G(esc(p.title),R('bbprof','','editar','bb','Perfil','Nome, nascimento e separador'))+'<div class="bbpad"></div>'}

/* --- Papéis: documentos no topo, lista por prazo --- */
function bbPapRow(i){const x=i.x,of=i.of,t0=dayStart(Date.now()),dd=i.due!=null?Math.round((dayStart(i.due)-t0)/DAY):null,cls=i.done?'ok':dd!=null&&dd<0?'late':dd!=null&&dd<=7?'soon':'';
  const ck=of?`data-act="bbchk" data-k="${esc(x.k)}" data-t="${esc(x.t)}"`:`data-act="bbzpck" data-id="${esc(x.id)}"`,bd=of?`data-act="bbchkd" data-k="${esc(x.k)}" data-t="${esc(x.t)}"`:`data-act="bbzpe" data-id="${esc(x.id)}"`;
  const url=of?x.url:x.extra.url,title=of?x.t:x.title,sub=of?x.s||'':x.notes||'';
  return `<div class="bbcr ${cls}"><button class="ck${i.done?' on':''}" ${ck} aria-label="${i.done?'Desmarcar':'Marcar como feito'}">${IC.chk}</button><button class="bd" ${bd}><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:''}<span class="bbpst"><small class="st">${esc(i.st.txt)}</small><span class="bbptg${of?'':' v'}">${of?'oficial':'vosso'}</span></span></button>${url?`<a class="sb2" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Abrir ${esc(of?x.src||'o site oficial':'o link')}">${bbI('link')}</a>`:''}</div>`}
function vBbPapeis(){const b=bbBirth(),ids=bbPx().ids||{},F=bbFiles(),t0=dayStart(Date.now()),show=!!S.bbIdsShow;
  const items=[...bbPapers().map(x=>{const st=bbState(x,b);return {of:1,x,st,done:!!st.c,due:st.c?null:st.due}}),...bbMyPapers().map(x=>({of:0,x,st:bbPaperSt(x),done:!!x.extra.done,due:x.at?ms(x.at):null}))];
  const dn=items.filter(i=>i.done).length,pend=items.filter(i=>!i.done),dd=i=>Math.round((dayStart(i.due)-t0)/DAY),by=(a,c)=>a.due-c.due;
  const wk=pend.filter(i=>i.due!=null&&dd(i)<=7).sort(by),lt=pend.filter(i=>i.due!=null&&dd(i)>7).sort(by),np=pend.filter(i=>i.due==null),dl=items.filter(i=>i.done);
  const keys=[['ut','N.º de utente do SNS'],['niss','NISS'],['nif','NIF']].filter(([k])=>ids[k]),mask=v=>show?v:'••• ••• '+String(v).replace(/\s/g,'').slice(-3);
  let h=`<div class="card bbpdc"><button class="bbpdh" data-act="bbtab" data-k="docs">${bbTl('cartao','ta')}<span class="atx"><b>Documentos e números</b><small class="bbzsm">${keys.length||F.length?[F.length?F.length+(F.length===1?' ficheiro':' ficheiros'):'',keys.length?(show?'números à vista':'números escondidos'):''].filter(Boolean).join(' · '):'CC, utente, NISS, NIF e ficheiros'}</small></span><span class="av2">${bbI('chevr')}</span></button>
  ${keys.map(([k,l])=>`<div class="bbznum"><span><small>${l}</small><b>${esc(mask(ids[k]))}</b></span><button class="sb2" data-act="bbzcopy" data-v="${esc(ids[k])}" aria-label="Copiar ${l}">${bbI('copy')}</button></div>`).join('')}${keys.length?`<button class="link bbpdsh" data-act="bbidshow">${show?'Esconder os números':'Mostrar os números'}</button>`:''}</div>
  <div class="bbpp"><div><b>${dn} de ${items.length} tratados</b><button class="link" data-act="bbzpn">+ Papel</button></div><div class="pbar"><i style="width:${items.length?Math.round(dn/items.length*100):0}%"></i></div><small>${bbPre()?'Prazos previstos a partir da data prevista do parto. ':''}Os oficiais foram confirmados em gov.pt, Segurança Social e Portal das Finanças.</small></div>`;
  const sec=(t,L)=>L.length?`<div class="bbcxh"><b>${t}</b><small>${L.length}</small></div><div class="list bbcl">${L.map(bbPapRow).join('')}</div>`:'';
  const fold=(k,t,L,ic)=>L.length?(S['bbPap'+k]?sec(t,L)+`<button class="link bbcxm" data-act="bbpapx" data-k="${k}">Recolher</button>`:`<div class="acd" style="margin-top:12px"><button class="arow" data-act="bbpapx" data-k="${k}"><span class="bbico t-ta">${bbG(ic,18)}</span><span class="atx"><b>${t} · ${L.length}</b><small class="bbzsm">${esc(L.slice(0,3).map(i=>i.of?i.x.t:i.x.title).join(', ')+(L.length>3?'…':''))}</small></span><span class="av2">${bbI('chevr')}</span></button></div>`):'';
  h+=sec('Esta semana',wk)+sec('Mais tarde',lt)+fold('NP','Sem prazo',np,'doc')+fold('DN','Tratados',dl,'certo');
  return h+'<div class="bbpad"></div>'}

/* --- cliques --- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,d=b.dataset;
  switch(a){
    case 'bbbath':return bbBathSheet();
    case 'bbbathk':b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b));return;
    case 'bbbathsave':return bbBathSave();
    case 'bbnxall':S.bbNxAll=!S.bbNxAll;return render();
    case 'bbcalf':S.bbCalF=d.k;return render();
    case 'bbcalall':S.bbCalAll=!S.bbCalAll;return render();
    case 'bbidshow':S.bbIdsShow=!S.bbIdsShow;return render();
    case 'bbpapx':S['bbPap'+d.k]=!S['bbPap'+d.k];return render();
  }});
