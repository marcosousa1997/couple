/* ---------- Registos: números do dia e da semana · Saúde: crescimento ----------
   Referências confirmadas em fontes portuguesas (dez 2026):
   mamadas 8 a 12 em 24 h (ULS Matosinhos, ULS Santa Maria, CH Entre Douro e Vouga); fraldas molhadas 6 ou mais a partir do 5.º dia (Hospital Fernando Fonseca, CUF);
   perda de peso até 10% e peso à nascença recuperado até aos 15 dias (SNS 24, Boletim de Saúde Infantil da DGS). */
const bbQn=v=>String(Math.round(v*10)/10).replace('.',',');
// números entre dois instantes; o leite do copo conta nos ml de biberão, mas não como mamada à parte
function bbQStats(a,z){const now=Date.now(),L=BL().filter(x=>BBLOG.has(bbt(x))),inD=x=>ms(x.at)>=a&&ms(x.at)<z,fe=L.filter(x=>bbIsFeed(x)&&inD(x)),mm=fe.filter(x=>x.extra.how==='mama'),di=L.filter(x=>bbt(x)==='diaper'&&inD(x)),sl=L.filter(x=>bbt(x)==='sleep'&&(x.end_at?ms(x.end_at):now)>a&&ms(x.at)<z);
  let E=0,D=0,tot=0;for(const x of mm){const m=bbFeedMins(x);E+=m.E;D+=m.D;tot+=m.tot}
  const sd=x=>Math.max(0,Math.min(x.end_at?ms(x.end_at):now,z,now)-Math.max(ms(x.at),a));
  return {fe,mm,di,sl,E,D,tot,nfe:fe.length,bib:fe.length-mm.length,ml:L.filter(x=>bbt(x)==='feed'&&x.extra.how==='bib'&&!bbSonda(x)&&inD(x)).reduce((s,x)=>s+(+x.extra.ml||0),0),so:L.filter(x=>bbt(x)==='feed'&&x.extra.how==='bib'&&bbSonda(x)&&inD(x)).reduce((s,x)=>s+(+x.extra.ml||0),0),xi:di.filter(bbWet),co:di.filter(bbPoo),slT:sl.reduce((s,x)=>s+sd(x),0),slM:sl.reduce((m,x)=>Math.max(m,sd(x)),0),any:L.some(inD)}}
