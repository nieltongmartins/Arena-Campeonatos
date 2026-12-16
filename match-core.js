/* Arena Campeonatos V14.1 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaMatchCore=api})(globalThis,function bridgeFactory(){
 const keys=['possession','touches','shots','on','defense','posts','passes','assist','sprints','max'];
 function allocate(players,slots){
 const registered=players.map(p=>p.number),used=new Set(),reserved=new Set(registered),keeper=slots.findIndex(p=>p.keeper),out=Array(slots.length).fill(null);
 if(keeper>=0&&registered.length){const n=reserved.has(1)?1:registered.at(-1);out[keeper]=n;used.add(n)}
 const queue=registered.filter(n=>!used.has(n));
 for(let i=0;i<slots.length;i++){if(out[i]!==null||i===keeper)continue;if(queue.length){out[i]=queue.shift();used.add(out[i])}}
 for(let i=0;i<slots.length;i++){if(out[i]!==null)continue;let n=slots[i].number;if(!Number.isInteger(n)||n<1||n>99||used.has(n)||reserved.has(n)){n=Array.from({length:99},(_,j)=>j+1).find(x=>!used.has(x)&&!reserved.has(x))}if(n==null)throw Error('Sem número livre');out[i]=n;used.add(n)}
 return out;
 }
 function makeResult(f,teams,p){
 if(!p||!Array.isArray(p.scores)||p.scores.length!==2||!p.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=999)||!Array.isArray(p.goals)||!['football','classic','toto'].includes(p.mode))throw Error('Resultado da arena inválido');
 const ids=[f.home,f.away],counts=[0,0];
 const goals=p.goals.map(g=>{if(![0,1].includes(g.who)||typeof g.own!=='boolean'||!Number.isInteger(g.minute)||g.minute<0||g.minute>90)throw Error('Evento de gol inválido');counts[g.who]++;const t=teams.find(t=>t.id===ids[g.own?1-g.who:g.who]);return{minute:g.minute,teamId:ids[g.who],number:t?.players.some(x=>x.number===g.number)?g.number:null,ownGoal:g.own}});
 if(counts.some((n,i)=>n!==p.scores[i]))throw Error('Placar e eventos de gol não conferem; resultado não gravado.');
 const statistics={};for(const k of keys){const v=p.statistics?.[k];if(Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0))statistics[k]=v.map(x=>Math.round(x*100)/100)}
 return{home:p.scores[0],away:p.scores[1],...(p.penalties?{penalties:p.penalties.slice()}:{}),goals,finishedAt:new Date().toISOString(),mode:p.mode,statistics,source:'arena-v14.1'};
 }
 function template(data){const copy=JSON.parse(JSON.stringify(data));if(copy.version!==5||!copy.values||typeof copy.values!=='object')throw Error('Configuração da arena inválida');for(const k of Object.keys(copy.values))if(/^(team[01]|neonColor[01](Second|Third)?|neonTricolor[01])$/.test(k))delete copy.values[k];copy.images=[null,null];if(!['neon','neon2'].includes(copy.values.classicVisual))copy.values.classicVisual='neon';return copy}
 return{allocate,makeResult,template,keys};
});
