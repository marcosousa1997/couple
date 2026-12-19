/* ---------- bebé: saúde, crescimento, diário e papéis ----------
   Novos registos (kind 'baby'), fora da lista de mamadas/fraldas:
     chk:   item feito (consulta, vacina ou papel). extra.k = chave, at = dia em que foi feito
     grow:  medição. extra.w (kg), extra.l (cm), extra.hc (cm)
     diary: nota, marco ou foto do mês. extra.txt, extra.mk (marco), extra.mon (mês), extra.ph = [caminhos no Storage]
   Fontes: consultas = Programa Nacional de Saúde Infantil e Juvenil (DGS, 2013); vacinas = esquema geral do PNV 2025 (DGS);
   curvas = Padrões de Crescimento da OMS (adotados pela DGS no PNSIJ), 0 a 24 meses, uma linha por semana. */
const WHO=/*WHO*/;
const BBLOG=new Set(['feed','diaper','sleep','temp','med','pump']);
const bbBirth=()=>{const p=BB();return p&&p.at?dayStart(ms(p.at)):null};
const bbAddMo=(t,n)=>{const p=lp(t),y=p.y+Math.floor((p.m-1+n)/12),m=((p.m-1+n)%12+12)%12+1;return lt(y,m,Math.min(p.d,REC.dim(y,m)),12)};
const bbDue=(b,x)=>x.m!=null?bbAddMo(b,x.m):addDays(b,x.d||0)+12*3600000;
const bbChk=k=>all('baby').find(x=>bbt(x)==='chk'&&x.extra.k===k);
const bbDay=t=>{const p=lp(t);return p.d+' '+MC[p.m-1]+(p.y!==lp(Date.now()).y?' '+p.y:'')};
const BBC=[{k:'c1s',d:7,t:'Consulta da 1.ª semana'},{k:'c1',m:1,t:'Consulta de 1 mês'},{k:'c2',m:2,t:'Consulta dos 2 meses'},{k:'c4',m:4,t:'Consulta dos 4 meses'},{k:'c6',m:6,t:'Consulta dos 6 meses'},{k:'c9',m:9,t:'Consulta dos 9 meses'},{k:'c12',m:12,t:'Consulta dos 12 meses'},{k:'c15',m:15,t:'Consulta dos 15 meses'},{k:'c18',m:18,t:'Consulta dos 18 meses'},{k:'c24',m:24,t:'Consulta dos 2 anos'},{k:'c36',m:36,t:'Consulta dos 3 anos'},{k:'c48',m:48,t:'Consulta dos 4 anos'},{k:'c60',m:60,t:'Consulta dos 5 anos'}];
const BBV=[{k:'v0',d:0,t:'Vacina do nascimento',s:'Hepatite B (VHB)'},{k:'v2',m:2,t:'Vacinas dos 2 meses',s:'Hexavalente · Pn20 · MenB'},{k:'v4',m:4,t:'Vacinas dos 4 meses',s:'Pentavalente · Pn20 · MenB'},{k:'v6',m:6,t:'Vacina dos 6 meses',s:'Hexavalente'},{k:'v12',m:12,t:'Vacinas dos 12 meses',s:'Pn20 · MenB · MenACWY · VASPR'},{k:'v18',m:18,t:'Vacina dos 18 meses',s:'Pentavalente'},{k:'v60',m:60,t:'Vacinas dos 5 anos',s:'Tetravalente · VASPR (2.ª dose)'}];
// rastreios (o teste do pezinho mantém a chave c0)
const BBR=[{k:'c0',d:3,t:'Teste do pezinho',s:'Entre o 3.º e o 6.º dia de vida'},
  {k:'ranu',d:1,t:'Rastreio auditivo (RANU)',s:'Na maternidade, antes da alta',l:'Teste rápido à audição, feito por rotina a todos os recém-nascidos nas maternidades do SNS antes da alta. Se pedirem para repetir, marquem logo o dia.'},
  {k:'rsvi2',m:24,t:'Rastreio da visão aos 2 anos',s:'Fotorrastreio do SNS (RSVI)',l:'O Rastreio de Saúde Visual Infantil do SNS faz um fotorrastreio aos 2 e aos 4 anos, para encontrar cedo o risco de «olho preguiçoso» (ambliopia).',url:'https://normas.dgs.min-saude.pt/wp-content/uploads/2019/10/rastreio-saude-visual-infantil.pdf',src:'DGS'},
  {k:'rsvi4',m:48,t:'Rastreio da visão aos 4 anos',s:'Fotorrastreio do SNS (RSVI)',l:'Segundo fotorrastreio do Rastreio de Saúde Visual Infantil, aos 4 anos.',url:'https://normas.dgs.min-saude.pt/wp-content/uploads/2019/10/rastreio-saude-visual-infantil.pdf',src:'DGS'}];
