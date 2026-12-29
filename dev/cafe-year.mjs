// B2088: months of a café with different owners, by the rules alone: node dev/cafe-year.mjs [--days 120] [--seeds 3] [--choices]
// good: writes tomorrow's list each evening by what the app shows, some customers served by hand; middling: a list that never changes, a look
// a day; careless: orders a lot of everything and looks in every other day; holes: presses anything at any time; friends: a second player
// eats there every day all that is allowed. tests/cafe.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,guest,rates,R,H,DAY,goodKeys,levels,dayWants,dayNumber,eventOf,events,wishOf,stockOf,priceOf,guestPrice,soonCost,closing,regularsOf} from '../public/cafe-rules.js'
import {dayOf} from '../public/business-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,wet,somebody} from './business-year.mjs'

const start=Date.UTC(2027,0,3,22)
const Q=['quick','rain'],N=['neat','rain'],P=['hands','late']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// One way of keeping it. at: the hours one looks in, every: only each so manieth day; list: 'smart' (tomorrow by what goes on, so many parts of
// what is wanted), 'plain' (what a plain day wants, never changed) or a number for everything; menu: thing -> price, or 'fame': dear once people
// like the place; soon: what runs out is sent for; serve: customers a day by hand; evening: the leftovers cheap from then on.
export function run({at=[8,13,19],every=1,staff=[Q,N],list='smart',part=.95,menu={kohv:'tava',sai:'tava',voi:'tava',supp:'tava',kook:'tava'},level='',soon=false,serve=0,kit=[],more=0,evening=0,free=true,days=120,seed=1,till=0,rich=false,dry=false,plain=false,fame=0}={}){
  const luck=dice(seed*2654435761),rain=dry?()=>0:wet(seed),b=fresh(start+seed*7919e3),sum={},note=(k,c,n)=>{if(c)sum[k]=(sum[k]||0)+c;else sum[k+'N']=(sum[k+'N']||0)+n}
  b.clock=b.seen=start;b.day='';let put=0,now=start,minutes=0,left=0,low=0
  if(rich)b.till=1e7;else b.till+=till*100
  const act=(k,o={})=>acts[k](b,o,now,luck,note),feed=c=>{if(b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  // A thing for the café is bought when the till has it to spare; with all the money in the world, at once.
  const grow=()=>{for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+4e4)act('kit',{id});while(b.more<more&&b.till>R.more.price+4e4)if(!act('more').ok)break}
  grow()
  for(const g of Object.keys(b.menu))if(!menu[g])delete b.menu[g];Object.assign(b.menu,menu)
  if(plain)for(const k in events)void k
  const had=b.till
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){
    now=start+d*DAY+q*15*60e3;const h=q/4
    settle(b,now,rain,note);if(b.left){left++;b.left=null}low=Math.min(low,b.till);if(fame)b.fame=fame
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.2;if(b.rest){feed(0);act('wake')}grow();if(b.till<1e4)feed(2e4)
    while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
      b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
    if(free)for(const q of b.people)if(q.mood<40){if(b.till>rates.bonus*3&&q.given!==b.day)act('bonus',{n:q.n});else if(q.praised!==b.day)act('praise',{n:q.n})}
    const today=dayNumber(dayOf(now)),day=h<6?today:today+1
    if(level==='fame')for(const g in b.menu)act('menu',{g,level:b.fame>66?'kallis':'tava'})
    else if(level)for(const g in b.menu)act('menu',{g,level})
    if(evening&&h>=evening)for(const g in b.menu)if(R.goods[g].life<3&&stockOf(b,g)>2)act('menu',{g,level:'odav'})
    if(evening&&h<evening)for(const g in b.menu)act('menu',{g,level:menu[g]})
    if(h>=17||at.length<2)for(const g in b.menu){
      let n=typeof list==='number'?list:0
      if(list==='smart'){const q=dayWants(b,g,day);n=R.goods[g].life>7?q*1.6:q*part}
      if(list==='plain'){if(b.asked&&d>3)continue;let q=0;for(let i=0;i<7;i++)q+=dayWants(b,g,day+i)/7;n=q}
      n=Math.min(R.shelf,Math.max(0,Math.round(n)));if(b.plan[g]!==n){act('plan',{g,n});minutes+=.08}
    }
    if(soon&&h>8&&h<18)for(const g in b.menu)if(stockOf(b,g)<2&&!b.coming.some(q=>q[0]===g)){const n=8,c=soonCost(b,g,n);if(b.till>c){act('soon',{g,n,price:c});minutes+=.1}}
    if(serve&&h>9&&h<20)for(let i=0;i<serve;i++){const w=wishOf(b);if(!w||!act('serve',{...w}).ok)break;minutes+=.22;now+=6e3}
  }
  const flow=Object.entries(sum).filter(([k])=>k!=='kit'&&k!=='more'&&!k.endsWith('N')).reduce((s,[,v])=>s+v,0)
  return {day:Math.round(flow/100/days*10)/10,sold:Math.round(b.total/days),minutes:Math.round(minutes/days*10)/10,left,low:low/100,put:put/100,fame:Math.round(b.fame),regs:regularsOf(b),had:had/100,sum:Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,k.endsWith('N')?Math.round(v/days*10)/10:Math.round(v/100/days*10)/10]))}
}
export const owners={
  good:{at:[8,13,16,19],staff:[Q,N],serve:3,soon:true,level:'fame',more:1,kit:['masin']},
  keen:{at:[7,9,11,13,15,17,19],staff:[Q,N,Q],serve:4,soon:true,level:'fame',more:2,kit:['masin','terrass']},
  evening:{at:[19],staff:[Q,N]},
  middling:{at:[19],staff:[Q,N],list:'plain'},
  phone:{at:[20],every:2,staff:[Q],list:'plain',free:false},
  careless:{at:[20],every:2,staff:[['neat','clumsy',true],['night','late',true],Q],list:60,level:'kallis',free:false}
}
// Presses whatever there is, closes the café now and then: must not win anything.
export function holes({days=120,seed=1}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=R.price*100,took=0,now=start,low=0
  const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*30;i++){
    now+=luck()*DAY/15;settle(b,now,()=>0);if(luck()<.9)b.seen=now
    const k=pick([...Object.keys(acts),'menu','menu','plan','soon','serve','serve']),g=pick([...goodKeys,'x']),n=Math.floor(luck()*90)-5,ns=[...candidates(b,now),...b.people].map(q=>q.n),w=wishOf(b)
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const was=b.till,o=k==='serve'?{...w}:{g,level:pick([...levels,null,'x']),n:['plan','soon'].includes(k)?n:pick(ns),price:isFinite(n)&&R.goods[g]?soonCost(b,g,n):0,less:luck()<.5,id:k==='meet'?b.chance?.id:pick(['masin','kylm','terrass','corner']),way:pick([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>12e4){took+=b.till-3e4;b.till=3e4}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;const f=fresh(now);Object.assign(b,f);put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
// Two players who work together: one eats at the other's all that is allowed, at the highest price. What both have together, against the
// same café without the friend.
export function friends({days=60,seed=1}={}){
  const go=eats=>{const b=fresh(start+seed*7919e3),luck=dice(seed);b.clock=b.seen=start;b.till=1e6;let purse=0;b.people.push({n:somebody(b.seed,'quick','rain').n,wage:rates.wage,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})
    for(let i=0;i<days*24;i++){const now=start+i*H;settle(b,now);b.seen=now;b.people[0].mood=80
      for(const g in b.menu)acts.menu(b,{g,level:'kallis'},now,luck)
      if(eats)for(let k=0;k<20;k++){const g=[...goodKeys].filter(g=>b.menu[g]&&stockOf(b,g)).sort((x,y)=>priceOf(b,y)-priceOf(b,x))[0];if(!g)break;const price=guestPrice(b,g);if(guest(b,'friend',{g,price},now).ok)purse-=price*100}}
    return {both:(b.till+purse)/100,paid:-purse/100}}
  const a=go(false),c=go(true);return {gain:Math.round((c.both-a.both)/days*100)/100,moved:Math.round(c.paid/days*100)/100}
}
// Two choices side by side, once where the one is better and once where the other is.
const good={at:[8,13,16,19]},five={kohv:'tava',sai:'tava',voi:'tava',supp:'tava',kook:'tava'}
const all=l=>Object.fromEntries(Object.keys(five).map(k=>[k,l]))
export const choices=[
  ['Which price?',['dear',{menu:all('kallis')}],['usual',{menu:all('tava')}],['people like the place',{...good,fame:92}],['nobody knows it',{...good,fame:45}]],
  ['Which price?',['cheap',{menu:all('odav')}],['usual',{menu:all('tava')}],['hands to spare',{...good,staff:[Q,N,Q]}],['one at work',{...good,staff:[Q]}]],
  ['How much?',['a little over',{part:1.15}],['a little under',{part:.8}],['hands to spare, a cold counter',{...good,staff:[Q,N,Q],kit:['kylm']}],['one at work',{...good,staff:[Q]}]],
  ['How long a menu?',['five things',{menu:five}],['three things',{menu:{kohv:'tava',voi:'tava',supp:'tava'}}],['two at work',{...good}],['a full shelf and a look every other day',{at:[19],every:2,staff:[Q],list:65}]],
  ['Soup or lemonade?',['soup',{menu:five}],['lemonade',{menu:{kohv:'tava',sai:'tava',voi:'tava',kook:'tava',limo:'tava'}}],['tomorrow\'s list every evening',{...good}],['a full shelf and a look every other day',{at:[19],every:2,staff:[Q],list:45}]],
  ['How many people?',['three',{staff:[Q,N,Q]}],['two',{staff:[Q,N]}],['two rows of tables more, a good name',{...good,more:2,kit:['terrass'],fame:95}],['a small café',{...good,fame:40}]],
  ['How many people?',['two',{staff:[Q,N]}],['one',{staff:[Q]}],['a good name',{...good,fame:80}],['a bad name',{...good,fame:15}]],
  ['Whom?',['quick',{staff:[Q,Q]}],['careful',{staff:[N,N]}],['a crowd',{...good,more:2,kit:['terrass']}],['hands to spare, the name sets the price',{...good,level:'fame',kit:['masin'],serve:3}]],
  ['What equipment?',['big machine',{kit:['masin']}],['cold counter',{kit:['kylm']}],['one at work',{...good,staff:[Q],more:1}],['three at work, a full shelf',{...good,staff:[Q,N,Q],part:1.3}]],
  ['What equipment?',['terrace',{kit:['terrass']}],['big machine',{kit:['masin']}],['three at work',{...good,staff:[Q,N,Q]}],['one at work',{...good,staff:[Q]}]],
  ['Send for more?',['yes',{soon:true}],['no',{soon:false}],['the list was short',{at:[8,11,14,19],part:.5}],['one looks in late',{at:[17,19],part:.9}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],...(y[1].staff?.length===0?{staff:x[1].staff.slice(0,1)}:{}),seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'120'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(20)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <- no real choice'))}
  else{
    for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:300})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})),'friends',JSON.stringify(friends({seed:s})))
  }
}
void eventOf
