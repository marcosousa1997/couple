/* ===== Associar consultas e médicos (5.24.0) =====
   Nos dois sentidos: da consulta para o médico (bbLkDocs) e da ficha do médico para a consulta (bbLkCons).
   Uma consulta pode estar na Saúde (kind 'baby', extra.t='appt', extra.doc) ou só na agenda da casa (kind 'event').
   Associar um evento da agenda cria a consulta na Saúde, presa a esse evento (extra.ev); extra.evn=1 = o evento fica com o título que tinha. */
const BBLK_RX=/ (consulta|pediat|medic[oa]s? |dra? |enf |enferm|vacina|exame|ecograf|analises|rastrei|pesagem|pezinho|osteopat|fisioter|usf |ucsp |hospital|clinica|policlin)/;
const BBLK_NO=/^(dra?|enf|das?|dos?|para|com|medic[oa]s?|medicina|consultas?|hospital|clinica|policlinica|centro|saude|usf|ucsp|especialista|geral)$/;
const bbLkTk=s=>norm(s).trim().split(' ').filter(w=>w.length>2&&!BBLK_NO.test(w));
const bbLkEq=(a,b)=>a===b||(a.length>5&&b.length>5&&a.slice(0,6)===b.slice(0,6));
const bbLkStrip=t=>{const s=' · '+BB().title;return String(t||'').endsWith(s)?t.slice(0,-s.length):String(t||'')};
// quanto é que a consulta x parece ser com o médico d: nome, especialidade e local
function bbLkScore(x,d){const t=bbLkTk([x.title,x.notes,x.location].join(' ')),l=bbLkTk([x.location,x.title].join(' ')),n=(a,b)=>new Set(a.filter(w=>b.some(y=>bbLkEq(w,y)))).size;
  return 4*Math.min(2,n(bbLkTk(d.n),t))+3*Math.min(2,n(bbLkTk(d.esp),t))+2*Math.min(2,n(bbLkTk(d.loc),l))}
function bbLkSug(x){const L=bbDocs().map(d=>[d.id,bbLkScore(x,d)]),m=Math.max(0,...L.map(z=>z[1]));return m<3?[]:L.filter(z=>z[1]>=m-1).map(z=>z[0])}
const bbLkApOf=id=>bbAppts().find(a=>a.extra.ev===id)||null;
// eventos da agenda que parecem consultas dela: sem o nome de um de vocês no título
const bbLkMine=x=>S.members.some(m=>{const w=norm(String(m.name||'').split(' ')[0]);return w.trim().length>1&&norm(x.title).includes(w)});
const bbLkHealth=x=>BBLK_RX.test(norm(x.title+' '+(x.location||'')))||bbDocs().some(d=>bbLkScore(x,d)>=4);
function bbLkEvs(){const A=bbAppts(),on=new Set(A.map(a=>a.extra.ev).filter(Boolean)),at=new Set(A.map(a=>ms(a.at))),t0=dayStart(Date.now()),b=bbBirth(),from=Math.max(t0-30*DAY,b==null?t0:b);
  return all('event').filter(x=>x.at&&!x.rep&&!x.private&&!x.done_at&&!on.has(x.id)&&!at.has(ms(x.at))&&ms(x.at)>=from).sort((x,y)=>ms(x.at)-ms(y.at))}
// as que aparecem na Saúde sem estarem lá: só de hoje para a frente
const bbLkAg=()=>{const t0=dayStart(Date.now());return bbDocs().length?bbLkEvs().filter(x=>ms(x.at)>=t0&&bbLkHealth(x)&&!bbLkMine(x)):[]};
const bbLkTy=t=>{const n=norm(t);return / vacina/.test(n)?'vac':/ (exame|ecograf|analises|rastrei|teste )/.test(n)?'exame':'cons'};
// a linha do médico nas notas do evento da agenda
const bbLkLine=d=>d?d.n+(d.tel?' · '+d.tel:''):'';
function bbLkNotes(nt,od,nd){let L=String(nt||'').split('\n');if(od&&L[0].startsWith(od.n))L.shift();const r=L.join('\n').trim();return [nd&&!norm(r).includes(norm(nd.n))?bbLkLine(nd):'',r].filter(Boolean).join('\n')}
function bbLkNew(ev,doc){const ti=bbLkStrip(ev.title);return {id:rid(),kind:'baby',alerts:[],title:ti,at:ev.at,all_day:!!ev.all_day,location:ev.location||'',notes:ev.notes||'',
  extra:{t:'appt',ty:bbLkTy(ti),doc:doc||null,k:null,done:null,ph:[],ev:ev.id,...(ti===ev.title?{evn:1}:{})}}}