// vacinas fora do PNV (confirmadas na DGS/Governo, SPP, DECO e CUF)
function bbVacsX(){const b=bbBirth();let gd=null;if(b!=null){const t6=bbAddMo(b,6),q=lp(t6);gd=q.m>=10||q.m<=3?t6:lt(q.y,10,1,12)}
  return [{k:'xrota',m:2,t:'Rotavírus',s:'Oral · grátis só para grupos de risco',l:'Protege da gastroenterite por rotavírus. No PNV é gratuita só para grupos de risco (por exemplo, prematuros ou com baixo peso, e algumas doenças graves); para os outros bebés é paga. Rotarix: 2 doses, aos 2 e 4 meses, a começar antes das 16 semanas. RotaTeq: 3 doses, aos 2, 4 e 6 meses, a começar até às 12 semanas. Como o prazo é curto, falem disto na consulta de 1 mês.',url:'https://www.deco.proteste.pt/familia-consumo/bebes-criancas/dicas/vacina-contra-rotavirus-quem-pode-tomar-quanto-custa',src:'DECO PROteste'},
  {k:'xgripe',due:gd,t:'Gripe (primeira época)',s:'Grátis no SNS dos 6 aos 23 meses, no outono e inverno',l:'Vacinação sazonal, fora do PNV. É gratuita para todas as crianças dos 6 aos 23 meses e, desde a campanha de 2026/27, também dos 2 aos 4 anos. Na primeira vez são 2 doses, com cerca de 4 semanas de intervalo. A data aqui é o início provável da primeira campanha em que ela já tem 6 meses.',url:'https://portugal.gov.pt/pt/gc25/comunicacao/noticias/arrancou-a-campanha-de-vacinacao-contra-a-gripe-e-a-covid-19-',src:'Governo de Portugal'},
  {k:'xvar',m:12,t:'Varicela',s:'Paga · 2 doses, a 1.ª a partir dos 12 meses',l:'Não está no PNV e precisa de receita médica. São 2 doses: a 1.ª a partir dos 12 meses e a 2.ª pelo menos 3 meses depois (a Sociedade Portuguesa de Pediatria aponta a 2.ª para os 4 a 6 anos).',url:'https://www.deco.proteste.pt/familia-consumo/bebes-criancas/dicas/vacina-varicela-quem-deve-tomar-quantas-doses',src:'DECO PROteste'},
  {k:'xhepa',m:12,t:'Hepatite A',s:'Paga · 2 doses, a partir dos 12 meses',l:'Não está no PNV. Pode ser dada a partir dos 12 meses, em 2 doses separadas por 6 a 12 meses.',url:'https://www.cuf.pt/servicos-cuf/servicos-clinicos/vacinas',src:'CUF'}]}
function bbVacs(){const b=bbBirth(),v=[...BBV];if(b&&b>=lt(2026,4,1)&&b<lt(2027,4,1))v.splice(1,0,{k:'vsr26',d:0,t:'VSR · época 2026/27',s:b>=lt(2026,9,16)?'Nirsevimab, na maternidade. Em geral não é preciso se a mãe tomou a vacina do VSR na gravidez':'Nirsevimab (campanha 2026/27)'});return v}
// estado de uma consulta, vacina ou papel
function bbState(x,b){const c=bbChk(x.k),due=x.due!==undefined?x.due:b!=null?bbDue(b,x):null,t0=dayStart(Date.now());
  if(c)return {c,due,cls:'ok',txt:'Feito a '+bbDay(ms(c.at))};
  const ap=bbApFor(x.k);if(ap){const t=ms(ap.at),dd=Math.round((dayStart(t)-t0)/DAY);return {due:t,dd,ap,cls:dd<0?'late':'soon',txt:(dd<0?'Estava marcada: ':'Marcada: ')+bbApWhen(ap)}}if(due==null)return {due,cls:'',txt:x.s0||''};
  const dd=Math.round((dayStart(due)-t0)/DAY);
  if(bbPre())return {due,dd:null,cls:'',txt:(x.dl?'Prazo previsto: ':'Previsto: ')+bbDay(due)};
  return {due,dd,cls:dd<0?'late':dd<=14?'soon':'',txt:dd<0?(x.dl?'O prazo era '+bbDay(due):'Data prevista: '+bbDay(due)):dd===0?'Hoje':dd<=14?(x.dl?'Prazo ':'Por volta de ')+(dd===1?'amanhã':'daqui a '+dd+' dias')+' · '+bbDay(due):(x.dl?'Prazo: ':'Por volta de ')+bbDay(due)}}
function bbChkRow(x,b,kind){const st=bbState(x,b);
  return `<div class="bbcr ${st.cls}"><button class="ck${st.c?' on':''}" data-act="bbchk" data-k="${esc(x.k)}" data-t="${esc(x.t)}" aria-label="${st.c?'Desmarcar':'Marcar como feito'}">${IC.chk}</button><button class="bd" ${st.ap?`data-act="bbzape" data-id="${esc(st.ap.id)}"`:`data-act="bbchkd" data-k="${esc(x.k)}" data-t="${esc(x.t)}"`}><b>${esc(x.t)}</b><small>${esc(x.s||'')}</small><small class="st">${esc(st.txt)}${st.c&&st.c.notes?' · '+esc(st.c.notes):''}</small></button>${kind==='c'&&!st.c&&!st.ap&&st.due?`<button class="sb2" data-act="bbcal" data-k="${esc(x.k)}" aria-label="Marcar" title="Marcar">${bbI('cal')}</button>`:(kind==='p'||kind==='x')&&x.url?`<a class="sb2" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="Abrir ${esc(x.src||'site oficial')}" title="${esc(x.src||'Site oficial')}">${bbI('link')}</a>`:''}${kind==='p'&&!st.c?`<button class="sb2" data-act="bbtask" data-k="${esc(x.k)}" aria-label="Criar tarefa" title="Criar tarefa">${bbI('task')}</button>`:''}</div>`}
function bbChkSheet(k,t){const c=bbChk(k),x=[...BBC,...BBR,...bbVacs(),...bbVacsX(),...bbPapers()].find(y=>y.k===k)||{},st=bbState(x,bbBirth());
  sheet(shHead(esc(t))+`${x.l||x.s?`<p class="bbinfo">${esc(x.l||x.s)}</p>`:''}${!c&&st.txt?`<p class="note" style="margin:6px 0 0;font-weight:600">${esc(st.txt)}</p>`:''}${x.url?`<a class="sbtn bbsrc" href="${esc(x.url)}" target="_blank" rel="noopener">${bbI('link')}Abrir ${esc(x.src||'site oficial')}</a>`:''}
  <label class="f" for="bbcd">Feito no dia</label><input id="bbcd" type="date" value="${ymd(c?ms(c.at):Date.now())}">
  <label class="f" for="bbcn">Notas</label><input id="bbcn" value="${esc(c?c.notes:'')}" maxlength="200" placeholder="Opcional (ex.: onde, quem, lote)">
  <div class="actions">${c?`<button class="btn r" data-act="bbchkx" data-k="${esc(k)}">Desmarcar</button>`:''}<button class="btn y" data-act="bbchks" data-k="${esc(k)}" data-t="${esc(t)}">Guardar</button></div>`)}
function bbChkSet(k,t,day,note){const c=bbChk(k),at=toIso(fromYmd(day||ymd(Date.now()),'12:00'));if(c){const n=snap(c);n.at=at;if(note!=null)n.notes=note;put(n,true)}else{const it={id:rid(),kind:'baby',title:t,at,alerts:[],extra:{t:'chk',k}};if(note)it.notes=note;put(it,true)}}

