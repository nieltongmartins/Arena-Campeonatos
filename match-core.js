/* Arena Campeonatos V14.1 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaMatchCore=api})(globalThis,function bridgeFactory(){
 const keys=['possession','touches','shots','on','defense','posts','passes','assist','sprints','max','fouls','foulsWon','penalties','penaltyGoals','freeKickGoals'];
 function allocate(players,slots){
 // Engine numbers define the actual formation. Registry names never reorder shirts.
 const used=new Set();return slots.map(slot=>{let n=slot.keeper?1:slot.number;if(!Number.isInteger(n)||n<1||n>99||used.has(n))n=Array.from({length:99},(_,i)=>i+1).find(x=>x!==1&&!used.has(x));if(n==null)throw Error('Sem número livre');used.add(n);return n});
 }
 function makeResult(f,teams,p){
 if(!p||!Array.isArray(p.scores)||p.scores.length!==2||!p.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=999)||!Array.isArray(p.goals)||!['football','classic','toto'].includes(p.mode))throw Error('Resultado da arena inválido');
 const ids=[f.home,f.away],counts=[0,0];
 const goals=p.goals.map(g=>{if(![0,1].includes(g.who)||typeof g.own!=='boolean'||!Number.isInteger(g.minute)||g.minute<0||g.minute>90)throw Error('Evento de gol inválido');counts[g.who]++;return{minute:g.minute,teamId:ids[g.who],number:Number.isInteger(g.number)&&g.number>=1&&g.number<=99?g.number:null,ownGoal:g.own}});
 if(counts.some((n,i)=>n!==p.scores[i]))throw Error('Placar e eventos de gol não conferem; resultado não gravado.');
 const statistics={};for(const k of keys){const v=p.statistics?.[k];if(Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0))statistics[k]=v.map(x=>Math.round(x*100)/100)}
 return{home:p.scores[0],away:p.scores[1],...(p.penalties?{penalties:p.penalties.slice()}:{}),goals,finishedAt:new Date().toISOString(),mode:p.mode,statistics,source:'arena-v14.1'};
 }
 function template(data,preserveIdentity=false){const copy=JSON.parse(JSON.stringify(data));if(copy.version!==5||!copy.values||typeof copy.values!=='object')throw Error('Configuração da arena inválida');if(!preserveIdentity)for(const k of Object.keys(copy.values))if(/^(team[01]|neonColor[01](Second|Third)?|neonTricolor[01])$/.test(k))delete copy.values[k];if(!preserveIdentity)copy.images=[null,null];if(!['neon','neon2','neon3'].includes(copy.values.classicVisual))copy.values.classicVisual='neon';return copy}
 return{allocate,makeResult,template,keys};
});
