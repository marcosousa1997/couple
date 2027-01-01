/* ===== Saúde e Papéis (5.8.0): médicos, boletim digital, consultas e exames, papéis à mão, documentos e números ===== */
Object.assign(BBG,{
  esteto:'<path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  cartao:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 10h3M15 14h3M6.2 15a3 3 0 0 1 5.6 0"/><circle cx="9" cy="11" r="2"/>',
  ouvido:'<path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/><path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/>',
  bol:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  pasta:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  cama:'<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
  sos:'<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2Z"/><path d="M21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M5 5l.7.7"/>'});

/* --- ajudas --- */
const bbPx=()=>{const p=BB();return (p&&p.extra)||{}};
function bbPSet(patch){const p=snap(BB());p.extra={...p.extra,...patch};put(p,true);return p}
const bbDocs=()=>bbPx().docs||[];
const bbDocBy=id=>id?bbDocs().find(d=>d.id===id)||null:null;
const bbTelH=t=>'tel:'+String(t||'').replace(/[^\d+]/g,'');
const bbIni=n=>(String(n||'').replace(/^(dra?|enf\.?ª?|prof\.?ª?)\.?\s+/i,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('')||'?').toUpperCase();
const bbAv=(d,big)=>{const u=d&&d.ph&&S.bbU[d.ph];return `<span class="bbzav${big?' big':''}">${u?`<img src="${esc(u.u)}" alt="">`:esc(bbIni(d&&d.n))}</span>`};
const bbNum=v=>v==null||v===''?'':String(v).replace('.',',');
const bbYmdTxt=v=>v?bbDay(fromYmd(v,'12:00')):'';
const bbIsPdf=p=>/\.pdf$/i.test(p||'');
function bbDelUndo(ids,msg){const olds=ids.map(i=>S.items.get(i)).filter(Boolean).map(snap);if(!olds.length)return;
  olds.forEach(o=>{S.items.delete(o.id);OB[o.id]={op:'del',g:++G}});persist();flushSoon();render();
  toast(msg,()=>{olds.forEach(o=>{S.items.set(o.id,o);OB[o.id]={op:'up',g:++G}});persist();flushSoon();render()})}
function bbDropItem(id){if(!S.items.has(id))return;S.items.delete(id);OB[id]={op:'del',g:++G};persist();flushSoon()}

/* --- consultas e exames marcados à mão (itens t:'appt') --- */
const BBAT={cons:['Consulta','esteto'],exame:['Exame','saude'],vac:['Vacina','vacina'],out:['Outro','cal']};
const bbAppts=()=>all('baby').filter(x=>bbt(x)==='appt'&&x.at);
function bbApptNext(){const t0=dayStart(Date.now());return bbAppts().filter(x=>!x.extra.done&&ms(x.at)>=t0).sort((a,b)=>ms(a.at)-ms(b.at))}
function bbApFor(k){return k?all('baby').find(x=>bbt(x)==='appt'&&x.at&&!x.extra.done&&x.extra.k===k)||null:null}
function bbApWhen(x){const t=ms(x.at);return relDay(t)+(x.all_day?'':' às '+hm(t))}
const bbPlanAll=()=>[...BBC,...BBR,...bbVacs(),...bbVacsX()];
function bbApRow(x){const e=x.extra,t=ms(x.at),p=lp(t),d=bbDocBy(e.doc),past=dayStart(t)<dayStart(Date.now()),g=e.done&&bbGrows().find(y=>y.extra.of===x.id);
  const meas=g?Object.entries(GROW).filter(([k])=>g.extra[k]>0).map(([k,gg])=>gg.f(+g.extra[k])+' '+gg.u).join(' · '):'';
  const sub=[x.all_day?'':hm(t),x.location||(d&&d.loc)||'',d&&!x.title.includes(d.n)?d.n:''].filter(Boolean).join(' · ');
  const st=e.done?['ok','Feita'+(meas?' · '+meas:'')+((e.ph||[]).length?' · '+(e.ph.length===1?'1 anexo':e.ph.length+' anexos'):'')]:past?['late','Já foi? Toca para registar']:[dayStart(t)-dayStart(Date.now())<=2*DAY?'soon':'',(BBAT[e.ty]||BBAT.cons)[0]+(e.ev&&S.items.has(e.ev)?' · na agenda':'')];
  return `<div class="bbzap ${st[0]}"><span class="bbzdt"><b>${p.d}</b><small>${MC[p.m-1]}${p.y!==lp(Date.now()).y?' '+String(p.y).slice(2):''}</small></span><button class="bd" data-act="bbzape" data-id="${esc(x.id)}"><b>${esc(x.title)}</b>${sub?`<small>${esc(sub)}</small>`:''}<small class="st">${esc(st[1])}</small></button>${d&&d.tel&&!e.done?`<a class="sb2" href="${esc(bbTelH(d.tel))}" aria-label="Ligar a ${esc(d.n)}">${bbG('fone',16)}</a>`:!d&&!e.done&&bbDocs().length?`<button class="sbtn bbcxb" data-act="bbzlka" data-id="${esc(x.id)}">+ Médico</button>`:''}</div>`}

function vBbConsultas(){const A=bbAppts(),t0=dayStart(Date.now()),asc=(a,b)=>ms(a.at)-ms(b.at),desc=(a,b)=>ms(b.at)-ms(a.at);
  const fut=A.filter(x=>!x.extra.done&&ms(x.at)>=t0).sort(asc),pend=A.filter(x=>!x.extra.done&&ms(x.at)<t0).sort(desc),done=A.filter(x=>x.extra.done).sort(desc);
  bbUrls(done.flatMap(x=>x.extra.ph||[]).filter(p=>!bbIsPdf(p)).slice(0,12));
  let h=`<div class="bbda"><button class="btn y" data-act="bbzapn">${bbI('plus')} Consulta ou exame</button></div>`;
  if(!A.length)h+=`<p class="note" style="margin:12px 6px">Marca aqui consultas, exames e vacinas com dia, hora e médico, para os dois receberem o aviso. Depois de irem, regista o peso, o que disseram e junta fotos ou PDF dos relatórios.</p>`;
  if(fut.length)h+=`<h2>Marcadas <span class="n">${fut.length}</span></h2><div class="list bbzl">${fut.map(bbApRow).join('')}</div>`;
  if(pend.length)h+=`<h2>Por registar <span class="n">${pend.length}</span></h2><div class="list bbzl">${pend.map(bbApRow).join('')}</div>`;
  if(done.length)h+=`<h2>Feitas <span class="n">${done.length}</span></h2><div class="list bbzl">${done.map(bbApRow).join('')}</div>`;
  return h}

let BBAF=null; // anexos em edição: {keep:[caminhos], files:[{b,u,pdf,name}], rm:[caminhos tirados]}
function bbAfDraw(){const w=$('#bbzaf');if(!w||!BBAF)return;const n=BBAF.keep.length+BBAF.files.length;
  const pdf=nm=>`<span class="bbzpdf">${bbG('pdf',22)}<small>${esc(nm||'PDF')}</small></span>`;
  w.innerHTML=BBAF.keep.map((p,i)=>`<span class="bbpt"><span class="bbptv" role="button" tabindex="0" data-act="bbzopen" data-p="${esc(p)}" aria-label="Abrir">${bbIsPdf(p)?pdf('PDF'):bbImg(p)}</span><button data-act="bbzafx" data-i="${i}" aria-label="Tirar">${bbI('x')}</button></span>`).join('')
   +BBAF.files.map((f,i)=>`<span class="bbpt">${f.pdf?pdf(f.name):`<img src="${f.u}" alt="">`}<button data-act="bbzafx" data-n="${i}" aria-label="Tirar">${bbI('x')}</button></span>`).join('')
   +(n<8?`<button class="bbpadd" data-act="bbzafadd" aria-label="Juntar foto ou PDF">${bbI('plus')}</button>`:'')}
async function bbAfUpload(id,btn,err){const out=[...BBAF.keep];if(!BBAF.files.length)return out;const hh=(meM()||{}).household_id;
  if(!sb||!session||!navigator.onLine||!hh){err.textContent='Para guardar fotos ou PDF é preciso estar com internet.';return null}
  const lbl=btn.textContent;btn.disabled=true;btn.textContent='A enviar…';
  try{for(const f of BBAF.files){const p=`${hh}/${id}-${rid()}.${f.pdf?'pdf':'jpg'}`;const{error}=await sb.storage.from('bebe').upload(p,f.b,{contentType:f.pdf?'application/pdf':'image/jpeg',upsert:false});if(error)throw error;out.push(p);if(!f.pdf)S.bbU[p]={u:f.u,exp:Date.now()+3500000}}}
  catch(e){btn.disabled=false;btn.textContent=lbl;err.textContent='Não consegui enviar ('+(e.message||e)+').';return null}
  BBAF.files=[];return out}
function bbAfRm(){if(BBAF&&BBAF.rm.length&&sb&&session)sb.storage.from('bebe').remove(BBAF.rm).then(()=>{},()=>{})}
async function bbOpenFile(p){const u=S.bbU[p];if(u&&u.exp>Date.now()+30000){window.open(u.u,'_blank','noopener');return}
  if(!sb||!session)return toast('Sem ligação');const w=window.open('','_blank');
  try{const{data,error}=await sb.storage.from('bebe').createSignedUrl(p,3600);if(error)throw error;S.bbU[p]={u:data.signedUrl,exp:Date.now()+3500000};if(w)w.location=data.signedUrl;else location.href=data.signedUrl}
  catch(e){if(w)w.close();toast('Não consegui abrir o ficheiro')}}
document.addEventListener('change',async e=>{const id=e.target.id;
  if(id==='bbzaff'&&BBAF){const fs=[...e.target.files];e.target.value='';const err=$('#bbzaerr');
    for(const f of fs){if(BBAF.keep.length+BBAF.files.length>=8)break;
      if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){if(f.size>10*1048576){if(err)err.textContent='«'+f.name+'» tem mais de 10 MB.';continue}BBAF.files.push({b:f,pdf:1,name:f.name})}
      else try{const bl=await bbShrink(f,1800);BBAF.files.push({b:bl,u:URL.createObjectURL(bl)})}catch(x){if(err)err.textContent=x.message}}
    return bbAfDraw()}
  if(id==='bbzad'){const d=bbDocBy(e.target.value),l=$('#bbzal');if(d&&d.loc&&l&&!l.value.trim())l.value=d.loc;return}
  if(id==='bbzdocf'&&BBDP){const f=e.target.files[0];e.target.value='';if(!f)return;try{const bl=await bbShrink(f,700);BBDP.file={b:bl,u:URL.createObjectURL(bl)};BBDP.del=false;bbDocPhDraw()}catch(x){const r=$('#bbzderr');if(r)r.textContent=x.message}}});

