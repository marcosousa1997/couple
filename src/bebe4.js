/* ---------- bebé: cor, textura e foto do cocó ----------
   Na fralda (extra.t = 'diaper'): extra.cor, extra.tex, extra.ph = [caminhos no Storage], extra.keep = guardar as fotos.
   As fotos das fraldas apagam-se sozinhas ao fim de 30 dias (a não ser que guardem), na primeira abertura do Bebé com internet. */
const BBCOR=[['amarelo','Amarelo','#d9a520'],['verde','Verde','#6f8f2a'],['castanho','Castanho','#8b5a2b'],['preto','Preto (mecónio)','#2b2622'],['palido','Pálido ou branco','#efe9da'],['sangue','Com sangue','#b3261e']];
const BBTEX=[['liquido','Líquido'],['mole','Mole'],['duro','Duro']];
const bbCorAlert=c=>c==='palido'||c==='sangue';
const bbCorN=k=>{const c=BBCOR.find(x=>x[0]===k);return c?c[1].toLowerCase():''};
const BBSNS='Fala com o pediatra ou liga para o SNS 24 (808 24 24 24).';
function bbDiaDet(id){const x=S.items.get(id);if(!x)return;const e=x.extra||{},ph=e.ph||[],ask=lget('bbdask')!=='0';
  sheet(shHead('Como era o cocó?')+`<div class="bbcor">${BBCOR.map(([k,l,c])=>`<button data-act="bbdcor" data-id="${esc(id)}" data-k="${k}" aria-pressed="${e.cor===k}"><i style="background:${c}"></i>${l}</button>`).join('')}</div>
  ${bbCorAlert(e.cor)?`<div class="bbwarn"><b>${bbG('aviso',17)}${e.cor==='palido'?'Cocó pálido ou branco':'Cocó com sangue'}</b><span>${BBSNS}</span><a class="sbtn" href="tel:808242424">Ligar SNS 24</a></div>`:''}
  <label class="f">Textura</label><div class="seg bbseg">${BBTEX.map(([k,l])=>`<button data-act="bbdtex" data-id="${esc(id)}" data-k="${k}" aria-pressed="${e.tex===k}">${l}</button>`).join('')}</div>
  <label class="f">Foto (opcional)</label><div class="bbphs" data-bbph="1">${ph.map((p,i)=>`<span class="bbpt"><button class="bbptv" data-act="bbphv" data-p="${esc(p)}">${bbImg(p)}</button><button data-act="bbdphx" data-id="${esc(id)}" data-i="${i}" aria-label="Apagar foto">${bbI('x')}</button></span>`).join('')}${ph.length<3?`<button class="bbpadd" data-act="bbdphadd" data-id="${esc(id)}" aria-label="Tirar foto">${bbG('foto',22)}</button>`:''}</div><input type="file" id="bbdpf" data-id="${esc(id)}" accept="image/*" capture="environment" hidden>
  ${ph.length?`<label class="tgl"><span>Guardar as fotos<small>Senão apagam-se ao fim de 30 dias</small></span><input type="checkbox" data-act="bbdkeep" data-id="${esc(id)}"${e.keep?' checked':''}><i></i></label>`:`<p class="note" style="margin-top:8px">Útil para mostrar ao pediatra. As fotos ficam só para a vossa casa e apagam-se ao fim de 30 dias.</p>`}
  <p class="err" id="bbdperr" role="alert"></p>
  <div class="actions"><button class="btn" data-act="bbdask" style="flex:1">${ask?'Não perguntar mais':'Perguntar sempre'}</button><button class="btn y" data-act="close">Feito</button></div>`);bbUrls(ph)}
function bbDiaSet(id,patch){const x=S.items.get(id);if(!x)return null;const n=snap(x);n.extra={...n.extra,...patch};put(n,true);return n}
async function bbDiaPhoto(id,file){const x=S.items.get(id),hh=(meM()||{}).household_id,err=$('#bbdperr');if(!x)return;
  if(!sb||!session||!navigator.onLine||!hh){if(err)err.textContent='Para guardar a foto é preciso estar com internet.';return}
  try{const bl=await bbShrink(file,1400),p=`${hh}/${id}-${rid()}.jpg`;const{error}=await sb.storage.from('bebe').upload(p,bl,{contentType:'image/jpeg',upsert:false});if(error)throw error;
    S.bbU[p]={u:URL.createObjectURL(bl),exp:Date.now()+3500000};const y=S.items.get(id);bbDiaSet(id,{ph:[...((y.extra&&y.extra.ph)||[]),p]});bbDiaDet(id);toast('Foto guardada')}
  catch(e){if(err)err.textContent='Não consegui guardar a foto ('+(e.message||e)+').'}}
// limpeza das fotos de fraldas com mais de 30 dias
let bbGC=false;
function bbPhotoGC(){if(bbGC||!sb||!session||!navigator.onLine)return;bbGC=true;
  const old=all('baby').filter(x=>bbt(x)==='diaper'&&((x.extra&&x.extra.ph)||[]).length&&!x.extra.keep&&ms(x.at)<Date.now()-30*DAY);if(!old.length)return;
  sb.storage.from('bebe').remove(old.flatMap(x=>x.extra.ph)).then(({error})=>{if(error)return;old.forEach(x=>bbDiaSet(x.id,{ph:[]}))},()=>{})}
// aviso nos registos: cocó pálido ou com sangue nas últimas 48 horas
function bbDiaWarn(){const x=BL().find(y=>bbt(y)==='diaper'&&ms(y.at)>Date.now()-2*DAY&&bbCorAlert(y.extra.cor));if(!x)return '';
  return `<div class="bbwarn"><b>${bbG('aviso',17)}${x.extra.cor==='palido'?'Cocó pálido ou branco':'Cocó com sangue'} ${relDay(ms(x.at),true).toLowerCase()} às ${hm(ms(x.at))}</b><span>${BBSNS}</span><a class="sbtn" href="tel:808242424">Ligar SNS 24</a></div>`}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!b.dataset.act.startsWith('bbd'))return;const a=b.dataset.act,d=b.dataset;
  switch(a){
    case 'bbdcor':{const x=S.items.get(d.id),k=x&&x.extra.cor===d.k?null:d.k;bbDiaSet(d.id,{cor:k});return bbDiaDet(d.id)}
    case 'bbdtex':{const x=S.items.get(d.id),k=x&&x.extra.tex===d.k?null:d.k;bbDiaSet(d.id,{tex:k});return bbDiaDet(d.id)}
    case 'bbdphadd':{const f=$('#bbdpf');if(f)f.click();return}
    case 'bbdphx':{const x=S.items.get(d.id);if(!x)return;const ph=[...(x.extra.ph||[])],[p]=ph.splice(+d.i,1);bbDiaSet(d.id,{ph});if(p&&sb)sb.storage.from('bebe').remove([p]).then(()=>{},()=>{});return bbDiaDet(d.id)}
    case 'bbdkeep':bbDiaSet(d.id,{keep:b.checked});return toast(b.checked?'Fotos guardadas':'As fotos apagam-se ao fim de 30 dias');
    case 'bbdask':{const on=lget('bbdask')==='0';lset('bbdask',on?'1':'0');b.textContent=on?'Não perguntar mais':'Perguntar sempre';return toast(on?'Pergunta depois de cada cocó':'Já não pergunta: toca no registo para juntar cor ou foto')}
    case 'bbddet':return bbDiaDet(d.id);
  }
});
document.addEventListener('change',e=>{if(e.target.id!=='bbdpf')return;const f=e.target.files[0],id=e.target.dataset.id;e.target.value='';if(f)bbDiaPhoto(id,f)});