/* --- papéis (prazos confirmados em gov.pt) --- */
function bbPapers(){const b=bbBirth(),nx=b?bbAddMo(b,1):null,p1=nx?lt(lp(nx).y,lp(nx).m,1,12):null,y1=b?lp(b).y+1:null,D=n=>b?addDays(b,n)+12*3600000:null;
  return [
  {k:'p_reg',t:'Registo de nascimento',s:'Na maternidade, online ou numa conservatória',l:'Na maternidade (balcão Nascer Cidadão, se existir), online em gov.pt ou numa conservatória. É gratuito e deve ser feito nos 20 dias a seguir ao nascimento.',due:D(20),dl:1,url:'https://www.gov.pt/servicos/registar-um-nascimento',src:'gov.pt'},
  {k:'p_cc',t:'Cartão de Cidadão da bebé',s:'Pode ser pedido no próprio registo',l:'Pode ser pedido no próprio registo de nascimento. É gratuito até ao 1.º aniversário.',due:D(20),dl:1,url:'https://www.gov.pt/servicos/pedir-o-cartao-de-cidadao',src:'gov.pt'},
  {k:'p_emp',t:'Comunicar a licença aos empregadores',s:'Por escrito, até 7 dias após o parto',l:'Por escrito, a cada empregador, com os períodos de licença de cada um. Se partilharem a licença, entregam uma declaração conjunta. Até 7 dias após o parto.',due:D(7),dl:1,url:'https://www.gov.pt/guias/ter-uma-crianca/licenca-parental',src:'gov.pt'},
  {k:'p_pai7',t:'Licença do pai: 7 dias seguidos',s:'Obrigatórios, logo a seguir ao nascimento',due:D(7),dl:1,url:'https://www.gov.pt/guias/licencas-de-parentalidade',src:'gov.pt'},
  {k:'p_pai28',t:'Licença do pai: restantes 21 dias',s:'Nas 6 semanas a seguir ao nascimento',l:'Obrigatórios, seguidos ou em períodos de pelo menos 7 dias, nas 6 semanas (42 dias) a seguir ao nascimento.',due:D(42),dl:1,url:'https://www.gov.pt/guias/licencas-de-parentalidade',src:'gov.pt'},
  {k:'p_sns',t:'Número de utente e médico de família',s:'Automático com o Nascer Cidadão',l:'É automático quando o registo é feito no Nascer Cidadão. Se não, trata-se no centro de saúde.',due:null,url:'https://www.gov.pt/guias/ter-uma-crianca/saude-das-criancas-e-jovens',src:'gov.pt'},
  {k:'p_sub',t:'Pedir o subsídio parental',s:'Na Segurança Social, até 6 meses',l:'Pede-se à Segurança Social até 6 meses depois do nascimento. A licença pode começar antes de o subsídio ser pedido.',due:b?bbAddMo(b,6):null,dl:1,url:'https://www.gov.pt/guias/ter-uma-crianca/licenca-parental',src:'gov.pt'},
  {k:'p_abo',t:'Abono de família (e pré-natal)',s:'Confirmar a proposta na Segurança Social Direta',l:'Depois do Cartão de Cidadão chega em geral uma proposta na Segurança Social Direta para confirmar em 30 dias. Se não chegar, pede-se até 6 meses a contar do 1.º dia do mês seguinte ao nascimento. O abono pré-natal, se não foi pedido na gravidez, pede-se junto.',due:p1?bbAddMo(p1,6):null,dl:1,url:'https://www.seg-social.pt/abono-de-familia-para-criancas-e-jovens',src:'Segurança Social'},
  {k:'p_irs',t:'Juntar a bebé ao agregado nas Finanças',s:'Portal das Finanças, em fevereiro do ano seguinte',l:'Conta a situação a 31 de dezembro. A alteração do agregado comunica-se no Portal das Finanças em fevereiro do ano seguinte (prazo habitual 15 de fevereiro; em 2026 foi 2 de março).',due:y1?lt(y1,2,15,12):null,dl:1,url:'https://www.portaldasfinancas.gov.pt',src:'Portal das Finanças'},
  {k:'p_bol',t:'e-Boletim de Saúde Infantil',s:'Na área do cidadão do SNS',due:null,url:'https://www.gov.pt/guias/ter-uma-crianca/saude-das-criancas-e-jovens',src:'gov.pt'},
  {k:'p_cesd',t:'Cartão Europeu de Seguro de Doença',s:'Grátis, pede-se online com o NISS',l:'Pede-se na Segurança Social Direta, num balcão da Segurança Social ou num Espaço Cidadão. É gratuito e vale 3 anos; renova-se nos últimos 30 dias. Serve na UE, na Islândia, no Liechtenstein, na Noruega, na Suíça e no Reino Unido. Convém tê-lo antes da primeira viagem.',due:null,url:'https://www2.gov.pt/cidadaos-europeus-viajar-viver-e-fazer-negocios-em-portugal/cuidados-de-saude-em-portugal/cartao-europeu-de-seguro-de-doenca',src:'gov.pt'},
  {k:'p_seg',t:'Seguro de saúde ou subsistema',s:'Juntar a bebé, se tiverem',due:null},
  {k:'p_cre',t:'Vaga na creche (Creche Feliz)',s:'Pedido online na Segurança Social Direta',l:'A creche é gratuita até aos 3 anos na rede aderente (Creche Feliz). O pedido de vaga faz-se online na Segurança Social Direta.',due:null,url:'https://www.gov.pt/guias/ter-uma-crianca/educacao-das-criancas-e-jovens',src:'gov.pt'}]}

