// B2108: months of a waste firm with different owners, by the rules alone: node dev/waste-firm-year.mjs [--days 90] [--seeds 3] [--choices]
// solo: drives every round themselves; good: one at work and an owner who looks in and drives a round; keen: many contracts, two lorries, two
// people; phone: looks in once a day and settles all by phone; careless: takes whatever is dear and lets everything be; greedy: signs whatever
// there is and drives one round in the evening; idle: two people, a dear lorry and two customers; holes: presses
// anything at any time. tests/waste-firm.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,takes,emptied,brings,fits,dueOn,binsOf,dealAt,holdOf,rates,R,H,DAY,places,byId,isPlace,offers,agrees,closing,inTrouble,sellOf,heapOf,lorryKeys,loadKeys,priceKeys,stuffKeys,dayNumber,MINE,FRIEND,roundOf} from '../public/waste-firm-rules.js'
import {dayOf} from '../public/firm-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,somebody,wet} from './business-year.mjs'

const start=Date.UTC(2027,3,3,21)
const Q=['quick','rain'],N=['neat','rain'],O=['night','rain'],A=['hands','rain'],near=['kuuli','paneeli','laagna'],all=['kuuli','paneeli','laagna','mustakivi','karberi']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// One way of keeping it. at: the hours one looks in; self: rounds one drives at each look; deals, want, where: how many contracts, the kinds
// dearest first, the districts; price: what one asks; kolk: 'match', 'talk' (on the spot, only by whoever is in town) or '' (let it be);
// lorries: types wanted; load; sort; sell: 'now' or 'good' (waits for a good price or a full heap); staff: [[strength, weakness, less]];
// help: what would be late goes to Kolm Kotti; calm, far: the share of troubles seen to on the spot and by phone; rain: how much of the time.
export function run({at=[8,13,20],every=1,self=0,deals=6,want=['resto','pood','maja'],where=near,price='tava',kolk='match',lorries=['vana'],load='paras',sort=false,sell='now',staff=[Q],help=false,calm=.5,far=.5,kit=[],free=true,rain=true,
  days=90,seed=1,till=0,rich=false,whole=false,cram=1}={}){
  const luck=dice(seed*2654435761),from=start+seed*7919e3,b=fresh(from),sum={},note=(k,c,n)=>{if(c)sum[k]=(sum[k]||0)+c;else sum[k+'N']=(sum[k+'N']||0)+n},sky=rain?rain>1?()=>luck()<.5?.8:0:wet(seed):()=>0
  b.day='';let put=0,now=from,minutes=0,left=0,low=0,lost={kolk:0,late:0},late=0,bins=0,seenLost=0,broke=0,seenBroke=0,rounds=0
  if(rich)b.till=1e7;else b.till+=till*100
  b.load=load;b.sort=sort
  const act=(k,o={})=>acts[k](b,o,now,luck,note),feed=c=>{if(!rich&&b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  const hire=()=>{while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
    b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}}
  for(let d=0;d<days;d++)for(let q=0;q<48;q++){
    now=from+d*DAY+q*30*60e3;const h=q/2,was=b.today,day=b.day
    settle(b,now,sky,note);if(b.day!==day){late+=b.was?.late||0;bins+=was.bins}
    if(b.left){left++;b.left=null}if(b.lost&&b.lost.at!==seenLost){seenLost=b.lost.at;lost[b.lost.why]++}if(b.broke&&b.broke.at!==seenBroke){seenBroke=b.broke.at;broke++}low=Math.min(low,b.till)
    const c=inTrouble(b,now);if(c&&h>=8&&h<23&&c.at>=now-30*60e3){const v=luck();if(v<calm){act('meet',{id:c.id,way:0});minutes+=1.5}else if(v<calm+far){act('meet',{id:c.id,way:'far'});minutes+=.15}}
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.3;if(b.rest){feed(0);act('wake')}
    const n=dayNumber(dayOf(now))
    for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+6e4)act('kit',{id})
    hire()
    for(const type of lorryKeys)while(b.lorries.filter(l=>l.type===type).length<lorries.filter(t=>t===type).length&&b.till>=R.lorries[type].price+3e4)if(!act('buy',{type,price:R.lorries[type].price}).ok)break
    if(lorries[0]==='uus'&&b.lorries.length>lorries.length)act('part',{m:1})
    if(free)for(const q of b.people)if(q.mood<40){if(b.till>rates.bonus*4&&q.given!==b.day)act('bonus',{n:q.n});else if(q.praised!==b.day)act('praise',{n:q.n})}
    for(const o of b.deals.filter(o=>o.bid))if(kolk){act(kolk,{p:o.p});minutes+=kolk==='talk'?2.5:.1}
    while(b.deals.length<deals){
      const l=offers(b,n).map(id=>byId[id]).filter(s=>want.includes(s.kind)&&where.includes(s.district)).sort((x,y)=>want.indexOf(x.kind)-want.indexOf(y.kind));if(!l.length)break
      let ok=false;for(const s of l){const ask=priceKeys.slice(0,priceKeys.indexOf(price)+1).reverse().find(k=>agrees(b,s.id,k,n));if(ask&&act('sign',{p:s.id,price:ask}).ok){ok=true;minutes+=.2;break}}if(!ok)break
    }
    if(price!=='odav')for(const o of b.deals)if(o.price==='odav'&&o.done>=R.raise)act('raise',{p:o.p})
    for(let i=0;i<self;i++){
      const l=b.lorries.find(l=>!(l.down>now)&&!roundOf(b,l.i)),due=dueOn(b,n);if(!l||!due.length)break
      const g=takes(b,{m:l.i,ids:fits(b,l,due,n)},now);if(!g.ok)break
      const r=g.round;for(const p of r.ids)emptied(b,r.i,p,now,note);brings(b,r.i,now,note);rounds++;minutes+=2.5+r.bins.reduce((s,v)=>s+v,0)*.45+r.ids.length*.35
    }
    if(help&&h>=18)for(const p of dueOn(b,n)){feed(rates.floor);act('help',{p});minutes+=.1}
    for(const k of stuffKeys)if(b.store[k]>=1&&(sell==='now'?b.store[k]>8:sellOf(k,n)>R.sells[k]*1.18||b.store[k]>heapOf(b)*.95)){act('trade',{k,price:sellOf(k,n)});minutes+=.05}
  }
  const net=Object.entries(sum).filter(([k])=>!['kit','more','hire'].includes(k)&&!k.endsWith('N')).reduce((s,[,v])=>s+v,0)
  const wear=(sum.more||0)+b.lorries.reduce((s,l)=>s+(l.gift?0:R.lorries[l.type].price*rates.back),0)
  return {day:Math.round((net+(whole?wear:0))/100/days*10)/10,wear:Math.round(wear/100),fame:Math.round(b.fame),bins:Math.round(bins/days*10)/10,late,lost,broke,left,rounds,minutes:Math.round(minutes/days*10)/10,low:low/100,put:put/100,till:Math.round(b.till/100),
    sum:Object.fromEntries(Object.entries(sum).filter(([k])=>!k.endsWith('N')).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
export const owners={
  solo:{at:[8,19],self:2,staff:[],deals:5,calm:1},
  busy:{at:[8,13,19],self:3,staff:[],deals:9,calm:1,kolk:'talk',price:'kallis'},
  good:{at:[8,13,20],self:1,staff:[Q],deals:9,calm:.6,far:.3,kit:['tookoda','katus'],sort:true,sell:'good'},
  keen:{at:[8,12,16,20],self:1,staff:[Q,N],deals:12,where:all,lorries:['vana','uus'],calm:1,kolk:'talk',price:'kallis',kit:['katus','press'],sort:true,sell:'good'},
  phone:{at:[19],staff:[Q],deals:6,calm:0,far:1,free:false},
  careless:{at:[19,20],every:2,staff:[['neat','clumsy',true],['quick','late',true]],deals:12,where:all,want:['maja','pood','resto'],price:'kallis',kolk:'',load:'triiki',calm:0,far:0,free:false},
  greedy:{at:[20],self:1,staff:[],deals:12,where:all,price:'kallis',kolk:'',load:'triiki',calm:0,far:0},
  idle:{at:[13],every:2,staff:[['neat','clumsy'],['hands','forgets']],lorries:['vana','uus'],deals:2,want:['maja'],calm:0,far:0,free:false}
}
// Presses whatever there is, closes the firm now and then: must not win anything.
export function holes({days=90,seed=1}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=R.price*100,took=0,now=start,low=0
  const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*24;i++){
    now+=luck()*DAY/12;settle(b,now,wet(seed),()=>{});if(luck()<.9)b.seen=now
    const k=pick([...Object.keys(acts),'sign','sign','help','buy','part','trade']),ns=[...candidates(b,now),...b.people].map(q=>q.n),m=pick([...b.lorries.map(l=>l.i),0]),s=pick([...stuffKeys,'x']),type=pick([...lorryKeys,'x'])
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const n=dayNumber(dayOf(now)),was=b.till,o={p:pick([...places.map(s=>s.id),'x']),m,k:s,type,price:k==='sign'?pick([...priceKeys,'x']):k==='trade'?sellOf(isStuff(s)?s:'paber',n):R.lorries[type]?.price,to:pick([...loadKeys,'x']),on:luck()<.5,n:pick(ns),less:luck()<.5,id:k==='meet'?b.chance?.id:pick(['press','tookoda','katus','corner']),way:pick([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>12e4){took+=b.till-3e4;b.till=3e4}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;Object.assign(b,fresh(now),{after:b.after});delete b.broke;put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
const isStuff=k=>stuffKeys.includes(k)
const tidy={at:[8,13,20],calm:.5},home={at:[19,20],calm:0,far:0}
export const choices=[
  ['What does one ask?',['dear',{price:'kallis'}],['the usual',{price:'tava'}],['there three times a day, talks to the customer',{...tidy,kolk:'talk'}],['a look every other evening, lets Kolm Kotti be',{...home,every:2,kolk:''}]],
  ['Kolm Kotti bids less',['a step cheaper',{kolk:'match'}],['let them go',{kolk:''}],['few look for somebody',{...tidy,deals:9,price:'kallis'}],['two contracts of many',{...tidy,deals:2,price:'kallis'}]],
  ['Which customers?',['far ones too',{where:all}],['only near',{where:near}],['ten contracts, two at work',{...tidy,deals:10,staff:[Q,N],lorries:['vana','vana']}],['four contracts',{...tidy,deals:4,want:['maja','pood']}]],
  ['Which customers?',['places to eat first',{want:['resto','pood','maja']}],['houses first',{want:['maja','pood','resto']}],['somebody at work every day',{...tidy,deals:5}],['the owner drives every other day',{at:[9],every:2,self:3,staff:[],deals:5}]],
  ['How full?',['to the brim',{load:'triiki'}],['what fits',{load:'paras'}],['far customers, good hands and a workshop',{...tidy,staff:[A],kit:['tookoda'],deals:7,where:['mustakivi','karberi']}],['one old lorry, many contracts',{...tidy,deals:11,where:all}]],
  ['Which lorry?',['a newer one',{lorries:['vana','uus']}],['the old one',{lorries:['vana']}],['twelve contracts, three months',{...tidy,deals:12,where:all,staff:[Q,N],whole:true,sort:true}],['six contracts, a month',{...tidy,deals:6,days:30,whole:true}]],
  ['Drive or hire?',['somebody',{staff:[Q]}],['nobody',{staff:[]}],['nine contracts, a look in the evening',{at:[20],self:1,deals:9}],['three contracts, there twice a day',{at:[8,19],self:1,deals:3}]],
  ['How many people?',['two',{staff:[Q,N],lorries:['vana','vana']}],['one',{staff:[Q]}],['twelve contracts, sorting',{...tidy,deals:12,where:all,sort:true}],['five contracts',{...tidy,deals:5}]],
  ['Sort it?',['sort',{sort:true}],['all to the tip',{sort:false}],['six contracts',{...tidy,deals:6}],['twelve contracts, one at work',{...tidy,deals:12,where:all,staff:[['neat','grump']]}]],
  ['Sell when?',['wait for a good price',{sell:'good'}],['at once',{sell:'now'}],['a roof over the heaps',{...tidy,sort:true,kit:['katus']}],['rain day after day, shops only',{...tidy,sort:true,want:['pood'],rain:2}]],
  ['Whom?',['quick',{staff:[Q]}],['neat',{staff:[N]}],['eleven contracts, sorting',{...tidy,deals:11,where:all,sort:true}],['four contracts, the owner away',{...home,deals:4}]],
  ['Too late?',['send Kolm Kotti',{help:true}],['let it be late',{help:false}],['restaurants, the owner drives now and then',{...tidy,staff:[],self:1,deals:7,at:[19]}],['a lorry that goes at night',{...tidy,staff:[O],deals:8}]],
  ['What equipment?',['a press',{kit:['press']}],['a workshop',{kit:['tookoda']}],['twelve contracts, one lorry',{...tidy,deals:12,where:all,staff:[Q,O]}],['six contracts, always to the brim',{...tidy,deals:6,load:'triiki'}]],
  ['What equipment?',['a roof',{kit:['katus']}],['a press',{kit:['press']}],['shops, sorting, much rain',{...tidy,want:['pood'],sort:true,sell:'good',where:all,rain:2}],['twelve contracts, one lorry',{...tidy,deals:12,where:all,staff:[Q,O]}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3,4])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'90'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(22)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <- no real choice'))}
  else{
    for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:300})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})))
  }
}