function bbPlanOpts(sel){const grp=(l,a)=>{const it=a.filter(x=>x.k===sel||!bbChk(x.k));return it.length?`<optgroup label="${l}">${it.map(x=>`<option value="${esc(x.k)}"${x.k===sel?' selected':''}>${esc(x.t)}</option>`).join('')}</optgroup>`:''};
  return grp('Consultas de saúde infantil',BBC)+grp('Vacinas do PNV',bbVacs())+grp('Vacinas fora do PNV',bbVacsX())+grp('Rastreios',BBR)}
function bbApSheet(id,pre){const x=id&&S.items.get(id),e=(x&&x.extra)||{},o=pre||{};
  const ty=e.ty||o.ty||'cons',doc=x?e.doc:o.doc,done=x?!!e.done:false,t=x?ms(x.at):o.at||null,allDay=x?x.all_day:!o.at;
  const g=x&&bbGrows().find(y=>y.extra.of===x.id),ge=(g&&g.extra)||{},dd=bbDocBy(doc);
  BBAF={keep:[...(e.ph||[])],files:[],rm:[]};bbUrls(BBAF.keep.filter(p=>!bbIsPdf(p)));
  sheet(shHead(x?'Consulta ou exame':'Nova consulta ou exame')+`<div class="seg" id="bbzaty" role="group" aria-label="Tipo">${Object.entries(BBAT).map(([k,[l]])=>`<button data-act="bbzaty" data-k="${k}" aria-pressed="${ty===k}">${l}</button>`).join('')}</div>
  <label class="f" for="bbzam">Motivo</label><input id="bbzam" value="${esc(x?x.title:o.title||'')}" maxlength="120" placeholder="Ex.: Consulta de 1 mês, ecografia da anca">
  <label class="f" for="bbzad">Com quem</label><select id="bbzad"><option value="">Sem médico na lista</option>${bbDocs().map(d=>`<option value="${esc(d.id)}"${d.id===doc?' selected':''}>${esc(d.n+(d.esp?' · '+d.esp:''))}</option>`).join('')}</select>
  <div class="row2"><div><label class="f" for="bbzaD">Dia</label><input id="bbzaD" type="date" value="${t?ymd(t):''}"></div><div><label class="f" for="bbzaH">Hora</label><input id="bbzaH" type="time" value="${t&&!allDay?hm(t):''}"></div></div>
  <label class="f" for="bbzal">Onde</label><input id="bbzal" value="${esc(x?x.location:o.loc||(dd&&dd.loc)||'')}" maxlength="120" placeholder="Ex.: USF, hospital, clínica">
  <label class="f" for="bbzak">No plano da DGS</label><select id="bbzak"><option value="">Não corresponde</option>${bbPlanOpts(e.k||o.k||'')}</select>
  <div class="seg" id="bbzast" style="margin-top:18px" role="group" aria-label="Estado"><button data-act="bbzast" data-k="0" aria-pressed="${!done}">Marcada</button><button data-act="bbzast" data-k="1" aria-pressed="${done}">Já foi</button></div>
  <div id="bbzadone"${done?'':' hidden'}><div class="bbg3"><div><label class="f" for="bbzaw">Peso (kg)</label><input id="bbzaw" inputmode="decimal" value="${bbNum(ge.w)}" placeholder="4,10"></div><div><label class="f" for="bbzac">Compr. (cm)</label><input id="bbzac" inputmode="decimal" value="${bbNum(ge.l)}" placeholder="54"></div><div><label class="f" for="bbzapc">P. cefálico (cm)</label><input id="bbzapc" inputmode="decimal" value="${bbNum(ge.hc)}" placeholder="37"></div></div><p class="note" style="margin:6px 0 0">Entram nas curvas de crescimento.</p></div>
  <div id="bbzanot"${done?' hidden':''}><label class="bbzck"><input type="checkbox" id="bbzaev"${(x?!!e.ev:o.ev!==false)?' checked':''}> Pôr também na agenda da casa</label><p class="note" style="margin:6px 0 0">Os dois recebem aviso na véspera e uma hora antes.</p></div>
  <label class="f" for="bbzan">Notas</label><textarea id="bbzan" rows="3" maxlength="2000" placeholder="Perguntas a fazer, o que disseram, próximos passos">${esc(x?x.notes:'')}</textarea>
  <label class="f">Fotos ou PDF (receitas, relatórios, exames)</label><div class="bbphs" id="bbzaf" data-bbph="1"></div><input type="file" id="bbzaff" accept="image/*,application/pdf" multiple hidden>
  <p class="err" id="bbzaerr" role="alert"></p>
  <div class="actions">${x?`<button class="btn r" data-act="bbzapdel" data-id="${esc(id)}">Apagar</button>`:''}<button class="btn y" id="bbzasv" data-act="bbzapsave" data-id="${esc(id||'')}">Guardar</button></div>`);bbAfDraw()}
