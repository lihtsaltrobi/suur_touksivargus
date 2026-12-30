// B1654 (Andres): the rap battle in front of Linnahall. Every city day at 15.00 and at 21.00 two made-up rappers stand on
// a small stage before the south front of Linnahall, three rounds each, then the crowd votes and the stage is free: a
// player steps up and answers one of them. Who stands where and says what at a moment follows from the shared clock alone;
// only the votes and the player on the stage come from the server (server/rap.mjs). Pure, for rap.js, rap-sound.js, the
// server and the tests; the words are in rap-lines.js.
import {dayMs,cityEpoch} from './clock.js'
import {frame} from './venues.js'
import {headingTo} from './facing.js'
import {battles,host,jabs,shouts,people,silence} from './rap-lines.js'

// ---- The clock: shows are numbered through the days, two a day; t is the seconds since a show began.
export const hours=[15,21],bpm=84,bar=60/bpm*4,step=bar/16
const midnight=(now,epoch)=>Math.max(0,now-epoch)+dayMs/2 // the epoch is a noon
export const startOf=(id,epoch)=>epoch-dayMs/2+(Math.floor(id/2)+hours[id%2]/24)*dayMs
export const early=45 // s before the hour the first come
// Bars: the opening, three rounds, the vote, the raised hands, the winner; then the free stage.
export const opening=8,round=20,turn=8,voteAt=opening+3*round,countAt=voteAt+4,wonAt=countAt+4,freeAt=wonAt+3
const secs=n=>n*bar
export const times={vote:secs(voteAt),count:secs(countAt),won:secs(wonAt),free:secs(freeAt)}
export const free=110 // s a player may step up in
export const lastStep=times.free+free
// A player on the stage: the host calls, three times two bars of the rapper, four to choose in, two for the answer and one
// for the crowd; the raised hands and the winner.
export const guest={call:2,round:9,say:2,think:4,answer:2,count:29,won:31,bars:35}
export const guestSeconds=secs(guest.bars),leaving=21
export const endOf=(from=null)=>(from===null?lastStep:Math.max(lastStep,from+guestSeconds))+leaving
// The show that is on at now (or whose people are coming), {id,t,start}, or null. end: when this one is over.
export function moment(now,epoch=cityEpoch,end=endOf()){
  const days=midnight(now,epoch)/dayMs,id=Math.floor(days)*2+(days%1*24>=hours[1]-1?1:0)
  for(const k of [id-1,id,id+1]){
    if(k<0)continue
    const t=(now-startOf(k,epoch))/1000
    if(t>=-early&&t<end)return {id:k,t,start:startOf(k,epoch)}
  }
  return null
}
export const nextStart=(now,epoch=cityEpoch)=>{for(let id=Math.max(0,Math.floor(midnight(now,epoch)/dayMs)*2-1);;id++)if(startOf(id,epoch)>now)return startOf(id,epoch)}
// Another battle each time, and not the same ones every evening.
export const battleOf=id=>(id+Math.floor(id/battles.length))%battles.length

// A number 0..1 for a show and a use of it, the same for everybody.
export function luck(id,k){let h=Math.imul(id+1,0x27d4eb2d)^Math.imul(k+7,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);return ((h^h>>>13)>>>0)/4294967296}