const bbQPl=(n,s,p)=>n+' '+(n===1?s:p);
// uma coluna: símbolo, número, nome e, no dia de hoje, há quanto tempo foi o último
const bbQCell=(ic,v,l,s)=>`<div class="c-${ic}">${bbG(ic,18)}<b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
const bbQCols=(t,s,c,x)=>`<div class="bbgw"><div class="bbgwh"><b>${t}</b>${s?`<small>${s}</small>`:''}</div><div class="bbgwa${c.length>4?' n5':''}">${c.join('')}</div>${x||''}</div>`;
/* --- Dia: o mesmo desenho da Semana; as horas e os intervalos ficam no Gráfico --- */
function bbQDay(d0,off){const now=Date.now(),d1=d0+DAY,q=bbQStats(d0,d1),run=q.mm.some(x=>!x.end_at),lb=s=>BL().find(x=>bbt(x)==='feed'&&x.extra.how==='bib'&&bbSonda(x)===s&&ms(x.at)>=d0&&ms(x.at)<d1);
  const ago=(x,on)=>off?'':on?'agora':x?'há '+bbDur(Math.max(0,now-ms(x.at))):'–';
  let h=bbQCols('Total do dia',off?'':'até às '+hm(now),[bbQCell('mama',q.nfe,q.nfe===1?'mamada':'mamadas',ago(q.fe[0],run)),...(q.ml?[bbQCell('bib',q.ml,'ml biberão',ago(lb(false)))]:[]),...(q.so?[bbQCell('sonda',q.so,'ml sonda',ago(lb(true)))]:[]),bbQCell('xixi',q.xi.length,'xixi',ago(q.xi[0])),bbQCell('coco',q.co.length,'cocó',ago(q.co[0])),...(q.sl.length?[bbQCell('sono',bbDur(q.slT),'sono',off?'':q.sl.some(x=>!x.end_at)?'agora':bbQPl(q.sl.length,'sono','sonos'))]:[])]);
  if(q.E+q.D)h+=`<div class="bbgw"><div class="bbgwh"><b>Minutos ao peito</b><small>${q.tot} min</small></div><div class="bbgwb" aria-hidden="true">${[['E',q.E],['D',q.D]].filter(c=>c[1]).map(([k,v])=>`<i class="s${k}" style="flex:${v}"></i>`).join('')}</div><div class="bbgwl"><span><i class="sE"></i>Esquerda · ${q.E}</span><span><i class="sD"></i>Direita · ${q.D}</span></div></div>`;
  return h}
/* --- Semana: leite no copo, um ponto por mamada (não se regista de que mama saiu, de propósito) --- */
function bbQCup(days,t0,ax){const n=days.length,a0=days[0],C=BL().filter(x=>bbt(x)==='feed'&&x.extra.how==='mama'&&+x.extra.cup>0).map(x=>({t:ms(x.at),v:+x.extra.cup})),P=C.filter(c=>c.t>=a0&&c.t<t0+DAY).map(c=>({...c,am:new Date(c.t).getHours()<12}));if(P.length<3)return '';
  const av=L=>L.length?L.reduce((s,c)=>s+c.v,0)/L.length:null,r=v=>Math.round(v),full=P.filter(c=>c.t<t0),B=full.length?full:P,prev=C.filter(c=>c.t<a0&&c.t>=a0-7*DAY);
  const W=330,H=150,G=26,T=8,b=6,mx=Math.max(50,Math.ceil(Math.max(...P.map(c=>c.v))/25)*25),st=mx>150?100:mx>75?50:25,cw=(W-G)/n,X=(i,f)=>G+cw*(i+.1+.8*f),Y=v=>T+(H-T-b)*(1-v/mx);
  let g='';for(let v=0;v<=mx;v+=st)g+=`<line x1="${G}" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${G-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${v}</text>`;
  const md=days.map((d,i)=>{const m=av(P.filter(c=>c.t>=d&&c.t<d+DAY));return m==null?null:[X(i,.5),Y(m)]}).filter(Boolean);
  const dots=P.map(c=>{const i=days.findIndex(d=>c.t>=d&&c.t<d+DAY);return i<0?'':`<circle class="${c.am?'cam':'bbcpm'}" cx="${X(i,(c.t-days[i])/DAY).toFixed(1)}" cy="${Y(c.v).toFixed(1)}" r="4"/>`}).join('');
  const am=av(B.filter(c=>c.am)),pm=av(B.filter(c=>!c.am)),A=av(B);
  return `<div class="bbgw"><div class="bbgwh"><b>Leite no copo</b><small>média ${r(A)} ml</small></div><svg class="bbgcs" viewBox="0 0 ${W} ${H}" role="img" aria-label="Leite no copo em ${P.length} mamadas: média ${r(A)} ml, mínimo ${Math.min(...P.map(c=>c.v))}, máximo ${Math.max(...P.map(c=>c.v))}">${g}${md.length>1?`<path d="M${md.map(q=>q.map(z=>z.toFixed(1)).join(' ')).join('L')}"/>`:''}${dots}</svg><div class="bbgcx">${ax}</div>
  <div class="bbgwl bbgcl">${am!=null?`<span><i class="cam"></i>Meia-noite ao meio-dia · média ${r(am)} ml</span>`:''}${pm!=null?`<span><i class="bbcpm"></i>Meio-dia à meia-noite · média ${r(pm)} ml</span>`:''}${md.length>1?'<span><i class="cmd"></i>Média de cada dia</span>':''}</div>
  <p class="note">${prev.length>=5?`Na semana anterior, a média foi de ${r(av(prev))} ml. `:''}Cada ponto é uma mamada. O copo não mede quanto ela mama nem quanto leite há.</p></div>`}
/* --- Semana --- */
function vBbSemana(){const b=bbBirth(),t0=dayStart(Date.now()),now=Date.now(),n=b!=null?Math.max(1,Math.min(7,Math.round((t0-b)/DAY)+1)):7,days=[];for(let i=n-1;i>=0;i--)days.push(dayStart(t0-i*DAY+12*3600000));
  const V=days.map(d=>bbQStats(d,d+DAY)),full=V.slice(0,-1).filter(v=>v.any),avg=g=>full.length?full.reduce((s,v)=>s+g(v),0)/full.length:null,age=b!=null?Math.round((t0-b)/DAY):null,rn=age!=null&&age>=5&&age<=28;
  const dl=d=>d===t0?'Hoje':cap(DS[new Date(d).getDay()].slice(0,3)),gc=`style="grid-template-columns:repeat(${n},minmax(0,1fr))"`,go=i=>`data-act="bbgqd" data-v="${n-1-i}"`;
  const ax=`<div class="bbgwx" ${gc}>${days.map((d,i)=>`<button ${go(i)} aria-label="Ver ${esc(bbDay(d))}"><b>${dl(d)}</b><small>${new Date(d).getDate()}</small></button>`).join('')}</div>`;
  // colunas: val devolve as partes empilhadas [classe, valor]; ref = linha de referência
  const cols=(val,o)=>{const S_=V.map(v=>val(v)),sum=p=>p.reduce((s,q)=>s+q[1],0),mx=Math.max(o.ref||0,...S_.map(sum),1),H=o.h||64;
    return `<div class="bbgwc" style="height:${H+18}px">${o.ref?`<i class="ref" style="bottom:${(o.ref/mx*H).toFixed(1)}px"></i>`:''}<div class="g" ${gc}>${S_.map((p,i)=>{const t=sum(p);return `<button ${go(i)} class="${i===n-1?'td':''}" aria-label="${esc(bbDay(days[i]))}: ${o.f(t)} ${o.u}"><span>${t?o.f(t):V[i].any&&!o.no0?'0':'–'}</span>${p.filter(q=>q[1]>0).map(q=>`<i class="${q[0]}" style="height:${Math.max(3,q[1]/mx*H).toFixed(1)}px"></i>`).join('')}</button>`}).join('')}</div></div>`};
  const it=v=>String(Math.round(v)),card=(t,s,body,note)=>`<div class="bbgw"><div class="bbgwh"><b>${t}</b>${s?`<small>${s}</small>`:''}</div>${body}${note?`<p class="note">${note}</p>`:''}</div>`;
  const A={fe:avg(v=>v.nfe),xi:avg(v=>v.xi.length),co:avg(v=>v.co.length),ml:avg(v=>v.ml),so:avg(v=>v.so),t:avg(v=>v.tot),E:avg(v=>v.E),D:avg(v=>v.D)},sd=full.filter(v=>v.slT);A.sl=sd.length?sd.reduce((s,v)=>s+v.slT,0)/sd.length:null; // o sono só conta nos dias em que foi registado
 
  const any=g=>V.some(v=>g(v)>0);
  let h=full.length?bbQCols('Média por dia',full.length===1?'1 dia completo':full.length+' dias completos',[bbQCell('mama',bbQn(A.fe),'mamadas'),...(any(v=>v.ml)?[bbQCell('bib',it(A.ml),'ml biberão')]:[]),...(any(v=>v.so)?[bbQCell('sonda',it(A.so),'ml sonda')]:[]),bbQCell('xixi',bbQn(A.xi),'xixi'),bbQCell('coco',bbQn(A.co),'cocó')]):`<p class="note" style="margin:0 6px 10px">As médias aparecem a partir de amanhã.</p>`;
  // médias por mamada, nos mesmos dias completos: o copo só conta nas mamadas em que foi registado; pausas de mais de 12 h são falta de registo
  const mm=full.flatMap(v=>v.mm),cu=mm.filter(x=>+x.extra.cup>0),fs=full.flatMap(v=>v.fe).map(x=>ms(x.at)).sort((p,q)=>p-q),iv=fs.slice(1).map((t,i)=>t-fs[i]).filter(g=>g<12*3600000),su=(L,g)=>L.reduce((s,x)=>s+g(x),0);
  if(mm.length){const T=k=>su(full,v=>v[k])/mm.length;h+=bbQCols('Média por mamada',mm.length+' ao peito',[bbQCell('mama',it(T('tot')),'min ao peito'),...(cu.length?[bbQCell('pump',it(su(cu,x=>+x.extra.cup)/cu.length),'ml no copo')]:[]),...(iv.length?[bbQCell('relogio',bbDur(su(iv,g=>g)/iv.length),'de intervalo')]:[])],T('E')+T('D')?`<div class="bbgwl c"><span><i class="sE"></i>Esquerda · ${it(T('E'))} min</span><span><i class="sD"></i>Direita · ${it(T('D'))} min</span></div>`:'')}
  h+=card('Mamadas','',cols(v=>[['fe',v.nfe]],{f:it,u:'mamadas'})+ax,rn?'Num recém-nascido o habitual são 8 a 12 em 24 horas, mas varia muito de bebé para bebé.':'');
  if(any(v=>v.tot))h+=card('Minutos ao peito',A.t!=null?'média '+it(A.t)+' min':'',cols(v=>v.E||v.D?[['sD',v.D],['sE',v.E]]:[['fe',v.tot]],{f:it,u:'minutos',h:84})+ax+`<div class="bbgwl"><span><i class="sE"></i>Esquerda${A.E!=null?' · média '+it(A.E):''}</span><span><i class="sD"></i>Direita${A.D!=null?' · média '+it(A.D):''}</span></div>`);
  h+=bbQCup(days,t0,ax);
  if(any(v=>v.ml+v.so)){const so=any(v=>v.so),bi=any(v=>v.ml);h+=card(so&&bi?'Biberão e sonda':so?'Sonda':'Biberão',A.ml!=null?'média '+it(A.ml+A.so)+' ml':'',cols(v=>[['so',v.so],['bi',v.ml]],{f:it,u:'ml'})+ax+(so&&bi?'<div class="bbgwl"><span><i class="fe"></i>Biberão</span><span><i class="so"></i>Sonda</span></div>':''))}
  h+=card('Fraldas','',`<div class="bbgwr">${bbG('xixi',16)}Xixi${rn?'<em>linha: 6 por dia</em>':''}</div>`+cols(v=>[['xi',v.xi.length]],{f:it,u:'com xixi',h:48,ref:rn?6:0})+`<div class="bbgwr co">${bbG('coco',16)}Cocó</div>`+cols(v=>[['co',v.co.length]],{f:it,u:'com cocó',h:48})+ax,rn?'A partir do 5.º dia, 6 ou mais fraldas molhadas por dia são um bom sinal de que mama o suficiente.':'');
  if(any(v=>v.slT))h+=card('Sono',A.sl!=null?'média '+bbDur(A.sl):'',cols(v=>[['sl',v.slT/3600000]],{f:v=>bbQn(v)+'h',u:'de sono',no0:1})+ax);
  const sl=BL().filter(x=>bbt(x)==='sleep'),fe=BL().filter(bbIsFeed);
  h+=card('A que horas mama','',`<div class="bbgwp">${days.map((d,i)=>{const z=d+DAY,P=t=>(Math.max(d,Math.min(z,t))-d)/DAY*100,en=x=>x.end_at?ms(x.end_at):x.extra.how==='bib'?ms(x.at)+8*MIN:now;
    return `<button ${go(i)}><span>${dl(d)}</span><div class="t">${sl.filter(x=>(x.end_at?ms(x.end_at):now)>d&&ms(x.at)<z).map(x=>`<i class="sl" style="left:${P(ms(x.at)).toFixed(2)}%;width:${(P(x.end_at?ms(x.end_at):now)-P(ms(x.at))).toFixed(2)}%"></i>`).join('')}${fe.filter(x=>en(x)>d&&ms(x.at)<z).map(x=>`<i class="${x.extra.how==='bib'?'bi':'fe'}" style="left:${P(ms(x.at)).toFixed(2)}%;width:${Math.max(1.4,P(en(x))-P(ms(x.at))).toFixed(2)}%"></i>`).join('')}</div></button>`}).join('')}</div><div class="bbgqx p"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div><div class="bbgwl"><span><i class="fe"></i>Mama</span>${fe.some(x=>x.extra.how==='bib'&&ms(x.at)>=days[0])?`<span><i class="bi"></i>${fe.some(x=>bbSonda(x)&&ms(x.at)>=days[0])?'Só biberão ou sonda':'Só biberão'}</span>`:''}${any(v=>v.slT)?'<span><i class="sl"></i>Sono</span>':''}</div>`);
  return h+`<p class="note" style="margin:2px 6px 0">Hoje conta até às ${hm(now)} e não entra nas médias. Toca num dia para o abrir.</p><div class="bbpad"></div>`}
/* --- Crescimento --- */
const bbGDay=t=>Math.round((dayStart(t)-bbBirth())/DAY);
const bbGDf=(k,df)=>(df<0?'−':'+')+(k==='w'?Math.round(Math.abs(df)*1000)+' g':GROW[k].f(Math.abs(df))+' cm');
const bbGAge=d=>d===0?'ao nascer':d<61?bbQPl(d,'dia','dias'):bbQPl(Math.floor(d/30.4375),'mês','meses');
const BBGR=[[30,'1 mês'],[91,'3 meses'],[365,'1 ano'],[728,'2 anos']];
const bbGPts=k=>bbGrows().filter(x=>x.extra[k]>0).map(x=>({id:x.id,at:ms(x.at),d:bbGDay(ms(x.at)),v:+x.extra[k]})).filter(q=>q.d>=0&&q.d<=728).sort((p,q)=>p.at-q.at);
function bbChart(key,maxD,sel){const sex=BB().extra.sex,g=GROW[key],all=bbGPts(key),pts=all.filter(q=>q.d<=maxD),W=340,H=236,L=28,R=30,T=16,B=24,st=maxD>100?7:1;
  let lo=1e9,hi=0;for(const d of [0,2,4,7,maxD]){lo=Math.min(lo,bbAt(g.ind,sex,d,-1.881));hi=Math.max(hi,bbAt(g.ind,sex,d,1.881))}for(const q of pts){lo=Math.min(lo,q.v);hi=Math.max(hi,q.v)}const mg=(hi-lo)*.05;lo-=mg;hi+=mg;
  const X=d=>L+(W-L-R)*d/maxD,Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo)),xs=[];for(let d=0;d<maxD;d+=st)xs.push(d);xs.push(maxD);
  const ln=(z,rv)=>{const a=xs.map(d=>X(d).toFixed(1)+' '+Y(bbAt(g.ind,sex,d,z)).toFixed(1));return (rv?a.reverse():a).join('L')},area=(p,q,c)=>`<path class="${c}" d="M${ln(p)}L${ln(q,1)}Z"/>`;
  const sp=hi-lo,step=sp>30?10:sp>12?5:sp>6?2:sp>2.4?1:.5;let gy='';for(let v=Math.ceil(lo/step)*step;v<=hi-mg*.5;v+=step)gy+=`<line x1="${L}" x2="${W-R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${L-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${String(+v.toFixed(1)).replace('.',',')}</text>`;
  const tk=maxD<=30?[[0,'Nasceu'],[7,'1 sem.'],[14,'2 sem.'],[21,'3 sem.'],[28,'4 sem.']]:maxD<=91?[[0,'Nasceu'],[30.44,'1 mês'],[60.88,'2 meses'],[91,'3 meses']]:maxD<=365?[0,3,6,9,12].map(m=>[m*30.4375,m?m+' m':'0']):[0,6,12,18,24].map(m=>[Math.min(maxD,m*30.4375),m?m+' m':'0']);
  const gx=tk.map(([d,l],i)=>`<text x="${X(Math.min(d,maxD)).toFixed(1)}" y="${H-6}" text-anchor="${i?'middle':'start'}">${l}</text>`).join('');
  const lb=[[1.881,'P97'],[1.036,'P85'],[0,'P50'],[-1.036,'P15'],[-1.881,'P3']].map(([z,l])=>`<text class="${z?'':'m'}" x="${W-R+5}" y="${(Y(bbAt(g.ind,sex,maxD,z))+4).toFixed(1)}">${l}</text>`).join('');
  const td=bbGDay(Date.now()),hj=td<=maxD?`<line class="hj" x1="${X(td).toFixed(1)}" x2="${X(td).toFixed(1)}" y1="${T}" y2="${H-B}"/><text class="hj" x="${X(td).toFixed(1)}" y="${T-5}" text-anchor="middle">hoje</text>`:'';
  const cur=pts.find(q=>q.id===sel)||pts[pts.length-1];let tip='';
  if(cur){const pc=bbPct(g.ind,sex,cur.d,cur.v),t1=g.f(cur.v)+' '+g.u,t2=bbDay(cur.at)+(pc!=null?' · '+bbPctTxt(pc):''),w=Math.max(t1.length*7.4,t2.length*6)+18,cx=X(cur.d),cy=Y(cur.v),x0=Math.max(L+2,Math.min(W-R-w,cx-w/2)),dn=cy+54<H-B,y0=dn?cy+12:cy-50;
    tip=`<g class="tip"><rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${w.toFixed(1)}" height="38" rx="9"/><text class="a" x="${(x0+w/2).toFixed(1)}" y="${(y0+16).toFixed(1)}" text-anchor="middle">${t1}</text><text x="${(x0+w/2).toFixed(1)}" y="${(y0+30).toFixed(1)}" text-anchor="middle">${esc(t2)}</text></g>`}
  return `<svg class="bbgzc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${g.n} nas curvas da OMS${cur?': '+g.f(cur.v)+' '+g.u+' a '+esc(bbDay(cur.at)):''}"><g class="gr">${gy}</g>${area(-1.881,1.881,'b1')}${area(-1.036,1.036,'b2')}<path class="m" d="M${ln(0)}"/><g class="lb">${lb}</g><g class="ax">${gx}</g>${hj}
  ${pts.length>1?`<path class="pt" d="M${pts.map(q=>X(q.d).toFixed(1)+' '+Y(q.v).toFixed(1)).join('L')}"/>`:''}${tip}${pts.map(q=>`<circle data-id="${esc(q.id)}" cx="${X(q.d).toFixed(1)}" cy="${Y(q.v).toFixed(1)}" r="${cur&&q.id===cur.id?5.5:4}"/>`).join('')}${pts.length>1?`<rect class="h" data-act="bbgzp" x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}"/>`:''}</svg>`}