async function bbApSave(id){const x=id&&S.items.get(id),err=$('#bbzaerr'),num=s=>{const v=parseFloat(String(s||'').replace(',','.'));return v>0?v:null};
  const ty=($('#bbzaty [aria-pressed=true]')||{dataset:{k:'cons'}}).dataset.k,done=($('#bbzast [aria-pressed=true]')||{dataset:{}}).dataset.k==='1';
  const D=$('#bbzaD').value,H=$('#bbzaH').value;if(!D)return err.textContent='Escolhe o dia.';
  const at=fromYmd(D,H||'12:00');if(done&&dayStart(at)>dayStart(Date.now()))return err.textContent='Se já foi, o dia não pode ser no futuro.';
  const w=done?num($('#bbzaw').value):null,l=done?num($('#bbzac').value):null,hc=done?num($('#bbzapc').value):null;
  if(w&&(w<0.4||w>30))return err.textContent='Peso em kg (ex.: 4,10).';if(l&&(l<30||l>120))return err.textContent='Comprimento em cm (ex.: 54).';if(hc&&(hc<20||hc>60))return err.textContent='Perímetro cefálico em cm (ex.: 37).';
  const doc=$('#bbzad').value||null,dd=bbDocBy(doc),k=$('#bbzak').value||null,plan=k&&bbPlanAll().find(y=>y.k===k),loc=$('#bbzal').value.trim(),nt=$('#bbzan').value.trim();
  const title=($('#bbzam').value.trim()||(plan&&plan.t)||(BBAT[ty]||BBAT.cons)[0]+(dd?' · '+(dd.esp||dd.n):'')).slice(0,200);
  const nid=x?x.id:rid(),ph=await bbAfUpload(nid,$('#bbzasv'),err);if(ph===null)return;
  const n=x?snap(x):{id:nid,kind:'baby',alerts:[]};n.title=title;n.at=toIso(at);n.all_day=!H;n.location=loc;n.notes=nt;
  n.extra={...(x?x.extra:{}),t:'appt',ty,doc,k,done:done?(x&&x.extra.done)||toIso(Date.now()):null,ph};
  const ev=n.extra.ev&&S.items.get(n.extra.ev),wantEv=!done&&$('#bbzaev').checked;
  if(wantEv){const en=ev?snap(ev):{id:rid(),kind:'event',alerts:[1440,60]};en.title=(title+(n.extra.evn||norm(title).includes(norm(BB().title))?'':' · '+BB().title)).slice(0,200);en.at=n.at;en.all_day=n.all_day;en.location=loc||(dd&&dd.loc)||'';
    en.notes=[dd?dd.n+(dd.tel?' · '+dd.tel:''):'',nt].filter(Boolean).join('\n');put(en,true);n.extra.ev=en.id;n.alerts=[]}
  else{if(ev&&!done){bbDropItem(ev.id);n.extra.ev=null}n.alerts=done||at<Date.now()?[]:[1440,60]}
  put(n,true);
  const g=bbGrows().find(y=>y.extra.of===nid);
  if(done&&(w||l||hc)){const gn=g?snap(g):{id:rid(),kind:'baby',title:'Medição',alerts:[]};gn.at=toIso(fromYmd(D,'12:00'));gn.extra={...(g?g.extra:{}),t:'grow',w,l,hc,of:nid};put(gn,true)}
  else if(g)bbDropItem(g.id);
  if(done&&plan&&!bbChk(k))bbChkSet(k,plan.t,D,[dd&&dd.n,loc].filter(Boolean).join(' · ')||null);
  bbAfRm();closeSheet();render();toast(done?'Registada':at<Date.now()?'Guardada':'Marcada · '+bbApWhen(n))}
function bbApDel(id){const x=S.items.get(id);if(!x)return;const ids=[id],g=bbGrows().find(y=>y.extra.of===id),ev=x.extra.ev&&S.items.get(x.extra.ev);
  if(g)ids.push(g.id);if(ev&&ms(ev.at)>Date.now())ids.push(ev.id);closeSheet(true);bbDelUndo(ids,'Consulta apagada')}

/* --- médicos (no perfil da bebé: extra.docs) --- */
const BBESP=['Pediatria','Medicina Geral e Familiar','Enfermagem de saúde infantil','Neonatologia','Oftalmologia','Otorrinolaringologia','Dermatologia','Cardiologia pediátrica','Cirurgia pediátrica','Ortopedia','Medicina física e reabilitação','Odontopediatria','Terapia da fala','Nutrição'];
let BBDP=null; // ficha em edição: {id, ph, file:{b,u}, del}
function vBbMedicos(){const ds=bbDocs(),nx=bbApptNext();bbUrls(ds.map(d=>d.ph).filter(Boolean));
  let h=`<div class="bbda"><button class="btn y" data-act="bbzdoc">${bbI('plus')} Médico ou enfermeiro</button></div>`;
  if(ds.length)h+=`<div class="acd">${ds.map(d=>{const a=nx.find(y=>y.extra.doc===d.id),g=a?null:bbLkFor(d.id).find(y=>ms(y.at)>=dayStart(Date.now()));return `<div class="arow bbzdr"><button class="bbzdb" data-act="bbzdocv" data-id="${esc(d.id)}">${bbAv(d)}<span class="atx"><b>${esc(d.n)}</b><small class="bbzsm">${esc([d.esp,d.loc].filter(Boolean).join(' · ')||'Toca para completar')}</small>${a?`<small class="bbznx">${bbG('cal',13)}${esc(bbApWhen(a))}</small>`:g?`<small class="bbznx sg">${bbG('elo',13)}${esc(bbApWhen(g))} · por associar</small>`:''}</span></button>${d.tel?`<a class="sb2 bbzcall" href="${esc(bbTelH(d.tel))}" aria-label="Ligar a ${esc(d.n)}">${bbG('fone',17)}</a>`:''}</div>`}).join('')}</div>`;
  else h+=`<p class="note" style="margin:12px 6px">Junta a pediatra, a médica e a enfermeira de família e outros que acompanhem a ${esc(BB().title)}: foto, especialidade, onde dão consulta e telefone para ligar com um toque.</p>`;
  h+=`<div class="agl">Números úteis</div><div class="acd">${[['SNS 24','Aconselhamento de saúde, 24 horas','808242424','808 24 24 24','fone','ev'],['Centro Antivenenos','Intoxicações · grátis, 24 horas','800250250','800 250 250','aviso','ta'],['Emergência','INEM, bombeiros, polícia','112','112','sos','co']].map(([n,s,t,tl,ic,tn])=>`<a class="arow" href="tel:${t}">${bbTl(ic,tn)}<span class="atx"><b>${n}</b><small>${s}</small></span><span class="bbzph">${tl}</span></a>`).join('')}</div>`;
  return h+'<div class="bbpad"></div>'}
