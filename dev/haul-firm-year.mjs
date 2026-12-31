// B2115: months of a haulage firm with different owners, by the rules alone: node dev/haul-firm-year.mjs [--days 90] [--seeds 3]
// good: one garage, two drivers, five lines, looks in twice a day; keen: a second garage and four drivers; phone: once a day, one driver;
// careless: takes whatever is dear, never has a lorry serviced; idle: two drivers and one line; greedy: eight lines and one driver;
// holes: presses anything at any time. tests/haul-firm.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,offers,agrees,closing,inTrouble,garagePrice,roomOf,usual,byId,lines,rates,R,H,DAY,garageKeys,lorryKeys,priceKeys,dayNumber} from '../public/haul-firm-rules.js'
import {dayOf} from '../public/firm-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,somebody,wet} from './business-year.mjs'

const start=Date.UTC(2027,3,3,21),Q=['quick','rain'],N=['neat','rain'],A=['hands','rain'],O=['night','rain']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// at: the hours one looks in; every: on each so manieth day; deals, longest: how many lines, how long at most (km); care: when a lorry goes to the workshop;
// calm, far: the share of troubles seen to on the spot and by phone; staff: [[strength, weakness, less]]; trucks: types wanted; garages: how many.
export function run({at=[8,19],every=1,deals=5,longest=400,price='tava',care='varakult',staff=[Q,N],trucks=['vana','vana'],garages=1,calm=.5,far=.5,kit=[],free=true,days=90,seed=1,till=0}={}){
  const luck=dice(seed*2654435761),from=start+seed*7919e3,b=fresh(from),sum={},note=(k,c)=>{if(c)sum[k]=(sum[k]||0)+c},sky=wet(seed)
  b.day='';b.care=care;b.till+=till*100;let put=till,now=from,low=0,late=0,trips=0,broke=0,seenBroke=0,lost=0,seenLost=0,left=0,minutes=0
  const act=(k,o={})=>acts[k](b,o,now,luck,note)
  for(let d=0;d<days;d++)for(let q=0;q<48;q++){
    now=from+d*DAY+q*30*60e3;const h=q/2,was=b.today,day=b.day
    settle(b,now,sky,note);if(b.day!==day){late+=b.was?.day===day?b.today.late:0;trips+=was.trips}
    if(b.left){left++;b.left=null}if(b.lost&&b.lost.at!==seenLost){seenLost=b.lost.at;lost++}if(b.broke&&b.broke.at!==seenBroke){seenBroke=b.broke.at;broke++}low=Math.min(low,b.till)
    const c=inTrouble(b,now);if(c&&h>=8&&h<23&&c.at>=now-30*60e3){const v=luck();if(v<calm+far)act('meet',{id:c.id,way:v<calm?0:'far'});minutes++}
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.4;if(b.rest){if(b.till<0){put+=Math.ceil(-b.till/100);b.till+=Math.ceil(-b.till/100)*100}act('wake')}
    const n=dayNumber(dayOf(now))
    if(b.garages.length<garages&&b.till>garagePrice(b)+8e4)act('garage',{home:garageKeys.find(g=>!b.garages.includes(g)),price:garagePrice(b)})
    const places=2*b.garages.length
    while(b.people.length<Math.min(staff.length,places,b.lorries.length)&&b.till>rates.hire){const [g,w,less]=staff[b.people.length],n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);b.till-=rates.hire;note('hire',-rates.hire)
      b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
    if(b.lorries.length<trucks.length){const type=trucks[b.lorries.length],home=b.garages.find(g=>b.lorries.filter(l=>l.home===g).length<2)||b.garages.find(g=>roomOf(b,g)>0);if(home&&b.till>=R.lorries[type].price+3e4)act('buy',{type,price:R.lorries[type].price,home})}
    for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+6e4)act('kit',{id})
    if(free)for(const q of b.people)if(q.mood<40){if(b.till>rates.bonus*4&&q.given!==b.day)act('bonus',{n:q.n});else if(q.praised!==b.day)act('praise',{n:q.n})}
    const want=Math.min(deals,Math.ceil(deals*b.lorries.length/trucks.length))
    while(b.deals.length<want){
      const l=offers(b,n).filter(p=>byId[p].m/1000<=longest).sort((x,y)=>usual(y)-usual(x));let ok=false
      for(const p of l){const ask=priceKeys.slice(0,priceKeys.indexOf(price)+1).reverse().find(k=>agrees(b,p,k,n));if(ask&&act('sign',{p,price:ask}).ok){ok=true;break}}
      if(!ok)break
    }
    if(price!=='odav')for(const o of b.deals)if(o.price==='odav'&&o.done>=R.raise)act('raise',{p:o.p})
  }
  const net=Object.entries(sum).filter(([k])=>!['kit','more','hire'].includes(k)).reduce((s,[,v])=>s+v,0)
  return {day:Math.round(net/100/days*10)/10,till:Math.round(b.till/100),worth:closing(b),put,fame:Math.round(b.fame),trips:Math.round(trips/days*10)/10,late,broke,lost,left,low:Math.round(low/100),minutes:Math.round(minutes/days*10)/10,
    sum:Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
export const owners={
  good:{},
  keen:{at:[8,13,19],garages:2,staff:[Q,N,A,O],trucks:['vana','vana','uus','uus'],deals:8,price:'kallis',kit:['tookoda','korrapidaja'],calm:.8,far:.2},
  phone:{at:[19],staff:[Q],trucks:['vana'],deals:3,calm:0,far:1,free:false},
  careless:{at:[19],every:2,price:'kallis',care:'ise',staff:[['neat','clumsy',true],['quick','late',true]],calm:0,far:0,free:false},
  greedy:{at:[20],deals:8,price:'kallis',staff:[Q],trucks:['vana'],calm:0,far:0,free:false},
  idle:{at:[13],every:2,deals:1,longest:100,staff:[['neat','clumsy'],['hands','forgets']],calm:0,far:0,free:false}
}
// Presses whatever there is, closes the firm now and then: must not win anything.
export function holes({days=90,seed=1}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=R.price*100,took=0,now=start,low=0;const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*24;i++){
    now+=luck()*DAY/12;settle(b,now,wet(seed),()=>{});if(luck()<.9)b.seen=now
    const k=pick([...Object.keys(acts),'sign','sign','help','buy','part','move','garage']),ns=[...candidates(b,now),...b.people].map(q=>q.n),type=pick([...lorryKeys,'x'])
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const was=b.till,o={p:pick([...lines.map(l=>l.id),'x']),m:pick([...b.lorries.map(l=>l.i),0]),type,home:pick([...garageKeys,'x']),price:k==='sign'?pick([...priceKeys,'x']):k==='garage'?garagePrice(b):R.lorries[type]?.price,n:pick([...ns,5]),less:luck()<.3,id:pick(['tookoda','korrapidaja','corner','x']),way:pick([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>5e5){took+=b.till-1e5;b.till=1e5}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;Object.assign(b,fresh(now),{after:b.after});put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{days:{type:'string',default:'90'},seeds:{type:'string',default:'3'}}});void H
  for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:300})))
  for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})))
}
