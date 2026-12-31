// B2184: a poker evening at home as pure functions over plain JSON, for the page (play.js), the server (server/home-poker.mjs) and the tests. The hands are
// dealt and played by the casino's rules as they are (plugins/kasiino/pokker/rules.js); here is what makes an evening of them: who sits, the same worthless
// counters for everybody, blinds that rise till one has them all, the neighbours in empty chairs.
//
// Those rules know one size of blinds, 5 and 10. So the hand is played in units: k counters are one unit, and as the blinds rise so does k. What people see
// is in counters (seen). At a new k all stacks are changed into whole units (change), so that the counters on the table stay the same number.
import {SEATS,TURN,BB,SB,empty as table,start,act as play,leave as fold,timeout,shuffle,viewOf,pause,seatList,legal} from '../plugins/kasiino/pokker/rules.js'
import {folk,lines,moveOf} from './folk.js'

export const STACK=1000,GRACE=30000,MISSES=3,IDLE=10*60000
export const units=[1,2,4,5,10,20,40,50,100,200]
// How long one size of the blinds lasts.
export const lengths={short:{name:'Lühike õhtu',about:15,step:125000},long:{name:'Pikk õhtu',about:30,step:270000}}
export const text=['Kõigil on alguses '+STACK+' nuppu. Nupud ei ole raha: õhtu lõpus lähevad need karpi tagasi.','Kes jääb nuppudeta, on väljas. Õhtu võidab see, kelle kätte jäävad kõik nupud.',
  'Pimepanused tõusevad õhtu jooksul. Lühike õhtu kestab umbes '+lengths.short.about+', pikk '+lengths.long.about+' minutit.','Parim viiene kombinatsioon oma kahest ja laua viiest kaardist võidab. Kes ei taha maksta, loobub.']
// st: lobby | play | over. seats: {n: chair, key, id, name, bot: character or absent, out: place when out of it, gone, miss}. g: the casino's table in units
// of k counters; there a person of chair n is n+1 and a neighbour 'b'+n, so a new connection changes nothing in it.
export const empty=()=>({st:'lobby',len:'short',seats:[],g:table(),k:1,since:0,hands:0,won:null,say:null,said:0,rev:0,at:0,wait:0,settled:0,fair:true,done:false})
export const seatOf=(t,key)=>t.seats.find(q=>q.key===key)
const bot=q=>q.bot!==undefined,id=q=>bot(q)?'b'+q.n:q.n+1
export const people=t=>t.seats.filter(q=>!bot(q)),bots=t=>t.seats.filter(bot)
export const host=t=>people(t)[0]||null // who opened it, else who came next
export const idle=t=>!people(t).length
export const live=t=>!!t.g.h&&t.g.h.st<4
const free=t=>[0,3,1,4,2,5].find(n=>!t.seats.some(q=>q.n===n))
const left=t=>t.seats.filter(q=>!q.out)
export const player=t=>t.st==='play'&&live(t)?t.seats.find(q=>q.n===t.g.h.turn)||null:null
export const blindsOf=k=>[SB*k,BB*k]
export const counters=t=>t.seats.reduce((n,q)=>n+(t.g.seats[q.n]?.s||0),0)*t.k+(live(t)?Object.values(t.g.h.p).reduce((n,p)=>n+p.in,0)*t.k:0)