// peso à nascença: quanto perdeu e quanto falta recuperar (só no primeiro mês e meio)
function bbGBirth(){const P=bbGPts('w'),n=P[0],l=P[P.length-1];if(!n||n.d!==0||P.length<2||bbGDay(Date.now())>42)return '';
  const f=GROW.w.f,mn=P.reduce((m,q)=>q.v<m.v?q:m,n),pct=(n.v-mn.v)/n.v*100,rec=P.find(q=>q.d>0&&q.at>mn.at&&q.v>=n.v)||(mn===n?P[1]:null),miss=Math.round((n.v-l.v)*1000),pr=rec?100:n.v>mn.v?Math.max(0,Math.min(100,(l.v-mn.v)/(n.v-mn.v)*100)):0;
  const txt=rec?`Recuperou o peso à nascença${rec.d<=15?' dentro das primeiras 2 semanas, como é habitual':''}.`:pct>10?'Perdeu mais de 10% do peso à nascença. Fala com o médico ou liga para o SNS 24 (808 24 24 24).':l.d>15?'Passaram 15 dias e ainda não o recuperou. Fala com o médico ou a enfermeira.':`Perdeu ${bbQn(pct)}% nos primeiros dias. Até 10% é normal e costuma recuperar até aos 15 dias, a ${bbDay(bbBirth()+15*DAY+12*3600000).replace(' ','\u00a0')}.`;
  return `<div class="bbgzb"><div class="t"><b>Peso à nascença</b><span>${rec?bbG('certo',16)+'recuperado':'faltam '+miss+' g'}</span></div><div class="br" aria-hidden="true"><i style="width:${pr.toFixed(1)}%"></i></div><div class="e"><span>${mn!==n?`<b>${f(mn.v)}</b> mínimo, ${bbDay(mn.at)}`:''}</span><span>ao nascer <b>${f(n.v)}</b></span></div><p>${txt}</p></div>`}