// ---- The show: {who, text, at, long, kind, …} in order. A rapper's line has pair (0 or 1: the first or second of a
// rhyming pair) and both (the pair as it stands in the bubble when the second is told).
const kept=new Map()
export function plan(id){
  const n=battleOf(id)
  if(kept.has(id))return kept.get(id)
  const b=battles[n],second=b.first==='k'?'t':'k',lines=[],turns=[]
  const put=(who,text,at,bars,more)=>lines.push({who,text,at:secs(at),long:secs(bars),...more})
  host.open.forEach((text,i)=>put('h',text,i*2,2,{kind:'open',calls:i===1?'k':i===2?'t':null}))
  let shout=Math.floor(luck(id,1)*shouts.length)
  for(let r=0;r<3;r++){
    let at=opening+r*round
    put('h',host.rounds[b.first][r],at,2,{kind:'round'});at+=2
    for(const [k,who] of [[0,b.first],[1,second]]){
      const words=b.turns[r*2+k]
      turns.push({who,round:r,at:secs(at),long:secs(turn)})
      words.forEach((text,i)=>put(who,text,at+i,1,{kind:'rap',round:r,line:i,pair:i%2,...i%2&&{both:words[i-1]+'\n'+text},rhyme:words[i^1]}))
      put('c'+Math.floor(luck(id,20+r*2+k)*crowd.length),shouts[shout++%shouts.length][1],at+turn,1,{kind:'shout',for:who})
      at+=turn+1
    }
  }
  host.vote.forEach((text,i)=>put('h',text,voteAt+i*2,2,{kind:'vote'}))
  put('h',host.count[b.first],countAt,2,{kind:'count',for:b.first});put('h',host.count[second],countAt+2,2,{kind:'count',for:second})
  const p={id,n,first:b.first,second,title:b.title,lines,turns}
  if(kept.size>6)kept.clear()
  kept.set(id,p);return p
}
export const lineAt=(lines,t)=>lines.findLast(l=>t>=l.at&&t<l.at+l.long)||null
// While the stage is free and empty the host calls every fifth bar or so.
export function calling(id,t){
  const s=t-times.free;if(s<0||t>=lastStep)return null
  const n=Math.floor(s/secs(5)),at=times.free+n*secs(5)
  return t<at+secs(2)&&at+secs(2)<=lastStep?{who:'h',text:host.free[(n+id)%host.free.length],at,long:secs(2),kind:'free'}:null
}

// ---- The vote: how many hands for each. The crowd's own lean to one side a little; a player's voice counts twice.
export const weight=2
export function hands(id,votes={k:0,t:0}){
  const own=6+Math.floor(luck(id,2)*6) // 6..11 of 17
  return {k:own+weight*votes.k,t:crowd.length-own+weight*votes.t,own}
}
export const winner=(id,votes)=>{const h=hands(id,votes);return h.k>h.t?'k':'t'}
// Whether the one in the crowd at i puts a hand up for side.
const order=new Map()
export function handUp(id,i,side){
  if(!order.has(id)){if(order.size>6)order.clear();order.set(id,crowd.map((_,k)=>k).sort((a,b)=>luck(id,100+a)-luck(id,100+b)))}
  return (order.get(id).indexOf(i)<hands(id).own)===(side==='k')
}

// ---- A player on the stage. n: how many were up before in this show. The rapper takes turns, the three jabs are drawn.
export const rivalOf=(id,n)=>(id+n)%2?'t':'k'
const draw=(list,key)=>list.map((q,i)=>[key(i),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])
export function duel(id,n){
  const rival=rivalOf(id,n),k=300+n*40
  return {rival,rounds:draw(jabs[rival],i=>luck(id,k+i)).slice(0,3).map(({lines,picks},r)=>({lines,picks:draw(picks,i=>luck(id,k+10+r*5+i)).map(p=>({kind:p[0],text:p.slice(2)}))}))}
}
export const worth=kind=>kind==='2'?2:kind==='r'||kind==='t'?1:0
export const points=(id,n,picks)=>duel(id,n).rounds.reduce((s,q,r)=>s+worth(q.picks[picks[r]]?.kind),0)
export const guestHands=score=>[1,3,5,8,10,13,16][score]
export const guestWins=score=>guestHands(score)*2>crowd.length
// When the answers of round r may be given: from the rapper's second line on, till the bar of the answer. From the start.
export const window=r=>({from:secs(guest.call+r*guest.round+1),to:secs(guest.call+r*guest.round+guest.say+guest.think)})
export const startFor=t=>(Math.floor(t/bar)+2)*bar // the bar after next, so that everybody hears of it in time
// The lines of the stage: {id,n,from,picks}, at in the show's own seconds.
export function guestLines(id,s){
  const d=duel(id,s.n),out=[],put=(who,text,at,bars,more)=>out.push({who,text,at:s.from+secs(at),long:secs(bars),...more})
  put('h',host.guest,0,guest.call,{kind:'guest'})
  d.rounds.forEach((q,r)=>{
    const at=guest.call+r*guest.round
    q.lines.forEach((text,i)=>put(d.rival,text,at+i,1,{kind:'jab',round:r,pair:i,...i&&{both:q.lines.join('\n')},rhyme:q.lines[1-i]}))
    const a=q.picks[s.picks[r]],w=worth(a?.kind)
    put('g',a?.text||silence,at+guest.say+guest.think,guest.answer,{kind:'answer',round:r,worth:w,rhyme:q.lines[1]})
    if(w===2)put('c'+Math.floor(luck(id,500+s.n*9+r)*crowd.length),shouts[Math.floor(luck(id,520+s.n*9+r)*shouts.length)][1],at+guest.say+guest.think+guest.answer,1,{kind:'shout',for:'g'})
  })
  const score=points(id,s.n,s.picks)
  put('h',host.guestCount,guest.count,2,{kind:'count',for:'g',hands:guestHands(score)})
  put('h',guestWins(score)?host.guestWon:host.guestLost,guest.won,4,{kind:'over',won:guestWins(score)})
  return out
}
export const pay={part:10,win:20} // euros, once a show