/* --- crescimento (OMS) --- */
const bbPhi=z=>{const t=1/(1+.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z/2);return .5*(1+(z<0?-y:y))};
function bbLMS(ind,sex,day){const td=WHO[ind+'_'+sex+'_d'],dl=td&&day<td.length-1,tb=dl?td:WHO[ind+'_'+sex];if(!tb||day<0||day>728)return null;const i=dl?day:day/7,a=Math.floor(i),f=i-a,r0=tb[a],r1=tb[Math.min(a+1,tb.length-1)];return r0.map((v,j)=>v+(r1[j]-v)*f)}
function bbPct(ind,sex,day,x){const r=bbLMS(ind,sex,day);if(!r||!(x>0))return null;const [L,M,S]=r,z=L?(Math.pow(x/M,L)-1)/(L*S):Math.log(x/M)/S;return bbPhi(z)*100}
const bbPctTxt=p=>p==null?'':p<1?'abaixo do P1':p>99?'acima do P99':'P'+Math.round(p);
const bbAt=(ind,sex,day,z)=>{const r=bbLMS(ind,sex,day);if(!r)return null;const [L,M,S]=r;return L?M*Math.pow(1+L*S*z,1/L):M*Math.exp(S*z)};
const GROW={w:{ind:'wfa',n:'Peso',u:'kg',f:v=>(Math.round(v*1000)%10?v.toFixed(3):v.toFixed(v<10?2:1)).replace('.',',')},l:{ind:'lhfa',n:'Comprimento',u:'cm',f:v=>v.toFixed(1).replace('.',',')},hc:{ind:'hcfa',n:'Perímetro cefálico',u:'cm',f:v=>v.toFixed(1).replace('.',',')}};
const bbGrows=()=>BL().filter(x=>bbt(x)==='grow');
function bbChart(key){const p=BB(),sex=p&&p.extra&&p.extra.sex,b=bbBirth(),g=GROW[key],pts=bbGrows().filter(x=>x.extra[key]>0).map(x=>({d:Math.round((dayStart(ms(x.at))-b)/DAY),v:+x.extra[key]})).filter(x=>x.d>=0&&x.d<=728).sort((a,b)=>a.d-b.d);
  if(!sex||b==null)return '';const maxD=Math.min(728,Math.max(91,...pts.map(x=>x.d+35),Math.round((Date.now()-b)/DAY)+28));
  const Z=[[-1.881,'3'],[-1.036,'15'],[0,'50'],[1.036,'85'],[1.881,'97']],W=340,H=210,L=34,R=26,T=8,B=22;
  let lo=1e9,hi=0;for(let d=0;d<=maxD;d+=7){lo=Math.min(lo,bbAt(g.ind,sex,d,-2.2));hi=Math.max(hi,bbAt(g.ind,sex,d,2.2))}for(const q of pts){lo=Math.min(lo,q.v);hi=Math.max(hi,q.v)}
  const X=d=>L+(W-L-R)*d/maxD,Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  const cv=Z.map(([z,l])=>{let s='';for(let d=0;d<=maxD;d+=7)s+=(s?'L':'M')+X(d).toFixed(1)+' '+Y(bbAt(g.ind,sex,d,z)).toFixed(1);const ye=Y(bbAt(g.ind,sex,maxD-maxD%7,z));return `<path d="${s}" class="${l==='50'?'m':''}"/><text x="${W-R+3}" y="${ye+3}">P${l}</text>`}).join('');
  const step=(hi-lo)>8?2:(hi-lo)>3?1:.5;let gy='';for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)gy+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L-4}" y="${Y(v)+3}" text-anchor="end">${String(+v.toFixed(1)).replace('.',',')}</text>`;
  const mStep=maxD>400?3:maxD>180?2:1;let gx='';for(let m=0;m*30.4375<=maxD;m+=mStep)gx+=`<text x="${X(m*30.4375)}" y="${H-6}" text-anchor="middle">${m}m</text>`;
  const line=pts.length>1?`<path class="pt" d="${pts.map((q,i)=>(i?'L':'M')+X(q.d).toFixed(1)+' '+Y(q.v).toFixed(1)).join('')}"/>`:'';
  return `<svg class="bbch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${g.n} nas curvas da OMS"><g class="gr">${gy}</g><g class="cv">${cv}</g><g class="ax">${gx}</g>${line}${pts.map(q=>`<circle cx="${X(q.d)}" cy="${Y(q.v)}" r="3.5"/>`).join('')}</svg>`}
function bbGrowSheet(id){const x=id&&S.items.get(id),e=(x&&x.extra)||{},f=v=>v?String(v).replace('.',','):'';
  sheet(shHead(x?'Editar medição':'Nova medição')+`<label class="f" for="bbgd">Dia</label><input id="bbgd" type="date" value="${ymd(x?ms(x.at):Date.now())}">
  <div class="bbg3"><div><label class="f" for="bbgw">Peso (kg)</label><input id="bbgw" inputmode="decimal" value="${f(e.w)}" placeholder="3,45"></div><div><label class="f" for="bbgl">Compr. (cm)</label><input id="bbgl" inputmode="decimal" value="${f(e.l)}" placeholder="51"></div><div><label class="f" for="bbgh">P. cefálico (cm)</label><input id="bbgh" inputmode="decimal" value="${f(e.hc)}" placeholder="35"></div></div>
  <p class="note" style="margin-top:10px">Basta um valor. Usa os do boletim ou da consulta.</p><p class="err" id="bbgerr" role="alert"></p>
  <div class="actions">${x?`<button class="btn r" data-act="bbedel" data-id="${esc(id)}">Apagar</button>`:''}<button class="btn y" data-act="bbgsave" data-id="${esc(id||'')}">Guardar</button></div>`)}
function bbGrowSave(id){const num=s=>{const v=parseFloat(String(s||'').replace(',','.'));return v>0?v:null},w=num($('#bbgw').value),l=num($('#bbgl').value),hc=num($('#bbgh').value),err=$('#bbgerr'),d=$('#bbgd').value;
  if(!d)return err.textContent='Escolhe o dia.';if(!w&&!l&&!hc)return err.textContent='Escreve pelo menos um valor.';
  if(w&&(w<0.4||w>30))return err.textContent='Peso em kg (ex.: 3,45).';if(l&&(l<30||l>120))return err.textContent='Comprimento em cm (ex.: 51).';if(hc&&(hc<20||hc>60))return err.textContent='Perímetro cefálico em cm (ex.: 35).';
  const x=id&&S.items.get(id),n=x?snap(x):{id:rid(),kind:'baby',title:'Medição',alerts:[]};n.at=toIso(fromYmd(d,'12:00'));n.extra={...(x?x.extra:{}),t:'grow',w,l,hc};put(n,true);closeSheet();toast('Medição guardada')}