function vBbCresc(){const p=BB(),b=bbBirth(),sex=p.extra&&p.extra.sex,gs=bbGrows(),k=S.bbG||'w',g=GROW[k],N={w:'Peso',l:'Comprimento',hc:'Cabeça'};let h='';
  if(!sex)h+=`<div class="bbal">${bbTl('cresc','sh')}<span class="t"><b>Menina ou menino?</b><small>As curvas da OMS são diferentes para cada um</small></span><button class="sbtn" data-act="bbsex" data-k="f">Menina</button><button class="sbtn" data-act="bbsex" data-k="m">Menino</button></div>`;
  h+=`<div class="bbgzt" role="tablist" aria-label="Medida">${Object.entries(GROW).map(([q,o])=>{const x=gs.find(y=>y.extra[q]>0),d=x&&b!=null?bbGDay(ms(x.at)):null,pc=x&&sex&&d!=null?bbPct(o.ind,sex,d,+x.extra[q]):null;
    return `<button role="tab" data-act="bbgk" data-k="${q}" aria-pressed="${q===k}" aria-label="${o.n}"><small>${N[q]}</small><b>${x?o.f(+x.extra[q]):'—'}${x?`<i>${o.u}</i>`:''}</b><span>${pc!=null?bbPctTxt(pc):x?bbDay(ms(x.at)):'sem medições'}</span></button>`}).join('')}</div>`;
  const P=b!=null?bbGPts(k):[],l=P[P.length-1],q=P[P.length-2],n=P[0];
  if(sex&&b!=null&&l){const ago=Math.round((dayStart(Date.now())-dayStart(l.at))/DAY),mn=l.d<=24?30:l.d<=75?91:l.d<=300?365:728,R=S.bbGr||mn;
    const dv=[q?`${bbGDf(k,l.v-q.v)} desde ${bbDay(q.at)}`:'',n&&n.d===0&&q&&q!==n?`${bbGDf(k,l.v-n.v)} desde que nasceu`:''].filter(Boolean).join(' · ');
    h+=`<div class="bbgz"><div class="bbgzh"><b>${g.n} (${g.u})</b><small>medido ${ago===0?'hoje':ago===1?'ontem':'há '+ago+' dias'}</small></div>${dv?`<p class="bbgzd">${dv}</p>`:''}${k==='w'?bbGBirth():''}
    ${bbChart(k,R,S.bbGp)}<div class="seg bbseg bbgzr">${BBGR.map(([d,t])=>`<button data-act="bbgzr" data-v="${d}" aria-pressed="${R===d}">${t}</button>`).join('')}</div>
    <p class="note">Curvas da OMS, as do boletim de saúde: P50 é a linha do meio. Conta mais seguir a sua curva do que o número. Quem avalia é o médico ou a enfermeira.</p></div>`}
  else if(sex&&gs.length)h+=`<p class="note" style="margin:12px 6px 0">Ainda não há medições de ${g.n.toLowerCase()}.</p>`;
  h+=`<div class="bbnxh"><b>Medições</b><button class="link" data-act="bbgrow">+ Medição</button></div>`;
  if(gs.length){const G=[...gs].sort((x,y)=>ms(y.at)-ms(x.at));
    h+=`<div class="bbgzl"><div class="h"><span></span><span>Peso</span><span>Compr.</span><span>Cabeça</span></div>${G.map((x,i)=>{const d=b!=null?bbGDay(ms(x.at)):null,c=z=>{const v=+x.extra[z];if(!(v>0))return '<span class="no">–</span>';const o=G.slice(i+1).find(y=>y.extra[z]>0),df=o?v-o.extra[z]:null;return `<span><b>${GROW[z].f(v)}</b>${df!=null?`<small>${Math.abs(df)<1e-9?'igual':bbGDf(z,df)}</small>`:''}</span>`};
      return `<button data-act="bbgrow" data-id="${esc(x.id)}" aria-label="Editar a medição de ${esc(bbDay(ms(x.at)))}"><span><b>${bbDay(ms(x.at))}</b>${d!=null&&d>=0?`<small>${bbGAge(d)}</small>`:''}</span>${c('w')}${c('l')}${c('hc')}</button>`}).join('')}</div>`}
  else h+=`<p class="note" style="margin:0 6px">Junta o peso, o comprimento ou o perímetro cefálico do boletim ou da consulta. As medições das consultas registadas também aparecem aqui.</p>`;
  return h}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act="bbgqd"],[data-act="bbgzr"],[data-act="bbgzp"]');if(!t)return;const a=t.dataset.act;
  if(a==='bbgqd'){S.bbDay=+t.dataset.v;S.bbTab='dia';lset('bbtab','dia');lset('bbreg','dia');window.scrollTo(0,0);return render()}
  if(a==='bbgzr')S.bbGr=+t.dataset.v;
  else{ // o ponto mais perto do toque
    let m=1e9;t.closest('svg').querySelectorAll('circle[data-id]').forEach(c=>{const r=c.getBoundingClientRect(),v=Math.hypot(r.left+r.width/2-e.clientX,r.top+r.height/2-e.clientY);if(v<m){m=v;S.bbGp=c.dataset.id}})}
  render()});
