// B2082: the casino's four machines, pure: their reels, what each line pays, the bonus rounds, what comes back in the long run, the times. For the server
// (server/casino-slots.mjs), the page (plugins/kasiino/automaat/) and the tests.
//
// Three reels of 24 pictures, three rows of them seen, five lines: the rows from the middle one on, then the two slanting ones. A line pays when it has three
// of a kind, in whole times the bet and at least twice, so whatever is called a win is one. Every stop of a reel is as likely as any other and the reels know
// nothing of each other: what stands beside a line is what the strip has there. The bonus picture (x) on all three reels, on any row, opens the machine's own
// small game (b): the player decides, and no way of deciding is better than another in the long run.
export const REEL=24,ROWS=3,LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]]
export const themes=[
  {id:'ralli',name:'Tõuksiralli',pays:{a:30,b:8,c:5,d:3,e:2},reels:['cbdcxdaedbeecdeaxedcebde','bdedcaedexcdbceadecbexde','ebdexbedbaecdecdxedcedca'],
    signs:{a:'Tõuks',b:'Kiiver',c:'Foor',d:'Kell',e:'Ratas',x:'Ruudulipp'}},
  {id:'kilu',name:'Kuldkilu',pays:{a:60,b:5,c:4,d:3,e:2},reels:['ebdecbxadeedcedcedxedbec','decdeadxedcedecbcebxedeb','cdeeadbcexdecbedcebdexde'],
    signs:{a:'Kuldne kilu',b:'Kilu',c:'Muna',d:'Leib',e:'Sibul',x:'Kilukarp'}},
  {id:'tramm',name:'Viimane tramm',pays:{a:40,b:5,c:4,d:3,e:2},reels:['ecbedecdxadecdeacedbxceb','dxcdebcedcebexdecdeacbea','excedbecdeabcxdcedaedbec'],
    signs:{a:'Tramm',b:'Kell',c:'Latern',d:'Pilet',e:'Peatus',x:'Öötuli'}},
  {id:'laul',name:'Laulupidu',pays:{a:30,b:7,c:4,d:3,e:2},reels:['dbecdecdecxbaebedebdeaxc','cdbcedaecebxdebdeaecdbex','decdabebedxcebdeacedbexc'],
    signs:{a:'Laulukaar',b:'Kannel',c:'Pärg',d:'Lipp',e:'Noot',x:'Dirigent'}}
]
// The three pictures one sees of a reel that stands at `stop`, from the top.
export const seen=(theme,i,stop)=>[0,1,2].map(k=>themes[theme].reels[i][(stop+k)%REEL])
const tables=new Map()
// What a stand of the reels brings: {wins:[{line, sign, pay}], pay (times the bet), bonus}.
export function resultOf(theme,stops){
  const w=stops.map((s,i)=>seen(theme,i,s)),wins=[];let pay=0
  LINES.forEach((l,line)=>{const s=w[0][l[0]];if(s!=='x'&&s===w[1][l[1]]&&s===w[2][l[2]]){const n=themes[theme].pays[s];wins.push({line,sign:s,pay:n});pay+=n}})
  return {wins,pay,bonus:w.every(q=>q.includes('x'))}
}

// ---- The bonus rounds. b is plain JSON; what is not decided yet does not exist, or view() (hide) leaves it out.
//   ralli  five stretches with three lanes, a hole in one of them; a clean stretch brings its prize, a hole nothing, all five clean the flag as well.
//   kilu   nine tins, three may be opened; the cat doubles what the three have brought.
//   tramm  the last tram stands: step in for its prize, or run on to the next stop for a larger one; half the time one arrives.
//   laul   four voices are called in, one after another, 1 to 6 singers each; the size of the choir is the prize.
export const RACE={start:2,clean:[1,2,2,3,4],flag:15,lanes:3}
export const TINS=[1,2,2,3,3,4,5,8,'x'],OPEN=3
export const TRAM={stops:[14,24,44,84,164],late:4}
export const VOICES=['Sopran','Alt','Tenor','Bass'],CHOIR=[[4,5],[10,8],[13,12],[16,18],[19,30],[22,100]],MOST=6
export function bonusOf(theme,key,pick){
  if(theme===0)return {key,run:[]}
  if(theme===1){const tins=[...TINS];for(let i=tins.length-1;i>0;i--){const j=pick(i+1);[tins[i],tins[j]]=[tins[j],tins[i]]}return {key,tins,open:[]}}
  if(theme===2)return {key,at:0,end:''}
  return {key,sung:[]}
}
export const over=(theme,b)=>[()=>b.run.length===RACE.clean.length,()=>b.open.length===OPEN,()=>!!b.end,()=>b.sung.length===VOICES.length][theme]()
// What the player may choose now, as numbers: a lane, a tin, 0 step in or 1 run on, a voice.
export function choices(theme,b){
  if(!b||over(theme,b))return []
  if(theme===0)return [0,1,2]
  if(theme===1)return TINS.map((_,i)=>i).filter(i=>!b.open.includes(i))
  if(theme===2)return [0,1]
  return [0,1,2,3].filter(v=>!b.sung.some(s=>s.v===v))
}
// How many decisions were made: a page names the one it makes, so that a second press is not the next one.
export const stepsOf=(theme,b)=>theme===0?b.run.length:theme===1?b.open.length:theme===2?b.at+(b.end?1:0):b.sung.length
export function choose(theme,b,i,pick){
  if(!choices(theme,b).includes(i))return null
  if(theme===0)return {...b,run:[...b.run,{lane:i,hole:pick(RACE.lanes)}]}
  if(theme===1)return {...b,open:[...b.open,i]}
  if(theme===2){if(!i)return {...b,end:'in'};if(!pick(2))return {...b,end:'late'};const at=b.at+1;return {...b,at,end:at===TRAM.stops.length-1?'in':''}}
  return {...b,sung:[...b.sung,{v:i,n:1+pick(MOST)}]}
}
// What the bonus is worth as it stands, in times the bet.
export function worth(theme,b){
  if(!b)return 0
  if(theme===0){const clean=b.run.map(q=>q.lane!==q.hole);return RACE.start+clean.reduce((n,ok,i)=>n+(ok?RACE.clean[i]:0),0)+(clean.length===RACE.clean.length&&clean.every(Boolean)?RACE.flag:0)}
  if(theme===1){const got=b.open.map(i=>b.tins[i]);return got.reduce((n,v)=>n+(v==='x'?0:v),0)*(got.includes('x')?2:1)}
  if(theme===2)return b.end==='late'?TRAM.late:TRAM.stops[b.at]
  const n=b.sung.reduce((s,q)=>s+q.n,0);return CHOIR.findLast(([least])=>n>=least)?.[1]||0
}
// Who does not decide: the middle lane, the next tin, into the tram, the next voice.
export const usual=(theme,b)=>theme===0?1:choices(theme,b)[0]
// What a page may see while the bonus is played: a shut tin is shut.
export const hide=r=>r.bonus?.tins&&!over(r.theme,r.bonus)?{...r,bonus:{...r.bonus,tins:r.bonus.tins.map((v,i)=>r.bonus.open.includes(i)?v:null)}}:r