// ---- The place: a frame on the grass before the south front (+z away from the house, x along it), clear of the parking
// lane south of it. The deck, who stands on it, seventeen in three arcs with a lane in the middle, the boxes.
export const site=frame(1020,-850.45,.087)
export const deck={w:5.8,d:3,over:.14,step:{z:1.5,w:2.2,d:.46}}
export const stand={k:{x:-1.65,z:.25},t:{x:1.65,z:.25},h:{x:0,z:-.85},g:{x:0,z:.75}}
export const speakers=[{x:-3.6,z:.55},{x:3.6,z:.55}],poster={x:-7.2,z:3.4}
export const middle=site.world(0,4.5)
const arcs=[[3.7,5,.98],[5,6,.98],[6.3,6,.9]]
export const crowd=arcs.flatMap(([r,n,wide],k)=>Array.from({length:n},(_,i)=>{
  const f=n===5?[-1,-.62,-.27,.4,.92][i]:(i-2.5)/2.5*(Math.abs(i-2.5)<1?1.5:1),a=f*wide+(k===1?.05:0)+.05*Math.sin(i*5+k*3)
  return {x:Math.sin(a)*r,z:.6+Math.cos(a)*r+.14*Math.sin(i*7+k)}
}))
export const near={build:100,drop:120,sound:110,talk:32,part:13}
export const inCrowd=(x,z)=>{const q=site.local(x,z);return Math.abs(q.x)<8&&q.z>deck.d/2-.2&&q.z<10.5}
export const onDeck=q=>Math.abs(q.x)<deck.w/2&&Math.abs(q.z)<deck.d/2

// The way in and out: a straight line from the lawn's ends, one after another. m: metres along it still to go, 0 there.
const pace=1.35,last=crowd.length+3
const side=(x,i)=>({x:(x<0||x===0&&i%2?-1:1)*(15+i%4*1.3),z:3.6+i%5*1.1})
export function walk(spot,i,t,end){
  const from=side(spot.x,i),dx=from.x-spot.x,dz=from.z-spot.z,far=Math.hypot(dx,dz)
  const there=-3-(i*7%last)/last*(early-3-far/pace-1),out=end-leaving+(i*5%last)/last*2.5
  const m=t<there?(there-t)*pace:t>out?(t-out)*pace:0
  if(m<=0)return {x:spot.x,z:spot.z,walks:false}
  if(m>=far)return null
  return {x:spot.x+dx*m/far,z:spot.z+dz*m/far,walks:true,a:t<there?headingTo(from,spot):headingTo(spot,from)}
}

// ---- What the crowd does at t: up (0..1 hands in the air), nod (0..1), for (whose hands are asked for).
const bump=(x,long)=>x<0||x>long?0:Math.min(1,x/.18,(long-x)/.5)
export function mood(lines,t){
  let up=0
  const l=lineAt(lines,t)
  for(const q of lines){
    if(q.at>t)break
    if(q.kind==='shout'||q.kind==='over'&&q.won)up=Math.max(up,bump(t-q.at,q.long)*(q.kind==='over'?.9:1))
    // A short raise after every second pair; the pairs of the last round get one each.
    if(q.kind==='rap'&&q.pair&&(q.line%4===3||q.round===2))up=Math.max(up,.6*bump(t-q.at-q.long*.8,1.1))
    if(q.kind==='answer'&&q.worth===2)up=Math.max(up,.8*bump(t-q.at-q.long*.6,1.4))
  }
  return {up,nod:l?.kind==='rap'||l?.kind==='jab'?1:.55,for:l?.kind==='count'?l:null}
}

