// B2184: a game of eight-ball: who sits, whose turn it is, what a shot means. Pure: the server keeps one table for each billiard table somebody plays at
// (server/billiards.mjs), a page of somebody alone keeps its own; both send what players ask to act() and the time to tick(). See docs/billiards.md.
//
// t: {rev, mode 'free'|'npc'|'duo', level, st 'lobby'|'aim'|'roll'|'over', seats [{key, id, name, side, gone, late}], turn {side, n}, next [n, n],
//  groups [g, g] (0 whole, 1 striped, null: open), hand false|'any'|'line' (where the white ball may be laid), b: the balls' places (sim.js places()),
//  shots, shot {n, a, p, x, y, at, from, steps, after}, until, say {k, ...}, won: side or null, plan: how the computer will play, ready: who wants another game}
import {Table,A,B,R,GRID,FOOT,LINE,TURN,HZ,POWER,EDGE} from './sim.js'
import {plays,lays,levels} from './npc.js'

export const STROKE=420,TAIL=500,TURN_MS=60000,IDLE=6*60000,GRACE=30000,MISSES=2,THINK=[1700,1500],NAME=24
export const kindOf=i=>i===0||i===8?null:i<8?0:1
export const kinds=['täis pallid','triibulised pallid'],short=['Täis','Triibud']
// The rules as the player reads them.
export const text=['Pane kõik oma pallid auku ja siis must pall. Kes musta sisse lööb, võidab.','Esimene auku läinud pall määrab, kas mängid täis või triibuliste pallidega.','Kui sinu pall läheb auku, lööd uuesti.','Viga on, kui valge läheb auku, ei puuduta ühtki palli või puudutab enne võõrast palli. Siis paneb vastane valge palli, kuhu tahab.','Must pall enne oma palle või koos valgega auku tähendab kaotust.']
const other=s=>1-s
const rack=rand=>{
  // The black in the middle, one of each kind at the back corners, the rest as they come.
  const whole=[1,2,3,4,5,6,7],striped=[9,10,11,12,13,14,15],mix=l=>{for(let i=l.length;i-->1;){const j=Math.floor(rand()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};mix(whole);mix(striped)
  const place=Array(15).fill(null);place[4]=8;const back=rand()<.5;place[10]=(back?whole:striped).pop();place[14]=(back?striped:whole).pop();const rest=mix([...whole,...striped]);for(let i=0;i<15;i++)place[i]??=rest.pop()
  const out=Array(32).fill(null),step=2*R+.0004;out[0]=Math.round((LINE-.02)*GRID);out[1]=0;let k=0
  for(let r=0;r<5;r++)for(let i=0;i<=r;i++){const n=place[k++];out[n*2]=Math.round((FOOT+r*step*.8661)*GRID);out[n*2+1]=Math.round((i-r/2)*step*GRID)}
  return out
}
export const empty=()=>({rev:0,mode:null,level:1,st:'lobby',seats:[],turn:{side:0,n:0},next:[0,0],groups:[null,null],hand:false,b:rack(()=>.4),shots:0,shot:null,until:0,say:null,won:null,plan:null,ready:[]})
export const idle=t=>!t.seats.length
const on=(t,i)=>t.b[i*2]!=null
export const left=(t,g)=>{let n=0;for(let i=1;i<16;i++)if(on(t,i)&&kindOf(i)===g)n++;return n}
const sideOf=(t,s)=>t.seats.filter(q=>q.side===s)
export const seatOf=(t,key)=>t.seats.find(q=>q.key===key)
// Who is to play now: a seat, or null for the computer.
export function player(t){if(t.mode==='free')return t.seats[0]||null;const l=sideOf(t,t.turn.side);return l.length?l[t.turn.n%l.length]:null}
export const npcs=t=>t.mode==='npc'&&t.turn.side===1

// What a shot means for the one who played it: {foul, why, down, again, won, lost, groups}.
export function judge(t,{first,down}){
  if(t.mode==='free')return {again:true,foul:down.includes(0),why:'white',down}
  const s=t.turn.side,g=t.groups[s],mine=g===null?null:left(t,g),black=g!==null&&mine===0,white=down.includes(0)
  const why=white?'white':first<0?'none':first===8&&!black?(g===null&&!left(t,0)&&!left(t,1)?'':'black'):first!==8&&g!==null&&kindOf(first)!==g||first!==8&&black?'wrong':''
  const foul=!!why,out={foul,why,down,again:false}
  if(down.includes(8)){
    if(!t.shots)out.spot=true // from the break the black comes back to its place
    else{out[black&&!foul?'won':'lost']=true;return out}
  }
  const coloured=down.filter(i=>kindOf(i)!==null)
  if(!foul&&g===null&&coloured.length){out.groups=[null,null];out.groups[s]=kindOf(coloured[0]);out.groups[other(s)]=1-out.groups[s]}
  const own=out.groups?out.groups[s]:g;out.again=!foul&&coloured.some(i=>own===null||kindOf(i)===own)
  return out
}
const table=new Table()
export const free=(b,u,v,hand)=>{
  if(!Number.isInteger(u)||!Number.isInteger(v)||Math.abs(u)>(A-R)*GRID||Math.abs(v)>(B-R)*GRID||hand==='line'&&u>LINE*GRID)return false
  for(let i=1;i<16;i++)if(b[i*2]!=null){const x=b[i*2]-u,y=b[i*2+1]-v;if(x*x+y*y<(2*R*GRID+20)**2)return false}
  return true
}
function begin(t,side,now,rand){
  Object.assign(t,{st:'aim',b:rack(rand),shots:0,shot:null,groups:[null,null],hand:'line',won:null,plan:null,ready:[],turn:{side,n:t.next[side]||0},say:{k:'start'}});for(const q of t.seats)q.late=0
  aimed(t,now,rand)
}
// The next one's time begins; the computer lays the white ball and thinks.
function aimed(t,now,rand){
  t.st='aim';t.plan=null
  if(npcs(t)){if(t.hand){const q=lays(t,rand);t.b[0]=q.u;t.b[1]=q.v;t.hand=false}t.plan=plays(t,rand);t.until=now+THINK[0]+rand()*THINK[1]}
  else t.until=t.mode==='free'?now+IDLE:now+TURN_MS
}
function pass(t){t.next[t.turn.side]=t.turn.n+1;const s=other(t.turn.side);t.turn={side:s,n:t.next[s]}}
function strike(t,o,now){
  const from=t.b.slice();table.lay(from).strike(o);table.run()
  t.shot={n:(t.shot?.n||0)+1,a:o.a,p:o.p,x:o.x,y:o.y,at:now+STROKE,from,steps:table.steps,after:table.places(),first:table.first,down:table.down.slice()}
  t.st='roll';t.hand=false;t.plan=null;t.say=null;t.until=t.shot.at+Math.ceil(table.steps/HZ*1000)+TAIL
}
// The balls lie still.
function settled(t,now,rand){
  const s=t.shot,r=judge(t,s),side=t.turn.side,who=player(t)?.name||levels[t.level].name;t.b=s.after.slice()
  const spot=(i,u)=>{for(const d of [0,1,-1,2,-2,3,-3,4,-4]){const x=Math.round((u+d*2.1*R)*GRID);if(free(t.b.map((q,k)=>k>>1===i?null:q),x,0)){t.b[i*2]=x;t.b[i*2+1]=0;return}}}
  if(r.spot)spot(8,FOOT)
  t.shots++
  const down=s.down.filter(i=>i).length
  if(t.mode==='free'){
    if(r.foul)spot(0,LINE),t.hand='any'
    if(!t.b.some((q,i)=>i>1&&q!=null)){const n=t.shots;begin(t,0,now,rand);t.say={k:'clean',n};return}
    t.say=r.foul?{k:'white'}:down?{k:'in',n:down}:null;return aimed(t,now,rand)
  }
  if(r.won||r.lost){over(t,r.won?side:other(side),{k:r.won?'won':'lost',who},now);return}
  if(r.groups)t.groups=r.groups
  if(r.foul){if(!on(t,0))spot(0,LINE);t.hand='any';t.say={k:'foul',why:r.why,who};pass(t)}
  else if(r.again)t.say={k:r.groups?'groups':'in',n:down,who,g:t.groups[side]}
  else{t.say={k:'pass',n:down};pass(t)}
  aimed(t,now,rand)
}
function over(t,side,say,now){t.st='over';t.won=side;t.say=say;t.until=now+IDLE;t.ready=[];t.plan=null;t.done=true}
const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
// who: {key, id, name}. {ok}, {why: words for the player} or {}; the table is changed in place. t.done: a game has just been won (the server counts it).
export function act(t,who,o,now,rand=Math.random){
  if(!o||typeof o!=='object')return {}
  const me=seatOf(t,who.key),done=()=>{t.rev++;return {ok:true}}
  if(o.open&&typeof o.open==='object'){
    const {mode,level=1}=o.open;if(!['free','npc','duo'].includes(mode)||!levels[level])return {}
    if(t.seats.length&&!(me&&t.seats.length===1))return {why:'Laua taga juba mängitakse'}
    const rev=t.rev;Object.assign(t,empty(),{rev,mode,level,seats:[{key:who.key,id:who.id,name:String(who.name||'Mängija').slice(0,NAME),side:0,gone:0,late:0}],until:now+IDLE})
    if(mode!=='duo')begin(t,0,now,rand)
    return done()
  }
  if(o.join!==undefined){
    if(me)return {}
    if(t.mode!=='duo'||t.st!=='lobby'||!t.seats.length)return {why:t.seats.length?'Mäng juba käib · võid vaadata':'Vali enne mäng'}
    const s=[0,1].includes(o.join)&&sideOf(t,o.join).length<2?o.join:sideOf(t,1).length<sideOf(t,0).length?1:0;if(sideOf(t,s).length>1)return {why:'Laua taga on neli mängijat, rohkem ei mahu'}
    t.seats.push({key:who.key,id:who.id,name:String(who.name||'Mängija').slice(0,NAME),side:s,gone:0,late:0});return done()
  }
  if(!me)return {}
  if(o.swap===true){if(t.st!=='lobby'||t.mode!=='duo'||sideOf(t,other(me.side)).length>1)return {};me.side=other(me.side);return done()}
  if(o.leave===true){leave(t,who.key,now,rand);return {ok:true}}
  if(o.start===true){
    if(t.mode!=='duo'||t.st!=='lobby')return {}
    if(!sideOf(t,0).length||!sideOf(t,1).length)return {why:'Oota, kuni keegi liitub'}
    begin(t,rand()<.5?0:1,now,rand);return done()
  }
  if(o.again===true){
    if(t.mode==='free'){if(t.st!=='aim')return {};begin(t,0,now,rand);return done()}
    if(t.st!=='over')return {}
    if(!t.ready.includes(who.key))t.ready.push(who.key)
    if(t.seats.every(q=>t.ready.includes(q.key)||q.gone)&&(t.mode==='npc'||sideOf(t,0).length&&sideOf(t,1).length))begin(t,other(t.won),now,rand)
    return done()
  }
  if(t.st!=='aim'||npcs(t)||player(t)!==me)return {}
  if(o.lay&&typeof o.lay==='object'){
    const {u,v}=o.lay;if(!t.hand)return {}
    if(!free(t.b,u,v,t.hand))return {why:t.hand==='line'?'Pane valge pall joone taha':'Siia valge pall ei mahu'}
    t.b[0]=u;t.b[1]=v;return done()
  }
  if(o.shoot&&typeof o.shoot==='object'){
    const {a,p,x=0,y=0}=o.shoot;if(!whole(a,0,TURN-1)||!whole(p,1,POWER)||!whole(x,-EDGE,EDGE)||!whole(y,-EDGE,EDGE)||x*x+y*y>(EDGE+1)**2)return {}
    if(t.hand&&!free(t.b,t.b[0],t.b[1],t.hand))return {why:'Pane valge pall mujale'}
    me.late=0;strike(t,{a,p,x,y},now);return done()
  }
  return {}
}
// Somebody goes: with nobody left on a side the game is over, and won only when it had really begun.
export function leave(t,key,now,rand=Math.random){
  const i=t.seats.findIndex(q=>q.key===key);if(i<0)return false
  const turn=player(t),[me]=t.seats.splice(i,1);t.rev++;t.ready=t.ready.filter(k=>k!==key)
  if(!t.seats.length||t.mode!=='duo'){t.seats=[];t.st='lobby';t.mode=null;t.until=0;t.plan=null;t.say=null;return true}
  if(t.st==='lobby'||t.st==='over'){if(t.st==='over'&&!sideOf(t,me.side).length){t.st='lobby';t.say={k:'left',who:me.name};t.until=now+IDLE}return true}
  if(!sideOf(t,me.side).length){const real=t.shots>3;if(t.st==='roll')t.b=t.shot.after.slice();over(t,other(me.side),{k:'left',who:me.name},now);t.done=real;return true}
  if(turn===me&&t.st==='aim')aimed(t,now,rand)
  return true
}
// Does what the time asks for; true when something has changed.
export function tick(t,now,rand=Math.random){
  if(!t.seats.length)return false
  if(!t.until||now<t.until)return false
  if(t.st==='roll'){settled(t,now,rand);t.rev++;return true}
  if(t.st==='aim'&&t.plan){strike(t,t.plan,now);t.rev++;return true}
  if(t.st==='aim'&&t.mode!=='free'){
    // Too slow: a foul. Who is too slow twice running gets up.
    const me=player(t);me.late=(me.late||0)+1
    if(me.late>=MISSES){leave(t,me.key,now,rand);if(t.seats.length&&t.st==='over')t.say={k:'slow',who:me.name};return true}
    t.hand='any';t.say={k:'foul',why:'time',who:me.name};pass(t);aimed(t,now,rand);t.rev++;return true
  }
  // Nobody has done anything for long.
  t.seats=[];t.st='lobby';t.mode=null;t.until=0;t.plan=null;t.say=null;t.rev++;return true
}
// What the pages get: nobody's key.
export function view(t){
  const {done,ready,seats,...o}=t
  return {...o,seats:seats.map(({key,uid,late,gone,...q})=>({...q,...gone?{gone:true}:{},...ready.includes(key)?{ready:true}:{}}))}
}
// What stands under a turn, in words.
// mine: it is the reader who plays on, and reads which balls are theirs in the next line.
export function sayOf(t,mine=false){
  const s=t.say;if(!s)return ''
  const n=k=>k===1?'Pall läks auku':k+' palli läks auku'
  return {start:'Avalöök',clean:'Laud on tühi · '+s.n+' lööki',white:'Valge läks auku · pane see uuesti lauale',in:n(s.n),pass:s.n?n(s.n)+' · kord läheb edasi':'',groups:n(s.n)+(mine?'':' · '+s.who+': '+kinds[s.g]),
    foul:'Viga · '+({white:'valge läks auku',none:'valge ei puudutanud ühtki palli',wrong:'enne puudutati võõrast palli',black:'enne puudutati musta',time:'aeg sai läbi'}[s.why]||''),
    won:s.who+' lõi musta auku',lost:s.who+' lõi musta valel ajal auku',left:s.who+' lahkus',slow:s.who+' ei löönud õigel ajal'}[s.k]||''
}