// associa (ou tira, com doc=null); devolve a função de desfazer
function bbLkSet(id,doc){const x=S.items.get(id);if(!x)return null;const nd=bbDocBy(doc),old=[],add=[],keep=i=>{const o=S.items.get(i);if(o)old.push(snap(o))};
  if(x.kind==='event'){const n=bbLkNew(x,doc);keep(id);const e=snap(x);e.notes=bbLkNotes(e.notes,null,nd);add.push(n.id);put(e,true);put(n,true)}
  else{const od=bbDocBy(x.extra.doc),n=snap(x);keep(id);n.extra={...n.extra,doc:doc||null};if(!n.location&&nd&&nd.loc)n.location=nd.loc;put(n,true);
    const ev=x.extra.ev&&S.items.get(x.extra.ev);if(ev&&!x.extra.done){keep(ev.id);const e=snap(ev);e.notes=bbLkNotes(e.notes,od,nd);if(!e.location&&nd&&nd.loc)e.location=nd.loc;put(e,true)}}
  return ()=>{add.forEach(bbDropItem);old.forEach(o=>put(o,true));render()}}

/* --- da consulta para o médico --- */
const bbLkWhen=x=>{const t=ms(x.at);return relDay(t)+(x.all_day?'':' às '+hm(t))};
function bbLkDocs(id){const x=S.items.get(id);if(!x)return;const cur=x.kind==='baby'?x.extra.doc:null,sg=bbLkSug(x).filter(d=>d!==cur),D=bbDocs();bbUrls(D.map(d=>d.ph).filter(Boolean));
  const R=d=>`<button class="arow" data-act="bbzlkc" data-id="${esc(id)}" data-doc="${esc(d.id)}">${bbAv(d)}<span class="atx"><b>${esc(d.n)}</b><small class="bbzsm">${esc([d.esp,d.loc].filter(Boolean).join(' · '))}</small></span>${d.id===cur?`<span class="bbcxg ok">Associado</span>`:''}</button>`;
  const A=D.filter(d=>sg.includes(d.id)),B=D.filter(d=>!sg.includes(d.id));
  sheet(shHead('Com quem é?')+`<p class="bbzlks"><b>${esc(bbLkStrip(x.title))}</b><small>${esc([bbLkWhen(x),x.location].filter(Boolean).join(' · '))}</small></p>
  ${A.length?`<div class="agl">${A.length>1?'Parece ser um destes':'Parece ser'}</div><div class="acd">${A.map(R).join('')}</div>`:''}${B.length?`${A.length?'<div class="agl">Outros</div>':''}<div class="acd">${B.map(R).join('')}</div>`:''}
  <div class="acd" style="margin-top:12px"><button class="arow" data-act="bbzlkn" data-id="${esc(id)}">${bbTl('esteto','ev')}<span class="atx"><b>Novo médico ou enfermeiro</b><small class="bbzsm">Cria a ficha e associa logo</small></span><span class="av2">${bbI('chevr')}</span></button>${cur?`<button class="arow" data-act="bbzlkc" data-id="${esc(id)}" data-doc="">${bbTl('pausa','re')}<span class="atx"><b>Tirar a associação</b><small class="bbzsm">A consulta fica marcada, sem médico</small></span></button>`:''}</div>`)}

/* --- do médico para a consulta --- */
function bbLkRow(x,doc,sub){const p=lp(ms(x.at));
  return `<button class="bbzap bbzlkr" data-act="bbzlkd" data-id="${esc(x.id)}" data-doc="${esc(doc)}"><span class="bbzdt"><b>${p.d}</b><small>${MC[p.m-1]}</small></span><span class="bd"><b>${esc(bbLkStrip(x.title))}</b><small>${esc([x.all_day?'':hm(ms(x.at)),x.location].filter(Boolean).join(' · ')||'Dia inteiro')}</small>${sub?`<small class="st">${esc(sub)}</small>`:''}</span><span class="sbtn bbcxb" aria-hidden="true">Associar</span></button>`}
// por associar: consultas sem médico (ainda não feitas, ou feitas no último mês) e eventos da agenda que parecem consultas
function bbLkOpen(){const t0=dayStart(Date.now()),A=bbAppts().filter(x=>!bbDocBy(x.extra.doc)&&(!x.extra.done||ms(x.at)>t0-30*DAY));
  return [...A,...bbLkEvs().filter(x=>bbLkHealth(x)&&!bbLkMine(x))].sort((a,c)=>{const fa=ms(a.at)>=t0,fc=ms(c.at)>=t0;return fa!==fc?(fa?-1:1):fa?ms(a.at)-ms(c.at):ms(c.at)-ms(a.at)})}
