/* Arena V15 — analytics derived from saved fixtures; no invented data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaAnalytics=api})(globalThis,function(){
'use strict';
const keys=['possession','touches','shots','on','defense','posts','passes','assist','sprints','max','fouls','foulsWon','penalties','penaltyGoals','freeKickGoals'];
const ratio=(a,b)=>b?a/b:null;
function summarize(C,s){
 const rules=s.configSnapshot.rules,done=s.fixtures.filter(f=>f.result),rows=s.teams.map(team=>({id:team.id,team,j:0,v:0,e:0,d:0,gp:0,gc:0,pts:0,home:{j:0,pts:0},away:{j:0,pts:0},run:0,winRun:0,bestRun:0,bestWin:0,recent:[],engine:{},samples:{},possessionTime:0,possessionTotal:0})),map=new Map(rows.map(t=>[t.id,t]));
 const summary={games:done.length,total:C.progress(s).total,goals:0,homeWins:0,awayWins:0,draws:0,own:0,unknown:0,largest:null,highest:null,engineGames:0,rows,rounds:[]};
 const rounds=new Map(),ordered=done.slice().sort((a,b)=>a.round-b.round||a.result.finishedAt.localeCompare(b.result.finishedAt)||a.id.localeCompare(b.id));
 for(const f of ordered){const r=f.result,g=r.home+r.away,margin=Math.abs(r.home-r.away),stats=r.statistics||{};
 summary.goals+=g;summary.homeWins+=+(r.home>r.away);summary.awayWins+=+(r.home<r.away);summary.draws+=+(r.home===r.away);summary.own+=r.goals.filter(g=>g.ownGoal).length;summary.unknown+=g-r.goals.length+r.goals.filter(g=>!g.ownGoal&&g.number===null).length;
 if(!summary.highest||g>summary.highest.value)summary.highest={fixture:f,value:g};if(margin>0&&(!summary.largest||margin>summary.largest.value))summary.largest={fixture:f,value:margin};
 const present=keys.filter(k=>Array.isArray(stats[k])&&stats[k].length===2&&stats[k].every(v=>Number.isFinite(v)&&v>=0));if(present.length)summary.engineGames++;
 const bucket=rounds.get(f.round)||{round:f.round,games:0,goals:0,homeWins:0,awayWins:0,draws:0};bucket.games++;bucket.goals+=g;bucket.homeWins+=+(r.home>r.away);bucket.awayWins+=+(r.home<r.away);bucket.draws+=+(r.home===r.away);rounds.set(f.round,bucket);
 for(const [i,id,sc,ag,venue] of [[0,f.home,r.home,r.away,'home'],[1,f.away,r.away,r.home,'away']]){const t=map.get(id),k=sc>ag?'v':sc<ag?'d':'e',pts=rules[k==='v'?'win':k==='e'?'draw':'loss'];t.j++;t[k]++;t.gp+=sc;t.gc+=ag;t.pts+=pts;t[venue].j++;t[venue].pts+=pts;t.run=k==='d'?0:t.run+1;t.winRun=k==='v'?t.winRun+1:0;t.bestRun=Math.max(t.bestRun,t.run);t.bestWin=Math.max(t.bestWin,t.winRun);t.recent.push(pts);if(t.recent.length>5)t.recent.shift();
 for(const key of present){const v=stats[key][i];t.engine[key]=key==='max'?Math.max(t.engine[key]||0,v):(t.engine[key]||0)+v;t.samples[key]=(t.samples[key]||0)+1;}if(present.includes('possession')){t.possessionTime+=stats.possession[i];t.possessionTotal+=stats.possession[0]+stats.possession[1]}}
 }
 for(const t of rows){t.sg=t.gp-t.gc;t.efficiency=ratio(t.pts,t.j*rules.win);t.homeRate=ratio(t.home.pts,t.home.j*rules.win);t.awayRate=ratio(t.away.pts,t.away.j*rules.win);t.recentRate=ratio(t.recent.reduce((a,b)=>a+b,0),t.recent.length*rules.win);t.possession=ratio(t.possessionTime,t.possessionTotal)}
 summary.rounds=[...rounds.values()].sort((a,b)=>a.round-b.round);summary.scorers=C.scorers(s);return summary;
}
function leaders(rows,value,direction='max',eligible=t=>t.j>0){const valid=rows.filter(t=>eligible(t)&&Number.isFinite(value(t)));if(!valid.length)return null;const best=(direction==='min'?Math.min:Math.max)(...valid.map(value));return {value:best,teams:valid.filter(t=>Math.abs(value(t)-best)<1e-9).map(t=>t.team)}}
function evolution(C,s,ids,metric='position'){if(!['position','pts','gp','gc','sg'].includes(metric))throw Error('Indicador inválido');const cup=C.isCup(s),group=s.format==='groups',limit=metric==='position'?(group?C.groupRounds(s):cup?0:C.maxRounds(s)):C.maxRounds(s);const max=Math.max(0,...s.fixtures.filter(f=>f.result&&f.round<=limit).map(f=>f.round));const labels=Array.from({length:max},(_,i)=>i+1),data=ids.filter(id=>s.teams.some(t=>t.id===id)).map(id=>({id,team:s.teams.find(t=>t.id===id),values:[]}));const partial=[];
 for(const round of labels){const fixtures=s.fixtures.filter(f=>f.round===round);partial.push(!fixtures.length||fixtures.some(f=>!f.result)||(!cup&&fixtures.length<Math.floor(s.teams.length/2)));const filter=f=>f.round<=round;let table;if(metric==='position'&&group)table=s.cup.groups.flatMap(g=>C.groupTable(s,g,filter));else table=C.standings(s,filter);for(const line of data){const t=table.find(t=>t.id===line.id);line.values.push(t&&t.j?t[metric]:null)}}
 return {labels,series:data,partial,maxPosition:group?s.cup.groups[0].length:s.teams.length,group};
}
return {summarize,leaders,evolution};
});
