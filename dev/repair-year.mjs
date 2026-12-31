// B2232: months of a car workshop with different owners, by the rules alone: node dev/repair-year.mjs [--days 120] [--seeds 3] [--choices]
// good: looks in a few times a day, finds most faults, repairs some cars by hand; phone: sets the rules and leaves it to the staff; careless:
// the dearest price, used parts, everybody let in; shady: lives by those one had better not take; holes: presses anything at any time;
// friends: a second player has their own car repaired there all that is allowed. tests/repair.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,guest,rates,R,H,DAY,MINE,faults,faultKeys,placeKeys,customers,agrees,priceOf,partCost,free,freeBay,looksOf,shelfOf,onShelf,guestPrice,closing,carAt,deeds} from '../public/repair-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {waiting} from '../public/business-parts.js'
import * as Fame from '../public/fame-rules.js'
import {dice,wet,somebody} from './business-year.mjs'

const start=Date.UTC(2027,0,3,22),MIN=60e3
const Q=['quick','rain'],N=['neat','rain'],A=['hands','rain'],O=['night','rain'],F=['quick','forgets']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// One owner for some months. at: the hours they look in; skill: how often they find the fault; own: cars by hand each time; staff; shady: whether they
// take those; level, parts, due: what they offer ('best': what brings most by the chance the page shows); ahead: parts kept on the shelf.
export function run({days=120,seed=1,at=[9,13,19],staff=[Q,N],skill=.92,own=2,shady=false,call=false,level='best',part='best',due='best',rule={},kit=[],more=0,ahead=0,late='over',near=.5,till=300,every=1,rich=false,fame=0,others=0,redo=true,claims='redo',only='',town=null}={}){
  let book={},now=start;const last={},luck=dice(seed*1597334677),rain=wet(seed),b=fresh(start+seed*7919e3),sum={},note=(k,c,n)=>{sum[k]=(sum[k]||0)+c;if(!c)sum[k+'N']=(sum[k+'N']||0)+n;if(deeds[k]&&now-(last[k]||0)>=2e4){last[k]=now;book=Fame.done(book,deeds[k],now)}}
  b.clock=b.seen=start;b.day='';b.slot=Math.floor(start/H);b.till=rich?1e7:till*100;b.others=others;let put=0,minutes=0,low=0,left=0,mine=0,turned=0,played=0
  const act=(k,o={})=>acts[k](b,o,now,luck,note),feed=c=>{if(b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  for(const [k,to] of Object.entries(rule))b[k]=to
  const grow=()=>{for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+(rich?0:2e4))act('kit',{id});while(b.more<more&&b.till>R.more.price+(rich?0:2e4))if(act('more').error)break}
  const offers=c=>{let top=null;for(const l of level==='best'?['odav','aus','krobe']:[level])for(const p of part==='best'?['uus','vana']:[part])for(const d of due==='best'?['kiire','homme']:[due]){
    const pay=priceOf(b,c,c.guess,l,p,d),cost=p==='uus'&&b.shelf[c.guess]?0:partCost(b,c.guess,p),v=agrees(b,c,l,p,d)*(pay-cost-(p==='vana'?R.part.vana.breaks*2500:0)-(d==='kiire'?300:0));if(!top||v>top.v)top={v,level:l,part:p,due:d,price:pay}}return top}
  // What an owner does at the car, minutes as they pass for a player.
  const see=c=>{
    if(!c.guess){for(const k of placeKeys.slice(0,2))act('check',{car:c.i,place:k});minutes+=.8;act('think',{car:c.i,fault:luck()<skill?c.fault:c.may.find(k=>k!==c.fault)})}
    if(free(c)){feed(partCost(b,c.guess,'uus'));act('redo',{car:c.i,part:'uus'});minutes+=.1;return}
    for(let i=0;i<2&&b.cars.includes(c)&&c.step==='bay';i++){const {v,...o}=offers(c);feed(partCost(b,c.guess,o.part));act('offer',{car:c.i,...o});minutes+=.3}
    if(!b.cars.includes(c))turned++
  }
  grow()
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){
    now=start+d*DAY+q*15*MIN;const h=q/4;if(!q)b.town=town||Fame.scores(book,now);settle(b,now,rain,note);if(b.left){left++;b.left=null}low=Math.min(low,b.till);if(fame)b.fame=fame
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.3;if(b.rest){feed(0);act('wake')}grow();if(b.till<8e3)feed(15e3)
    const c=waiting(b,now);if(c&&c.id==='politsei'){const v=luck();if(v<near){act('meet',{id:c.id,way:0});minutes+=1}else act('meet',{id:c.id,way:'far'})}
    while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
      b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
    for(const q of b.people)if(q.mood<40&&q.praised!==b.day)act('praise',{n:q.n})
    if(!skill)continue
    for(const c of [...b.cars])if(c.shady&&c.step==='gate'&&!shady)act('away',{car:c.i,how:call?'politsei':''})
    for(let turn=0;turn<own+3;turn++){
      for(const c of [...b.cars])if(c.step==='done'){if(redo&&c.fault!==c.guess){act('hear',{car:c.i});act('again',{car:c.i});minutes+=.2;see(c)}else act('keys',{car:c.i})}
      for(const c of [...b.cars].sort((x,y)=>y.claim-x.claim)){if(c.step==='gate'&&c.claim&&claims!=='redo'){feed(c.pay);act(claims==='refund'?'refund':'away',{car:c.i});continue}
        if(c.step==='gate'&&(!only||c.shady===only||!c.shady))act('lift',{car:c.i});if(c.step==='bay'&&!(c.by>0))see(c)}
      if(ahead&&turn===0)while(onShelf(b)<Math.min(ahead,shelfOf(b))){const k=['klots','amort','laager','aku','paak','summuti'][Math.floor(luck()*6)];if(b.till<2e4||act('stock',{k,n:1}).error)break}
      const c=b.cars.find(c=>c.step==='work'&&!c.by);if(!c||turn>=own)continue
      if(act('begin',{car:c.i}).error)break
      now+=20e3;if(act('hand',{car:c.i,q:.6+luck()*.4}).ok){mine++;minutes+=1.2}
    }
    if(late==='over')for(const c of b.cars)if(['work','part'].includes(c.step)&&c.due&&c.due<now+2*H&&!c.over&&!c.claim&&h>=13&&b.people.length)act('over',{car:c.i})
  }
  const net=Object.entries(sum).filter(([k])=>k!=='kit'&&k!=='more'&&!k.endsWith('N')).reduce((s,[,v])=>s+v,0)
  void played;return {day:Math.round(net/100/days*10)/10,cars:Math.round(b.total/days*10)/10,came:Math.round((sum.cameN||0)/days*10)/10,back:Math.round((sum.backN||0)/days*100)/100,mine:Math.round(mine/days*10)/10,turned:Math.round(turned/days*10)/10,fame:Math.round(b.fame),town:Object.values(b.town).join('/'),minutes:Math.round(minutes/days*10)/10,left,low:low/100,put:put/100,
    sum:Object.fromEntries(Object.entries(sum).filter(([k])=>!k.endsWith('N')).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
export const owners={
  good:{at:[9,13,19],kit:['tester'],ahead:3},
  keen:{at:[8,10,12,14,16,18,20,22],kit:['tolv','tester'],more:1,ahead:4,own:3,near:1,call:true},
  evening:{at:[19],kit:['tolv']},
  alone:{at:[9,13,17,21],staff:[],own:4},
  phone:{at:[18],every:2,skill:0,own:0,staff:[N],near:0},
  manager:{at:[9,18],skill:0,own:0,staff:[Q,N],kit:['tester'],near:0},
  careless:{at:[20],every:2,skill:0,own:0,staff:[['quick','clumsy',true],['hands','forgets',true]],rule:{level:'krobe',parts:'vana',who:'koik'},near:0},
  shady:{at:[9,13,19],shady:true,only:'number',rule:{who:'koik'},kit:['tester']}
}
// Presses whatever there is, closes the workshop now and then: must not win anything.
export function holes({days=120,seed=1}={}){
  const luck=dice(seed*2654435761),b=fresh(start);let put=R.price*100,took=0,now=start,low=0
  const any=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*30;i++){
    now+=luck()*DAY/15;settle(b,now,()=>0);if(luck()<.9)b.seen=now
    const k=any([...Object.keys(acts),'lift','offer','offer','think','begin','hand','keys','away']),c=any(b.cars)||{i:0,may:[]},ns=[...candidates(b,now),...b.people].map(q=>q.n)
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const was=b.till,level=any(['odav','aus','krobe']),part=any(['uus','vana']),due=any(['kiire','homme','aega']),o=k==='rule'?{k:any(['level','parts','who']),to:any(['odav','krobe','uus','vana','koik','x'])}:{car:c.i,place:any(placeKeys),fault:any(c.may),level,part,due,price:c.guess?priceOf(b,c,c.guess,level,part,due):0,q:luck(),how:any(['','politsei']),n:k==='stock'?1:any(ns),k:any(faultKeys),less:luck()<.5,id:k==='meet'?b.chance?.id:any(['tester','tolv','riiul','corner']),way:any([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>12e4){took+=b.till-3e4;b.till=3e4}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;const f=fresh(now);Object.assign(b,f);put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
// Two players who work together: one has a wreck of their own repaired at the other's all that is allowed. What both have, against the same workshop without the friend.
export function friends({days=60,seed=1}={}){
  const go=on=>{const b=fresh(start+seed*7919e3);b.clock=b.seen=start;b.till=1e6;let purse=0;b.people.push({n:somebody(b.seed,'quick','rain').n,wage:rates.wage,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})
    for(let i=0;i<days*24;i++){const now=start+i*H;settle(b,now);b.seen=now;b.people[0].mood=80;b.chance=null
      if(on)for(let k=0;k<3;k++){const price=guestPrice(b,3);if(guest(b,'friend',{wear:3,price},now).ok)purse-=price*100}}
    return {both:(b.till+purse)/100,paid:-purse/100}}
  const a=go(false),c=go(true);return {gain:Math.round((c.both-a.both)/days*100)/100,moved:Math.round(c.paid/days*100)/100}
}
// Two choices side by side, once where the one is better and once where the other is.
const base={at:[9,13,19],own:1}
export const choices=[
  ['What price?',['dear',{level:'krobe'}],['fair',{level:'aus'}],['a very good name, few hands',{...base,fame:98,staff:[Q],own:0,late:''}],['a bad name, one at work',{...base,fame:5,staff:[N]}]],
  ['What price?',['cheap',{level:'odav'}],['dear',{level:'krobe'}],['to be better known, one at work',{...base,staff:[Q],late:''}],['known already',{...base,fame:98}]],
  ['Which part?',['new',{part:'uus'}],['used',{part:'vana'}],['fast hands, a good name',{...base,ahead:5,kit:['riiul','tester'],more:1,fame:70}],['golden hands at work, an empty shelf',{...base,staff:[A,A],own:0}]],
  ['For when?',['today',{due:'kiire'}],['tomorrow',{due:'homme'}],['in the morning, parts on the shelf',{...base,own:3,ahead:5,at:[8,10,12],late:''}],['in the evening',{at:[19,21],own:0,staff:[N],late:''}]],
  ['Whom to take?',['also the shady ones',{shady:true,rule:{who:'koik'}}],['honest ones',{shady:false}],['the owner answers the inspector in person',{...base,near:1,fame:60}],['by phone, a fine every time',{at:[13],own:0,near:0}]],
  ['How many people?',['two',{staff:[Q,N]}],['one',{staff:[N]}],['the owner away, a good name',{at:[18],skill:0,own:0,fame:98,more:1}],['the owner repairs much',{at:[8,10,12,14,16,18,20],own:3,fame:35}]],
  ['What equipment?',['the tester',{kit:['tester']}],['air wrenches',{kit:['tolv']}],['staff that errs, on their own',{at:[18],skill:0,own:0,staff:[F,F]}],['one at work, many cars',{at:[9,13],skill:.95,own:0,staff:[N],fame:95}]],
  ['A lift more?',['a fourth lift',{more:1}],['three',{more:0}],['many cars, waiting for parts',{...base,fame:95,part:'uus',at:[8,11,14,17,20]}],['few cars',{...base,fame:10,at:[13]}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'120'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(18)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <- no real choice'))}
  else{
    for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:300})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})),'friends',JSON.stringify(friends({seed:s})))
  }
}
