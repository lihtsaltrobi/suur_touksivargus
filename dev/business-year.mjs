// B2086: a year of a business with different owners, by the rules alone: node dev/business-year.mjs [--days 365] [--seeds 5] [--choices]
// good: plays an evening, chooses, fetches by themselves; middling: looks in twice a day, the van fetches; careless: a look every other
// day; phone: never leaves the sofa but never sleeps; holes: presses anything at any time. tests/business.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,fleet,lying,rates,placeKeys,rateAt,streakOf,worth,H,DAY,permitOf,whereIs} from '../public/business-rules.js'
import {personOf,candidates} from '../public/business-staff.js'
import {surprise} from '../public/business-parts.js'
import {surprises} from '../public/business-lines.js'

export function dice(seed){let s=seed>>>0||1;return ()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);s=s+0x6D2B79F5>>>0;return ((s^s>>>14)>>>0)/4294967296}}
// Rain about a sixth of the time, hours at a time.
export const wet=seed=>t=>{const n=Math.floor(t/(2*H))+seed*7919,x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)<.17?.8:0}
const start=Date.UTC(2027,0,3,22)
// Somebody with this strength and this weakness (the first there is).
export function somebody(seed,good,bad,not=[]){for(let n=0;n<4000;n++){const q=personOf(seed,n);if(q.good===good&&(!bad||q.bad===bad)&&!not.includes(n))return n}throw Error(good+' '+bad)}
// B2087: one way of keeping it for a year, to set two choices side by side. at: the hours one looks in; self: fetches themselves; kit; staff: [[strength, weakness, less]]; place: a district or 'best' (evening: the liveliest, else the calm ones); care:
// a day off on days when one fetches oneself; most: more scooters are bought; big: with all of them from the start.
export function keep({at=[8,13,19],self=false,kit=[],staff=[],place='best',care=false,big=true,days=120,seed=1,last='noblessner',mend='repair',events='',dry=false}={}){
  const luck=dice(seed*2654435761),rain=dry?()=>0:wet(seed),b=fresh(start),sum={},note=(k,c,n)=>{sum[k]=(sum[k]||0)+c;if(!c)sum[k+'N']=(sum[k+'N']||0)+n}
  let put=0,now=start,minutes=0,left=0,mood=0,low=0
  b.till=1e7;if(big)while(acts.more(b,{},now,luck).ok);for(const id of kit)acts.kit(b,{id},now,luck)
  const hire=()=>staff.forEach(([g,w,less],i)=>{const n=somebody(b.seed,g,w,[...b.gone,...b.people.map(q=>q.n)]);if(b.people.length<=i)b.people.push({n,wage:Math.round(personOf(b.seed,n).wage*(less?rates.less:1)/100)*100,less:!!less,mood:less?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})})
  hire();const had=b.till
  for(let d=0;d<days;d++)for(let q=0;q<96;q++){
    now=start+d*DAY+q*15*60e3;const h=q/4
    settle(b,now,rain,note);if(b.left){left++;b.left=null}if(b.people.length<staff.length&&at.includes(h)&&h>=18){hire();b.till-=rates.hire;note('hire',-rates.hire,1)}for(const q of b.people)if(q.warn&&!q.told)q.told=now;low=Math.min(low,b.people.length)
    if(events&&b.gap<now&&at.includes(h)){const c=b.chance&&now<b.chance.until?b.chance:null;if(!c){b.chance=null;const can=Object.keys(surprises).filter(k=>k!=='raise'),id=can[Math.floor(luck()*can.length)];b.chance={id,until:now+rates.stands};b.gap=now+rates.gap+luck()*rates.gapMore;acts.meet(b,{id,way:events==='far'?'far':events==='name'?0:1},now,luck,note);minutes+=events==='far'?.3:3}}
    if(!at.includes(h))continue
    b.seen=now;minutes+=.2;if(b.rest)acts.wake(b,{},now)
    if(b.out&&!b.out.flat)continue
    const on=b.people.some(q=>whereIs(b,q,now)?.at==='street')
    if(b.out){
      if(self){for(let i=0;i<20&&b.out;i++){if(b.out.got.includes(i)||i>=b.out.good+b.out.tape)continue;acts.pick(b,{i},now);minutes+=.45}}
      else if(on)continue
      else {acts.van(b,{},now,luck,note);minutes+=.3}
    }
    if(b.broken)acts.fix(b,{how:self?'handy':mend},now,luck,note)
    if(care)for(const q of b.people)if(h>=17)acts.free(b,{n:q.n})
    const next=at.find(x=>x>h)??at[0]+24,away=next-h,fits=placeKeys.map(k=>[k,rateAt(k,now,rain(now),streakOf(b,k))]).sort((a,c)=>c[1]-a[1])
    const go=place!=='best'?place:away<3?fits[0][0]:away<7?(fits.find(([,r])=>r<7)||fits[0])[0]:last
    acts.go(b,{place:go},now,luck,note);minutes+=.4
  }
  settle(b,now,rain,note);for(const q of b.people)mood+=q.mood/b.people.length
  const running=Object.entries(sum).filter(([k])=>!k.endsWith('N')).reduce((s,[,v])=>s+v,0)/100/days
  return {day:Math.round(running*10)/10,left,mood:Math.round(mood),fame:Math.round(b.fame),minutes:Math.round(minutes/days*10)/10,work:Math.round((sum.workN||0)/days),sum:Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.round(v/(k.endsWith('N')?1:100)/days*10)/10]))}
}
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
        const all=['go','end','pick','van','fix','more','wake','hire','fire','free','bonus','praise','kit','sell','meet'],k=all[Math.floor(luck()*all.length)],ns=[...candidates(b,now),...b.people].map(q=>q.n);surprise(b,now,luck)
        feed(rates.van*2);act(k,{place:placeKeys[Math.floor(luck()*4)],i:Math.floor(luck()*20)-2,how:['tape','repair','handy','x'][Math.floor(luck()*4)],n:ns[Math.floor(luck()*ns.length)],less:luck()<.5,id:k==='meet'?b.chance?.id:['big','cart','bench','corner'][Math.floor(luck()*4)],way:['far',0,1,2][Math.floor(luck()*4)]})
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
// Two choices side by side, once where the one is better and once where the other is: [question, one, other, where, where]; each a way of keep().
const day={evening:[18,19,20,21,22,23],often:[7,9,11,13,15,17,19,21,23],office:[8,13,19],once:[20]},Q=['quick','rain']
export const choices=[
  ['Who fetches?',['one of the staff',{staff:[Q]}],['the van',{}],['many rounds',{at:day.evening}],['one look a day, few scooters',{at:day.once,big:false}]],
  ['How many people?',['two',{staff:[Q,['neat','rain']]}],['one',{staff:[Q]}],['sixteen scooters all day',{at:day.often}],['eight scooters',{at:day.evening,big:false}]],
  ['Whom?',['quick',{staff:[Q]}],['careful',{staff:[['neat','rain']]}],['little time in the evening',{at:day.evening}],['a full day',{at:day.often,big:false}]],
  ['Whom?',['good with their hands',{staff:[['hands','rain']]}],['quick',{staff:[Q]}],['cobbles, all day',{at:day.often,place:'vanalinn',big:false}],['three looks a day',{at:day.office,big:false}]],
  ['What wage?',['offer less',{staff:[[...Q,true]]}],['what they ask',{staff:[Q]}],['few scooters',{at:day.office,big:false}],['many',{at:day.office}]],
  ['What equipment?',['big batteries',{kit:['big']}],['workbench',{kit:['bench']}],['the van fetches',{at:day.office}],['one fetches oneself',{at:day.office,self:true}]],
  ['What equipment?',['cargo bike',{kit:['cart'],staff:[Q]}],['corner to rest',{kit:['corner'],staff:[Q]}],['eight scooters, one of the staff',{at:day.office,big:false}],['sixteen',{at:day.office}]],
  ['What equipment?',['big batteries',{kit:['big'],staff:[Q]}],['cargo bike',{kit:['cart'],staff:[Q]}],['evenings',{at:day.evening}],['three looks, few scooters',{at:day.office,big:false}]],
  ['A surprise:',['a good name',{self:true,events:'name'}],['the cash',{self:true,events:'cash'}],['many rounds',{at:day.evening}],['one look a day, few scooters',{at:day.once,big:false}]]
]
export const weigh=([question,one,other,here,there],seeds=[1,2,3])=>{const of=(a,b)=>Math.round(seeds.reduce((s,seed)=>s+keep({...a[1],...b[1],seed}).day,0)/seeds.length*10)/10
  return {question,one:one[0],other:other[0],here:here[0],there:there[0],values:[of(one,here),of(other,here),of(one,there),of(other,there)]}}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{choices:{type:'boolean'},days:{type:'string',default:'365'},seeds:{type:'string',default:'3'}}})
  if(o.choices)for(const c of choices){const {question,one,other,here,there,values:v}=weigh(c);console.log(question.padEnd(18)+here+': '+one+' '+v[0]+', '+other+' '+v[1]+'  |  '+there+': '+one+' '+v[2]+', '+other+' '+v[3]+(v[0]>v[1]&&v[2]<v[3]?'':'   <-- one is always right'))}
  else for(const k of ['good','middling','careless','phone','holes'])for(let s=1;s<=+o.seeds;s++)console.log(JSON.stringify(year(k,{days:+o.days,seed:s})))
}
