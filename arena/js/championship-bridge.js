/* Bridge V14.1 — engine V12.14.9 stays authoritative. */
(function(){
'use strict';
let session=null, goals=[], ended=false, loadedImages=[null,null], preparing=false,starting=false;
const identityIds=i=>['team'+i,'file'+i,'neonColor'+i,'neonColor'+i+'Second','neonColor'+i+'Third','neonTricolor'+i];
const championship=()=>session?.kind==='championship';
const configOnly=()=>session?.kind==='settings';
const playing=()=>Boolean(running||finalCoast||sideChange||periodBanner||goalAnim||restartUntil||ArenaAudio.waiting);
function image(data){return new Promise((resolve,reject)=>{if(!data){resolve(null);return}const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Escudo não pôde ser carregado'));im.src=data})}
function enforce(){if(!session)return;
 if(!['neon','neon2','neon3'].includes($('classicVisual').value))$('classicVisual').value='neon';
 if(championship()){if($('mode').value==='penalty')$('mode').value='football';$('extra').checked=false;$('penEnabled').checked=!!session.knockout;}
 for(let i=0;i<2;i++){const t=session.teams[i];if(!t)continue;$('team'+i).value=t.name;$('team'+i).oninput({target:$('team'+i)});for(let j=0;j<3;j++)$('neonColor'+i+['','Second','Third'][j]).value=t.colors[j]||'#ffffff';$('neonTricolor'+i).checked=t.colors.length===3;colors[i]=t.colors[0];if(loadedImages[i])setCrest(i,loadedImages[i]);else clearCrest(i)}
 neonRefs=[undefined,undefined];settings();syncNeonLayout();buildNeonCrowdSvg();grassStatus();draw();
}
function lockControls(v){if(!session)return;
 for(let i=0;i<2;i++)if(session.teams[i])for(const id of identityIds(i))$(id).disabled=true;
 if(championship()){for(const id of ['extra','penEnabled','extraDuration'])$(id).disabled=true;const o=$('mode').querySelector('option[value="penalty"]');if(o){o.disabled=true;o.hidden=true}}
 if(configOnly())for(const id of ['start','n2Play','reset'])$(id).disabled=true;
 if(ended){$('start').disabled=true;$('reset').disabled=true;$('settingsPanel').hidden=true;for(const id of ['neonSettingsBtn','n2Settings','n2Play'])if($(id))$(id).disabled=true}
}
const oldRestore=restoreState;
restoreState=async function(data){const clean=JSON.parse(JSON.stringify(data));if(clean.values&&!['neon','neon2','neon3'].includes(clean.values.classicVisual))clean.values.classicVisual='neon';await oldRestore(clean);if(session&&!preparing)enforce();};
// The stadium is a season-owned value; the base engine remains responsible for drawing it.
const baseGrassCurrent=grassCurrent,baseGrassStart=grassStart,baseGrassStatus=grassStatus;
const fixedGrass=()=>{const t=session?.stadium;return championship()&&t?{pattern:t.pattern,palette:t.palette,contrast:t.contrast,texture:t.texture}:null};
grassCurrent=function(){return fixedGrass()||baseGrassCurrent()};
grassStatus=function(){baseGrassStatus();const t=fixedGrass();if(t){$('grassStatus').textContent='Estádio de '+session.teams[0].name+' · '+grassLabel(t)+' · fixo na temporada';for(const id of GRASS_CONTROLS)$(id).disabled=true}};
grassStart=function(now){const t=fixedGrass();if(!t)return baseGrassStart(now);grassMatch=Object.freeze(t);grassLast=grassMatch;grassAnnounceUntil=now+5500;grassStatus()};
const oldStart=$('start').onclick;
$('start').onclick=async function(e){if(configOnly()||preparing||ended||starting||playing())return;if(!championship())return oldStart.call(this,e);if($('mode').value==='penalty')return;$('extra').checked=false;$('penEnabled').checked=!!session.knockout;starting=true;$('start').disabled=true;
try{session.stadium=await window.parent.ArenaManager.ensureStadium(session.token,fixedGrass()||grassResolve(grassPrefs(),true),[0,1].map(i=>balls.filter(p=>p.i===i).map(p=>p.number)));grassStatus();return await oldStart.call(this,e)}catch(err){$('notice').textContent='Não foi possível iniciar: '+err.message;if(session.automatic)throw err}finally{starting=false;if(!playing()&&!ended)$('start').disabled=false}};

// Both save buttons must persist to the same season/global record.
$('savePrefs').onclick=async()=>{if(!session)return;const button=$('savePrefs');button.disabled=true;try{await window.parent.ArenaManager.saveSettings(session.token);backupMessage('Configurações salvas no campeonato / padrão selecionado.')}catch(e){backupMessage('Não foi possível salvar: '+e.message)}finally{button.disabled=false}};
$('restorePrefs').onclick=async()=>{if(!session)return;try{const data=window.parent.ArenaManager.savedSettings(session.token);if(!data)throw Error('Nenhuma configuração salva neste escopo.');await restoreState(data);lockControls(false);backupMessage('Configuração salva restaurada.')}catch(e){backupMessage('Não foi possível restaurar: '+e.message)}};
window.ArenaChampionship={
 async prepare(data){if(session)throw Error('Arena já preparada');preparing=true;session=JSON.parse(JSON.stringify(data));try{
 loadedImages=await Promise.all(session.teams.map(t=>image(t?.crest)));
 if(session.template){await restoreState(session.template)}else if(championship())$('mode').value='football';
 $('classicVisual').value=['neon','neon2','neon3'].includes(session.visual)?session.visual:'neon';if(championship()||!session.template?.values?.neonTitle)$('neonTitle').value=session.title||'ARENA CAMPEONATOS';enforce();lockControls(false);if(configOnly()){$('settingsPanel').hidden=false;$('neonSettingsBtn').click();for(const id of ['start','n2Play','reset'])$(id).disabled=true;}
 }finally{preparing=false}},
 async prepareAudio(){if(!session?.automatic)return {ok:true};if((!opt.sound&&!opt.voice)||Number($('volume').value)===0)return {ok:true};const shared=window.parent.ArenaManager.getAudioContext(session.token);if(!ArenaAudio.context&&shared)audio=shared;let timer;try{const loaded=await Promise.race([ArenaAudio.recover(true).then(async()=>{if(ArenaAudio.missingRequired.length)await ArenaAudio.retryMissing();return true}),new Promise(resolve=>timer=setTimeout(()=>resolve(false),25000))]);if(!loaded)return {ok:false,message:'Áudios ainda carregando. Toque em Ativar / tentar áudio para aguardar novamente.'};const ctx=ArenaAudio.context;if(!ctx||ctx.state!=='running')return {ok:false,message:'O navegador bloqueou o áudio. Toque em Ativar / tentar áudio.'};const missing=ArenaAudio.missingRequired;if(missing.length)return {ok:false,message:'Áudios essenciais ausentes: '+missing.join(', ')+'. Verifique a conexão e toque em Ativar / tentar áudio.'};return {ok:true}}finally{clearTimeout(timer)}},
 releaseAudio(){ArenaAudio.release()},
 async startAutomatic(){if(!championship()||!session.automatic||preparing||ended||playing())throw Error('Partida automática indisponível.');$('asMode').value='off';await $('start').onclick();if(!playing())throw Error('O motor não iniciou a partida.');},
 short(i){return session?.teams[i]?.short||null},
 roster(objects){if(!session)return;for(let i=0;i<2;i++){const t=session.teams[i];if(!t)continue;const ps=objects.filter(p=>p.i===i),ns=ArenaMatchCore.allocate(t.players,ps);ps.forEach((p,k)=>{p.number=ns[k]})}},
 goal(who,own,actor,number){if(!championship()||ended)return;const minute=Math.max(0,Math.min(90,Number.parseInt($('clock').textContent,10)||0));goals.push({who,own:Boolean(own),minute,number:Number.isInteger(number)?number:null})},
 reset(){if(!ended)goals=[]},lock:lockControls,isChampionship:championship,
 finish(){if(!championship()||ended)return;ended=true;lockControls(true);const statistics={};for(const k of ArenaMatchCore.keys)if(Array.isArray(stats?.[k]))statistics[k]=stats[k].slice();const payload={penalties:session.knockout&&pen&&stage==='penEnd'?pen.results.map(r=>r.filter(Boolean).length):null,scores:scores.slice(),goals:goals.map(g=>({...g})),statistics,mode:$('mode').value};try{window.parent.ArenaManager.receive(session.token,payload)}catch(e){$('notice').textContent='Falha de comunicação com o campeonato: '+e.message}},
 template(){if(playing()||ended||preparing||starting)throw Error('Salve os ajustes antes de iniciar uma partida.');return ArenaMatchCore.template(getState(),!championship())},isPlaying:playing
};
})();