/* --- diário e fotos (Storage privado: <casa>/<id>-<n>.jpg) --- */
const BBMK=[['nasceu','estrela','Nascimento'],['sorriso','sorriso','Primeiro sorriso'],['riso','riso','Primeira gargalhada'],['cabeca','baby','Segura a cabeça'],['rebola','roda','Rebola'],['banho','banho','Primeiro banho'],['passeio','arvore','Primeiro passeio'],['dente','dente','Primeiro dente'],['senta','cadeira','Senta-se sem apoio'],['papa','papa','Primeira papa'],['gatinha','pata','Gatinha'],['pe','depe','Põe-se de pé'],['passos','passos','Primeiros passos'],['palavra','fala','Primeira palavra'],['noite','sono','Dorme a noite toda'],['viagem','aviao','Primeira viagem']];
const bbDiary=()=>BL().filter(x=>bbt(x)==='diary');
const bbMk=k=>bbDiary().find(x=>x.extra.mk===k);
const bbMon=n=>bbDiary().find(x=>x.extra.mon===n);
S.bbU=S.bbU||{};S.bbUq=S.bbUq||new Set();S.bbUf=S.bbUf||{};
async function bbUrls(paths){paths=paths.filter(p=>p&&!S.bbUq.has(p)&&!(S.bbU[p]&&S.bbU[p].exp>Date.now()+60000)&&!(S.bbUf[p]>Date.now()-120000));if(!paths.length||!sb||!session)return;paths.forEach(p=>S.bbUq.add(p));
  try{const{data,error}=await sb.storage.from('bebe').createSignedUrls(paths,3600);if(error)throw error;for(const r of data||[])if(r.signedUrl)S.bbU[r.path]={u:r.signedUrl,exp:Date.now()+3500000};else if(r.path)S.bbUf[r.path]=Date.now()}catch(e){paths.forEach(p=>S.bbUf[p]=Date.now());console.warn('fotos',e);return}finally{paths.forEach(p=>S.bbUq.delete(p))}
  if(S.view==='bebe')render(!!$('.sheet-bg'));const sh=$('.sheet [data-bbph]');if(sh)sh.querySelectorAll('img[data-p]').forEach(i=>{const u=S.bbU[i.dataset.p];if(u)i.src=u.u})}
const bbImg=(p,cls)=>{const u=S.bbU[p];return u?`<img class="${cls||''}" src="${esc(u.u)}" data-p="${esc(p)}" alt="" loading="lazy">`:`<span class="${cls||''} bbph0" data-p="${esc(p)}">${bbG('foto',20)}</span>`};
async function bbShrink(file,max){const url=URL.createObjectURL(file);try{const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('Não consegui ler esta imagem'));i.src=url});
  const s=Math.min(1,(max||1600)/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise(ok=>c.toBlob(ok,'image/jpeg',.82))}finally{URL.revokeObjectURL(url)}}
let BBD=null; // folha do diário aberta: {id, mk, mon, files:[Blob], keep:[caminhos]}
function bbDiarySheet(o){const x=o.id&&S.items.get(o.id),e=(x&&x.extra)||{};BBD={id:o.id||null,mk:o.mk||e.mk||null,mon:o.mon!=null?o.mon:e.mon!=null?e.mon:null,files:[],keep:[...(e.ph||[])]};
  const mk=BBD.mk&&BBMK.find(m=>m[0]===BBD.mk),b=bbBirth(),ttl=mk?mk[2]:BBD.mon!=null?'Foto do mês '+(BBD.mon+1):x?'Editar nota':'Nova nota';
  const d0=x?ms(x.at):BBD.mon!=null&&b?Math.min(Date.now(),bbAddMo(b,BBD.mon)):Date.now();
  sheet(shHead(ttl)+`<label class="f" for="bbdd">Dia</label><input id="bbdd" type="date" value="${ymd(d0)}">
  <label class="f" for="bbdt">${mk?'Como foi':'Texto'}</label><textarea id="bbdt" rows="3" maxlength="2000" placeholder="${mk?'Opcional':'O que aconteceu hoje?'}">${esc(e.txt||'')}</textarea>
  <label class="f">Fotos</label><div class="bbphs" id="bbphs" data-bbph="1"></div><input type="file" id="bbdf" accept="image/*" multiple hidden>
  <p class="note" style="margin-top:8px">Até 4 fotos. Ficam guardadas só para a vossa casa.</p><p class="err" id="bbderr" role="alert"></p>
  <div class="actions">${x?`<button class="btn r" data-act="bbddel" data-id="${esc(x.id)}">Apagar</button>`:''}<button class="btn y" data-act="bbdsave" id="bbdsv">Guardar</button></div>`);bbPhDraw();bbUrls(BBD.keep)}
function bbPhDraw(){const w=$('#bbphs');if(!w||!BBD)return;const n=BBD.keep.length+BBD.files.length;
  w.innerHTML=BBD.keep.map((p,i)=>`<span class="bbpt">${bbImg(p)}<button data-act="bbphx" data-i="${i}" aria-label="Tirar foto">${bbI('x')}</button></span>`).join('')+BBD.files.map((f,i)=>`<span class="bbpt"><img src="${f.u}" alt=""><button data-act="bbphx" data-n="${i}" aria-label="Tirar foto">${bbI('x')}</button></span>`).join('')+(n<4?`<button class="bbpadd" data-act="bbphadd" aria-label="Juntar foto">${bbI('plus')}</button>`:'')}
