// B966: the shared leaderboards of the minigames. Each game sends its result with one line (scores.js score()); the
// server keeps the best of every identity (not name: two players of the same name are two rows, B917) and gives the
// top ten and your own best. Results are the browser's word, so each game has bounds that stop only absurd values.
// low: a smaller value is better (times). server: only the server puts a result (B1944). unit: s seconds with a tenth, ms a time in milliseconds, p points, n a plain number, kg,
// lift and belt a weight or a speed with its accuracy behind the comma.
// season (B2000): the results of season n are kept apart from the earlier ones, which nobody writes to any more and which stay
// to be read as "Eelmine hooaeg". Raise it when the game itself changes so that old results cannot be compared: 2, the cars
// hold less in bends. A game without it has gone on since the start.
export const games={
  tehvandi:{name:'Tehvandi suusahüpe',unit:'p',min:0,max:400,plugin:'tehvandi'},
  'race-ovaal':{name:'Võidusõit · Ovaal (ring)',unit:'ms',low:true,min:3000,max:6e5,plugin:'race',season:2},
  'race-sadam':{name:'Võidusõit · Sadama ring (ring)',unit:'ms',low:true,min:3000,max:6e5,plugin:'race',season:2},
  'race-kopli':{name:'Võidusõit · Kopli kiirrada (ring)',unit:'ms',low:true,min:3000,max:6e5,plugin:'race',season:2},
  tunnel:{name:'Tunnel · põiklemine',unit:'s',low:true,min:2,max:3600,plugin:'tunnel'},
  arena:{name:'Depot 62 · võite järjest',unit:'n',min:1,max:500,plugin:'arena'},
  skate:{name:'Rulahoov · parim trikk',unit:'p',min:1,max:20000,plugin:'skate'},
  varvitehas:{name:'Värvitehas · vahetus',unit:'p',min:1,max:5000,plugin:'varvitehas'},
  raudkoridor:{name:'Raudkoridor',unit:'p',min:1,max:1e6},
  'run-park':{name:'Linnajooks · Hirvepark',unit:'ms',low:true,min:10000,max:36e5,server:true}, // B1942: timed by the server (server/city-run.mjs)
  // The track in Kadriorg until B1942: its times stay to be seen, apart from the new ones.
  'run-run':{name:'Vana linnajooks · jooks',unit:'ms',low:true,min:10000,max:36e5},
  'run-scooter':{name:'Vana linnajooks · tõuks',unit:'ms',low:true,min:10000,max:36e5},
  // B1940: judged by the server (server/gym.mjs); the weight, and behind the comma how clean the set was.
  'gym-squat':{name:'Jõusaal · kükk',unit:'lift',min:60,max:251,plugin:'gym',server:true},
  'gym-bench':{name:'Jõusaal · rinnalt surumine',unit:'lift',min:40,max:231,plugin:'gym',server:true},
  'gym-curl':{name:'Jõusaal · biitseps',unit:'lift',min:8,max:47,plugin:'gym',server:true},
  'gym-run':{name:'Jõusaal · jooksulint',unit:'belt',min:8,max:28,plugin:'gym',server:true},
  'blocks-streak':{name:'Klotsisõda · võite järjest',unit:'n',min:1,max:500,plugin:'blocks',server:true}, // B1941: counted by the server (server/blocks.mjs)
  eksam:{name:'Inimkonna viimane eksam',unit:'%',min:10,max:100},
  singalong:{name:'Kõik koos ja mööda · hääli saalis',unit:'n',min:10,max:200,plugin:'rahvamaja',server:true}, // B1928: judged by the server (server/singalong.mjs)
  rap:{name:'Räpilahing · võite',unit:'n',min:1,max:100000,server:true}, // B1654: counted by the server (server/msg/rap.mjs)
  tiibvari:{name:'Tiibvari · punktilend',unit:'p',min:1,max:790,server:true}, // B1944: judged by the server (server/glider-course.mjs)
  kala:{name:'Kalapüük · suurim kala',unit:'kg',min:.01,max:50,server:true}, // B1943: weighed by the server (server/msg/fishing.mjs)
  'rekka-km':{name:'Rekkajuht · kilomeetreid rooli taga',unit:'km',min:1,max:1e7,server:true}, // B2115: counted by the server (server/haul.mjs)
  'rekka-terve':{name:'Rekkajuht · tervet vedu järjest',unit:'n',min:1,max:1e6,server:true},
  kohver:{name:'30 päeva kohvriga',unit:'eur',min:1,max:1e9,server:true} // B2117: played by the server (server/kohver.mjs)
}
// B2439: the comparisons that are no minigame: each has its own app (app, or the list of the rich) and its own rules; the server hands them on
// as boards like the others (server/other-boards.mjs).
export const others={
  rich:{name:'Rikkamad',unit:'eur',note:'Kogu vara kokku.'},
  streets:{name:'Avastajad',unit:'n',app:'explorer',note:'Mitmel tänaval on käidud.'},
  invest:{name:'Investorid',unit:'pct',app:'bourse',note:'Kasum protsentides. Tabelisse saab, kes Börsi äpis liitub.'},
  math:{name:'Peastarvutus',unit:'p',app:'math',note:'Selle nädala parimad. Võitja saab Prangli maja.'}
}
const about=game=>games[game]||others[game]
export const titleOf=game=>about(game)?.name||game
// B2437: how a game is drawn on the boards' first page: its sign and its short name.
const signs={tehvandi:['ski','Tehvandi'],'race-ovaal':['car','Ovaal'],'race-sadam':['car','Sadama ring'],'race-kopli':['car','Kopli kiirrada'],tunnel:['car','Tunnel'],arena:['weapon','Depot 62'],
  skate:['medal','Rulahoov'],varvitehas:['drop','Värvitehas'],raudkoridor:['weapon','Raudkoridor'],'run-park':['run','Hirvepark'],'run-run':['run','Vana jooks'],'run-scooter':['run','Vana tõuks'],
  'gym-squat':['gym','Kükk'],'gym-bench':['gym','Rinnalt'],'gym-curl':['gym','Biitseps'],'gym-run':['gym','Jooksulint'],'blocks-streak':['medal','Klotsisõda'],eksam:['math','Viimane eksam'],
  singalong:['medal','Ühislaul'],rap:['medal','Räpilahing'],tiibvari:['heli','Tiibvari'],kala:['fish','Suurim kala'],'rekka-km':['route','Rekka km'],'rekka-terve':['route','Terved veod'],kohver:['work','Kohver'],
  rich:['coin','Rikkamad'],streets:['towns','Avastajad'],invest:['bourse','Investorid'],math:['math','Peastarvutus']}
