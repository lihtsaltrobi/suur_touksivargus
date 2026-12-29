// B2213: months of a bar with different owners, by the rules alone: node dev/bar-year.mjs [--days 120] [--seeds 3] [--choices]
// good: plans each evening by what the app shows, sees to half of what goes wrong, turns it down at ten; middling: a quiet evening every
// day and now and then somebody on the stage; careless: loud, full, the dearest name whatever the day; holes: presses anything at any
// time; friends: a second player drinks there all that is allowed. tests/bar.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,guest,rates,R,H,DAY,goodKeys,nightKeys,artistKeys,offers,eveOf,evening,artists,feeOf,gladness,placesOf,inside,guestPrice,priceOf,closing,isOpen,inTrouble,dayNumber} from '../public/bar-rules.js'
import {dayOf} from '../public/business-rules.js'
import {weekday} from '../public/firm-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,wet,somebody} from './business-year.mjs'

const start=Date.UTC(2027,0,3,22)
const Q=['quick','rain'],N=['neat','rain'],A=['hands','late'],O=['night','rain']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// What the page's foretelling is good for: the evening with the most glad guests for the money. set: loud, full and taps follow the evening.
const rightLoud={jutt:0,mang:1,tants:2},rightTaps={jutt:['kuusk','kask','kass'],mang:['ingver','kali','kask'],tants:['kass','meri','kali']}
export function best(b,n,{act=true,thrift=1}={}){
  let top=null
  for(const night of nightKeys)for(const a of ['',...act?offers(n):[]]){
    const q={...b,eve:{[n]:{night,act:a}},loud:rightLoud[night],taps:rightTaps[night],full:night==='jutt'?'hore':'paras'},come=evening(q,n),glad=gladness(q,{night,act:a},{d:inside(q,n,20)/placesOf(q)})
    const v=come*(6.2+glad*9)-(a?feeOf(a)/100*thrift:0);if(!top||v>top.v)top={v,night,act:a}
  }
  return top
}
// One way of keeping it. at: the hours one looks in; plan: 'best', 'kind' (the best kind of evening, records only) or [night, 'dear' | 'cheap' | '']; hush: turned
// down at ten; force: this kind of evening on the days on ('week', 'weekend', '' all); who: 'big' or 'small', of those who suit it, '-' nobody; calm: the share of troubles seen to on the spot, far: by phone; intro: the owner opens the evening.
export function run({at=[13,19,22],every=1,staff=[Q,N],plan='best',loud=null,full=null,door='koik',taps=null,hush=true,calm=.5,far=0,intro=false,force='',on='',who='',kit=[],more=0,free=true,days=120,seed=1,till=0,rich=false,dry=false,fame=0}={}){
  const luck=dice(seed*2654435761),rain=dry?()=>0:wet(seed),b=fresh(start+seed*7919e3),sum={},note=(k,c,n)=>{if(c)sum[k]=(sum[k]||0)+c;else sum[k+'N']=(sum[k+'N']||0)+n}
  b.clock=b.seen=start;b.day='';let put=0,now=start,minutes=0,left=0,low=0,came=0,glad=0,hours=0,fines=0
  if(rich)b.till=1e7;else b.till+=till*100
  const act=(k,o={})=>acts[k](b,o,now,luck,note),feed=c=>{if(b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  const grow=()=>{for(const id of kit)if(!b.kit.includes(id)&&b.till>rates[id].price+5e4)act('kit',{id});while(b.more<more&&b.till>R.more.price+5e4)if(!act('more').ok)break}
  const set=(k,v)=>{if(v!=null&&b[k]!==v)act(k,{to:v})}
  grow();b.door=door
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){
    now=start+d*DAY+q*15*60e3;const h=q/4,was=b.day
    if(h===23.75){settle(b,now,rain,note);came+=b.tonight.came;glad+=b.tonight.glad;hours+=b.tonight.hours;fines+=Math.max(0,b.tonight.fines-1)}
    settle(b,now,rain,note);void was;if(b.left){left++;b.left=null}low=Math.min(low,b.till);if(fame)b.fame=fame
    const c=inTrouble(b,now);if(c&&!(d%every)&&h>=at[0]&&c.at>=now-15*60e3){const v=luck();if(v<calm){act('meet',{id:c.id,way:c.id==='naaber'?1:luck()<.5?0:1});minutes+=1.3}else if(v<calm+far){act('meet',{id:c.id,way:'far'});minutes+=.15}}
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.25;if(b.rest){feed(0);act('wake')}grow();if(b.till<1.5e4)feed(2.5e4)
    while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
      b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
    if(free)for(const q of b.people)if(q.mood<40){if(b.till>rates.bonus*3&&q.given!==b.day)act('bonus',{n:q.n});else if(q.praised!==b.day)act('praise',{n:q.n})}
    const day=dayNumber(dayOf(now)),n=h<R.show[0]?day:day+1
    if(!b.eve[n]){const l=offers(n),dear=[...l].sort((x,y)=>artists[y].fee-artists[x].fee),e=plan==='best'?best(b,n):plan==='kind'?best(b,n,{act:false}):{night:plan[0],act:plan[1]==='dear'?dear[0]:plan[1]==='cheap'?dear[2]:''};
      const end=weekday(n)>4;if(force&&(!on||(on==='weekend')===end)){e.night=force;e.act=e.act&&artists[e.act].fit[force]>.5?e.act:l.find(a=>artists[a].fit[force]>.5)||''}
      if(who){const fits=dear.filter(a=>artists[a].fit[e.night]>.5);e.act=who==='-'?'':(who==='big'?fits[0]:fits.at(-1))||''}
      act('eve',{n,night:e.night,act:e.act});minutes+=.5}
    const {night}=eveOf(b,day);if(h<R.hush){set('loud',loud??rightLoud[night]);set('full',full??(night==='jutt'?'hore':'paras'));const t=taps||rightTaps[night];for(let k=0;k<4;k++)for(let i=0;i<R.taps;i++)if(!t.includes(b.taps[i])){const g=t.find(g=>!b.taps.includes(g));if(g)act('tap',{i,g})}}
    else if(hush)set('loud',Math.min(b.loud,b.kit.includes('isol')?1:0))
    if(intro&&h>=R.open&&h<R.hush&&isOpen(b,now)){act('intro',{k:night});minutes+=.9}
  }
  const net=Object.entries(sum).filter(([k])=>k!=='kit'&&k!=='more'&&!k.endsWith('N')).reduce((s,[,v])=>s+v,0)
  return {day:Math.round(net/100/days*10)/10,came:Math.round(came/days),glad:Math.round(glad/(hours||1)*100)/100,fame:Math.round(b.fame),fines,minutes:Math.round(minutes/days*10)/10,left,low:low/100,put:put/100,sum:Object.fromEntries(Object.entries(sum).filter(([k])=>!k.endsWith('N')).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
export const owners={
  good:{at:[13,19,22],intro:true,calm:.6,far:.3,kit:['kraanid'],more:1},
  keen:{at:[9,13,17,19,21,22,23],staff:[Q,N,O],intro:true,calm:1,kit:['kraanid','lava'],more:2},
  evening:{at:[19],calm:.3,intro:true,hush:false,loud:1,kit:['kraanid']},
  middling:{at:[19],staff:[Q],plan:'kind',calm:0,far:.3,hush:false,loud:1},
  phone:{at:[18],every:2,staff:[Q],plan:'kind',calm:0,far:.3,hush:false,loud:1,free:false},
  careless:{at:[20],every:2,staff:[['neat','clumsy',true],['night','late',true],Q],plan:['tants','dear'],loud:2,full:'puupusti',calm:0,hush:false,free:false}
}
// Presses whatever there is, closes the bar now and then: must not win anything.
export function holes({days=120,seed=1}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=R.price*100,took=0,now=start,low=0
  const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*30;i++){
    now+=luck()*DAY/15;settle(b,now,()=>0);if(luck()<.9)b.seen=now
    const k=pick([...Object.keys(acts),'eve','eve','tap','intro','meet','meet']),n=dayNumber(dayOf(now))+pick([0,0,1,2]),ns=[...candidates(b,now),...b.people].map(q=>q.n)
    if(b.till<2e4&&luck()<.3){b.till+=2e4;put+=2e4}
    const was=b.till,o=k==='eve'?{n,night:pick([...nightKeys,'x']),act:pick(['',...offers(n),...artistKeys])}:k==='tap'?{i:pick([0,1,2,3]),g:pick([...goodKeys,'x'])}:{n:pick(ns),to:pick([0,1,2,'hore','paras','puupusti','koik','viis']),k:pick(nightKeys),less:luck()<.5,id:k==='meet'?b.chance?.id:pick(['kraanid','isol','lava','corner']),way:pick([0,1,'far'])}
    const r=acts[k](b,o,now,luck,()=>{});if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>12e4){took+=b.till-3e4;b.till=3e4}
    low=Math.min(low,b.till)
    if(luck()<.004){took+=closing(b)*100;const f=fresh(now);Object.assign(b,f);put+=R.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100}
}
// Two players who work together: one drinks at the other's all that is allowed, the dearest there is. What both have, against the same bar without the friend.
export function friends({days=60,seed=1}={}){
  const go=drinks_=>{const b=fresh(start+seed*7919e3);b.clock=b.seen=start;b.till=1e6;b.taps=['kass','meri','ingver'];let purse=0;b.people.push({n:somebody(b.seed,'quick','rain').n,wage:rates.wage,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})
    for(let i=0;i<days*24;i++){const now=start+i*H;settle(b,now);b.seen=now;b.people[0].mood=80;b.chance=null
      if(drinks_)for(let k=0;k<20;k++){const g=[...b.taps].sort((x,y)=>priceOf(b,y)-priceOf(b,x))[0],price=guestPrice(b,g);if(guest(b,'friend',{g,price},now).ok)purse-=price*100}}
    return {both:(b.till+purse)/100,paid:-purse/100}}
  const a=go(false),c=go(true);return {gain:Math.round((c.both-a.both)/days*100)/100,moved:Math.round(c.paid/days*100)/100}
}
// Two choices side by side, once where the one is better and once where the other is. only: the evenings of the week looked at.
const tidy={at:[13,19,22],calm:.5}
const slow=['kass','meri','kuusk'],fast=['kali','kask','ingver']
export const choices=[
  ['Which evening?',['a dance',{force:'tants'}],['a quiet one',{force:'jutt'}],['Friday and Saturday',{...tidy,on:'weekend'}],['from Sunday to Thursday',{...tidy,on:'week'}]],
  ['Which evening?',['a quiz',{force:'mang'}],['a dance',{force:'tants'}],['from Sunday to Thursday',{...tidy,on:'week'}],['Friday and Saturday',{...tidy,on:'weekend'}]],
  ['Who performs?',['a great name',{who:'big'}],['a small one',{who:'small'}],['three at work, a good name, a side room',{...tidy,staff:[Q,N,Q],more:2,kit:['kraanid']}],['one at work, nobody knows it',{...tidy,staff:[Q],fame:25}]],
  ['Who performs?',['somebody',{who:'small'}],['records',{who:'-'}],['two at work',{...tidy}],['one at work, a bad name',{...tidy,staff:[Q],fame:12}]],
  ['How loud?',['loud',{loud:2}],['middling',{loud:1}],['a dance behind thick walls',{...tidy,force:'tants',kit:['isol'],hush:false}],['nobody turns it down at ten',{...tidy,force:'tants',hush:false,staff:[Q,N,Q],more:1}]],
  ['How full?',['crammed',{full:'puupusti'}],['middling',{full:'paras'}],['dances, more taps',{...tidy,force:'tants',staff:[Q,Q,Q],fame:85,kit:['kraanid']}],['quiet evenings in the week',{...tidy,force:'jutt',on:'week',staff:[N,N]}]],
  ['Who gets in?',['somebody at the door',{door:'viis'}],['everybody',{door:'koik'}],['three at work, the owner away',{at:[13],calm:0,staff:[Q,N,O],hush:false,kit:['kraanid'],loud:1}],['two at work, the owner there',{...tidy,calm:1}]],
  ['What is poured?',['slow and dear',{taps:slow}],['fast and cheap',{taps:fast}],['three at work',{...tidy,staff:[Q,N,Q]}],['one at work',{...tidy,staff:[Q]}]],
  ['How many people?',['three',{staff:[Q,N,O]}],['two',{staff:[Q,N]}],['a side room twice, a good name',{...tidy,more:2,fame:95}],['a small bar',{...tidy,fame:40}]],
  ['Whom?',['quick',{staff:[Q,Q]}],['calm',{staff:[N,N]}],['a crowd',{...tidy,more:2,fame:90}],['records only, the owner away',{at:[13],calm:0,hush:false,loud:0,who:'-'}]],
  ['What equipment?',['more taps',{kit:['kraanid']}],['thick walls',{kit:['isol']}],['one at work',{...tidy,staff:[Q]}],['dances, nobody turns it down',{...tidy,staff:[Q,N,Q],force:'tants',hush:false,loud:2}]],
  ['What equipment?',['a great stage',{kit:['lava']}],['more taps',{kit:['kraanid']}],['three at work',{...tidy,staff:[Q,N,Q]}],['one at work',{...tidy,staff:[Q]}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'120'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(20)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <- no real choice'))}
  else{
    for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:300})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})),'friends',JSON.stringify(friends({seed:s})))
  }
}
