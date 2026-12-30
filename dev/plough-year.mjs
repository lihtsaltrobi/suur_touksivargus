// B2106: months of a clearing firm with different owners, by the rules alone: node dev/plough-year.mjs [--days 90] [--seeds 3] [--choices]
// solo: one rented tractor, clears everything themselves in the evening and at noon; good: two people, machines bought out, sees to what goes
// wrong; keen: three people, three machines, clears too; phone: looks in once a day and settles all by phone; careless: takes every contract
// and hurries; holes: presses anything at any time. tests/plough.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,begins,handOver,rates,R,H,DAY,places,offers,fallOf,stuffOf,priceOf,closing,inTrouble,busy,jobAt,machineKeys,paceKeys,termKeys,dayNumber,MINE} from '../public/plough-rules.js'
import {dayOf} from '../public/business-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,somebody} from './business-year.mjs'

const first=Date.UTC(2027,0,3,22),start=first
const Q=['quick','rain'],N=['neat','rain'],O=['night','rain'],A=['hands','rain']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
const clean={share:.96,blocked:0,hits:0}
// The driest or the snowiest ten days of a year, the nth of them.
const found=new Map()
function spells(what,k,nth){
  const key=what+k;if(!found.has(key)){const n0=dayNumber(dayOf(first+H*12)),all=Array.from({length:36},(_,i)=>[i*10,Array.from({length:10},(_,d)=>R.amount[fallOf(n0+i*10+d,k).amount]).reduce((a,b)=>a+b)]).sort((x,y)=>x[1]-y[1]);found.set(key,what==='dry'?all:all.reverse())}
  return found.get(key)[nth-1][0]
}
// One way of keeping it. at: the hours one looks in; self: how many places one clears at each look; skill: how often a bank stays where it must not;
// deals: how many; want: the kinds of place, dearest first; terms: 'kord', 'paev' or 'smart' (by the forecast); machines: types; buy: bought out as soon as the till allows,
// back: given back when the next three days are dry; staff: [[strength, weakness, less]]; help: what is not done in time is sent to somebody else;
// calm: the share of troubles seen to on the spot, far: by phone; season; dry: only the days with so little ahead (for the terms).
export function run({at=[8,13,20],every=1,self=0,sloppy=.3,deals=4,want=['parkla','tanav','hoov'],terms='kord',machines=['traktor'],buy=true,back=false,staff=[Q],pace='hoolas',help=false,calm=.5,far=.5,kit=[],free=true,season='winter',days=90,seed=1,till=0,rich=false,whole=false,only='',buySoon=rich}={}){
  const spell=only?spells(only,stuffOf(season),seed):0,start=first+spell*DAY;if(only)days=10
  const luck=dice(seed*2654435761),b=fresh(start+seed*7919e3),sum={},note=(k,c,n)=>{if(c)sum[k]=(sum[k]||0)+c;else sum[k+'N']=(sum[k+'N']||0)+n},when=()=>season
  b.clock=b.seen=start;b.day='';b.season=season;let put=0,now=start,minutes=0,left=0,low=0,lost=0,late=0,done=0,seenLost=0
  if(rich)b.till=1e7;else b.till+=till*100
  const act=(k,o={})=>{const r=acts[k](b,o,now,luck,note);return r},feed=c=>{if(!rich&&b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}},k=stuffOf(season)
  const hire=()=>{while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
    b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}}
  b.pace=pace
  for(let d=0;d<days;d++)for(let q=0;q<48;q++){
    now=start+d*DAY+q*30*60e3;const h=q/2,was=b.today,day=b.day
    settle(b,now,()=>0,note,when);if(b.day!==day){done+=was.done;late+=was.late}
    if(b.left){left++;b.left=null}if(b.lost&&b.lost.at!==seenLost){seenLost=b.lost.at;lost++}low=Math.min(low,b.till)
    const c=inTrouble(b,now);if(c&&h>=8&&h<23&&c.at>=now-30*60e3){const v=luck();if(v<calm){act('meet',{id:c.id,way:0});minutes+=1.5}else if(v<calm+far){act('meet',{id:c.id,way:'far'});minutes+=.15}}
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.3;if(b.rest){feed(0);act('wake')}
    const n=dayNumber(dayOf(now)),ahead=[0,1,2,3].map(i=>fallOf(n+i,k).amount),dry=back&&ahead.slice(h>17?1:0,4).every(v=>!v)&&!b.jobs.length
    for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+6e4)act('kit',{id})
    hire()
    if(!dry)while(b.machines.length<machines.length){const type=machines.find(t=>b.machines.filter(m=>m.type===t).length<machines.filter(x=>x===t).length);feed(R.machines[type].rent);if(!act('rent',{type}).ok)break}
    else for(const m of [...b.machines])if(!m.own)act('give',{m:m.i})
    if(buy)for(const m of b.machines)if(!m.own&&m.paid>=R.machines[m.type].price*R.creditMost*(buySoon?0:1)&&b.till>priceOf(m)+3e4)act('own',{m:m.i,price:priceOf(m)})
    if(free)for(const q of b.people)if(q.mood<40){if(b.till>rates.bonus*4&&q.given!==b.day)act('bonus',{n:q.n});else if(q.praised!==b.day)act('praise',{n:q.n})}
    while(b.deals.length<deals){
      const l=offers(b,n).map(id=>places.find(s=>s.id===id)).filter(s=>want.includes(s.kind)).sort((x,y)=>want.indexOf(x.kind)-want.indexOf(y.kind));if(!l.length)break
      if(!act('sign',{p:l[0].id,terms:terms==='smart'?ahead.slice(1).reduce((s,v)=>s+R.amount[v],0)/3<R.day?'paev':'kord':terms}).ok)break;minutes+=.2
    }
    for(let i=0;i<self;i++){
      const j=b.jobs.filter(j=>j.who!==MINE&&!(j.who>0&&j.left<j.all*.3)).sort((x,y)=>x.due-y.due)[0],m=b.machines.find(m=>!busy(b,m)&&!(m.down>now));if(!j||!m)break
      act('drive',{m:m.i});if(!begins(b,j.p,now))break
      handOver(b,j.p,{...clean,blocked:luck()<sloppy?1:0,hits:luck()<sloppy*.3?1:0},now,note);act('park');minutes+=1.2+(byKind[places.find(s=>s.id===j.p).kind])
    }
    if(help)for(const j of [...b.jobs])if(j.who===0&&j.due-now<4*H){feed(rates.floor);act('help',{p:j.p});minutes+=.1}
  }
  const net=Object.entries(sum).filter(([k])=>!['kit','more','hire'].includes(k)&&!k.endsWith('N')).reduce((s,[,v])=>s+v,0)
  // What a machine of one's own cost, less what it is still worth, is a cost of the days it stood there.
  const wear=(sum.more||0)+b.machines.reduce((s,m)=>s+(m.own?R.machines[m.type].price*rates.back:0),0)
  return {day:Math.round((net+(whole?wear:0))/100/days*10)/10,wear:Math.round(wear/100),fame:Math.round(b.fame),done:Math.round(done/days*10)/10,late,lost,left,minutes:Math.round(minutes/days*10)/10,low:low/100,put:put/100,till:Math.round(b.till/100),
    sum:Object.fromEntries(Object.entries(sum).filter(([k])=>!k.endsWith('N')).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
const byKind={hoov:2.5,tanav:2.5,parkla:4.5} // minutes of ploughing
export const owners={
  solo:{at:[13,20],self:3,staff:[],deals:3,want:['hoov','tanav'],calm:1},
  busy:{at:[8,12,16,20],self:4,staff:[],deals:6,calm:1,help:true},
  good:{at:[8,13,20],self:1,staff:[Q,N],deals:5,machines:['traktor','traktor'],calm:.6,far:.3,kit:['lai','corner']},
  keen:{at:[7,10,13,16,19,22],self:2,staff:[Q,N,O],deals:7,machines:['traktor','traktor','traktor'],calm:1,kit:['lai','soolak']},
  phone:{at:[19],staff:[Q],deals:3,want:['hoov','tanav'],calm:0,far:1,free:false,buy:false},
  careless:{at:[20],every:2,staff:[['neat','clumsy',true],['quick','late',true]],machines:['kastiauto','kastiauto'],deals:6,pace:'kiire',calm:0,far:0,free:false,buy:false}
}
// Presses whatever there is, closes the firm now and then: must not win anything.
export function holes({days=90,seed=1,season='winter'}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=R.price*100,took=0,now=start,low=0
  const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*24;i++){
    now+=luck()*DAY/12;settle(b,now,()=>0,()=>{},()=>season);if(luck()<.9)b.seen=now
    const k=pick([...Object.keys(acts),'sign','sign','help','rent','own','part']),ns=[...candidates(b,now),...b.people].map(q=>q.n),m=pick([...b.machines.map(m=>m.i),0]),q=b.machines.find(q=>q.i===m)
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const was=b.till,o={p:pick([...places.map(s=>s.id),'x']),terms:pick([...termKeys,'x']),m,type:pick([...machineKeys,'x']),price:q?priceOf(q):0,to:pick([...paceKeys,'x']),n:k==='who'?pick(['',MINE,...ns]):pick(ns),less:luck()<.5,id:k==='meet'?b.chance?.id:pick(['lai','vilkur','soolak','corner']),way:pick([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>12e4){took+=b.till-3e4;b.till=3e4}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;Object.assign(b,fresh(now),{after:b.after});put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
// Two choices side by side, once where the one is better and once where the other is.
const tidy={at:[8,13,20],calm:.5},two={staff:[Q,N],machines:['traktor','traktor'],deals:5}
export const choices=[
  ['Which places?',['yards',{want:['hoov','tanav','parkla'],deals:3}],['car parks',{want:['parkla','tanav','hoov'],deals:3}],['one look in the evening, nobody at work',{at:[20],staff:[],self:4,calm:1}],['two at work',{...tidy,...two,deals:3}]],
  ['How many contracts?',['six',{deals:6}],['three',{deals:3}],['three at work, three tractors',{...tidy,staff:[Q,N,O],machines:['traktor','traktor','traktor']}],['one pickup, one at work, much snow',{at:[20],staff:[Q],machines:['kastiauto'],want:['tanav','hoov','parkla'],only:'wet'}]],
  ['How is it paid?',['by the day',{terms:'paev'}],['for each time',{terms:'kord'}],['dry weeks',{...tidy,...two,only:'dry'}],['weeks of snow',{...tidy,...two,only:'wet'}]],
  ['Rent or buy?',['rent it',{buy:false,back:true}],['buy it out',{buy:true}],['two weeks',{...tidy,days:14,whole:true}],['three months',{...tidy,days:90,whole:true}]],
  ['Which machine?',['tractor',{machines:['traktor']}],['pickup',{machines:['kastiauto']}],['weeks of snow',{...tidy,buy:false,only:'wet'}],['dry weeks',{...tidy,buy:false,only:'dry'}]],
  ['Clear it oneself or hire?',['somebody',{staff:[Q]}],['nobody',{staff:[]}],['six contracts, a look in the evening',{at:[20],self:1,deals:6}],['two contracts, there at noon and in the evening',{at:[8,13,20],self:2,deals:2,want:['hoov','tanav']}]],
  ['How many people?',['two',{staff:[Q,N],machines:['traktor','traktor']}],['one',{staff:[Q],machines:['traktor']}],['six contracts',{...tidy,deals:6}],['three yards',{...tidy,deals:3,want:['hoov','tanav']}]],
  ['How fast?',['quickly',{pace:'kiire'}],['with care',{pace:'hoolas'}],['six contracts, one at work',{...tidy,deals:6,want:['parkla','tanav','hoov']}],['three yards',{...tidy,deals:3,want:['hoov','tanav'],calm:0,far:0}]],
  ['Whom?',['quick',{staff:[Q]}],['neat',{staff:[N]}],['six contracts',{...tidy,deals:6}],['three yards, the owner away',{at:[20],deals:3,want:['hoov','tanav'],calm:0,far:0,pace:'kiire'}]],
  ['Whom?',['an owl',{staff:[O]}],['quick',{staff:[Q]}],['seven contracts, in a hurry',{...tidy,deals:7,pace:'kiire'}],['four streets',{...tidy,deals:4,want:['tanav']}]],
  ['Too late?',['send somebody else',{help:true}],['let it be late',{help:false}],['three car parks, one at work',{...tidy,deals:3,want:['parkla']}],['yards, the owner comes later',{...tidy,staff:[],self:1,deals:4,want:['hoov']}]],
  ['What equipment?',['a wide blade',{kit:['lai']}],['a sander',{kit:['soolak']}],['one at work, six contracts',{...tidy,deals:6}],['two at work, four contracts',{...tidy,...two,deals:4}]],
  ['What equipment?',['lights and a camera',{kit:['vilkur']}],['a wide blade',{kit:['lai']}],['two at work, in a hurry, the owner away',{at:[20],...two,deals:4,pace:'kiire',calm:0,far:0}],['one at work, six contracts',{...tidy,deals:6}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3,4])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'90'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(22)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <- no real choice'))}
  else{
    for(const season of ['winter','summer','autumn'])for(const [k,q] of Object.entries(owners))for(let s=1;s<=(season==='winter'?+o.seeds:1);s++)console.log(season,k,JSON.stringify(run({...q,season,days:+o.days,seed:s,till:300})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})))
  }
}
