// B2104: the zoo's rules: who lives there and what their signs say, where every animal is at a moment and what it does, when the gate is
// open and who is fed when, what a ticket gives, who stole today's bucket. Pure: the page, the server and tests/zoo.test.mjs use the same,
// and an animal's place comes from the town's clock alone, so everybody sees the same one at the same spot.
import {cityEpoch,dayMs} from './clock.js'
import {noise} from './watch-rules.js'
import {enclosures,enclosure,within,toFence,inside,gate,free,till,machine,insideOf} from './zoo-place.js'

// ---- The kinds. reach: metres from its middle to its nose or tail; pace: metres a second at a walk; wide: half its breadth; lies: how
// often it lies down; hop: it goes from ledge to ledge. sign: what the board says. inside: what the loudspeaker says to who is in there with it.
export const kinds={
  jaakaru:{name:'Jääkaru',latin:'Ursus maritimus',reach:1.55,wide:.4,pace:1.0,lies:.35,sign:'Karv on läbipaistev ja nahk selle all must. Valge paistab ta ainult meile.',menu:'kala',inside:'Jääkaru arvates said just valmis hommikusöök.'},
  kaamel:{name:'Kaksküürkaamel',latin:'Camelus bactrianus',reach:1.75,wide:.4,pace:1.0,lies:.4,sign:'Küürudes on rasv, mitte vesi. Vajub küür viltu, on aeg süüa.',menu:'heinad',inside:'Kaamel sülitab kaugemale, kui sa arvad.'},
  manul:{name:'Manul',latin:'Otocolobus manul',reach:.5,wide:.14,pace:.45,lies:.5,sign:'Maailma kõige tihedama karvaga kass. Paks ta ei ole, see kõik on kasukas.',menu:'hiired',inside:'Manul on nüüd veel pahasem kui enne.'},
  tiiger:{name:'Amuuri tiiger',latin:'Panthera tigris altaica',reach:1.35,wide:.24,pace:1.0,lies:.5,sign:'Kahte ühesuguste triipudega tiigrit ei ole. Vett ta ei karda, ujub meelsasti.',menu:'liha',inside:'Tiiger pole täna veel söönud. Ära jookse.'},
  leopard:{name:'Amuuri leopard',latin:'Panthera pardus orientalis',reach:1.1,wide:.18,pace:.8,lies:.5,sign:'Looduses elab neid veidi üle saja. Sellepärast ta poseeribki nii uhkelt.',menu:'liha',inside:'Leopard vaatab sind nagu menüüd.'},
  lovi:{name:'Lõvi',latin:'Panthera leo',reach:1.35,wide:.26,pace:.8,lies:.75,sign:'Magab kuni 20 tundi päevas. Ülejäänud aja puhkab.',menu:'liha',inside:'Lõvi ärkas üles. See juhtub harva.'},
  lovinna:{name:'Emalõvi',latin:'Panthera leo',reach:1.25,wide:.22,pace:.9,lies:.6},
  pesukaru:{name:'Pesukaru',latin:'Procyon lotor',reach:.5,wide:.12,pace:.6,lies:.2,sign:'Toitu ta ei pese, vaid katsub seda vees käppadega. Taskuid katsub kuivalt.',menu:'munad',inside:'Pesukarud loevad juba su taskuid.'},
  elevant:{name:'Aafrika elevant',latin:'Loxodonta africana',reach:3.0,wide:.8,pace:1.2,lies:0,sign:'Londis on kümneid tuhandeid lihaskimpe. Luid ei ole seal ühtegi.',menu:'porgandid',inside:'Elevant ei näe sind. Sina teda näed. Astu kõrvale.'},
  ninasarvik:{name:'Teravmokk-ninasarvik',latin:'Diceros bicornis',reach:1.95,wide:.5,pace:1.0,lies:.45,sign:'Näeb halvasti. Kes kaalub üle tonni, selle jaoks on see teiste mure.',menu:'oksad',inside:'Ninasarvik peab sind põõsaks. Põõsaid ta sööb.'},
  tur:{name:'Dagestani tuur',latin:'Capra cylindricornis',reach:.9,wide:.2,pace:.9,lies:.35,hop:true,sign:'Ronib seal, kus inimene vajab köit. Tema vajab ainult põhjust.',menu:'soolakivi',inside:'Tuur imestab, miks sa kaljul nii aeglane oled.'},
  irbis:{name:'Lumeleopard',latin:'Panthera uncia',reach:1.05,wide:.18,pace:.8,lies:.5,sign:'Möirata ta ei oska. Saba on peaaegu keha pikkune ja magades nina peal sallina.',menu:'liha',inside:'Lumeleopard teeb näo, et teda ei ole. Tee sina ka.'}
}
export const main=q=>kinds[q.kinds[0]]
export const sizeOf=(q,i)=>i>=q.kinds.length-(q.young||0)?.62:1
// ---- The clock. T: city minutes since the first noon, never wrapping; an hour is 112.5 s.
export const minutesAt=(now,epoch=cityEpoch)=>720+Math.max(0,now-(epoch??cityEpoch))*1440/dayMs
export const second=1440/(dayMs/1000) // city minutes in a real second
export const dayOf=T=>Math.floor(T/1440),timeOf=T=>((T%1440)+1440)%1440
export const hours=season=>season==='winter'?[9,18]:[9,20]
export const isOpen=(T,season)=>{const m=timeOf(T)/60,[a,b]=hours(season);return m>=a&&m<b}
// When the animals of a place are out of their house.
export const outside=(q,season)=>season==='winter'&&q.cold||[7,21]
export const isOut=(q,T,season)=>{const m=timeOf(T)/60,[a,b]=outside(q,season);return m>=a&&m<b}
export const feedings=enclosures.map(q=>({id:q.id,h:q.feed,m:q.feed*60})).sort((a,b)=>a.m-b.m)
export const clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+'.'+String(Math.floor(m%60)).padStart(2,'0')
export const feeding=(q,T)=>{const m=timeOf(T)-q.feed*60;return m>=0&&m<40?m:null}
// ---- Rocks: three ledges, each a step in; the height of one at a point over the ground.
export const ledges=[[1,.40],[.70,.74],[.42,1]]
export function rockHeight(q,x,z){
  let h=0
  for(const [a,b,r,high] of q.rocks){const d=Math.hypot(x-a,z-b)/r;for(const [k,u] of ledges)if(d<k*.96)h=Math.max(h,high*u)}
  return h
}
// The ground or the ledge under a point: a rock stands level on the ground at its middle.
export function standsOn(q,x,z,ground){
  let y=ground(x,z)
  if(q.climbs)for(const [a,b,r,high] of q.rocks){const d=Math.hypot(x-a,z-b)/r;for(const [k,u] of ledges)if(d<k*.96)y=Math.max(y,ground(a,b)+high*u)}
  return y
}
// ---- Where one may go: its middle stays its own reach from the fence, so nothing of it is ever over or through it, whichever way it turns.
const cross=(a,b,c,d)=>{const f=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return f(a,b,c)*f(a,b,d)<0&&f(c,d,a)*f(c,d,b)<0}
const pointTo=(p,a,b)=>{const l=(b[0]-a[0])**2+(b[1]-a[1])**2||1e-9,k=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));return Math.hypot(p[0]-a[0]-(b[0]-a[0])*k,p[1]-a[1]-(b[1]-a[1])*k)}
const apart=(a,b,c,d)=>cross(a,b,c,d)?0:Math.min(pointTo(a,c,d),pointTo(b,c,d),pointTo(c,a,b),pointTo(d,a,b))
function clearOf(ring,a,b,r){for(let i=0;i<ring.length;i++)if(apart(a,b,ring[i],ring[(i+1)%ring.length])<r)return false;return true}
export const denAt=(q,u,v)=>{const d=q.den,c=Math.cos(d.a),s=Math.sin(d.a);return [d.x+u*c+v*s,d.z-u*s+v*c]} // v: out of its door
const box=(q,m=0)=>{const w=q.den.w/2+m,d=q.den.d/2+m;return [denAt(q,-w,-d),denAt(q,w,-d),denAt(q,w,d),denAt(q,-w,d)]}
export const denBox=box
const reachOf=q=>Math.max(...q.kinds.map(k=>kinds[k].reach)),wideOf=q=>Math.max(...q.kinds.map(k=>kinds[k].wide))
function legal(q,a,b,r,w){
  if(!within(q.ring,...a)||!within(q.ring,...b)||!clearOf(q.ring,a,b,r))return false
  if(!clearOf(q.house,a,b,w+.1)||within(q.house,...a))return false
  if(!q.climbs)for(const [x,z,k] of q.rocks)if(pointTo([x,z],a,b)<k+w)return false
  for(const [x,z] of q.trees)if(pointTo([x,z],a,b)<.45+w)return false
  if(q.pool&&!q.swims&&(within(q.pool,...a)||!clearOf(q.pool,a,b,w)))return false
  return true
}
// The spots of a place and the shortest way between any two: made once, the first time it is asked for. spots[0] is before its house's door.
const plans=new Map()
export function plan(q){
  let p=plans.get(q.id);if(p)return p
  const r=reachOf(q)+.12,w=wideOf(q);q.house??=box(q)
  const door=denAt(q,0,q.den.d/2+Math.max(r,w+.3)),spots=[door],ok=[],step=Math.max(.35,q.r/14)
  for(let x=q.centre.x-q.r;x<=q.centre.x+q.r;x+=step)for(let z=q.centre.z-q.r;z<=q.centre.z+q.r;z+=step)if(legal(q,[x,z],[x,z],r,w))ok.push([x,z])
  // Before the visitors: one beside the other where the food is put.
  const e=q.edge,feed=[],n=q.kinds.length,gap=Math.max(w*2+.35,reachOf(q)*.62)
  for(let i=0;i<n;i++){const u=(i-(n-1)/2)*gap,at=[e.x-e.nx*(r+.1)-e.nz*u,e.z-e.nz*(r+.1)+e.nx*u];let best=null,least=1e9;for(const o of ok){const d=Math.hypot(o[0]-at[0],o[1]-at[1])+(feed.some(f=>Math.hypot(f[0]-o[0],f[1]-o[1])<gap*.8)?1000:0);if(d<least){least=d;best=o}}if(best)feed.push(best)}
  spots.push(...feed)
  // On a rock's top and in the water, where it likes to be.
  const special=[];if(q.climbs)for(const [x,z,k] of q.rocks)if(k>.9&&legal(q,[x,z],[x,z],r,w))special.push([x,z])
  if(q.swims){const wet=ok.filter(o=>within(q.pool,...o)).map(o=>[o,toFence({ring:q.pool},...o)]).sort((a,b)=>b[1]-a[1]);for(const [o] of wet)if(special.filter(s=>within(q.pool,...s)).length<2&&!special.some(s=>Math.hypot(s[0]-o[0],s[1]-o[1])<2.5))special.push(o)}
  spots.push(...special)
  // The others as far from each other as they go.
  const far=ok.map(o=>Math.min(...spots.map(s=>Math.hypot(s[0]-o[0],s[1]-o[1]))))
  while(spots.length<28&&ok.length){let k=0;for(let i=1;i<ok.length;i++)if(far[i]>far[k])k=i;if(far[k]<.4)break;const s=ok[k];spots.push(s);for(let i=0;i<ok.length;i++)far[i]=Math.min(far[i],Math.hypot(s[0]-ok[i][0],s[1]-ok[i][1]))}
  const m=spots.length,d=Array.from({length:m},()=>new Float64Array(m).fill(1e9)),via=Array.from({length:m},()=>new Int16Array(m).fill(-1))
  for(let i=0;i<m;i++){d[i][i]=0;for(let j=i+1;j<m;j++)if(legal(q,spots[i],spots[j],r,w)){d[i][j]=d[j][i]=Math.hypot(spots[i][0]-spots[j][0],spots[i][1]-spots[j][1]);via[i][j]=j;via[j][i]=i}}
  for(let k=0;k<m;k++)for(let i=0;i<m;i++)if(d[i][k]<1e9)for(let j=0;j<m;j++)if(d[i][k]+d[k][j]<d[i][j]-1e-9){d[i][j]=d[i][k]+d[k][j];via[i][j]=via[i][k]}
  const live=spots.map((_,i)=>i).filter(i=>i>feed.length&&d[0][i]<1e9)
  p={spots,feed:feed.map((_,i)=>i+1),live,wet:new Set(live.filter(i=>q.pool&&q.swims&&within(q.pool,...spots[i]))),d,via,r};plans.set(q.id,p);return p
}
const way=(p,a,b)=>{const l=[p.spots[a]];let n=0;while(a!==b&&n++<40){a=p.via[a][b];if(a<0)return null;l.push(p.spots[a])}return l}
// Where the i-th one means to be in slot n: at home (0) by night and in the frost, by the fence at its feeding, else a spot of its own.
export function goal(q,i,n,season){
  const p=plan(q),t=((n*q.slot)%1440+1440)%1440,[a,b]=outside(q,season)
  if(t<a*60||t>=b*60)return 0
  if(t>=q.feed*60-q.slot&&t<q.feed*60+45)return p.feed[i]??0
  const own=p.live.filter((_,k)=>k%q.kinds.length===i);return own.length?own[Math.floor(noise(n*1.73+i*11.9+q.feed*3.1)*own.length)]:p.feed[i]??0
}
const stays=new Map() // the way of one in its slot, kept while the slot lasts
function leg(q,i,n,season){
  const key=q.id+i,s=stays.get(key);if(s&&s.n===n&&s.season===season)return s
  const p=plan(q),from=goal(q,i,n-1,season),to=goal(q,i,n,season),line=from===to?[p.spots[to]]:way(p,from,to)||[p.spots[to]],sum=[0]
  const home=denAt(q,0,-q.den.d*.1);if(from===0&&to===0)line[0]=home;if(from===0&&to!==0)line.unshift(home);if(to===0&&from!==0)line.push(home)
  for(let k=1;k<line.length;k++)sum.push(sum[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]))
  const o={n,season,from,to,line,sum,long:sum.at(-1),lies:noise(n*2.9+i*5.3+q.feed)<(kinds[q.kinds[i]].lies||0)};stays.set(key,o);return o
}
// The i-th animal of place q at city minute T: {x, z, a, pose, i (which picture of it, or metres it has gone for a walk), v, hidden, climb}.
export function where(q,i,T,season){
  const k=kinds[q.kinds[i]],late=i*2.1,t=T-late,n=Math.floor(t/q.slot),u=(t-n*q.slot)/second,o=leg(q,i,n,season),room=q.slot/second
  const v=Math.max(k.pace,o.long/(room*.72)),went=Math.min(o.long,u*v),walks=u*v<o.long
  let s=1;while(s<o.sum.length-1&&o.sum[s]<went)s++
  const b=o.line[Math.min(s,o.line.length-1)],a=o.line[Math.max(0,Math.min(s,o.line.length-1)-1)],f=o.line.length>1?Math.max(0,Math.min(1,(went-o.sum[s-1])/(o.sum[s]-o.sum[s-1]||1))):1
  const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,wet=!!q.swims&&within(q.pool,x,z),climb=q.climbs?rockHeight(q,x,z):0
  if(walks)return {x,z,a:Math.atan2(-(b[0]-a[0]),-(b[1]-a[1])),pose:wet?'swim':'walk',i:went,v,hidden:o.from===0&&went<q.den.d*.5||o.to===0&&went>o.long-q.den.d*.45,climb:wet?0:climb,wet}
  if(o.to===0)return {x,z,a:q.den.a+Math.PI,pose:'stand',i:0,v:0,hidden:true,climb:0,wet:false}
  // Which way it stands: to the visitors at its food, else as it came, a little turned.
  const e=q.edge,fed=plan(q).feed.includes(o.to),last=o.line.length>1?Math.atan2(-(b[0]-a[0]),-(b[1]-a[1])):noise(n+i*3.3)*6.28,face=fed?Math.atan2(-e.nx,-e.nz):last+(noise(n*.7+i)-.5)*1.6
  if(wet)return {x,z,a:last+u*.12,pose:'swim',i:0,v:0,hidden:false,climb:0,wet}
  const still=u-o.long/v,m=fed?feeding(q,T):null
  let pose='stand',c=0
  if(m!==null){const g=m/second;if(m<14){pose='show';c=Math.floor(g/1.3+i)%2}else{pose='eat';c=Math.min(3,Math.floor((g-14/second)*3));if(c===3)c=4+Math.floor(g*1.6+i)%2}}
  else if(o.lies&&still>2&&!fed){pose='lie';c=Math.floor(still/9+i)%3===1?1:0}
  else{const beat=9+i%3*2,j=Math.floor(still/beat),g=still-j*beat,w=noise(j*3.1+n*1.9+i*7.7);if(w<.42){pose='eat';c=g<1.3?Math.floor(g/.35):g>beat-1.2?Math.max(0,Math.floor((beat-g)/.35)):4+Math.floor(g*1.4)%2}else if(w<.78){pose='look';c=Math.floor(g/3)%2}}
  return {x,z,a:face,pose,i:c,v:0,hidden:false,climb,wet:false}
}
// ---- The keepers. Taimo is by the feed in the daytime and has the job with the bucket; Õie and Rein come to a fence with a barrow when it is time.
export const rounds={kaamel:'rein',manul:'rein',irbis:'rein'}
export const keeperOf=q=>rounds[q.id]||'oie'
export const taimoIn=T=>{const m=timeOf(T)/60;return m>=8&&m<20}
// Where Õie or Rein is: {q, to, stay, m} on the way to a fence, there, or on the way back; null between two rounds.
export function roundAt(id,T){
  for(const q of enclosures){
    if(keeperOf(q)!==id)continue
    const m=timeOf(T)-q.feed*60;if(m<-9||m>=46)continue
    return {q,at:q.at(-1.1,.75),from:q.at(-13,1.1),stay:m>=-3&&m<40,m}
  }
  return null
}
// ---- The peacocks walk where the people do: rounds of points on the paths' verges. Out from 8 to 20, in winter to 16.
export const peacocks=[
  {ring:[[-4208,1492],[-4203,1503],[-4209,1514],[-4217,1507],[-4215,1496]],fan:.35},
  {ring:[[-4262,1556],[-4254,1561],[-4246,1557],[-4250,1549],[-4259,1549]],fan:.2},
  {ring:[[-4192,1622],[-4185,1628],[-4178,1622],[-4184,1614]],fan:.3}]
