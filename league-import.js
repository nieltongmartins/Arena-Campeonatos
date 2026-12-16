/* V14.4 — public fixture import; no real-world scores are imported. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaLeagueImport=api})(globalThis,function(){
'use strict';
const leagues=[['br.1','Brasileirão Série A','calendar'],['br.2','Brasileirão Série B','calendar'],['en.1','Premier League','split'],['es.1','La Liga','split'],['it.1','Serie A italiana','split'],['de.1','Bundesliga','split'],['fr.1','Ligue 1','split'],['pt.1','Liga Portugal','split'],['nl.1','Eredivisie','split']];
const brazil=[
 ['Atlético-MG','CAM',['CA Mineiro','Atlético Mineiro','Clube Atlético Mineiro'],['#111111','#ffffff']],
 ['Palmeiras','PAL',['SE Palmeiras','Sociedade Esportiva Palmeiras'],['#006437','#ffffff']],
 ['Coritiba','CFC',['Coritiba FBC','Coritiba Foot Ball Club'],['#006b3c','#ffffff']],
 ['Bragantino','RBB',['RB Bragantino','Red Bull Bragantino'],['#ffffff','#d71920']],
 ['Internacional','INT',['SC Internacional','Sport Club Internacional'],['#c8102e','#ffffff']],
 ['Athletico-PR','CAP',['CA Paranaense','Athletico Paranaense','Athletico-PR','Club Athletico Paranaense','Atlético Paranaense'],['#c8102e','#111111']],
 ['Vitória','VIT',['EC Vitória','Esporte Clube Vitória'],['#ca2027','#111111']],
 ['Remo','REM',['Clube do Remo'],['#14285a','#ffffff']],
 ['Fluminense','FLU',['Fluminense FC','Fluminense Football Club'],['#790d35','#006743','#ffffff']],
 ['Grêmio','GRE',['Grêmio FBPA','Grêmio Foot-Ball Porto Alegrense'],['#1497d5','#111111','#ffffff']],
 ['Chapecoense','CHA',['Chapecoense AF','Associação Chapecoense de Futebol'],['#17843e','#ffffff']],
 ['Santos','SAN',['Santos FC','Santos Futebol Clube'],['#ffffff','#111111']],
 ['Corinthians','COR',['SC Corinthians Paulista','Sport Club Corinthians Paulista'],['#111111','#ffffff']],
 ['Bahia','BAH',['EC Bahia','Esporte Clube Bahia'],['#1755a5','#ffffff','#d52532']],
 ['São Paulo','SAO',['São Paulo FC','São Paulo Futebol Clube'],['#ffffff','#e22429','#111111']],
 ['Flamengo','FLA',['CR Flamengo','Clube de Regatas do Flamengo'],['#c8102e','#111111']],
 ['Mirassol','MIR',['Mirassol FC','Mirassol Futebol Clube'],['#f1d026','#168447']],
 ['Vasco','VAS',['CR Vasco da Gama','Vasco da Gama','Club de Regatas Vasco da Gama'],['#111111','#ffffff']],
 ['Botafogo','BOT',['Botafogo FR','Botafogo de Futebol e Regatas'],['#111111','#ffffff']],
 ['Cruzeiro','CRU',['Cruzeiro EC','Cruzeiro Esporte Clube'],['#1753ac','#ffffff']]
];
const normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const alias=new Map(brazil.flatMap(a=>[a[0],...a[2]].map(n=>[normalize(n),a])));
const canonical=(name,isBrazil)=>isBrazil?(alias.get(normalize(name))?.[0]||name):name;
function urlFor(code,year){const l=leagues.find(x=>x[0]===code);if(!l||!Number.isInteger(year)||year<2010||year>2200)throw Error('Liga ou ano inválido.');const folder=l[2]==='calendar'?String(year):year+'-'+String(year+1).slice(-2);return 'https://raw.githubusercontent.com/openfootball/football.json/master/'+folder+'/'+code+'.json'}
async function fetchSchedule(code,year){const url=urlFor(code,year),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{const res=await fetch(url,{signal:controller.signal,cache:'no-cache'});if(!res.ok)throw Error(res.status===404?'Temporada não disponível nessa fonte. Use um arquivo JSON ou escolha outra temporada.':'Fonte indisponível: '+res.status);return await res.json()}finally{clearTimeout(timer)}}
function parse(raw){if(!raw||!Array.isArray(raw.matches)||!raw.matches.length||raw.matches.length>1560)throw Error('Tabela JSON inválida ou vazia.');const names=new Set(),matches=raw.matches.map(m=>{const match=String(m.round).match(/^(?:Matchday|Round|Rodada|Jornada|Spieltag|Giornata)\s+(\d+)$/i),round=Number.isInteger(m.round)?m.round:match?Number(match[1]):NaN;const a=typeof m.team1==='string'?m.team1.trim():'',b=typeof m.team2==='string'?m.team2.trim():'';if(!Number.isInteger(round)||round<1||round>80||!a||!b||a.length>100||b.length>100||normalize(a)===normalize(b))throw Error('Confronto ou rodada incompatível com pontos corridos.');names.add(a);names.add(b);return {round,home:a,away:b};});if(names.size<2||names.size>40)throw Error('São necessárias de 2 a 40 equipes.');const n=names.size,legs=matches.length===n*(n-1)?2:matches.length===n*(n-1)/2?1:0;if(!legs)throw Error('Tabela incompleta ou formato não suportado: '+matches.length+' jogos para '+n+' times. Nenhum dado será criado.');return {name:String(raw.name||'Campeonato importado').slice(0,100),names:[...names].sort((a,b)=>a.localeCompare(b,'pt-BR')),matches,legs}}
function suggest(name,teams,isBrazil){const key=normalize(canonical(name,isBrazil));const exact=teams.filter(t=>normalize(canonical(t.name,isBrazil))===key);return exact.length===1?exact[0].id:''}
function shortCode(name,used,preferred){const raw=normalize(name).replace(/ /g,'').toUpperCase(),base=(preferred||raw.slice(0,3)).padEnd(3,'X');if(!used.has(base))return base;for(let i=0;i<1296;i++){const s=base[0]+i.toString(36).toUpperCase().padStart(2,'0');if(!used.has(s))return s}throw Error('Sem abreviação livre.')}
function build(C,state,parsed,{name,year,isBrazil,mapping={}}){const next=C.clone(state),used=new Set(next.config.teams.map(t=>t.short)),ids=new Set(),map=new Map();let added=0;for(const source of parsed.names){const selected=mapping[source]||'';let team;if(selected){team=next.config.teams.find(t=>t.id===selected);if(!team)throw Error('Equipe selecionada não encontrada.');}else{const display=canonical(source,isBrazil);if(next.config.teams.some(t=>normalize(canonical(t.name,isBrazil))===normalize(display)))throw Error('Já existe equipe com esse nome: '+display+'. Selecione a existente.');const a=isBrazil?alias.get(normalize(source)):null;const short=shortCode(display,used,a?.[1]);used.add(short);team={id:C.uid(),name:display,short,colors:a?[...a[3]]:['#187dd9','#f4f4f4'],crest:'',players:[]};next.config.teams.push(team);added++;}if(ids.has(team.id))throw Error('Duas equipes da fonte foram vinculadas ao mesmo cadastro.');C.fillPlayers(team,C.formationNumbers(next.config));ids.add(team.id);map.set(source,team);}
 C.validateConfig(next.config);const season=C.season(name.trim(),year,[...map.values()],next.config,parsed.legs,false);season.fixtures=parsed.matches.map(m=>C.fixture(m.round,map.get(m.home).id,map.get(m.away).id));C.validateSeason(season,{complete:true});if(next.seasons.some(s=>normalize(s.name)===normalize(season.name)&&s.year===year))throw Error('Já existe um campeonato com esse nome e ano. Renomeie para criar outra simulação.');next.seasons.push(season);next.active=season.id;return {next,season,added,reused:parsed.names.length-added}}
function crestQuery(name){const a=alias.get(normalize(name));return a?a[2].at(-1):name}
return {leagues,urlFor,fetchSchedule,parse,suggest,canonical,build,normalize,crestQuery};
});