// One of the neighbours says something, but not all the time. e: an event of folk.js lines.
function speak(t,q,e,now,rand,chance){
  if(!q||!bot(q)||now-t.said<(e==='out'||e==='win'?2500:7000)||rand()>chance)return
  const l=lines[folk[q.bot].id][e],i=Math.floor(rand()*l.length);t.said=now;t.say={n:q.n,who:q.bot,e,i,at:now}
}
function join(t,who,n=free(t)){
  if(n===undefined)return false
  t.seats.push({n,key:who.key,id:who.id,name:String(who.name||'Mängija').slice(0,24),out:0,gone:0,miss:0});return true
}
function fill(t,want,rand){
  want=Math.max(0,Math.min(SEATS-people(t).length,folk.length,want))
  while(bots(t).length>want)t.seats.splice(t.seats.lastIndexOf(bots(t).at(-1)),1)
  while(bots(t).length<want){
    const on=new Set(bots(t).map(q=>q.bot)),more=folk.map((_,i)=>i).filter(i=>!on.has(i)),i=more[Math.floor(rand()*more.length)],n=free(t)
    t.seats.push({n,key:'b'+n,id:'b'+n,name:folk[i].name,bot:i,out:0,gone:0,miss:0})
  }
}
function begin(t,now,rand){
  Object.assign(t,{st:'play',g:table(),k:units[0],since:now,hands:0,won:null,say:null,said:now-5000,fair:true,done:false,settled:0,at:now,wait:now+2500})
  for(const q of t.seats){q.out=q.miss=0;t.g.seats[q.n]={id:id(q),s:STACK/t.k,t:now}}
  const b=bots(t);if(b.length)speak(t,b[Math.floor(rand()*b.length)],'start',now,rand,1)
}
// All stacks from units of k into units of to: whole ones, what is over goes in whole units to who had most over, and nobody is put out by it.
export function change(g,k,to){
  const list=seatList(g).filter(s=>g.seats[s].s>0).map(s=>({s,a:g.seats[s].s*k})),all=Math.round(list.reduce((n,q)=>n+q.a,0)/to)
  for(const q of list){q.u=Math.floor(q.a/to);q.r=q.a-q.u*to;if(!q.u){q.u=1;q.r=-1}}
  let more=all-list.reduce((n,q)=>n+q.u,0)
  for(const q of [...list].sort((a,b)=>b.r-a.r||a.s-b.s)){if(more<=0)break;q.u++;more--}
  while(more<0){const q=list.reduce((a,b)=>b.u>a.u?b:a);if(q.u<2)break;q.u--;more++}
  for(const q of list)g.seats[q.s].s=q.u
}
const levelAt=(t,now)=>Math.min(units.length-1,Math.max(0,Math.floor((now-t.since)/lengths[t.len].step)))
export const nextRise=t=>{const i=units.indexOf(t.k);return i<units.length-1?t.since+(i+1)*lengths[t.len].step:0}
function over(t,now,q){t.st='over';t.won=q?q.n:null;t.done=!!q&&!bot(q)&&t.fair&&t.hands>2;t.at=now;t.wait=0;t.rev++;if(q&&!q.out)q.out=1}
// After a hand: who has nothing left is out, the last one has won. The evening is people's: when none of them is in it any more, who leads has won.
function settle(t,now,rand){
  const lost=left(t).filter(q=>!(t.g.seats[q.n]?.s>0)),n=left(t).length-lost.length
  // Two at once: who had more before the hand is before the other.
  lost.sort((a,b)=>(t.g.h?.p[a.n]?.in||0)-(t.g.h?.p[b.n]?.in||0))
  for(const [i,q] of lost.entries()){q.out=n+lost.length-i;delete t.g.seats[q.n];speak(t,q,'out',now,rand,.9)}
  const on=left(t);if(on.length<2)return over(t,now,on[0]||null),true
  if(!on.some(q=>!bot(q))){const lead=on.reduce((a,b)=>t.g.seats[b.n].s>t.g.seats[a.n].s?b:a);on.sort((a,b)=>t.g.seats[b.n].s-t.g.seats[a.n].s).forEach((q,i)=>{q.out=i+1});return over(t,now,lead),true}
  return false
}
function deal(t,now,rand){
  const k=units[Math.max(units.indexOf(t.k),levelAt(t,now))];if(k!==t.k){change(t.g,t.k,k);t.k=k}
  const g=start({...t.g,h:null},t.deck||shuffle(rand),now);delete t.deck
  if(!g)return over(t,now,left(t)[0]||null)
  t.g=g;t.hands++;t.settled=0;t.fair=true;turn(t,now,rand)
}
// Whose turn it is now, and how long a neighbour thinks: less once no person is in the hand.
function turn(t,now,rand){
  t.at=now;t.rev++
  if(!live(t)){
    t.wait=now+pause(t.g.h);const top=Object.entries(t.g.h.end.win).sort((a,b)=>b[1]-a[1])[0];if(top)speak(t,t.seats.find(q=>q.n===+top[0]),'win',now,rand,.4);return
  }
  const q=player(t);if(!q||!bot(q)){t.wait=0;return}
  const watched=t.g.h.order.some(s=>!t.g.h.p[s].f&&typeof t.g.h.p[s].id==='number');t.wait=now+(watched?900+rand()*1700:450)
}
function move(t,q,kind,to,now,rand){
  const h=t.g.h,owed=h.cur>h.p[q.n].bet,g=play(t.g,q.n,kind,to,now);if(!g)return false
  const all=g.h.p[q.n].a&&!h.p[q.n].a;t.g=g
  speak(t,q,all?'all':kind==='raise'?'raise':kind==='fold'&&owed?'fold':'',now,rand,!all&&kind==='call'?0:all?.8:kind==='raise'?.4:.16);turn(t,now,rand);return true
}
// o: {open:{len,bots,solo}} | {join} | {len} | {bots:n} | {start} | {again} | {leave} | {act,to}. {ok} or {why}: words for the player.
export function act(t,who,o,now,rand=Math.random){
  const q=seatOf(t,who.key),first=q&&host(t)===q
  if(!o||typeof o!=='object'||Array.isArray(o))return {}
  if(o.open){
    if(t.seats.length)return {why:'Laua taga juba istutakse'}
    if(!Object.hasOwn(lengths,o.open.len))return {}
    t.len=o.open.len;t.st='lobby';join(t,who);t.at=now
    if(Number.isSafeInteger(o.open.bots))fill(t,o.open.bots,rand)
    if(o.open.solo===true&&t.seats.length>1)begin(t,now,rand)
    t.rev++;return {ok:true}
  }
  if(o.join!==undefined){
    if(q)return {}
    if(t.st!=='lobby')return {why:t.st==='over'?'Oota, kuni pererahvas alustab uut õhtut':'Õhtu käib. Vaata pealt ja istu järgmisel õhtul lauda'}
    // A person goes before a neighbour.
    if(free(t)===undefined&&bots(t).length)fill(t,bots(t).length-1,rand)
    if(!join(t,who))return {why:'Kõik toolid on kinni'}
    t.at=now;t.rev++;return {ok:true}
  }
  if(!q)return {}
  if(o.leave){leave(t,who.key,now,rand);return {ok:true}}
  if(o.act!==undefined){
    if(player(t)!==q)return {why:'Praegu ei ole sinu kord'}
    if(!['fold','call','raise'].includes(o.act)||o.act==='raise'&&!Number.isSafeInteger(o.to))return {}
    q.miss=0;return move(t,q,o.act,o.act==='raise'?Math.round(o.to/t.k):0,now,rand)?{ok:true}:{}
  }
  if(!first)return {why:'Õhtut juhib '+(host(t)?.name||'pererahvas')}
  if(t.st==='lobby'){
    if(Object.hasOwn(lengths,o.len)&&typeof o.len==='string'){t.len=o.len;t.rev++;return {ok:true}}
    if(Number.isSafeInteger(o.bots)){fill(t,o.bots,rand);t.rev++;return {ok:true}}
    if(o.start){if(t.seats.length<2)return {why:'Lauda on vaja vähemalt kahte'};begin(t,now,rand);t.rev++;return {ok:true}}
  }
  if(t.st==='over'&&o.again){Object.assign(t,{st:'lobby',g:table(),k:1,won:null,say:null,at:now,wait:0});for(const s of t.seats)s.out=0;t.rev++;return {ok:true}}
  return {}
}
// Up from the table: the hand is folded, the counters go back into the box. A win because others went is none that counts.
export function leave(t,key,now,rand=Math.random){
  const q=seatOf(t,key);if(!q)return false
  if(t.st==='play'&&!q.out){
    if(t.g.h||t.g.seats[q.n]){const was=live(t);t.g=fold(t.g,q.n,now);if(was)turn(t,now,rand)}
    t.fair=false
  }
  t.seats.splice(t.seats.indexOf(q),1);t.rev++
  if(!people(t).length){t.seats=[];t.st='lobby';t.g=table();return true}
  if(t.st==='play'&&!live(t)&&left(t).length<2)settle(t,now,rand)
  return true
}
// The clock: true when something has changed.
export function tick(t,now,rand=Math.random){
  if(!t.seats.length)return false
  if(t.st!=='play'){if(now-t.at>IDLE){t.seats=[];t.st='lobby';t.g=table();t.rev++;return true}return false}
  if(live(t)){
    const q=player(t)
    if(!q)return false
    if(bot(q)){if(now<t.wait)return false;const [kind,to]=moveOf(t.g,q.n,folk[q.bot],rand);return move(t,q,kind,to,now,rand)}
    const g=timeout(t.g,now);if(!g)return false
    t.g=g;if(++q.miss>=MISSES&&!q.gone){turn(t,now,rand);return leave(t,q.key,now,rand)}
    turn(t,now,rand);return true
  }
  if(now<t.wait)return false
  if(t.g.h&&t.settled!==t.g.h.n){t.settled=t.g.h.n;if(settle(t,now,rand))return true}
  deal(t,now,rand);return true
}
// What the one with this key may see: counters, not units; of the cards the open ones, their own two, and at the end those shown.
export function view(t,key=null){
  const q=key===null?null:seatOf(t,key),g=viewOf(t.g,q?q.n+1:-1),k=t.k,by=o=>Object.fromEntries(Object.entries(o).map(([s,x])=>[s,x*k]))
  const out={...g,seats:Object.fromEntries(Object.entries(g.seats).map(([s,x])=>[s,{...x,s:x.s*k}]))}
  if(g.h)out.h={...g.h,cur:g.h.cur*k,min:g.h.min*k,p:Object.fromEntries(Object.entries(g.h.p).map(([s,p])=>[s,{...p,in:p.in*k,bet:p.bet*k}])),...g.h.end&&{end:{...g.h.end,win:by(g.h.end.win)}}}
  return {st:t.st,len:t.len,k,g:out,seats:t.seats.map(s=>({n:s.n,id:s.id,name:s.name,...bot(s)&&{bot:s.bot},...s.out&&{out:s.out},...s.gone&&{gone:1}})),host:host(t)?.n??null,
    won:t.won,say:t.say,rise:t.st==='play'?nextRise(t):0,wait:live(t)?0:t.wait,rev:t.rev}
}
export {SEATS,TURN,seatList}
// What the seat on turn may do, from a view: worked out in units, told in counters.
export function can(v,n){
  const k=v.k,h=v.g.h,own=o=>Object.fromEntries(Object.entries(o).map(([s,q])=>[s,{...q,...q.s!==undefined&&{s:q.s/k},...q.in!==undefined&&{in:q.in/k,bet:q.bet/k}}]))
  const L=legal({...v.g,seats:own(v.g.seats),h:{...h,cur:h.cur/k,min:h.min/k,p:own(h.p)}},n)
  return {toCall:L.toCall*k,pot:L.pot*k,stack:L.stack*k,sizes:L.sizes.map(x=>x*k)}
}