async function bbDiarySave(){const btn=$('#bbdsv'),err=$('#bbderr'),d=$('#bbdd').value,txt=$('#bbdt').value.trim();if(!d){err.textContent='Escolhe o dia.';return}
  if(!txt&&!BBD.keep.length&&!BBD.files.length&&!BBD.mk){err.textContent='Escreve alguma coisa ou junta uma foto.';return}
  const x=BBD.id&&S.items.get(BBD.id),id=x?x.id:rid(),hh=(meM()||{}).household_id,ph=[...BBD.keep];
  if(BBD.files.length){if(!sb||!session||!navigator.onLine||!hh){err.textContent='Para guardar fotos é preciso estar com internet.';return}
    btn.disabled=true;btn.textContent='A enviar fotos…';
    try{for(const f of BBD.files){const p=`${hh}/${id}-${rid()}.jpg`;const{error}=await sb.storage.from('bebe').upload(p,f.b,{contentType:'image/jpeg',upsert:false});if(error)throw error;ph.push(p);S.bbU[p]={u:f.u,exp:Date.now()+3500000}}}
    catch(e){btn.disabled=false;btn.textContent='Guardar';err.textContent='Não consegui enviar as fotos ('+(e.message||e)+').';return}}
  const old=(x&&x.extra&&x.extra.ph)||[],gone=old.filter(p=>!ph.includes(p));if(gone.length&&sb)sb.storage.from('bebe').remove(gone).then(()=>{},()=>{});
  const mk=BBD.mk&&BBMK.find(m=>m[0]===BBD.mk),n=x?snap(x):{id,kind:'baby',alerts:[]};
  n.title=mk?mk[2]:BBD.mon!=null?'Foto do mês '+(BBD.mon+1):'Nota';n.at=toIso(fromYmd(d,'12:00'));n.extra={t:'diary',txt,ph,...(BBD.mk?{mk:BBD.mk}:{}),...(BBD.mon!=null?{mon:BBD.mon}:{})};
  put(n,true);BBD=null;closeSheet();toast(mk?mk[2]+' guardado':'Guardado no diário')}
function bbDiaryDel(id){const x=S.items.get(id);if(!x)return;const ph=(x.extra&&x.extra.ph)||[];closeSheet(true);S.items.delete(id);OB[id]={op:'del',g:++G};persist();flushSoon();render();
  let undone=false;toast('Apagado do diário',()=>{undone=true;S.items.set(x.id,x);OB[x.id]={op:'up',g:++G};persist();flushSoon();render()});
  if(ph.length&&sb)setTimeout(()=>{if(!undone)sb.storage.from('bebe').remove(ph).then(()=>{},()=>{})},6000)}
function bbPhView(p){sheet(shHead('Foto')+`<div class="bbbig" data-bbph="1">${bbImg(p)}</div>`);bbUrls([p])}

/* --- separadores do Bebé --- */
function vBbSaude(){const p=BB(),b=bbBirth(),sex=p.extra&&p.extra.sex,gs=bbGrows();
  const last=k=>gs.find(x=>x.extra[k]>0),prev=k=>gs.filter(x=>x.extra[k]>0)[1];
  let h=bbSaudeTop()+`<h2 style="justify-content:space-between"><span>Crescimento</span><button class="link" data-act="bbgrow" style="padding:0 6px;min-height:0">+ Medição</button></h2>`;
  if(!sex)h+=`<div class="bbal">${bbTl('cresc','sh')}<span class="t"><b>Menina ou menino?</b><small>As curvas da OMS são diferentes para cada um</small></span><button class="sbtn" data-act="bbsex" data-k="f">Menina</button><button class="sbtn" data-act="bbsex" data-k="m">Menino</button></div>`;
  h+=`<div class="bbsum bbgr">${Object.entries(GROW).map(([k,g])=>{const x=last(k),pv=prev(k),d=x&&b!=null?Math.round((dayStart(ms(x.at))-b)/DAY):null,pc=x&&sex?bbPct(g.ind,sex,d,+x.extra[k]):null;
    const df=x&&pv?(+x.extra[k]-pv.extra[k]):null,dd=x&&pv?Math.round((ms(x.at)-ms(pv.at))/DAY):0;
    return `<button class="${S.bbG===k?'on':''}" data-act="bbgk" data-k="${k}"><small>${g.n}</small><b>${x?g.f(+x.extra[k])+' '+g.u:'—'}</b><span>${x?esc([bbPctTxt(pc),df!=null&&dd?(df>=0?'+':'−')+(k==='w'?Math.round(Math.abs(df)*1000)+' g':g.f(Math.abs(df))+' cm')+' em '+dd+' d':''].filter(Boolean).join(' · ')||bbDay(ms(x.at))):'sem medições'}</span></button>`}).join('')}</div>`;
  if(sex&&gs.length)h+=`<div class="card bbchw">${bbChart(S.bbG||'w')}<p class="note" style="margin:4px 0 0">Curvas da OMS (as do boletim de saúde). Quem avalia o crescimento é o médico ou a enfermeira.</p></div>`;
  if(gs.length)h+=`<div class="list">${gs.slice(0,6).map(x=>`<div class="it"><span class="tm">${bbDay(ms(x.at))}</span><button class="bd" data-act="bbgrow" data-id="${esc(x.id)}"><b>${esc(Object.entries(GROW).filter(([k])=>x.extra[k]>0).map(([k,g])=>g.f(+x.extra[k])+' '+g.u).join(' · '))}</b></button></div>`).join('')}</div>`;
  const cs=BBC.map(x=>({...x,st:bbState(x,b)})),vs=bbVacs().map(x=>({...x,st:bbState(x,b)}));
  const cut=a=>{const i=a.findIndex(x=>!x.st.c);const from=Math.max(0,i<0?a.length-2:i-1);return S.bbAllC?a:a.slice(from,from+4)};
  h+=`<h2 style="justify-content:space-between"><span>Vacinas <span class="n">${vs.filter(x=>x.st.c).length}/${vs.length}</span></span><button class="link" data-act="bballc" style="padding:0 6px;min-height:0">${S.bbAllC?'Menos':'Ver todas'}</button></h2><div class="list bbcl">${cut(vs).map(x=>bbChkRow(x,b,'v')).join('')}</div>`;
  const xs=bbVacsX().map(x=>({...x,st:bbState(x,b)})),rs=BBR.map(x=>({...x,st:bbState(x,b)}));
  h+=`<h2>Vacinas fora do PNV <span class="n">${xs.filter(x=>x.st.c).length}/${xs.length}</span></h2><div class="list bbcl">${xs.map(x=>bbChkRow(x,b,'x')).join('')}</div><p class="note" style="margin:6px 6px 0">Não são obrigatórias. Toca numa para ver o que é, e decidam com o pediatra ou o médico de família.</p>`;
  h+=`<h2>Consultas de saúde infantil <span class="n">${cs.filter(x=>x.st.c).length}/${cs.length}</span></h2><div class="list bbcl">${cut(cs).map(x=>bbChkRow(x,b,'c')).join('')}</div>`;
  h+=`<h2>Rastreios <span class="n">${rs.filter(x=>x.st.c).length}/${rs.length}</span></h2><div class="list bbcl">${rs.map(x=>bbChkRow(x,b,'c')).join('')}</div>`;
  if(bbPre())h=`<div class="bbal">${bbTl('cal','ev')}<span class="t"><b>Datas previstas</b><small>Contadas a partir da data prevista do parto. Quando ela nascer, carrega em «Já nasceu» no Agora.</small></span></div>`+h;
  h+=`<p class="note" style="margin:10px 6px 0">Datas aproximadas, contadas a partir do nascimento, segundo o Programa Nacional de Vacinação e o Programa de Saúde Infantil da DGS; vacinas fora do PNV segundo a DGS, a Sociedade Portuguesa de Pediatria e a DECO. Vale sempre o que o centro de saúde marcar.</p>`;
  return h}