export function peacockAt(j,T,season){
  const q=peacocks[j],m=timeOf(T)/60,slot=9,n=Math.floor(T/slot+j*.37),u=((T/slot+j*.37)%1)*slot/second,l=q.ring.length
  if(m<8||m>=(season==='winter'?16:20))return null
  const a=q.ring[((n%l)+l)%l],b=q.ring[(((n+1)%l)+l)%l],d=Math.hypot(b[0]-a[0],b[1]-a[1]),v=1.1,go=Math.min(d,u*v),f=go/d,walks=go<d,face=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1])),w=noise(n*2.3+j)
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,a:walks||w>q.fan?face:face+Math.sin(u*.35)*.8,pose:walks?'walk':w<q.fan?'show':w<.8?'eat':'stand',i:walks?go:4+Math.floor(u*2)%2,v:walks?v:0}
}
// ---- Tickets. A ticket is good for the city day it was bought on and the next: about an hour and a half.
export const ticket={price:6,late:9,lasts:2*dayMs}
export const nearTill=(x,z,r=6)=>Math.hypot(x-till.at.x,z-till.at.z)<r||Math.hypot(x-machine.at.x,z-machine.at.z)<r
export const freeZone=(x,z)=>Math.hypot(x-gate.x,z-gate.z)<free
export const needs=(x,z)=>inside(x,z)&&!freeZone(x,z)
export const patience=20 // seconds inside without a ticket before somebody notices
export const announce=['„Tähelepanu! Pargis liigub üks piletita eksemplar.“','„Kontrolör Priidik, palun %s juurde. Võta sall kaasa.“','„Loomad on oma pileti ausalt välja teeninud. Sina seal, tule kassasse.“']
// ---- Somebody in with the animals: how long until the keeper comes and takes them out, and what the board says meanwhile.
export const rescue=22
export const human={name:'Inimene',latin:'Homo sapiens',sign:'Uus asukas. Palun mitte toita ega pildistada, ta on niigi elevil.'}
export {insideOf}
// ---- The bucket. Every city day somebody else has it. Three signs of who, each a little plainer; the last names what it eats.
export const thieves=['pesukaru','manul','tur','kaamel','jaakaru','irbis','ninasarvik','leopard']
export const thief=T=>thieves[(dayOf(T)*3+1)%thieves.length]
export const clues={
  pesukaru:['„Ämbri kõrval olid pisikesed käejäljed. Viis sõrme.“','„Varas kandis maski.“'],
  manul:['„Põrandal oli karvu nagu terve kasukas.“','„Ta oli väike, ümar ja väga pahane.“'],
  tur:['„Varas lahkus üle katuse. Ilma redelita.“','„Aknalauale jäid sõrad ja sarve kriim.“'],
  kaamel:['„Köögi seinal on sülg. Kahe meetri kõrgusel.“','„Varju järgi oli tal kaks mäge seljas.“'],
  jaakaru:['„Ukse taga oli märg jälg, supitaldriku suurune.“','„Valge karv. Või läbipaistev, oleneb kellelt küsida.“'],
  irbis:['„Lumes oli jälg ja jälje kõrval pika saba triip.“','„Ta läks ära vaikselt. Möirata ta ei osanudki.“'],
  ninasarvik:['„Uks on alles, aga uksest on läbi mindud.“','„Seinas on kaks auku. Üks suurem, teine väiksem.“'],
  leopard:['„Ämber läks üles puu otsa. Seda tegi täpiline.“','„Neid on maailmas veidi üle saja ja üks on meil.“']}
export const menus=[...new Set(thieves.map(id=>kinds[id].menu))]
export const reward={bucket:12,signs:20}
export const steps=['none','asked','found','back']
// Where the bucket lies: inside by the visitors' fence, so that it is seen from the sign.
export const bucketAt=id=>enclosure(id).at(.9,-1.1)
export const atSign=(q,x,z,r=5)=>Math.hypot(x-q.sign.x,z-q.sign.z)<r
// ---- The visitors: four families and a school class, each at another enclosure every city hour, never two at one. side: metres along the fence.
export const parties=['pere1','pere2','pere3','kool','pere4']
export function partyAt(j,T,season){
  if(!isOpen(T,season))return null
  const h=Math.floor(T/60),i=(h*3+j*2)%enclosures.length;return {q:enclosures[i],h}
}
// Where the n-th of a party stands: beyond the board, along the fence.
export const standsAt=(q,n,row=0)=>q.at(3.5+n*.75,1.15+row)
