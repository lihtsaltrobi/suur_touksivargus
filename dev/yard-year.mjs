// B2091: months of a submarine yard with different owners, by the rules alone: node dev/yard-year.mjs [--days 120] [--seeds 4] [--choices]
// good: some looks a day, plans ahead, welds a little in the hall; middling: two looks; careless: a look every other day, all in a hurry;
// holes: presses anything at any time. tests/yard.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,offers,priceOf,rates,R,H,DAY,closing,result,lacks,goes,building,stages,clientKeys,mayClose} from '../public/yard-rules.js'
import {candidates,personOf} from '../public/business-staff.js'
import {dice,wet,somebody} from './business-year.mjs'

const start=Date.UTC(2027,0,3,22)
const Q=['quick','rain'],N=['neat','rain'],P=['hands','late']
const is=(b,q,g,w)=>{const p=personOf(b.seed,q.n);return p.good===g&&p.bad===w}
// One way of keeping the yard. at: the hours one looks in (every: only each so manieth day); staff: [[strength, weakness, less]]; client: which is
// taken ('best': by price); steel, motor: from where; early: the engine is ordered as soon as the till allows; pace; check: when the test is
// made ('' never, 'end' before the launch); mend: what the trial must take off, as a share, to put it right; weld: seams a day; party.
export function run({at=[8,12,16,20,22],every=1,staff=[Q,N],client='best',steel='laev',motor='korras',early=true,pace='tava',check='end',mend=.12,weld=0,party=true,kit=[],days=120,seed=1,till=0,rich=false}={}){
  const luck=dice(seed*2654435761),rain=wet(seed),b=fresh(start+seed*7919e3),sum={},note=(k,c)=>{sum[k]=(sum[k]||0)+c}
  b.clock=start;b.seen=start;b.day='';let put=0,now=start,minutes=0,left=0,low=0,days_=[],empty=0
  if(rich)b.till=1e7;else b.till+=till*100
  const act=(k,o={})=>{const r=acts[k](b,o,now,luck,note);return r},feed=c=>{if(b.till<c){const d=Math.ceil((c-b.till)/100)*100;b.till+=d;put+=d}}
  for(const id of kit){feed(rates[id].price);act('kit',{id})}
  const had=b.till
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){
    now=start+d*DAY+q*15*60e3;const h=q/4
    settle(b,now,rain,note);if(b.left){left++;b.left=null}low=Math.min(low,b.till);if(!goes(b.ship))empty++
    if(d%every||!at.includes(h))continue
    for(const q of b.people)if(q.warn&&!q.told)q.told=now
    b.seen=now;minutes+=.4;if(b.rest){feed(0);act('wake')}
    while(b.people.length<staff.length){const [g,w,less]=staff.find(([g,w])=>b.people.filter(q=>is(b,q,g,w)).length<staff.filter(q=>q[0]===g&&q[1]===w).length),n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);feed(rates.hire);b.till-=rates.hire;note('hire',-rates.hire,1)
      b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
    for(const q of b.people)if(q.mood<40&&q.paid!==b.day&&h<12)act('free',{n:q.n})
    for(let k=0;k<6;k++){
      const s=b.ship
      if(!s){const o=offers(b,now),w=client==='best'?[...o].sort((x,y)=>y.price/(y.days+2)-x.price/(x.days+2))[0]:o.find(o=>o.client===client);if(!w)break;act('order',{n:w.n});minutes+=.4;days_.push(now);continue}
      if(!s.steel){const c=priceOf(b,'steel',steel,now);feed(c);act('buy',{what:'steel',from:steel,price:c})}
      if(s.pace!==pace)act('pace',{pace})
      if(!s.motor&&(early&&s.steel||lacks(s)==='motor')){const c=priceOf(b,'motor',motor,now);if(b.till>=c||lacks(s)==='motor'){feed(c);act('buy',{what:'motor',from:motor,price:c})}}
      if(s.found||s.check)break
      if(s.stage==='fit'&&s.ready&&check==='end'&&!s.checked){feed(R.check.price);act('check');break}
      if(s.ready&&building(s)){act('next');minutes+=.2;continue}
      if(s.stage==='ready'){if(party)feed(R.party);act('launch',{party});minutes+=1;continue}
      if(s.stage==='afloat'){act('trial');minutes+=1;continue}
      if(s.stage==='back'){if(result(s).off>s.price*mend&&!s.again){feed(R.back.price);act('mend')}else{act('hand');minutes+=.3}continue}
      break
    }
    if(weld&&h>=16){for(let i=0;i<weld;i++)if(act('weld').ok)minutes+=.25}
  }
  const l=b.log,flow=Object.entries(sum).filter(([k])=>k!=='kit').reduce((s,[,v])=>s+v,0)
  // What an unfinished ship has cost comes back only when it is handed over: its first payment is not a profit yet.
  return {day:Math.round(flow/100/days*10)/10,ships:Math.round(b.built/days*100)/100,each:Math.round(days/Math.max(1,b.built)*10)/10,minutes:Math.round(minutes/days*10)/10,left,low:low/100,put:put/100,fame:Math.round(b.fame),had:had/100,sum:Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.round(v/100/days*10)/10]))}
}
export const owners={
  good:{weld:6,check:'end',staff:[Q,N],steel:'laev',motor:'korras'},
  keen:{weld:8,at:[7,9,11,13,15,17,19,21,23],staff:[Q,N,Q]},
  middling:{at:[9,20],party:false,check:''},
  phone:{at:[9,20],every:1,party:false,check:'end',pace:'hoolas'},
  careless:{at:[20],every:2,pace:'kiire',steel:'vana',motor:'tramm',check:'',mend:9,party:false,early:false}
}
// Presses whatever there is, closes the yard now and then: must not win anything.
export function holes({days=120,seed=1}={}){
  const luck=dice(seed*1597334677),b=fresh(start);let put=rates.yard.price*100,took=0,now=start,low=0
  const pick=a=>a[Math.floor(luck()*a.length)]
  for(let i=0;i<days*30;i++){
    now+=luck()*DAY/15;settle(b,now,()=>0);if(luck()<.9)b.seen=now
    const s=b.ship,k=pick([...Object.keys(acts),'buy','buy','next','next','weld','launch','trial','hand','mend','order']),what=pick(['steel','motor']),from=pick(Object.keys(R[what])),ns=[...candidates(b,now),...b.people].map(q=>q.n)
    if(b.till<2e5&&luck()<.3){b.till+=5e4;put+=5e4}
    const was=b.till,r=acts[k](b,{n:k==='order'?pick(offers(b,now))?.n:pick(ns),what,from,price:s?priceOf(b,what,from,now):0,pace:pick(Object.keys(R.pace)),party:luck()<.5,less:luck()<.5,id:k==='meet'?b.chance?.id:pick(['robot','basin','hoist','corner','big']),way:pick(['far',0,1])},now,luck)
    if(r.error&&b.till!==was)throw Error(k+' said no and took money')
    if(b.till>3e5){took+=b.till-1e5;b.till=1e5}
    low=Math.min(low,b.till)
    if(luck()<.004&&!mayClose(b)){took+=closing(b)*100;const f=fresh(now);Object.assign(b,f);put+=rates.yard.price*100}
  }
  return {net:Math.round((took+Math.max(0,b.till)-put)/100),low:low/100,built:b.built}
}
// Two choices side by side, once where the one is better and once where the other is.
const five={at:[8,12,16,20,22]},two={at:[9,20]},one={at:[20]}
export const choices=[
  ['Which order?',['scientists',{client:'teadus'}],['tourist firm',{client:'turism'}],['one look a day, slow and careful',{...one,pace:'hoolas',steel:'laev'}],['in a hurry, untested',{...five,pace:'kiire',check:'',staff:[Q,N,Q]}]],
  ['Which order?',['millionaire',{client:'miljon'}],['tourist firm',{client:'turism'}],['two looks a day',{...two}],['three people in a hurry',{...five,staff:[Q,N,Q],pace:'kiire'}]],
  ['Which pace?',['hurry',{pace:'kiire'}],['careful',{pace:'hoolas'}],['five looks, for tourists',{...five,client:'turism'}],['untested, for scientists',{...two,client:'teadus',check:''}]],
  ['Pressure test?',['yes',{check:'end'}],['no',{check:''}],['in a hurry, for scientists',{...five,pace:'kiire',client:'teadus'}],['careful, for tourists',{...five,pace:'hoolas',client:'turism'}]],
  ['Which steel?',['by ship',{steel:'laev'}],['from the store',{steel:'ladu'}],['one look a day',{...one}],['three people, five looks',{...five,staff:[Q,N,Q]}]],
  ['Which steel?',['scrap',{steel:'vana'}],['from the store',{steel:'ladu'}],['careful and tested',{...five,pace:'hoolas',client:'turism'}],['untested and handed over as it is, for scientists',{...two,pace:'hoolas',check:'',client:'teadus',mend:9}]],
  ['Which engine?',['new',{motor:'uus'}],['mended',{motor:'korras'}],['a dear ship, handed over as it is',{...two,client:'miljon',mend:9}],['a small one',{...five,client:'teadus'}]],
  ['Which engine?',['tram',{motor:'tramm'}],['mended',{motor:'korras'}],['two with golden hands',{...five,staff:[P,P],client:'teadus'}],['a dear ship',{...two,client:'miljon'}]],
  ['How many people?',['three',{staff:[Q,N,Q]}],['two',{staff:[Q,N]}],['five looks a day',{...five}],['one look a day',{...one}]],
  ['Whom?',['quick',{staff:[Q,Q]}],['careful',{staff:[N,N]}],['tested, for tourists',{...five,client:'turism'}],['untested, for scientists',{...two,check:'',client:'teadus'}]],
  ['What equipment?',['robot',{kit:['robot']}],['basin',{kit:['basin']}],['untested',{...two,check:''}],['always tested',{...five,check:'end'}]],
  ['After the trial?',['back into the hall',{mend:.02}],['hand over as it is',{mend:9}],['for scientists, untested, in a hurry',{...five,client:'teadus',check:'',pace:'kiire'}],['for tourists, few leaks',{...five,client:'turism',pace:'hoolas',motor:'uus'}]]
]
export const weigh=([question,a,b,here,there],seeds=[1,2,3,4])=>{const of=(x,y)=>Math.round(seeds.reduce((s,seed)=>s+run({rich:true,...x[1],...y[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:a[0],other:b[0],here:here[0],there:there[0],values:[of(a,here),of(b,here),of(a,there),of(b,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'120'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(18)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <-- one is always right'))}
  else{
    for(const [k,q] of Object.entries(owners))for(let s=1;s<=+o.seeds;s++)console.log(k,JSON.stringify(run({...q,days:+o.days,seed:s,till:600})))
    for(let s=1;s<=+o.seeds;s++)console.log('holes',JSON.stringify(holes({days:+o.days,seed:s})))
  }
}
void clientKeys;void stages