function bbDocView(id){const d=bbDocBy(id);if(!d)return;bbUrls([d.ph].filter(Boolean));const sg=bbLkFor(id).slice(0,2),A=bbAppts().filter(x=>x.extra.doc===id),t0=dayStart(Date.now());
  const fut=A.filter(x=>!x.extra.done&&ms(x.at)>=t0).sort((a,b)=>ms(a.at)-ms(b.at)),past=A.filter(x=>!fut.includes(x)).sort((a,b)=>ms(b.at)-ms(a.at));
  sheet(shHead('Ficha')+`<div class="bbzdh">${bbAv(d,1)}<b>${esc(d.n)}</b>${d.esp?`<small>${esc(d.esp)}</small>`:''}${d.loc?`<small>${esc(d.loc)}</small>`:''}</div>
  ${d.tel||d.tel2?`<div class="bbzbtns">${d.tel?`<a class="btn y bbzbtn" href="${esc(bbTelH(d.tel))}">${bbG('fone',18)}Ligar · ${esc(d.tel)}</a>`:''}${d.tel2?`<a class="btn bbzbtn" href="${esc(bbTelH(d.tel2))}">${bbG('fone',18)}${esc(d.tel2)}</a>`:''}</div>`:''}
  <div class="bbzbtns"><button class="sbtn" data-act="bbzapn" data-doc="${esc(id)}">${bbI('plus')}Marcar consulta</button><button class="sbtn" data-act="bbzlkv" data-doc="${esc(id)}">${bbG('elo',16)}Associar já marcada</button><button class="sbtn" data-act="bbzdoc" data-id="${esc(id)}">${bbI('edit')}Editar</button></div>
  ${d.nt?`<p class="bbinfo" style="white-space:pre-line">${esc(d.nt)}</p>`:''}
  ${sg.length?`<div class="bbzlkg"><div class="agl">${sg.length>1?'Serão estas consultas?':'Será esta consulta?'}</div><div class="list bbzl">${sg.map(x=>bbLkRow(x,id,bbLkSrc(x))).join('')}</div></div>`:''}
  ${fut.length?`<h2>Marcadas</h2><div class="list bbzl">${fut.map(bbApRow).join('')}</div>`:''}${past.length?`<h2>Anteriores</h2><div class="list bbzl">${past.slice(0,12).map(bbApRow).join('')}</div>`:''}
  ${A.length||sg.length?'':`<p class="note" style="margin-top:14px">Ainda sem consultas com ${esc(d.n)}.</p>`}`)}
function bbDocPhDraw(){const w=$('#bbzdphw');if(!w||!BBDP)return;const has=!!(BBDP.file||(!BBDP.del&&BBDP.ph)),u=BBDP.file?BBDP.file.u:has&&S.bbU[BBDP.ph]?S.bbU[BBDP.ph].u:null;
  w.innerHTML=`<span class="bbzav big">${u?`<img src="${esc(u)}" alt="">`:bbG(has?'foto':'esteto',28)}</span><div class="bbzphb"><button class="sbtn" data-act="bbzdocph">${bbG('foto',16)}${has?'Mudar a foto':'Pôr foto'}</button>${has?`<button class="sbtn" data-act="bbzdocphx">Tirar</button>`:''}</div>`}
function bbDocSheet(id,pre){const d=bbDocBy(id)||pre||{};BBDP={id:d.id||null,ph:d.ph||null,file:null,del:false};if(d.ph)bbUrls([d.ph]);
  sheet(shHead(d.id?'Editar ficha':'Novo médico ou enfermeiro')+`<div class="bbzphw" id="bbzdphw"></div><input type="file" id="bbzdocf" accept="image/*" hidden>
  <label class="f" for="bbzdn">Nome</label><input id="bbzdn" value="${esc(d.n||'')}" maxlength="80" placeholder="Ex.: Dra. Ana Costa" autocomplete="off">
  <label class="f" for="bbzde">Especialidade</label><input id="bbzde" list="bbzdel" value="${esc(d.esp||'')}" maxlength="60" placeholder="Ex.: Pediatria"><datalist id="bbzdel">${BBESP.map(x=>`<option value="${x}">`).join('')}</datalist>
  <div class="row2"><div><label class="f" for="bbzdt">Telefone</label><input id="bbzdt" type="tel" inputmode="tel" value="${esc(d.tel||'')}" maxlength="25" placeholder="912 345 678"></div><div><label class="f" for="bbzdt2">Outro telefone</label><input id="bbzdt2" type="tel" inputmode="tel" value="${esc(d.tel2||'')}" maxlength="25" placeholder="Opcional"></div></div>
  <label class="f" for="bbzdl">Onde dá consulta</label><input id="bbzdl" value="${esc(d.loc||'')}" maxlength="80" placeholder="Ex.: USF de Ovar, Hospital…">
  <label class="f" for="bbzdno">Notas</label><textarea id="bbzdno" rows="2" maxlength="600" placeholder="Horários, email, como marcar…">${esc(d.nt||'')}</textarea>
  <p class="err" id="bbzderr" role="alert"></p>
  <div class="actions">${d.id?`<button class="btn r" data-act="bbzdocdel" data-id="${esc(d.id)}">Apagar</button>`:''}<button class="btn y" id="bbzdsv" data-act="bbzdocsave">Guardar</button></div>`);bbDocPhDraw()}
async function bbDocSave(){const n=$('#bbzdn').value.trim(),err=$('#bbzderr'),tel=$('#bbzdt').value.trim(),tel2=$('#bbzdt2').value.trim();if(!n)return err.textContent='Escreve o nome.';
  for(const t of [tel,tel2])if(t&&(t.replace(/\D/g,'').length<3||/[^\d\s+().-]/.test(t)))return err.textContent='Telefone só com números (ex.: 912 345 678).';
  const id=BBDP.id||rid(),old=BBDP.ph;let ph=BBDP.del?null:old;
  if(BBDP.file){const hh=(meM()||{}).household_id,btn=$('#bbzdsv');if(!sb||!session||!navigator.onLine||!hh)return err.textContent='Para guardar a foto é preciso estar com internet.';
    btn.disabled=true;btn.textContent='A enviar a foto…';
    try{const p=`${hh}/med-${id}-${rid()}.jpg`;const{error}=await sb.storage.from('bebe').upload(p,BBDP.file.b,{contentType:'image/jpeg',upsert:false});if(error)throw error;S.bbU[p]={u:BBDP.file.u,exp:Date.now()+3500000};ph=p}
    catch(e){btn.disabled=false;btn.textContent='Guardar';return err.textContent='Não consegui enviar a foto ('+(e.message||e)+').'}}
  if(old&&old!==ph&&sb&&session)sb.storage.from('bebe').remove([old]).then(()=>{},()=>{});
  const d={id,n,esp:$('#bbzde').value.trim(),tel,tel2,loc:$('#bbzdl').value.trim(),nt:$('#bbzdno').value.trim(),ph};
  const cur=bbDocs(),i=cur.findIndex(x=>x.id===id),nd=[...cur];if(i<0)nd.push(d);else nd[i]=d;const lk=BBDP.lk;bbPSet({docs:nd});closeSheet();
  if(lk&&S.items.has(lk)){const t=bbLkStrip(S.items.get(lk).title),u=bbLkSet(lk,id);render();return toast(t+': com '+n,u)}
  render();if(i<0&&bbLkFor(id).length)return toast('Ficha criada. Há uma consulta que pode ser com '+n,()=>bbDocView(id),'Ver');toast(i<0?'Ficha criada':'Ficha guardada')}