export const signOf=game=>signs[game]||['medal',titleOf(game)]
// The order of the first page. all: {game: {n, first, mine}} of the server. Those one has played come first, the best place before the
// others; then those somebody leads; idle are the games nobody has played yet. Pure.
export function ranked(all){
  const ks=Object.keys(games),played=ks.filter(k=>all[k]?.mine).sort((a,b)=>all[a].mine.rank-all[b].mine.rank||all[b].n-all[a].n)
  return {life:Object.keys(others).filter(k=>all[k]),played,others:ks.filter(k=>all[k]&&!all[k].mine).sort((a,b)=>all[b].n-all[a].n),idle:[...Object.keys(others),...ks].filter(k=>!all[k])}
}
export const board={size:10,gap:1000,name:24}
// Under which name the server's table keeps a game's rows, this season's or an earlier one's (0: there is none). The first
// season has the plain name: its rows are where the release before seasons wrote them, and an older release goes on there.
export const seasonOf=game=>games[game]?.season||1
export const keyOf=(game,season=seasonOf(game))=>season<1?'':season>1?game+'#'+season:game
// Whether a sent result can stand: a known game and a finite value within its bounds.
export const fair=(game,value)=>Object.hasOwn(games,game)&&Number.isFinite(value)&&value>=games[game].min&&value<=games[game].max
// Whether a beats b in this game (b missing: anything beats it).
export const beats=(game,a,b)=>b==null||!Number.isFinite(b)||(games[game]?.low?a<b:a>b)
// A value as the player reads it.
export function shown(game,v){
  const u=about(game)?.unit,comma=t=>String(t).replace('.',',')
  if(u==='ms'){const t=Math.round(v/100),m=Math.floor(t/600),s=(t%600)/10;return m+':'+comma(s.toFixed(1).padStart(4,'0'))}
  if(u==='s')return comma((Math.round(v*10)/10).toFixed(1))+' s'
  if(u==='kg')return comma((Math.round(v*100)/100).toFixed(2))+' kg'
  if(u==='lift'||u==='belt')return Math.floor(v)+(u==='lift'?' kg':' km/h')+' · '+Math.round((v-Math.floor(v))*1000)+' %'
  if(u==='km')return Math.round(v).toLocaleString('et-EE')+' km'
  if(u==='n')return String(Math.round(v))
  if(u==='eur')return '€'+Math.round(v).toLocaleString('et-EE')
  if(u==='pct')return (v>0?'+':'')+comma((Math.round(v*10)/10).toFixed(1))+' %'
  if(u==='%')return Math.round(v)+' %'
  return Math.round(v)+' p'
}
// The games shown at a plugin's door.
export const ofPlugin=id=>Object.keys(games).filter(k=>games[k].plugin===id)
// A name as it may stand on a board.
export const tidyName=n=>String(n||'').replace(/\s+/g,' ').trim().slice(0,board.name)||'Mängija'
