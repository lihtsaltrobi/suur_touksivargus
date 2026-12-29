// B2089: a year of letting homes out with different owners, by the rules alone: node dev/rent-year.mjs [--days 365] [--seeds 8] [--choices]
// careful: looks in three times a day, asks, waits for somebody good, repairs well, goes there every third time; evening: once a day, asks, repairs
// cheaply; careless: every third day, takes the first, never repairs or answers; greedy: asks for a fifth more than the home is worth.
// tests/rent.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {fresh,settle,acts,applicants,fair,fixCost,condition,axes,evCost,signCost,worth,netOf,offersOf,R,H,DAY,mix} from '../public/rent-rules.js'
import {byId,listings,starter} from '../public/plugins/maakler/rules.js'

const start=Date.UTC(2027,0,3,22)
export const owners={
  careful:{at:[8,14,20],asks:2,rent:1,wait:1.2,fix:'hea',below:72,go:3,best:true},
  evening:{at:[20],asks:2,rent:.95,wait:.4,fix:'odav',below:55,go:0,best:true},
  careless:{at:[19],every:3,asks:0,rent:1.05,wait:-9,fix:'',go:0},
  greedy:{at:[8,20],asks:2,rent:1.2,wait:.4,fix:'hea',below:72,go:0,best:true}
}
// What an owner thinks of somebody from what they have heard; worst: what they mind most.
const weight={pays:1,cares:1.3,stays:.8,quiet:.5}
export function play(ids,o,{days=365,seed=1}={}){
  const homes=ids.map((id,i)=>{const l=byId[id];return {l,b:fresh(l,mix(seed*7919,i)),layout:o.layout?.(l)||starter(l),bought:start}})
  let spent=0,got=0,till=0,looks=0,did=0,full=0,events=0,gone=0;const sum={}
  const note=(k,c)=>{sum[k]=(sum[k]||0)+c;till+=c}
  const luck=(...n)=>n.reduce((h,k)=>mix(h,k),seed)/4294967296
  const pay=(k,n)=>{sum[k]=(sum[k]||0)-n*100;till-=n*100;did++}
  let visits=0
  for(let d=0;d<days;d++)for(const h of o.at){
    if(o.every&&d%o.every)continue
    const now=start+d*DAY+h*H;looks++
    for(const q of homes){
      const {l,b,layout}=q;settle(l,b,now,note)
      const ctx=()=>({now,fair:fair(l,b,layout).rent,here:false,visit:false}),act=(k,x,c={})=>{const r=acts[k](l,b,x,{...ctx(),...c},note);if(r.error)throw Error(k+' '+r.error);if(r.cost)pay(k==='let'?'sign':r.repair?'repair':'event',r.cost);return r}
      if(b.tenant?.ev&&o.answer!==null&&(o.fix||o.answer)){
        const e=b.tenant.ev,go=o.go&&visits++%o.go===0&&e.id!=='loom',left=b.tenant.until-now
        events++
        const way=o.answer?.[e.id]||(go?'kohal':{late:left<3*DAY?'noua':'aeg',leke:left<3*DAY?'teip':'toru',kara:left<6*DAY?'kook':'raagi',katki:left<3*DAY?'ise':'paranda',varv:'jah',loom:left>5*DAY?'jah':'ei'}[e.id])
        act('answer',{ev:e.id,way},{visit:go})
      }
      if(!b.tenant){
        if(o.fix)b.rooms.forEach((room,i)=>{
          const to=o.fix==='odav'?R.odav.to:100
          if(room.c<Math.min(o.below,to-2)){const price=fixCost(l,b,i,o.fix,!!o.self);if(price)act('fix',{room:room.k,how:o.fix,price},{here:!!o.self})}
        })
        const want=Math.max(100,Math.round(ctx().fair*o.rent/10)*10)
        if(b.mode==='')act('list',{rent:want});else if(b.rent!==want&&now>=b.set)act('rent',{rent:want})
        let list=applicants(l,b,ctx().fair,now)
        if(!list.length)continue
        const score=p=>{const known=[p.tells,...axes.filter(a=>a!==p.tells).sort((a,b)=>weight[b]-weight[a]).slice(0,o.asks)];return known.reduce((s,a)=>s+weight[a]*(a==='quiet'?p.kind[a]-.7:p.kind[a]-1),0)}
        if(o.pick)list=list.filter(o.pick);else if(o.best)list=list.map(p=>[score(p),p]).filter(([s])=>s>=o.wait-(now-b.since)/DAY*.8).sort((a,b)=>b[0]-a[0]).map(q=>q[1])
        if(!list.length)continue
        act('let',{n:list[0].n});did++;gone++
      }else full++
    }
  }
  const end=start+days*DAY;for(const q of homes)settle(q.l,q.b,end,note)
  const price=homes.reduce((s,q)=>s+q.l.price,0),sale=homes.reduce((s,q)=>s+netOf(worth(q.l,q.b,{paid:q.l.price,at:q.bought},end),R.offers[0]+R.offers[1]/2),0)
  void spent;void got
  return {price,day:+(till/100/days).toFixed(2),back:till>0?Math.round(price/(till/100/days)):null,full:Math.round(homes.reduce((s,q)=>s+q.b.days,0)/homes.length/days*100),tenants:gone,minutes:+((looks*.25+did*.4+events*.4)/days).toFixed(1),cond:Math.round(homes.reduce((s,q)=>s+condition(q.l,q.b),0)/homes.length),sale,
    sum:Object.fromEntries(Object.entries(sum).map(([k,c])=>[k,+(c/100/days).toFixed(2)]))}
}
export const sets={'ühetoaline €100':['paide'],'ühetoaline €560':['koorti'],'2-toaline €1600':['ehitajate'],'3-toaline €2900':['joesuu'],'luksus €5200':['korgel'],'luksus €9800':['penthouse'],
  'viis odavat':['narvatln','valga','paide','johvi','maleva'],'viis keskmist':['endla','ehitajate','jaama7','orase','tatari'],'viis luksust':['kadriorg','pikk','rotermann','soo','penthouse'],'üks igast':['paide','koorti','ehitajate','joesuu','penthouse']}