function bbDocDel(id){const cur=bbDocs(),d=bbDocBy(id);if(!d)return;closeSheet(true);bbPSet({docs:cur.filter(x=>x.id!==id)});render();
  toast(d.n+' apagado da lista',()=>{bbPSet({docs:cur});render()})}

/* --- boletim digital: as partes do Boletim de Saúde Infantil e Juvenil (BSIJ) --- */
const bbGrams=v=>v?Number(v).toLocaleString('pt-PT')+' g':'';
const BOLS=[
 {k:'id',t:'Identificação',ic:'cartao',tn:'ta',
  f:[['nat','Naturalidade','t','Ex.: Ovar'],['usf','Inscrita na USF / UCSP','t','Ex.: USF …'],['mf','Médico(a) de família','t'],['ef','Enfermeiro(a) de família','t'],['proc','N.º de processo familiar','t'],['vig','Vigilância de saúde','o',['USF / UCSP','Particular','Os dois']]],
  show:b=>[['Naturalidade',b.nat],['Inscrita em',b.usf],['Médico(a) de família',b.mf],['Enfermeiro(a) de família',b.ef],['N.º de processo familiar',b.proc],['Vigilância',b.vig]]},
 {k:'al',t:'Hospitalizações e alergias',ic:'aviso',tn:'co',
  f:[['gs','Grupo sanguíneo','o',['A+','A−','B+','B−','AB+','AB−','O+','O−']],['alg','Alergias e reações (medicamentos, vacinas, outros)','a'],['hosp','Hospitalizações (dia, hospital, motivo)','a']],
  show:b=>[['Grupo sanguíneo',b.gs],['Alergias e reações',b.alg,1],['Hospitalizações',b.hosp,1]]},
 {k:'gr',t:'Gravidez',ic:'coracao',tn:'re',
  f:[{row:[['igs','Duração (semanas)','n'],['igd','e dias','n']]},['cpn','Consultas pré-natais (quantas)','n'],['risco','Risco da gravidez','o',['Baixo','Com fator de risco']],['gobs','Observações','a']],
  show:b=>[['Duração',b.igs?b.igs+' semanas'+(b.igd?' e '+b.igd+(b.igd==1?' dia':' dias'):''):''],['Consultas pré-natais',b.cpn],['Risco',b.risco],['Observações',b.gobs,1]]},
 {k:'pa',t:'Parto e nascimento',ic:'estrela',tn:'bb',
  f:[['lp','Local do parto','t','Ex.: Hospital …'],['tp','Tipo de parto','o',['Eutócico','Cesariana','Fórceps','Ventosa','Outro']],['epi','Epidural','o',['Sim','Não']],{row:[['pn','Peso (g)','n'],['cn','Compr. (cm)','n'],['pcn','P. cefálico (cm)','n']]},{row:[['ap1','Apgar 1.º min','n'],['ap5','5.º min','n'],['ap10','10.º min','n']]},['rea','Reanimação','o',['Não','Sim']],['pobs','Observações','a']],
  show:b=>[['Local do parto',b.lp,1],['Tipo de parto',b.tp],['Epidural',b.epi],['Peso ao nascer',bbGrams(b.pn)],['Comprimento',b.cn?bbNum(b.cn)+' cm':''],['Perímetro cefálico',b.pcn?bbNum(b.pcn)+' cm':''],['Apgar (1.º · 5.º · 10.º min)',[b.ap1,b.ap5,b.ap10].some(v=>v!=null)?[b.ap1,b.ap5,b.ap10].map(v=>v==null?'–':v).join(' · '):''],['Reanimação',b.rea],['Observações',b.pobs,1]]},
 {k:'ne',t:'Período neonatal',ic:'mama',tn:'bb',
  f:[['ppc','Pele com pele e mama na 1.ª hora','o',['Sim','Não']],['alm','Aleitamento materno até à alta','o',['Exclusivo','Misto','Não']],{row:[['vhbd','Vacina hepatite B · dia','d'],['vhbl','Lote','t']]},['bcg','BCG','o',['Não elegível','Elegível','Feita']],['pezd','Teste do pezinho · dia da colheita','d'],['card','Rastreio de cardiopatias congénitas','o',['Feito','Não feito']],['nobs','Observações','a']],
  show:b=>[['Pele com pele na 1.ª hora',b.ppc],['Aleitamento até à alta',b.alm],['Vacina hepatite B',[bbYmdTxt(b.vhbd),b.vhbl?'lote '+b.vhbl:''].filter(Boolean).join(' · ')],['BCG',b.bcg],['Teste do pezinho',bbYmdTxt(b.pezd)],['Cardiopatias congénitas',b.card],['Observações',b.nobs,1]]},
 {k:'ra',t:'Rastreios',ic:'ouvido',tn:'sl',
  f:[['ranud','Rastreio auditivo (RANU) · dia','d'],['ranu','Resultado','o',['Passou','Repetir','Encaminhada']],['olho','Reflexo vermelho (olhos)','o',['Normal','Alterado']],['robs','Repetições e encaminhamentos','a']],
  show:b=>[['Rastreio auditivo',[b.ranu,bbYmdTxt(b.ranud)].filter(Boolean).join(' · ')],['Reflexo vermelho',b.olho],['Repetições e encaminhamentos',b.robs,1]]},
 {k:'in',t:'Internamento e alta',ic:'cama',tn:'sh',
  f:[['neo','Internamento em neonatologia','o',['Não','Sim']],['neoh','Hospital','t'],{row:[['altad','Dia da alta','d'],['altap','Peso à alta (g)','n']]},['carta','Carta de alta','o',['Entregue aos pais','Correio','Email','PDS']],['iobs','Resumo e notas','a']],
  show:b=>[['Neonatologia',[b.neo,b.neoh].filter(Boolean).join(' · ')],['Alta',bbYmdTxt(b.altad)],['Peso à alta',bbGrams(b.altap)],['Carta de alta',b.carta],['Resumo',b.iobs,1]]},
 {k:'nt',t:'Observações e notas',ic:'nota',tn:'ev',f:[['obs','Notas','a']],show:b=>[['',b.obs,1]]}];
