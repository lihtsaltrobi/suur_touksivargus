// B2086: a year of a business with different owners, by the rules alone: node dev/business-year.mjs [--days 365] [--seeds 5]
// good: plays an evening, chooses, fetches by themselves; middling: looks in twice a day, the van fetches; careless: a look every other
// day; phone: never leaves the sofa but never sleeps; holes: presses anything at any time. tests/business.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,fleet,lying,rates,places,placeKeys,rateAt,streakOf,worth,H,DAY,permitOf} from '../public/business-rules.js'

export function dice(seed){let s=seed>>>0||1;return ()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);s=s+0x6D2B79F5>>>0;return ((s^s>>>14)>>>0)/4294967296}}
// Rain about a sixth of the time, hours at a time.
export const wet=seed=>t=>{const n=Math.floor(t/(2*H))+seed*7919,x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)<.17?.8:0}
const start=Date.UTC(2027,0,3,22)
export function year(kind,{days=365,seed=1}={}){
  const luck=dice(seed*2654435761),rain=wet(seed),b=fresh(start),sum={},note=(k,c)=>{sum[k]=(sum[k]||0)+c}
  let put=rates.price*100,minutes=0,now=start,took=0,low=0,best=-1e9
  const act=(k,o={})=>{settle(b,now,rain,note);b.seen=now;return acts[k](b,o,now,luck,note)}
  const feed=c=>{if(b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  const best_=(lo=0,hi=99)=>placeKeys.map(k=>[k,rateAt(k,now,rain(now),streakOf(b,k))]).filter(([,r])=>r>=lo&&r<=hi).sort((a,b)=>b[1]-a[1])[0]?.[0]
  const open_=()=>{if(b.rest){feed(0);act('wake')}},mend=how=>{if(b.broken){feed(b.broken*rates.repair);act('fix',{how})}}
  const fetch=self=>{
    if(!b.out)return
    if(self){act('end');const n=lying(b);for(let i=0;i<n;i++)act('pick',{i});minutes+=1.5+n*.45}else{feed(lying(b)*rates.van);act('van');minutes+=.3}
  }
  const grow=()=>{if(fleet(b)<rates.most&&b.till>rates.more+15000)act('more')}
  const send=place=>{feed(20*rates.battery);act('go',{place});minutes+=.4}
  const owner={
    good(h){
      if(h<18||h>=23.4||h%.25)return
      settle(b,now,rain,note)
      open_()
      if(b.out&&!b.out.flat&&h<23.25)return
      if(b.out)fetch(b.out.flat>0&&h<23)
      mend('handy');grow()
      if(h<23)send(best_(4)||best_());else send(best_(0,2)||'noblessner')
    },
    middling(h){if(h!==9&&h!==20)return;settle(b,now,rain,note);open_();if(b.out?.flat)fetch(false);if(!b.out){mend('repair');send(h===9?'telliskivi':'noblessner')}},
    careless(h,d){if(d%2||h!==20)return;settle(b,now,rain,note);open_();if(!b.out){if(b.broken>4)mend('tape');send('vanalinn')}},
    phone(h){settle(b,now,rain,note);if(b.out?.flat)fetch(false);if(!b.out){mend('repair');grow();send(best_())}},
    holes(){
      settle(b,now,rain,note)
      for(let i=0;i<6;i++){
        const k=['go','end','pick','van','fix','more','wake'][Math.floor(luck()*7)]
        feed(rates.van*2);act(k,{place:placeKeys[Math.floor(luck()*4)],i:Math.floor(luck()*20)-2,how:['tape','repair','handy','x'][Math.floor(luck()*4)]})
      }
      if(luck()<.002){const w=worth(b)*100;const n=b.rides,day=b.day;took+=w+Math.max(0,b.till);put+=rates.price*100;Object.assign(b,fresh(now),{rides:n,day})}
    }
  }[kind]
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){now=start+d*DAY+q*15*60e3;owner(q/4,d);if(b.till<low)low=b.till
    if(b.rides>permitOf(b))throw Error('over the permit')}
  settle(b,now,rain,note);best=(b.till+took-put)/100
  const moneyIn=sum.rides||0,run=Object.entries(sum).filter(([k])=>k!=='more').reduce((s,[,v])=>s+v,0)
  return {kind,seed,net:Math.round(best),running:Math.round(run/100/days*10)/10,rides:Math.round(moneyIn/100/days),fleet:fleet(b),minutes:Math.round(minutes/days*10)/10,low:low/100,sum:Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.round(v/100)]))}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{days:{type:'string',default:'365'},seeds:{type:'string',default:'3'}}})
  for(const k of ['good','middling','careless','phone','holes'])for(let s=1;s<=+o.seeds;s++)console.log(JSON.stringify(year(k,{days:+o.days,seed:s})))
}