export const mean=(ids,o,{seeds=8,days=365}={})=>{const all=Array.from({length:seeds},(_,i)=>play(ids,o,{days,seed:i+1})),of=k=>all.reduce((s,q)=>s+q[k],0)/seeds
  const sum={};for(const q of all)for(const k in q.sum)sum[k]=+((sum[k]||0)+q.sum[k]/seeds).toFixed(2)
  return {price:all[0].price,day:+of('day').toFixed(2),low:Math.min(...all.map(q=>q.day)),back:of('day')>0?Math.round(all[0].price/of('day')):null,full:Math.round(of('full')),tenants:Math.round(of('tenants')),minutes:+of('minutes').toFixed(1),cond:Math.round(of('cond')),sale:Math.round(of('sale')),sum}}
// B2087's rule: each choice beside its rival, with where either is right. [question, one, when, the other, when, a(), b(): which is better in the first and in the second case]
const E=owners.evening,C=owners.careful
const cmp=(ids,a,b,o={})=>mean(ids,a,{seeds:24,days:120,...o}).day-mean(ids,b,{seeds:24,days:120,...o}).day
// One tenant's stay from an answer on, worked through over many seeds: what it brings (cents), and the home's condition in money.
export function stay({id='ehitajate',ev,way,kind={},left=9,cond=70,mood=60,rent=1,n=1200,later='good'}){
  const l=byId[id],layout=starter(l);let sum=0,k=0
  for(let s=1;k<n&&s<60000;s++){
    const b=fresh(l,s*31);b.rooms.forEach(q=>{q.c=cond});b.mode='list';const f=fair(l,b,layout).rent;b.rent=Math.round(f*rent/10)*10
    const p=applicants(l,{...b,rent:100},f,start)[s%4];if(!p||Object.entries(kind).some(([a,v])=>p.kind[a]!==v))continue
    b.rent=Math.min(b.rent,Math.round(f*.8/10)*10);const got=acts.let(l,b,{n:p.n},{now:start,fair:f});if(got.error)continue
    k++;const t=b.tenant;t.rent=Math.round(f*rent/10)*10;t.r=rent;t.mood=mood;t.until=start+left*DAY;t.ev=null
    if(ev){t.ev={id:ev,room:0,at:start,until:start+30*H,pet:'kass'};if(ev==='late')t.owed=t.rent}
    const note=(q,c)=>{sum+=c},at=start+H
    const c0=condition(l,b)
    if(ev){if(way)sum-=100*evCost(l,ev,way);const r=acts.answer(l,b,{ev,way},{now:at,visit:way==='kohal'},note);if(r.error)throw Error(r.error)}
    // A stay of thirty days in all: when they go early, the home stands empty for a day and the next one is an ordinary tenant.
    const end=start+30*DAY
    for(let d=1;d<=30&&b.tenant;d++){settle(l,b,start+d*DAY+1,note);const e=b.tenant?.ev;if(e&&later==='good'){const w={late:'aeg',leke:'toru',kara:'raagi',katki:'paranda',varv:'ei',loom:'ei'}[e.id];sum-=100*evCost(l,e.id,w);acts.answer(l,b,{ev:e.id,way:w},{now:start+d*DAY+1},note)}}
    const till=b.last?b.last.at:end;sum+=Math.max(0,(end-till)/DAY-1.3)*f*.66
    if(b.last)sum-=100*signCost(l)*(till<end)
    sum+=(condition(l,b)-c0)*l_point(l)
  }
  return sum/k/100
}
const l_point=l=>(R.base+R.root*Math.sqrt(l.price/100))*R.point
const ans=(ev,a,b,x)=>stay({ev,way:a,...x})-stay({ev,way:b,...x})
export const choices=[
  ['Which rent?','a little under','one looks in every third day','a little more','one looks in often and can wait',()=>cmp(['ehitajate'],{...E,every:3,rent:.9},{...E,every:3,rent:1.15}),()=>cmp(['ehitajate'],{...C,rent:1.08},{...C,rent:.9})],
  ['Whom?','somebody good enough','the best of all is seldom there','not just anybody','one can wait for a day',()=>cmp(['ehitajate'],{...C,wait:1},{...C,wait:3.2}),()=>cmp(['ehitajate'],{...C,wait:1.4},{...C,wait:-9,best:false,asks:0})],
  ['Which repair?','well','one keeps the home','cheaply','the money is wanted back in weeks',()=>cmp(['ehitajate'],{...C,below:78},{...C,fix:'odav',below:60},{days:365}),()=>cmp(['ehitajate'],{...E,fix:'odav',below:70},{...E,fix:'hea',below:70},{days:25})],
  ['A late rent?','give them time','they are cross and stay long','ask for it now','they leave in a few days',()=>ans('late','aeg','noua',{kind:{pays:1},left:12,mood:28}),()=>ans('late','noua','aeg',{kind:{pays:0},left:2})],
  ['A leak?','the plumber','they stay on','tape','they leave tomorrow',()=>ans('leke','toru','teip',{left:12,mood:60}),()=>ans('leke','teip','toru',{left:2})],
  ['The neighbour?','talk to the tenant','they stay long and are content','a cake','they are cross already, or happy and about to decide',()=>ans('kara','raagi','kook',{kind:{quiet:0,cares:1},left:12,mood:55}),()=>ans('kara','kook','raagi',{kind:{quiet:0,cares:1},left:2,mood:78})],
  ['Something broke?','have it mended','they are cross and stay long','let them mend it','they leave soon anyway',()=>ans('katki','paranda','ise',{kind:{cares:1},left:12,mood:28}),()=>ans('katki','ise','paranda',{left:3,mood:55})],
  ['Paint?','buy it','the room is worn','leave it','the room is good',()=>ans('varv','jah','ei',{cond:50,left:10}),()=>ans('varv','ei','jah',{cond:92,left:6,mood:50})],
  ['A pet?','let it come','somebody careful is about to decide whether to stay','no','somebody careless',()=>ans('loom','jah','ei',{kind:{cares:2},left:2,mood:60}),()=>ans('loom','ei','jah',{kind:{cares:0},left:6,mood:74})],
  ['A pet?','for a higher rent','somebody stays long','let it come','it decides whether they stay on',()=>ans('loom','hind','jah',{kind:{cares:1},left:12,mood:60}),()=>ans('loom','jah','hind',{kind:{cares:2},left:6,mood:74})]
]
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:v}=parseArgs({options:{days:{type:'string',default:'365'},seeds:{type:'string',default:'8'},choices:{type:'boolean'}}})
  if(v.choices)for(const [q,a,when,b,then,x,y] of choices)console.log(q.padEnd(20),(a+' · '+when).padEnd(66),x().toFixed(2).padStart(7),' | ',(b+' · '+then).padEnd(64),y().toFixed(2).padStart(7))
  else for(const [name,ids] of Object.entries(sets))for(const [k,o] of Object.entries(owners)){const r=mean(ids,o,{seeds:+v.seeds,days:+v.days});console.log(name.padEnd(18),k.padEnd(9),JSON.stringify(r))}
}
void listings