const BBRNG={pn:[300,7000,'g'],altap:[300,7000,'g'],cn:[25,65,'cm'],pcn:[20,45,'cm'],ap1:[0,10],ap5:[0,10],ap10:[0,10],igs:[20,44],igd:[0,6],cpn:[0,40]};
function bbBolVals(){const b={...(bbPx().bol||{})},c=(k,f)=>{const x=bbChk(f);if(!b[k]&&x)b[k]=ymd(ms(x.at))};c('pezd','c0');c('vhbd','v0');c('ranud','ranu');return b}
const bbBolFlat=s=>s.f.flatMap(f=>f.row||[f]);
function bbBolField([k,l,ty,arg],v){const id='bbzb_'+k;
  if(ty==='o')return `<div class="bbzfo"><label class="f">${esc(l)}</label><div class="chips bbzopt" data-k="${k}">${arg.map(o=>`<button class="chip" data-act="bbzopt" data-v="${esc(o)}" aria-pressed="${v===o}">${esc(o)}</button>`).join('')}</div></div>`;
  if(ty==='a')return `<div><label class="f" for="${id}">${esc(l)}</label><textarea id="${id}" rows="2" maxlength="1500">${esc(v||'')}</textarea></div>`;
  if(ty==='d')return `<div><label class="f" for="${id}">${esc(l)}</label><input id="${id}" type="date" value="${esc(v||'')}"></div>`;
  if(ty==='n')return `<div><label class="f" for="${id}">${esc(l)}</label><input id="${id}" inputmode="decimal" value="${esc(bbNum(v))}"></div>`;
  return `<div><label class="f" for="${id}">${esc(l)}</label><input id="${id}" value="${esc(v||'')}" maxlength="120"${arg?` placeholder="${esc(arg)}"`:''}></div>`}
function bbBolSheet(k){const s=BOLS.find(x=>x.k===k);if(!s)return;const b=bbBolVals();
  sheet(shHead(esc(s.t))+s.f.map(f=>f.row?`<div class="bbzrow" style="--n:${f.row.length}">${f.row.map(g=>bbBolField(g,b[g[0]])).join('')}</div>`:bbBolField(f,b[f[0]])).join('')
   +(k==='pa'?'<p class="note" style="margin-top:10px">O peso, o comprimento e o perímetro cefálico entram nas curvas de crescimento.</p>':k==='id'?'<p class="note" style="margin-top:10px">O n.º de utente e os outros números ficam em Papéis › Documentos e números.</p>':'')
   +`<p class="err" id="bbzberr" role="alert"></p><div class="actions"><button class="btn y" data-act="bbzbols" data-k="${k}">Guardar</button></div>`)}
function bbGrowAuto(src,t,v){const g=bbGrows().find(y=>y.extra.src===src);
  if(t==null||!(v.w||v.l||v.hc)){if(g)bbDropItem(g.id);return}
  if(!g&&bbGrows().some(y=>!y.extra.src&&!y.extra.of&&dayStart(ms(y.at))===dayStart(t)))return; // já há uma medição desse dia feita à mão
  const n=g?snap(g):{id:rid(),kind:'baby',title:src==='nasc'?'Medição ao nascer':'Medição à alta',alerts:[]};
  n.at=toIso(dayStart(t)+12*3600000);n.extra={...(g?g.extra:{}),t:'grow',w:v.w||null,l:v.l||null,hc:v.hc||null,src};put(n,true)}
function bbBolSave(k){const s=BOLS.find(x=>x.k===k),b={...(bbPx().bol||{})},err=$('#bbzberr');
  for(const [key,l,ty] of bbBolFlat(s)){let v;
    if(ty==='o'){const c=$(`.bbzopt[data-k="${key}"] [aria-pressed=true]`);v=c?c.dataset.v:''}else v=(($('#bbzb_'+key)||{}).value||'').trim();
    if(ty==='n'&&v!==''){const n=parseFloat(v.replace(',','.')),r=BBRNG[key];if(!(n>=0)||(r&&(n<r[0]||n>r[1])))return err.textContent=l+': '+(r?'entre '+r[0]+' e '+r[1]+(r[2]?' '+r[2]:''):'escreve um número')+'.';v=n}
    if(v===''||v==null)delete b[key];else b[key]=v}
  bbPSet({bol:b});
  if(k==='pa'&&bbBirth()!=null)bbGrowAuto('nasc',bbBirth(),{w:b.pn?b.pn/1000:null,l:b.cn,hc:b.pcn});
  if(k==='in')bbGrowAuto('alta',b.altad?fromYmd(b.altad,'12:00'):null,{w:b.altap?b.altap/1000:null});
  if(k==='ne'){if(b.pezd)bbChkSet('c0','Teste do pezinho',b.pezd,null);if(b.vhbd)bbChkSet('v0','Vacina do nascimento',b.vhbd,b.vhbl?'Lote '+b.vhbl:null)}
  if(k==='ra'&&b.ranud)bbChkSet('ranu','Rastreio auditivo (RANU)',b.ranud,b.ranu||null);
  closeSheet();render();toast('Boletim atualizado')}
function vBbBoletim(){const p=BB(),e=bbPx(),b=bbBolVals(),ids=e.ids||{},born=bbBorn();
  const kv=r=>r[1]!=null&&r[1]!==''?`<div class="${r[2]?'w':''}">${r[0]?`<dt>${esc(r[0])}</dt>`:''}<dd>${esc(r[1])}</dd></div>`:'';
  let h=`<div class="card bbzbh">${bbTl('baby','bb',22)}<div><b>${esc(p.title)}</b><small>${born?'Nasceu a '+esc(bbDay(ms(p.at)))+(e.bt?' às '+esc(e.bt):''):'Data prevista: '+esc(bbDay(ms(p.at)))}${e.sex?' · '+(e.sex==='f'?'menina':'menino'):''}</small>${ids.ut?`<small>N.º de utente ${esc(ids.ut)}</small>`:''}</div></div>`;
  for(const s of BOLS){const rows=s.show(b).map(kv).join('');
    h+=`<div class="card bbzbs"><div class="bbzbt">${bbTl(s.ic,s.tn)}<b>${s.t}</b><button class="sb2" data-act="bbzbol" data-k="${s.k}" aria-label="Editar ${esc(s.t)}">${bbI('edit')}</button></div>${rows?`<dl class="bbzkv">${rows}</dl>`:`<button class="bbzempty" data-act="bbzbol" data-k="${s.k}">Por preencher · toca para juntar</button>`}</div>`}
  const gs=bbGrows(),lg=gs[0],vs=bbVacs(),vd=vs.filter(x=>bbChk(x.k)).length,ap=bbAppts(),nx=bbApptNext()[0];
  const R=(k,ic,tn,l,sub)=>`<button class="arow" data-act="bbtab" data-k="${k}">${bbTl(ic,tn)}<span class="atx"><b>${l}</b><small class="bbzsm">${esc(sub)}</small></span><span class="av2">${bbI('chevr')}</span></button>`;
  h+=`<div class="agl">No resto da app</div><div class="acd">${R('saude','cresc','sh','Crescimento',lg?Object.entries(GROW).filter(([k])=>lg.extra[k]>0).map(([k,g])=>g.f(+lg.extra[k])+' '+g.u).join(' · ')+' · '+bbDay(ms(lg.at)):'Sem medições')}${R('saude','vacina','sh','Vacinas do PNV',vd+' de '+vs.length+' feitas')}${R('consultas','cal','bb','Consultas',nx?'Próxima: '+nx.title+' · '+bbApWhen(nx):ap.filter(x=>x.extra.done).length+' registadas')}${R('medicos','esteto','ev','Médicos',bbDocs().length?bbDocs().map(d=>d.n).join(', '):'Sem fichas')}${R('diario','foto','re','Fotos e marcos','No diário')}${R('docs','cartao','ta','Documentos e números','CC, utente, NISS, NIF')}</div>`;
  h+=`<p class="note" style="margin:10px 6px 0">Segue as partes do Boletim de Saúde Infantil e Juvenil em papel. O oficial é o e-Boletim, na Área do Cidadão do SNS; este serve para terem tudo à mão.</p>`;
  return h+'<div class="bbpad"></div>'}
