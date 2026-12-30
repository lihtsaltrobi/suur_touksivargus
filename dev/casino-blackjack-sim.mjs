// B2081: what blackjack takes in the long run from somebody who plays it as well as it is known how to (basic strategy, wise() in
// public/blackjack-rules.js), by the server's own rules and chance:
//   node dev/casino-blackjack-sim.mjs [rounds, 20 million by default]
// Then a counter of cards (Hi-Lo), who bets high when the cards seen so far promise well, and players who play by feeling. tests/casino-blackjack.test.mjs
// runs a short one with a chance that repeats.
import {pathToFileURL} from 'node:url'
import {randomInt} from 'node:crypto'
import {SHOE,HIDDEN,deal,act,current,pays,total,worth,wise,canDouble} from '../public/blackjack-rules.js'
import {blackjack} from '../server/casino-blackjack.mjs'

// One round of players who bet `stakes` and decide by play(hand, the dealer's open card): {staked, back, r}.
export function round(stakes,pick,play=wise){
  const bets=stakes.map((n,i)=>({key:i+1,seat:i,on:'k0',n}));let r=deal(bets,pick)
  for(let h=current(r);h;h=current(r)){const a=act(r,h.key,play(h,r.dealer[0]),pick);if(!a)throw Error('cannot be played');r=a.r;if(a.more)bets.push({key:h.key,seat:h.seat,...a.more})}
  let staked=0,back=0;for(const b of bets){staked+=b.n;back+=pays(r,b)}
  return {staked,back,r}
}
// What the house keeps of each euro first bet, and how sure that is (one standard error).
export function edge(rounds,pick,{play=wise,stake=100}={}){
  let sum=0,squares=0;const stakes=[stake]
  for(let i=0;i<rounds;i++){const {staked,back}=round(stakes,pick,play),d=(back-staked)/stake;sum+=d;squares+=d*d}
  return {edge:-sum/rounds,error:Math.sqrt(squares/rounds-(sum/rounds)**2)/Math.sqrt(rounds)}
}
const low=c=>{const v=worth(c);return v<7?1:v>9?-1:0}
// Counts every card of the rounds before as if the shoe went on, begins anew when three quarters of it are gone, and bets ten times as much from +2 a deck on.
export function counter(rounds,pick){
  let count=0,gone=0,out={high:0,highStake:0,low:0,lowStake:0,rounds:0}
  for(let i=0;i<rounds;i++){
    if(gone>SHOE*.75)count=gone=0
    const high=count/((SHOE-gone)/52)>=2,stake=high?200:20,{staked,back,r}=round([stake],pick)
    if(high){out.high+=back-staked;out.highStake+=stake;out.rounds++}else{out.low+=back-staked;out.lowStake+=stake}
    for(const c of [...r.dealer,...r.hands.flatMap(h=>h.cards)]){count+=low(c);gone++}
  }
  return {high:-out.high/out.highStake,low:-out.low/out.lowStake,all:-(out.high+out.low)/(out.highStake+out.lowStake),share:out.rounds/rounds}
}
export const styles={
  'nagu diiler, võtab 17-ni':h=>total(h.cards).n<17?'hit':'stand',
  'ei riski kunagi, jääb 12 peal':h=>total(h.cards).n<12?'hit':'stand',
  'topeldab iga 9, 10 ja 11':h=>{const {n}=total(h.cards);return canDouble(h)&&n>8&&n<12?'double':n<17?'hit':'stand'}
}
// The same through the game itself: bets, decisions and payment by the base. The players see only what a page is sent.
export function throughGame(rounds,pick,players=5,stake=100){
  let g=blackjack.fresh(),first=0,sum=0,now=1e6;const seats=new Map(Array.from({length:players},(_,i)=>[i,i+1])),ask=(key,what)=>{const s=blackjack.ask(g,{seat:key-1,key,what,now,pick,seats});if(s.why)throw Error(s.why);g=s.g;for(const m of s.moves||[])sum+=m.d}
  for(let i=0;i<rounds;i++){
    for(const k of seats.values()){ask(k,{bet:{on:'k0',n:stake}});first+=stake}for(const k of seats.values())ask(k,{ready:true})
    while(g.st==='play'){const {r}=blackjack.view(g,null),h=current(r);if(r.dealer[1]!==HIDDEN)throw Error('the hidden card is seen');ask(h.key,{act:wise(h,r.dealer[0])})}
    now+=1e6;g=blackjack.tick(g,{now,pick,seats}).g
  }
  return -sum/first
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  // The system's own numbers, taken in blocks: the same generator the server asks one by one.
  const rounds=+process.argv[2]||2e7,block=new Uint32Array(1<<14);let at=block.length
  const {getRandomValues}=globalThis.crypto,pick=n=>{if(at===block.length){getRandomValues.call(globalThis.crypto,block);at=0}return Math.floor(block[at++]/4294967296*n)},pc=x=>(x*100).toFixed(2)+' %'
  const say=(name,q)=>console.log('  '+name.padEnd(34),pc(q.edge).padStart(8),' ± '+pc(q.error))
  console.log('Maja osa esimesest panusest, '+rounds+' ringi:');say('parim mäng, panus 100 €',edge(rounds,pick))
  for(const stake of [5,25])say('parim mäng, panus '+stake+' €',edge(rounds/4,pick,{stake}))
  for(const [name,play] of Object.entries(styles))say(name,edge(rounds/20,pick,{play}))
  const c=counter(rounds/2,pick);console.log('Kaardilugeja, '+rounds/2+' ringi: kõrge panus '+pc(c.share)+' ringides; maja osa neis '+pc(c.high)+', teistes '+pc(c.low))
  console.log('Läbi mängu enda, viis mängijat, '+rounds/100+' ringi:',pc(throughGame(rounds/100,n=>randomInt(n))))
}