function vBbDiario(){const b=bbBirth(),D=bbDiary(),now=Date.now();
  const mNow=b?Math.max(0,(()=>{let n=0;while(n<36&&bbAddMo(b,n+1)<=now)n++;return n})()):0;
  const ms_=[];for(let n=0;n<=Math.max(mNow,0);n++)ms_.push(n);
  const all_=[...new Set(D.flatMap(x=>x.extra.ph||[]))];bbUrls(all_);
  let h=`<div class="bbda"><button class="btn y" data-act="bbdnew">${bbI('plus')} Nota ou foto</button></div>`;
  h+=`<h2>Mês a mês</h2><div class="bbmon">${ms_.map(n=>{const x=bbMon(n),p=x&&(x.extra.ph||[])[0];return `<button data-act="bbmon" data-n="${n}"${x?` data-id="${esc(x.id)}"`:''}>${p?bbImg(p,'bbmi'):`<span class="bbmi e">${bbI('plus')}</span>`}<small>${n===0?'1.º mês':(n+1)+'.º mês'}</small></button>`}).join('')}</div>`;
  h+=`<h2>Marcos</h2><div class="bbmks">${BBMK.map(([k,ic,l])=>{const x=bbMk(k);return `<button class="${x?'on':''}" data-act="bbmk" data-k="${k}"${x?` data-id="${esc(x.id)}"`:''}><span>${bbG(ic,22)}</span><b>${l}</b>${x?`<small>${bbDay(ms(x.at))}</small>`:''}</button>`}).join('')}</div>`;
  const tl=D.filter(x=>x.extra.mon==null||x.extra.txt);
  h+=`<h2>Diário</h2>`+(tl.length?tl.map(x=>{const mk=x.extra.mk&&BBMK.find(m=>m[0]===x.extra.mk),m=mem(x.created_by),ph=x.extra.ph||[];return `<div class="card bbde"><div class="bbdh2"><b>${mk?bbG(mk[1],16)+esc(mk[2]):x.extra.mon!=null?bbG('foto',16)+esc(x.title):bbG('nota',16)+relDay(ms(x.at),true)}</b><span>${mk||x.extra.mon!=null?esc(bbDay(ms(x.at))):''}${m?avH(m,18):''}</span><button class="sb2" data-act="bbdedit" data-id="${esc(x.id)}" aria-label="Editar">${bbI('edit')}</button></div>${x.extra.txt?`<p>${esc(x.extra.txt)}</p>`:''}${ph.length?`<div class="bbdp n${Math.min(ph.length,4)}">${ph.map(p=>`<button data-act="bbphv" data-p="${esc(p)}">${bbImg(p)}</button>`).join('')}</div>`:''}</div>`}).join(''):'<p class="note" style="margin:0 6px">Ainda vazio. Junta uma nota, uma foto ou marca um marco.</p>');
  return h}
function vBbPapeis(){const ps=bbPapers(),b=bbBirth(),done=ps.filter(x=>bbChk(x.k)).length,my=bbMyPapers(),md=my.filter(x=>x.extra.done).length,ids=bbPx().ids||{},nid=BBIDS.filter(([k])=>ids[k]).length,nf=bbFiles().length;
  return `<div class="acd" style="margin-bottom:12px"><button class="arow" data-act="bbtab" data-k="docs">${bbTl('cartao','ta')}<span class="atx"><b>Documentos e números</b><small class="bbzsm">${nid||nf?[nid?nid+(nid===1?' número':' números'):'',nf?nf+(nf===1?' ficheiro':' ficheiros'):''].filter(Boolean).join(' · '):'CC, utente, NISS, NIF e ficheiros'}</small></span><span class="av2">${bbI('chevr')}</span></button></div>
  <div class="hero" style="margin-bottom:12px"><p class="big">${done}/${ps.length} tratados</p><span class="note">${bbPre()?'Prazos previstos a partir da data prevista do parto; ficam certos quando marcarem o nascimento. ':'Prazos contados a partir do nascimento. '}Confirmados em gov.pt, Segurança Social e Portal das Finanças. Marca o que já está feito: fica visto para os dois.</span><div class="pbar"><i style="width:${Math.round(done/ps.length*100)}%"></i></div></div>
  <div class="list bbcl">${ps.map(x=>bbChkRow(x,b,'p')).join('')}</div>
  <h2 style="justify-content:space-between"><span>Os vossos papéis${my.length?` <span class="n">${md}/${my.length}</span>`:''}</span><button class="link" data-act="bbzpn" style="padding:0 6px;min-height:0">+ Papel</button></h2>
  ${my.length?`<div class="list bbcl">${my.map(bbPaperRow).join('')}</div>`:`<button class="bbzempty" data-act="bbzpn">Juntem outros papéis, com prazo, link e notas</button>`}<div class="bbpad"></div>`}