const bbBorn=()=>{const p=BB();return !!(p&&p.extra&&p.extra.born)};

/* --- papéis à mão (itens t:'paper') --- */
const bbMyPapers=()=>all('baby').filter(x=>bbt(x)==='paper').sort((a,b)=>(!!a.extra.done-!!b.extra.done)||((a.at?ms(a.at):9e15)-(b.at?ms(b.at):9e15)));
function bbPaperSt(x){const e=x.extra,due=x.at?ms(x.at):null,dd=due!=null?Math.round((dayStart(due)-dayStart(Date.now()))/DAY):null;
  if(e.done)return {cls:'ok',txt:'Feito a '+bbDay(ms(e.done)),due,dd};if(due==null)return {cls:'',txt:'Sem prazo',due,dd};
  return {due,dd,cls:dd<0?'late':dd<=14?'soon':'',txt:dd<0?'O prazo era '+bbDay(due):dd===0?'Prazo hoje':dd<=14?'Prazo '+(dd===1?'amanhã':'daqui a '+dd+' dias')+' · '+bbDay(due):'Prazo: '+bbDay(due)}}
function bbPaperRow(x){const e=x.extra,st=bbPaperSt(x);
  return `<div class="bbcr ${st.cls}"><button class="ck${e.done?' on':''}" data-act="bbzpck" data-id="${esc(x.id)}" aria-label="${e.done?'Desmarcar':'Marcar como feito'}">${IC.chk}</button><button class="bd" data-act="bbzpe" data-id="${esc(x.id)}"><b>${esc(x.title)}</b>${x.notes?`<small>${esc(x.notes)}</small>`:''}<small class="st">${esc(st.txt)}</small></button>${e.url?`<a class="sb2" href="${esc(e.url)}" target="_blank" rel="noopener" aria-label="Abrir o link" title="Abrir o link">${bbI('link')}</a>`:''}</div>`}
function bbPaperSheet(id){const x=id&&S.items.get(id),e=(x&&x.extra)||{};
  sheet(shHead(x?'Editar papel':'Novo papel')+`<label class="f" for="bbzpt">O que é preciso tratar</label><input id="bbzpt" value="${esc(x?x.title:'')}" maxlength="120" placeholder="Ex.: Pedir o passaporte, inscrever na creche">
  <label class="f" for="bbzpd">Prazo (opcional)</label><input id="bbzpd" type="date" value="${x&&x.at?ymd(ms(x.at)):''}">
  <label class="f" for="bbzpu">Link (opcional)</label><input id="bbzpu" type="url" inputmode="url" value="${esc(e.url||'')}" placeholder="https://">
  <label class="f" for="bbzpno">Notas</label><textarea id="bbzpno" rows="3" maxlength="1500" placeholder="Documentos a levar, onde, a quem ligar…">${esc(x?x.notes:'')}</textarea>
  ${x?`<label class="bbzck"><input type="checkbox" id="bbzpdn"${e.done?' checked':''}> Já está tratado</label>`:''}
  <p class="note" style="margin-top:10px">Com prazo, os dois recebem um aviso na véspera.</p><p class="err" id="bbzperr" role="alert"></p>
  <div class="actions">${x?`<button class="btn r" data-act="bbzpdel" data-id="${esc(id)}">Apagar</button>`:''}<button class="btn y" data-act="bbzpsave" data-id="${esc(id||'')}">Guardar</button></div>`)}