// ---- The words against the beat.
const vowel='aeiouõäöü',isVowel=c=>vowel.includes(c)
const wordsOf=text=>text.toLowerCase().replace(/[^a-zõäöüšž\- ]/g,'').split(/[\s-]+/).filter(Boolean)
// The syllables of a line: {v: its first two sounds, c: what it opens with, strong: it begins a word, long}. A run of three
// vowels is two syllables (sai-a, jõu-a), as of four.
export function syllables(text){
  const out=[]
  for(const w of wordsOf(text)){
    let i=0,first=true
    while(i<w.length){
      let c='';while(i<w.length&&!isVowel(w[i]))c+=w[i++]
      if(i>=w.length){if(first)out.push({v:'ee',c:w[0],strong:true,long:true});break} // MC and the like
      let v='';while(i<w.length&&isVowel(w[i])&&v.length<2)v+=w[i++]
      const tail=w.slice(i).match(/^[^aeiouõäöü]*/)[0]
      out.push({v,c:c.slice(-1),strong:first&&!light.has(w),long:v.length>1||tail.length>1});first=false
    }
  }
  return out
}
// Small words nobody leans on, though each begins a word.
const light=new Set('ja on ma sa ta me ei et kui see mu su ju ka siis sul mul oli olen olla nii aga või kes mis meil juba'.split(' '))
const lastWord=text=>wordsOf(text).at(-1)||''
// What two line ends share, from a vowel on ('' when they are the same word): the rhyme.
export function rhyme(a,b){
  const x=lastWord(a),y=lastWord(b);let n=0
  if(x===y)return ''
  while(n<Math.min(x.length,y.length)&&x.at(-1-n)===y.at(-1-n))n++
  let s=x.slice(x.length-n)
  while(s&&!isVowel(s[0]))s=s.slice(1)
  return s
}
// A true one takes in the sound under the stress: two syllables alike, or one that is long.
export const rhymes=(a,b)=>{const s=rhyme(a,b),n=syllables(s).length;return n>1||n===1&&s.length>2||/^([aeiouõäöü])\1$|^[aeiouõäöü]{2}$/.test(s)}
// The steps (sixteenths of the bar) on which the syllables of a line fall, so that the rhyme comes on the fourth beat and
// the words' first syllables, where Estonian has its stress, on beats. {steps, cost}: a low cost is a smooth line; a long
// line begins up to three steps before its bar.
const flows=new Map()
export function flow(text,other=''){
  const key=text+'|'+other;if(flows.has(key))return flows.get(key)
  const list=syllables(text),tail=Math.min(list.length,Math.max(1,syllables(rhyme(text,other)).length)),m=list.length-tail
  const at=(q,s)=>{const p=(s+16)%4;return q.strong?(p===0?0:p===2?.8:3):p===0?1.5:p===2?.4:.5}
  const gap=(g,q)=>g===1?(q.long?.35:0):g===2?.1:g===3?.8:g===4?1.8:9
  let rows=new Map([[null,{cost:0,steps:[]}]])
  for(let i=0;i<m;i++){
    const next=new Map()
    for(const [was,r] of rows)for(let s=was===null?-3:was+1;s<=12-(m-i);s++){
      const cost=r.cost+at(list[i],s)+(was===null?(s<0?.7:s*.45):gap(s-was,list[i-1]))
      if(!next.has(s)||next.get(s).cost>cost)next.set(s,{cost,steps:[...r.steps,s]})
    }
    rows=next
  }
  let best=null
  for(const [was,r] of rows){const cost=r.cost+(was===null?0:gap(12-was,list[m-1]));if(!best||cost<best.cost)best={cost,steps:r.steps}}
  if(best)best={cost:best.cost/Math.max(1,list.length),steps:[...best.steps,...Array.from({length:tail},(_,i)=>i?Math.min(15,12+i*2):12)]}
  if(flows.size>400)flows.clear()
  flows.set(key,best);return best
}