// ---- A round: r = {theme, stops, pay, bonus: b or null}.
export function deal(theme,key,pick,deck=null){
  const stops=deck||[0,1,2].map(()=>pick(REEL)),q=resultOf(theme,stops)
  return {theme,stops,pay:q.pay,bonus:q.bonus?bonusOf(theme,key,pick):null}
}
export const validStops=l=>Array.isArray(l)&&l.length===3&&l.every(n=>Number.isInteger(n)&&n>=0&&n<REEL)
export const timesOf=r=>r.pay+worth(r.theme,r.bonus)
export const deciding=r=>r.bonus&&!over(r.theme,r.bonus)?r.bonus.key:null

// ---- What comes back in the long run, exactly: every stand of the reels counted, every way a bonus may go weighed.
export function bonusMean(theme){
  if(theme===0)return RACE.start+RACE.clean.reduce((a,b)=>a+b,0)*2/3+(2/3)**RACE.clean.length*RACE.flag
  if(theme===1){let sum=0,n=0;for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)for(let k=j+1;k<9;k++){sum+=worth(1,{tins:TINS,open:[i,j,k]});n++}return sum/n}
  if(theme===2)return TRAM.stops[0] // running on is worth as much as stepping in, at every stop (the test counts it)
  let ways=new Map([[0,1]]);for(let v=0;v<4;v++){const m=new Map();for(const [s,p] of ways)for(let n=1;n<=MOST;n++)m.set(s+n,(m.get(s+n)||0)+p/MOST);ways=m}
  let e=0;for(const [s,p] of ways)e+=p*CHOIR.findLast(([least])=>s>=least)[1];return e
}
export function returnOf(theme){
  if(tables.has(theme))return tables.get(theme)
  let pay=0,hits=0,bonus=0,most=0;const all=REEL**3
  for(let a=0;a<REEL;a++)for(let b=0;b<REEL;b++)for(let c=0;c<REEL;c++){const q=resultOf(theme,[a,b,c]);pay+=q.pay;if(q.pay)hits++;if(q.bonus)bonus++;most=Math.max(most,q.pay)}
  const lines=pay/all,often=bonus/all,o={lines,often,bonus:often*bonusMean(theme),all:lines+often*bonusMean(theme),hits:hits/all,most};tables.set(theme,o);return o
}
// As it is written on the machine: rounded down, so that it never says too much. A test holds these to what returnOf counts.
export const RETURNS=['95,0','95,0','94,7','94,9']
export const signed=theme=>'Tagasimakse '+RETURNS[theme]+' %'

// Between the players the house's guests play for themselves: how the reels stand after the k-th go of machine i, the same for everybody. They get no bonus
// round, so where the reels would open one the next stand counts.
export function guestStops(theme,i,k){
  for(let j=0;;j++){let h=(i*7919+k*104729+j*1299709)>>>0;const stops=[0,1,2].map(()=>{h=Math.imul(h^h>>>15,0x2c1b3c6d)>>>0;h=(h^h>>>12)>>>0;h=Math.imul(h+0x6d2b79f5,0x297a2d39)>>>0;return (h>>>8)%REEL});if(!resultOf(theme,stops).bonus)return stops}
}
export const GUEST=9000 // ms from one go of theirs to the next

// ---- Times, ms. The reels stand after SPIN; a decision of the bonus is seen after STEP; then the result stays, and the next round may begin REST before its end.
export const STOPS=[1100,1650,2200],SPIN=2500,STEP=1100,LAST=2300,REST=60000,THINK=30000
export const showing=r=>(r.bonus?LAST:SPIN)+REST
// Won so much that the hall hears of it.
export const big=(bet,won)=>won>=bet*25&&won>=100||won>=1000