function bbPaperSave(id){const x=id&&S.items.get(id),t=$('#bbzpt').value.trim(),d=$('#bbzpd').value,err=$('#bbzperr');if(!t)return err.textContent='Escreve o que é preciso tratar.';
  let u=$('#bbzpu').value.trim();if(u&&!/^https?:\/\//i.test(u))u='https://'+u;if(u&&!/^https?:\/\/[^\s/]+\.[^\s]+/i.test(u))return err.textContent='O link não parece válido.';
  const dn=$('#bbzpdn')?$('#bbzpdn').checked:false,n=x?snap(x):{id:rid(),kind:'baby',alerts:[]};
  n.title=t;n.notes=$('#bbzpno').value.trim();n.at=d?toIso(fromYmd(d,'12:00')):null;n.all_day=true;
  n.extra={...(x?x.extra:{}),t:'paper',url:u||null,done:dn?(x&&x.extra.done)||toIso(Date.now()):null};n.alerts=d&&!dn&&fromYmd(d,'23:59')>Date.now()?[1440]:[];
  put(n,true);closeSheet();render();toast('Guardado')}
function bbPaperToggle(id){const x=S.items.get(id);if(!x)return;const old=snap(x),n=snap(x),on=!n.extra.done;
  n.extra={...n.extra,done:on?toIso(Date.now()):null};n.alerts=on||!n.at||fromYmd(ymd(ms(n.at)),'23:59')<Date.now()?[]:[1440];put(n,true);render();
  toast(on?'Feito':'Desmarcado',()=>{put(old,true);render()})}

/* --- documentos e números (perfil: extra.ids; ficheiros: itens t:'file') --- */
const BBIDS=[['nic','N.º de identificação civil (Cartão de Cidadão)'],['ccv','Validade do Cartão de Cidadão','d'],['ut','N.º de utente do SNS'],['niss','NISS · Segurança Social'],['nif','NIF · Finanças'],['benef','Subsistema de saúde (ADSE, SAMS…) e n.º'],['seg','Seguro de saúde · seguradora'],['apol','Seguro de saúde · n.º da apólice'],['cesd','Cartão Europeu de Seguro de Doença · n.º'],['cesdv','Validade do cartão europeu','d'],['pass','Passaporte · n.º'],['passv','Validade do passaporte','d']];
const BBFC=['Identificação','Saúde','Exames','Receitas','Seguro','Creche','Outro'];
const bbFiles=()=>all('baby').filter(x=>bbt(x)==='file').sort((a,b)=>ms(b.at||b.created_at||0)-ms(a.at||a.created_at||0));
function vBbDocs(){const ids=bbPx().ids||{},F=bbFiles(),filled=BBIDS.filter(([k])=>ids[k]),t0=dayStart(Date.now());
  bbUrls(F.map(x=>(x.extra.ph||[]).find(p=>!bbIsPdf(p))).filter(Boolean));
  let h=`<h2 style="justify-content:space-between"><span>Números</span><button class="link" data-act="bbzids" style="padding:0 6px;min-height:0">${filled.length?'Editar':'+ Juntar'}</button></h2>`;
  h+=filled.length?`<div class="list">${filled.map(([k,l,ty])=>{const v=ids[k];let exp='';
    if(ty==='d'){const dd=Math.round((dayStart(fromYmd(v,'12:00'))-t0)/DAY);exp=dd<0?'<small class="bbzbad">Caducou</small>':dd<=60?`<small class="bbzbad">Caduca daqui a ${dd} dias</small>`:''}
    return `<div class="bbznum"><span><small>${esc(l)}</small><b>${esc(ty==='d'?bbYmdTxt(v):v)}</b>${exp}</span>${ty==='d'?'':`<button class="sb2" data-act="bbzcopy" data-v="${esc(v)}" aria-label="Copiar">${bbI('copy')}</button>`}</div>`}).join('')}</div>`
   :`<button class="bbzempty" data-act="bbzids">Cartão de Cidadão, n.º de utente, NISS, NIF, seguro…</button>`;
  h+=`<p class="note" style="margin:8px 6px 0">O NIF, o NISS e o n.º de utente são atribuídos no primeiro pedido do Cartão de Cidadão. Fica na vossa conta, só para os dois. Não guardem aqui PIN, PUK nem palavras-passe.</p>`;
  h+=`<h2 style="justify-content:space-between"><span>Ficheiros${F.length?` <span class="n">${F.length}</span>`:''}</span><button class="link" data-act="bbzfile" style="padding:0 6px;min-height:0">+ Juntar</button></h2>`;
  h+=F.length?`<div class="bbzfg">${F.map(x=>{const ph=x.extra.ph||[],im=ph.find(p=>!bbIsPdf(p));return `<button class="bbzft" data-act="bbzfile" data-id="${esc(x.id)}"><span class="im">${im?bbImg(im):bbG('pdf',30)}</span><b>${esc(x.title)}</b><small>${esc(x.extra.cat||'Outro')}${ph.length>1?' · '+ph.length:''}</small></button>`}).join('')}</div>`
   :`<button class="bbzempty" data-act="bbzfile">Fotos ou PDF: cartão, boletim das vacinas, relatórios, receitas…</button>`;
  return h+'<div class="bbpad"></div>'}
function bbIdsSheet(){const ids=bbPx().ids||{};
  sheet(shHead('Documentos e números')+BBIDS.map(([k,l,ty])=>`<label class="f" for="bbzi_${k}">${esc(l)}</label><input id="bbzi_${k}"${ty==='d'?' type="date"':' autocomplete="off" autocapitalize="characters"'} value="${esc(ids[k]||'')}" maxlength="60">`).join('')
   +`<p class="note" style="margin-top:10px">Não guardem aqui PIN, PUK nem palavras-passe.</p><div class="actions"><button class="btn y" data-act="bbzidss">Guardar</button></div>`)}
function bbIdsSave(){const ids={};for(const [k] of BBIDS){const v=$('#bbzi_'+k).value.trim();if(v)ids[k]=v}bbPSet({ids});closeSheet();render();toast('Guardado')}
function bbFileSheet(id){const x=id&&S.items.get(id),e=(x&&x.extra)||{};BBAF={keep:[...(e.ph||[])],files:[],rm:[]};bbUrls(BBAF.keep.filter(p=>!bbIsPdf(p)));
  sheet(shHead(x?'Ficheiro':'Juntar ficheiro')+`<label class="f" for="bbzft">Nome</label><input id="bbzft" value="${esc(x?x.title:'')}" maxlength="100" placeholder="Ex.: Cartão de Cidadão (frente e verso)">
  <label class="f">Tipo</label><div class="chips" id="bbzfc">${BBFC.map(c=>`<button class="chip" data-act="bbzfcat" aria-pressed="${(e.cat||'Identificação')===c}">${c}</button>`).join('')}</div>
  <label class="f">Fotos ou PDF</label><div class="bbphs" id="bbzaf" data-bbph="1"></div><input type="file" id="bbzaff" accept="image/*,application/pdf" multiple hidden>
  <label class="f" for="bbzfn">Notas</label><textarea id="bbzfn" rows="2" maxlength="600">${esc(x?x.notes:'')}</textarea>
  <p class="err" id="bbzaerr" role="alert"></p><div class="actions">${x?`<button class="btn r" data-act="bbzfdel" data-id="${esc(id)}">Apagar</button>`:''}<button class="btn y" id="bbzfsv" data-act="bbzfsave" data-id="${esc(id||'')}">Guardar</button></div>`);bbAfDraw()}
async function bbFileSave(id){const x=id&&S.items.get(id),t=$('#bbzft').value.trim(),err=$('#bbzaerr');if(!t)return err.textContent='Dá um nome.';
  if(!BBAF.keep.length&&!BBAF.files.length)return err.textContent='Junta pelo menos uma foto ou um PDF.';
  const nid=x?x.id:rid(),ph=await bbAfUpload(nid,$('#bbzfsv'),err);if(ph===null)return;
  const n=x?snap(x):{id:nid,kind:'baby',alerts:[],at:toIso(Date.now())};n.title=t;n.notes=$('#bbzfn').value.trim();
  n.extra={...(x?x.extra:{}),t:'file',cat:($('#bbzfc [aria-pressed=true]')||{textContent:'Outro'}).textContent,ph};put(n,true);bbAfRm();closeSheet();render();toast('Guardado')}

/* --- cliques --- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!b.dataset.act.startsWith('bbz'))return;const a=b.dataset.act,d=b.dataset;
  const pr=()=>b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  switch(a){
    case 'bbzdoc':return bbDocSheet(d.id);
    case 'bbzdocv':return bbDocView(d.id);
    case 'bbzdocph':return $('#bbzdocf').click();
    case 'bbzdocphx':if(BBDP){BBDP.file=null;BBDP.del=true;bbDocPhDraw()}return;
    case 'bbzdocsave':return bbDocSave();
    case 'bbzdocdel':return bbDocDel(d.id);
    case 'bbzapn':{const dc=bbDocBy(d.doc);return bbApSheet(null,{doc:d.doc||null,loc:dc&&dc.loc||''})}
    case 'bbzape':return bbApSheet(d.id);
    case 'bbzaty':return pr();
    case 'bbzast':{pr();const on=d.k==='1';$('#bbzadone').hidden=!on;$('#bbzanot').hidden=on;return}
    case 'bbzapsave':return bbApSave(d.id);
    case 'bbzapdel':return bbApDel(d.id);
    case 'bbzafadd':return $('#bbzaff').click();
    case 'bbzafx':if(BBAF){if(d.i!=null){const [p]=BBAF.keep.splice(+d.i,1);if(p)BBAF.rm.push(p)}else{const [f]=BBAF.files.splice(+d.n,1);if(f&&f.u)URL.revokeObjectURL(f.u)}bbAfDraw()}return;
    case 'bbzopen':return bbOpenFile(d.p);
    case 'bbzbol':return bbBolSheet(d.k);
    case 'bbzopt':{const on=b.getAttribute('aria-pressed')==='true';b.parentElement.querySelectorAll('[aria-pressed]').forEach(x=>x.setAttribute('aria-pressed','false'));if(!on)b.setAttribute('aria-pressed','true');return}
    case 'bbzbols':return bbBolSave(d.k);
    case 'bbzids':return bbIdsSheet();
    case 'bbzidss':return bbIdsSave();
    case 'bbzcopy':if(navigator.clipboard)navigator.clipboard.writeText(d.v).then(()=>toast('Copiado'),()=>toast('Não consegui copiar'));return;
    case 'bbzfile':return bbFileSheet(d.id);
    case 'bbzfcat':return pr();
    case 'bbzfsave':return bbFileSave(d.id);
    case 'bbzfdel':closeSheet(true);return bbDelUndo([d.id],'Ficheiro apagado');
    case 'bbzpn':return bbPaperSheet();
    case 'bbzpe':return bbPaperSheet(d.id);
    case 'bbzpsave':return bbPaperSave(d.id);
    case 'bbzpdel':closeSheet(true);return bbDelUndo([d.id],'Papel apagado');
    case 'bbzpck':return bbPaperToggle(d.id);
  }});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-act^="bbz"]')){e.preventDefault();e.target.click()}});
