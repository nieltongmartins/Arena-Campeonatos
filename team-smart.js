/* Busca de escudos e extração de paleta, sem chave privada. */
(function(){
'use strict';
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
async function search(q,{language='pt'}={}){
 if(!['pt','en'].includes(language))throw Error('Idioma inválido.');
 const api=new URL('https://'+language+'.wikipedia.org/w/api.php');
 api.search=new URLSearchParams({action:'query',generator:'search',gsrsearch:q+(language==='en'?' football club':' futebol clube'),gsrlimit:'8',prop:'pageimages',piprop:'original|thumbnail',pithumbsize:'600',pilicense:'any',format:'json',origin:'*'});
 const r=await fetch(api,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Busca indisponível.');
 const data=await r.json();if(data.error)throw Error(data.error.info);
 return Object.values(data.query?.pages||{}).filter(p=>p.original?.source||p.thumbnail?.source).sort((a,b)=>a.index-b.index).map(p=>({name:p.title,url:p.original?.source||p.thumbnail.source,thumb:p.thumbnail?.source||p.original.source,page:'https://'+language+'.wikipedia.org/?curid='+p.pageid}));
}
function palette(data){
 const bins=new Map();for(let i=0;i<data.length;i+=4){if(data[i+3]<160)continue;const rgb=[data[i],data[i+1],data[i+2]],k=rgb.map(v=>Math.min(7,Math.floor(v/32))).join(',');const b=bins.get(k)||[0,0,0,0];b[0]++;for(let j=0;j<3;j++)b[j+1]+=rgb[j];bins.set(k,b);}
 const sorted=[...bins.values()].sort((a,b)=>b[0]-a[0]);const chosen=[];for(const b of sorted){const c=b.slice(1).map(v=>Math.round(v/b[0]));if(chosen.every(x=>Math.hypot(...x.map((v,i)=>v-c[i]))>75))chosen.push(c);if(chosen.length===3)break;}
 return chosen.map(c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join(''));
}
async function process(source,maxSize=1024){
 const img=new Image();img.crossOrigin='anonymous';await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Tempo de carregamento excedido.')),15000);img.onload=()=>{clearTimeout(timer);resolve()};img.onerror=()=>{clearTimeout(timer);reject(Error('Imagem não acessível. Importe o arquivo manualmente.'))};img.src=source;});
 const scale=Math.min(1,Math.min(1024,Math.max(128,maxSize))/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);const crest=canvas.toDataURL('image/png');if(crest.length>=4000000)throw Error('Imagem grande demais.');const sample=document.createElement('canvas');sample.width=sample.height=128;const sc=sample.getContext('2d');sc.drawImage(canvas,0,0,128,128);return {crest,colors:palette(sc.getImageData(0,0,128,128).data),width:canvas.width,height:canvas.height,originalWidth:img.naturalWidth,originalHeight:img.naturalHeight,canvas};
}
function mount(root,initial){
 const form=root.closest('form'),name=form.elements.name,short=form.elements.short,file=form.elements.crest,submit=form.querySelector('[type=submit]');let current=initial||'',processed=null,seq=0;
 const box=document.createElement('section');box.className='tile';box.innerHTML='<h3>Cadastro inteligente</h3><div class="actions"><button type="button" data-find>Buscar escudo</button><button type="button" class="secondary" data-url>Usar URL</button><button type="button" class="secondary" data-colors>Detectar cores</button></div><p data-status class="muted" role="status"></p><div data-results class="grid"></div><img data-preview alt="Prévia do escudo; clique para capturar uma cor" style="max-width:130px;max-height:130px;cursor:crosshair" hidden><label>Cor a capturar<select data-target><option value="color1">Principal</option><option value="color2">Secundária</option><option value="color3">Terciária</option></select></label><small>Confira se a imagem é o escudo correto. As cores são editáveis.</small>';
 root.prepend(box);const $=s=>box.querySelector(s),status=$('[data-status]'),results=$('[data-results]'),preview=$('[data-preview]');
 function show(){preview.hidden=!current;if(current)preview.src=current;else preview.removeAttribute('src');}
 function apply(colors){colors.forEach((c,i)=>{form.elements['color'+(i+1)].value=c;});if(colors.length===3)form.elements.third.checked=true;}
 async function load(src,auto=true){const token=++seq;submit.disabled=true;status.textContent='Analisando imagem…';try{const p=await process(src);if(token!==seq||!box.isConnected)return;processed=p;current=p.crest;form.elements.removeCrest.checked=false;file.value='';show();if(auto)apply(p.colors);status.textContent='Escudo: '+p.width+' × '+p.height+(Math.min(p.width,p.height)<256?' · resolução baixa':'')+'. Confira as cores.';}catch(e){if(token===seq)status.textContent=e.message;}finally{if(token===seq&&box.isConnected)submit.disabled=false;}}
 $('[data-find]').onclick=async()=>{const q=name.value.trim();if(!q){status.textContent='Digite o nome da equipe.';return;}const token=++seq;submit.disabled=true;results.replaceChildren();status.textContent='Buscando possíveis escudos…';try{const rows=await search(q);if(token!==seq||!box.isConnected)return;for(const row of rows){const b=document.createElement('button');b.type='button';b.className='secondary';const img=document.createElement('img');img.src=row.thumb;img.alt='';img.style.cssText='width:70px;height:70px;object-fit:contain;display:block;margin:auto';b.append(img,document.createTextNode(row.name));b.onclick=()=>{if(!short.value)short.value=normalize(q).replace(/[^a-z0-9]/g,'').slice(0,3).toUpperCase();load(row.url);};results.append(b);}status.textContent=rows.length?'Selecione o escudo correto. Resultados da Wikipédia podem incluir outras imagens.':'Nenhum resultado. Use URL ou arquivo.';}catch(e){if(token===seq)status.textContent='Busca falhou: '+e.message;}finally{if(token===seq&&box.isConnected)submit.disabled=false;}};
 $('[data-url]').onclick=()=>{const u=prompt('URL HTTPS da imagem');if(!u)return;try{if(new URL(u).protocol!=='https:')throw Error();load(u);}catch{status.textContent='Informe uma URL HTTPS válida.';}};
 $('[data-colors]').onclick=()=>{if(current)load(current);else status.textContent='Selecione um escudo primeiro.';};
 file.addEventListener('change',()=>{const f=file.files[0];if(!f)return;if(f.size>10000000){status.textContent='Arquivo deve ter até 10 MB.';file.value='';return;}const u=URL.createObjectURL(f);file.value='';load(u).finally(()=>URL.revokeObjectURL(u));});
 preview.onclick=async e=>{if(!processed){if(current)await load(current,false);return;}const rect=preview.getBoundingClientRect(),x=Math.min(processed.width-1,Math.max(0,Math.floor((e.clientX-rect.left)*processed.width/rect.width))),y=Math.min(processed.height-1,Math.max(0,Math.floor((e.clientY-rect.top)*processed.height/rect.height)));const p=processed.canvas.getContext('2d').getImageData(x,y,1,1).data;if(p[3]<160)return;const k=$('[data-target]').value;form.elements[k].value='#'+Array.from(p.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');if(k==='color3')form.elements.third.checked=true;};
 form.elements.removeCrest.addEventListener('change',()=>{if(form.elements.removeCrest.checked){++seq;current='';processed=null;file.value='';submit.disabled=false;show();}});show();
 return ()=>current;
}
window.ArenaTeamSmart={mount,palette,search,process};
})();