const bbLkFor=doc=>bbLkOpen().filter(x=>bbLkSug(x).includes(doc));
const bbLkSrc=x=>x.kind==='event'?'Só na agenda da casa':ms(x.at)<dayStart(Date.now())?'Já passou · sem médico':'Sem médico';
function bbLkCons(doc,more){const d=bbDocBy(doc);if(!d)return;const O=bbLkOpen(),sg=O.filter(x=>bbLkSug(x).includes(doc)),rest=O.filter(x=>!sg.includes(x)),t0=dayStart(Date.now()),seen=new Set(O.map(x=>x.id));
  const ot=bbApptNext().filter(x=>bbDocBy(x.extra.doc)&&x.extra.doc!==doc),ev=bbLkEvs().filter(x=>!seen.has(x.id)&&ms(x.at)>=t0);
  const G=(l,a,s)=>a.length?`<div class="agl">${l}</div><div class="list bbzl">${a.map(x=>bbLkRow(x,doc,s(x))).join('')}</div>`:'';
  sheet(shHead('Associar consulta')+`<div class="bbzlkh">${bbAv(d)}<span><b>${esc(d.n)}</b><small>${O.length||ot.length||ev.length?'Toca na consulta que já está marcada.':'Não há consultas por associar.'}</small></span></div>
  ${G(sg.length>1?'Parecem ser estas':'Parece ser esta',sg,bbLkSrc)}${G(sg.length?'Outras sem médico':'Sem médico',rest,bbLkSrc)}
  ${more?G('Com outro médico',ot,x=>'Com '+bbDocBy(x.extra.doc).n)+G('Outros eventos da agenda',ev,()=>''):ot.length+ev.length?`<button class="link bbcxm" data-act="bbzlkm" data-doc="${esc(doc)}">Não está aqui? Ver ${ev.length?'toda a agenda':'as que têm outro médico'}</button>`:''}
  <div class="actions"><button class="btn" data-act="bbzapn" data-doc="${esc(doc)}" style="flex:1">${bbI('plus')} Marcar uma nova</button></div>`)}

/* --- agenda da casa: campo no evento e datas sempre iguais nos dois lados --- */
function bbEvDocH(){if(!E||E.kind!=='event'||!BB())return '';const D=bbDocs(),a=E.isNew?null:bbLkApOf(E.it.id);if(!D.length)return '';
  const x={title:E.title,location:E.loc,notes:E.notes};if(!a&&!E.doc&&(E.who==='priv'||E.rf||!bbLkHealth(x)||bbLkMine(x)))return '';
  const cur=E.doc!==undefined?E.doc:a&&bbDocBy(a.extra.doc)?a.extra.doc:'',sg=bbLkSug(x),O=d=>`<option value="${esc(d.id)}"${d.id===cur?' selected':''}>${esc(d.n+(d.esp?' · '+d.esp:''))}</option>`,A=D.filter(d=>sg.includes(d.id)),B=D.filter(d=>!sg.includes(d.id));
  return `<label class="f" for="e_doc">Médico ou enfermeiro</label><select id="e_doc" data-f="doc"><option value="">${a?'Sem médico':'Não associar'}</option>${A.length&&B.length?`<optgroup label="Parece ser">${A.map(O).join('')}</optgroup><optgroup label="Outros">${B.map(O).join('')}</optgroup>`:D.map(O).join('')}</select><p class="note" style="margin:6px 2px 0">${a?'Está também na Saúde da '+esc(BB().title)+'. Se mudares aqui, muda lá.':'Ao associar, fica também na Saúde da '+esc(BB().title)+'.'}</p>`}
document.addEventListener('input',e=>{const t=e.target;if(!E||E.kind!=='event'||(t.id!=='e_title'&&t.id!=='e_loc'))return;const w=$('#bbevd');if(!w)return;
  E[t.dataset.f]=t.value;const s=$('#e_doc');if(s)E.doc=s.value||undefined;const h=bbEvDocH();if(w.innerHTML!==h)w.innerHTML=h});
// antes de guardar um evento: leva as mudanças para a consulta da Saúde (ou cria-a, se foi associado a um médico)
function bbEvSync(it){if(!BB())return;const a=bbLkApOf(it.id),sel=$('#e_doc'),doc=sel?sel.value||null:undefined,old=S.items.get(it.id);
  if(!a){if(doc&&!it.private&&!it.rep){const n=bbLkNew(it,doc);it.notes=bbLkNotes(it.notes,null,bbDocBy(doc));put(n,true)}return}
  const n=snap(a),od=bbDocBy(a.extra.doc),nd=doc===undefined?od:bbDocBy(doc),x=a.extra;n.extra={...x,doc:doc===undefined?x.doc:doc};
  if(!x.done){n.at=it.at;n.all_day=it.all_day;n.location=it.location;if(!old||old.title!==it.title){n.title=bbLkStrip(it.title);if(n.title===it.title)n.extra.evn=1;else delete n.extra.evn}
    if(old&&(old.notes||'')!==it.notes)n.notes=bbLkNotes(it.notes,od,null);if(od!==nd)it.notes=bbLkNotes(it.notes,od,nd)}
  put(n,true)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="bbzlk"]');if(!b)return;const {act,id,doc}=b.dataset;
  if(act==='bbzlka')return bbLkDocs(id);
  if(act==='bbzlkv')return bbLkCons(doc);
  if(act==='bbzlkm')return bbLkCons(doc,true);
  if(act==='bbzlkn'){const x=S.items.get(id);if(!x)return;bbDocSheet(null,{loc:x.location||''});BBDP.lk=id;return}
  const x=S.items.get(id);if(!x)return;const t=bbLkStrip(x.title),d=bbDocBy(doc),u=bbLkSet(id,doc||null);if(!u)return;
  if(act==='bbzlkc'){closeSheet();render();return toast(d?t+': com '+d.n:t+': sem médico',u)}
  if(act==='bbzlkd'){render();bbDocView(doc);toast(t+': associada',()=>{u();if($('.sheet .bbzdh'))bbDocView(doc)})}});