// avisos que aparecem nos registos: consultas, vacinas e prazos nos próximos 7 dias
function bbUpcoming(){const b=bbBirth();if(b==null)return [];const out=[];
  for(const [x,ic] of [...BBC.map(x=>[x,'saude']),...BBR.map(x=>[x,'saude']),...bbVacs().map(x=>[x,'vacina']),...bbVacsX().map(x=>[x,'vacina']),...bbPapers().filter(x=>x.dl).map(x=>[x,'doc'])]){const st=bbState(x,b);if(!st.c&&!st.ap&&st.dd!=null&&st.dd>=-3&&st.dd<=7)out.push({x,ic,st})}
  const t0=dayStart(Date.now());for(const a of bbApptNext())if(dayStart(ms(a.at))-t0<=7*DAY)out.push({x:{t:a.title},ic:'saude',tab:'consultas',st:{due:ms(a.at),txt:bbApWhen(a)+(a.location?' · '+a.location:'')}});
  for(const p of bbMyPapers()){const st=bbPaperSt(p);if(!p.extra.done&&st.dd!=null&&st.dd>=-3&&st.dd<=7)out.push({x:{t:p.title},ic:'doc',st})}
  return out.sort((a,b)=>a.st.due-b.st.due)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!b.dataset.act.startsWith('bb'))return;const a=b.dataset.act,d=b.dataset;
  switch(a){
    case 'bbborn':{const p=BB();return sheet(shHead(esc(p.title)+' nasceu!')+`<div class="row2"><div><label class="f" for="bbbd">Dia</label><input id="bbbd" type="date" value="${ymd(Date.now())}"></div><div><label class="f" for="bbbt">Hora (opcional)</label><input id="bbbt" type="time"></div></div><p class="note" style="margin-top:10px">Vacinas, consultas e prazos passam a ser contados a partir deste dia.</p><p class="err" id="bbberr" role="alert"></p><div class="actions"><button class="btn y" data-act="bbbornok">Confirmar</button></div>`)}
    case 'bbbornok':{const dv=$('#bbbd').value,tv=$('#bbbt').value;if(!dv)return $('#bbberr').textContent='Escolhe o dia.';const t=fromYmd(dv,'12:00');if(t>Date.now()+DAY)return $('#bbberr').textContent='O dia não pode ser no futuro.';
      const p=snap(BB());p.at=toIso(t);p.all_day=true;p.extra={...p.extra,born:true,...(tv?{bt:tv}:{})};put(p,true);
      if(!bbMk('nasceu'))put({id:rid(),kind:'baby',title:'Nascimento',at:toIso(t),alerts:[],extra:{t:'diary',mk:'nasceu',txt:tv?'Nasceu às '+tv+'.':'',ph:[]}},true);
      closeSheet();toast('Parabéns! Datas recalculadas a partir de '+bbDay(t));return}
    case 'bbtab':S.bbTab=d.k;lset('bbtab',d.k);window.scrollTo(0,0);return render();
    case 'bbsex':{const p=snap(BB());p.extra={...p.extra,sex:d.k};put(p,true);return render()}
    case 'bbgk':S.bbG=d.k;return render();
    case 'bbgrow':return bbGrowSheet(d.id);
    case 'bbgsave':return bbGrowSave(d.id);
    case 'bballc':S.bbAllC=!S.bbAllC;return render();
    case 'bbchk':{const c=bbChk(d.k);if(c){const old=snap(c);S.items.delete(c.id);OB[c.id]={op:'del',g:++G};persist();flushSoon();render();return toast('Desmarcado',()=>{S.items.set(old.id,old);OB[old.id]={op:'up',g:++G};persist();flushSoon();render()})}
      bbChkSet(d.k,d.t);render();return toast('Feito · toca no texto para mudar a data')}
    case 'bbchkd':return bbChkSheet(d.k,d.t);
    case 'bbchks':bbChkSet(d.k,d.t,$('#bbcd').value,$('#bbcn').value.trim());closeSheet();return toast('Guardado');
    case 'bbchkx':{const c=bbChk(d.k);if(c){S.items.delete(c.id);OB[c.id]={op:'del',g:++G};persist();flushSoon()}closeSheet();return toast('Desmarcado')}
    case 'bbcal':{const x=[...BBC,...BBR].find(y=>y.k===d.k),bt=bbBirth();if(!x||bt==null)return;const due=bbDue(bt,x),p=lp(Math.max(due,Date.now()+DAY));
      return bbApSheet(null,{ty:BBR.includes(x)?'exame':'cons',k:x.k,title:x.t,at:lt(p.y,p.m,p.d,9,30),ev:true})}
    case 'bbtask':{const x=bbPapers().find(y=>y.k===d.k);if(!x)return;return editor('task',null,{title:x.t,notes:[x.s,x.url].filter(Boolean).join('\n'),...(x.due?{at:toIso(dayStart(x.due)),all_day:true}:{})})}
    case 'bbdnew':return bbDiarySheet({});
    case 'bbdedit':return bbDiarySheet({id:d.id});
    case 'bbmk':return bbDiarySheet(d.id?{id:d.id}:{mk:d.k});
    case 'bbmon':return bbDiarySheet(d.id?{id:d.id}:{mon:+d.n});
    case 'bbphadd':return $('#bbdf').click();
    case 'bbphx':if(!BBD)return;if(d.i!=null)BBD.keep.splice(+d.i,1);else{const f=BBD.files.splice(+d.n,1)[0];if(f)URL.revokeObjectURL(f.u)}return bbPhDraw();
    case 'bbdsave':return bbDiarySave();
    case 'bbddel':return bbDiaryDel(d.id);
    case 'bbphv':return bbPhView(d.p);
  }
});
document.addEventListener('change',async e=>{if(e.target.id!=='bbdf'||!BBD)return;const fs=[...e.target.files].slice(0,4-BBD.keep.length-BBD.files.length);e.target.value='';const err=$('#bbderr');
  for(const f of fs){try{const bl=await bbShrink(f,1600);BBD.files.push({b:bl,u:URL.createObjectURL(bl)})}catch(x){if(err)err.textContent=x.message}}bbPhDraw()});
