// B2082: what the casino's machines give back in the long run, played by the server's own game (server/casino-slots.mjs), bonus rounds included, against what
// public/slots-rules.js counts exactly; and what the wheel of fortune gives a day.
//   node dev/casino-slots-sim.mjs [rounds a machine, two million by default]
// tests/casino-slots.test.mjs runs a short one with a chance that repeats.
import {pathToFileURL} from 'node:url'
import {randomInt} from 'node:crypto'
import {themes,returnOf,RETURNS,deciding,choices,deal,choose,timesOf,SPIN,LAST} from '../public/slots-rules.js'
import {turn,mean} from '../public/fortune-rules.js'
import {slots} from '../server/casino-slots.mjs'

// How a player may decide in the bonus rounds: at random, always the first choice, always the last (in the tram: run on to the end).
export const ways={juhuslik:(l,pick)=>l[pick(l.length)],esimene:l=>l[0],viimane:l=>l.at(-1)}
// {back: share of the stakes that came back, error: of the mean (one sigma), hits, bonuses, most} of so many rounds by the rules alone.
export function run(theme,rounds,pick,way=ways.juhuslik){
  let sum=0,square=0,hits=0,bonuses=0,most=0
  for(let i=0;i<rounds;i++){
    let r=deal(theme,1,pick);if(r.bonus)bonuses++
    while(deciding(r))r={...r,bonus:choose(theme,r.bonus,way(choices(theme,r.bonus),pick),pick)}
    const n=timesOf(r);sum+=n;square+=n*n;if(n)hits++;if(n>most)most=n
  }
  const back=sum/rounds;return {back,error:Math.sqrt((square/rounds-back*back)/rounds),hits:hits/rounds,bonuses:bonuses/rounds,most}
}
// The same through the game itself: bets, turns and payments as the base makes them.
export function throughGame(theme,rounds,pick,way=ways.juhuslik,n=5){
  let g=slots.fresh(),now=1e6,staked=0,back=0;const c={seat:0,key:1,pick,place:{theme},seats:new Map([[0,1]])}
  const step=s=>{if(!s||s.why)throw Error('refused: '+s?.why);g=s.g;for(const m of s.moves||[])if(m.d<0)staked-=m.d;else back+=m.d}
  for(let i=0;i<rounds;i++){
    step(slots.ask(g,{...c,now,what:{bet:{on:'s',n}}}))
    while(g.st==='play'){const b=g.r.bonus,k=b.run?.length??b.open?.length??b.sung?.length??b.at;step(slots.ask(g,{...c,now,what:{act:{i:way(choices(theme,b),pick),k}}}))}
    if(g.st!=='show')throw Error('not paid');now+=SPIN+LAST
  }
  return back/staked
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const rounds=+process.argv[2]||2e6,pick=n=>randomInt(n),p=x=>(x*100).toFixed(2)+' %'
  themes.forEach((t,i)=>{
    const q=returnOf(i);console.log('\n'+t.name+' · kirjas '+RETURNS[i]+' % · täpselt '+p(q.all)+' (jooned '+p(q.lines)+', boonus '+p(q.bonus)+') · joonevõit '+p(q.hits)+' keerutustest, boonus 1 / '+(1/q.often).toFixed(0))
    for(const [name,way] of Object.entries(ways)){const s=run(i,rounds,pick,way);console.log('  '+name.padEnd(9)+p(s.back)+' ± '+p(s.error)+' · suurim '+s.most+'×')}
    console.log('  serveri mäng, '+rounds/20+' ringi: '+p(throughGame(i,rounds/20,pick)))
  })
  let sum=0,cars=0;for(let i=0;i<rounds;i++){const r=turn(pick,{hat:true,car:true});sum+=r.prize.n;if(r.for==='car')cars++}
  console.log('\nÕnneratas: '+(sum/rounds).toFixed(2)+' € päevas (täpselt '+mean.toFixed(2)+'), auto 1 / '+(rounds/cars).toFixed(0))
}
