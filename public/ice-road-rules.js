// B2379: the winter road over the ice from Rohuküla to Heltermaa: where it runs, when it is open, and what strains the ice under those on
// it. The ice itself is ice-rules.js. The figures are the real ones of an Estonian ice road (Liiklusseadus and the regulation of ice roads,
// docs/ice-road.md), odd as they are: 10 to 25 or 40 to 70 km/h and never between, 250 m apart, no seat belts, only by daylight. Pure.
import {lines} from './ferry-rules.js'
import {smooth,measured} from './ways.js'
import {seasonal} from './weather-rules.js'
import {steer,hold,blend} from './weather-station-rules.js'
import {cityMinutes} from './clock.js'
import {headingOf} from './facing.js'
import {bears,burden,over,within} from './ice-rules.js'

export const ends=[{id:'rohukyla',name:'Rohuküla',to:'Rohukülla'},{id:'heltermaa',name:'Heltermaa',to:'Heltermaale'}]
export const law={slow:[10,25],fast:[40,70],apart:250,gap:120,sight:300} // km/h, metres, seconds between two cars, metres of sight
// The middle of the road, [x, z]: from the shore south of Rohuküla's harbour, along the ferries' channel and up the shore at Heltermaa.
const route=[[-74758,59722],[-74806,59790],[-75040,59930],[-75700,59870],[-76700,59540],[-78200,59408],[-79300,59373],[-80300,59455],[-82200,60000],[-84070,60725],[-86000,61275],[-88000,61825],[-90000,62370],[-92000,62900],[-94000,63395],[-95650,63765],[-96180,63900],[-96420,63905],[-96497,63903]]
const fine=smooth(route),points=fine.filter((_,i)=>i%10===0||i===fine.length-1) // every 20 m
export const way=measured(points)
export const length=way.length
export const LANE={apart:25,half:4.2} // the middles of the two ways are so far from each other, and each is ploughed so wide (at least 4 m)
// From the shore the two ways run together for so many metres: only on the open ice are they 25 m apart.
const spread=260
export const off=s=>LANE.apart/2*ease(Math.min(s-25,length-s-25)/spread)+3.4*(1-ease(Math.min(s-25,length-s-25)/spread))
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// Points of the way in lists of numbers, for what is asked many times a second.
const N=points.length,X=new Float64Array(N),Z=new Float64Array(N),S=new Float64Array(N)
points.forEach(([x,z],i)=>{X[i]=x;Z[i]=z;S[i]=way.at[i]})
// Measures into F (s, d, far) and makes no object and no number of its own, for lies() asks it for every foot and wheel.
const F=new Float64Array(3)
function measure(x,z){
  // The way runs west all along, so its points are in the order of x.
  let lo=0,hi=N-1;while(hi-lo>1){const m=lo+hi>>1;if(X[m]>x)lo=m;else hi=m}
  let best=Infinity
  for(let i=Math.max(1,lo-30),e=Math.min(N-1,hi+30);i<=e;i++){
    const ax=X[i-1],az=Z[i-1],dx=X[i]-ax,dz=Z[i]-az,l2=dx*dx+dz*dz;let f=((x-ax)*dx+(z-az)*dz)/l2;f=f<0?0:f>1?1:f
    const u=x-ax-dx*f,v=z-az-dz*f,q=u*u+v*v
    if(q<best){best=q;const l=Math.sqrt(l2);F[0]=S[i-1]+l*f;F[1]=(dx*(z-az)-dz*(x-ax))/l}
  }
  F[2]=Math.sqrt(best)
}
// {s: metres from Rohuküla, d: metres to the right of who drives to Hiiumaa (north), far: |d|}: the same object again.
const found={s:.5,d:.5,far:.5}
export function locate(x,z,into=found){measure(x,z);into.s=F[0];into.d=F[1];into.far=F[2];return into}
// The place s metres from Rohuküla and d to the right of it, with the heading of who drives to Hiiumaa there.
export function spot(s,d=0){
  const t=Math.max(0,Math.min(length,s));let lo=0,hi=N-1;while(hi-lo>1){const m=lo+hi>>1;if(S[m]<=t)lo=m;else hi=m}
  const l=S[hi]-S[lo]||1,f=(t-S[lo])/l,i0=Math.max(0,lo-1),i1=Math.min(N-1,hi+1),gx=X[i1]-X[i0],gz=Z[i1]-Z[i0],g=Math.hypot(gx,gz)
  return {x:X[lo]+(X[hi]-X[lo])*f-gz/g*d,z:Z[lo]+(Z[hi]-Z[lo])*f+gx/g*d,a:headingOf(gx,gz)}
}
// Metres from the middle of the nearer of the two ways. dir: 1 towards Hiiumaa, -1 back: its own way is on its right.
export const aside=q=>Math.abs(Math.abs(q.d)-off(q.s))
export const onLane=(x,z)=>{measure(x,z);return F[2]<30&&Math.abs(Math.abs(F[1])-off(F[0]))<LANE.half+.5}
export const wrongWay=(q,dir)=>q.d*dir< -1.5&&q.s>300&&q.s<length-300

// ---- Where the ice lies. The ferries keep their channel open: two of them pass 80 m apart in it; the road is laid 200 m from it or more.
export const channel=64
const berthFree=330,reach=620
const ferries=lines.filter(q=>q.id==='RH'||q.id==='RS').map(q=>({id:q.id,half:q.id==='RH'?channel:42,p:q.route}))
// From a line's points those a few hundred metres apart are enough; each with its box, so that most are not measured.
for(const f of ferries){const p=f.p;f.legs=[];let a=p[0];for(let i=1;i<p.length;i++){const b=p[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])<40&&i<p.length-1)continue;f.legs.push([a[0],a[1],b[0],b[1]]);a=b}}
function near(x,z,ax,az,bx,bz,r){
  if(x<Math.min(ax,bx)-r||x>Math.max(ax,bx)+r||z<Math.min(az,bz)-r||z>Math.max(az,bz)+r)return false
  const dx=bx-ax,dz=bz-az,f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),u=x-ax-dx*f,v=z-az-dz*f
  return u*u+v*v<r*r
}
// The edge of the ice along a channel is not ruled: floes stick out and bays are left.
const ragged=(x,z)=>9*Math.sin(x*.031+Math.sin(z*.017)*2)+5*Math.sin(z*.083+x*.047)
export function inChannel(x,z){
  const r=ragged(x,z)
  for(let k=0;k<ferries.length;k++){const f=ferries[k],L=f.legs;for(let i=0;i<L.length;i++){const q=L[i];if(near(x,z,q[0],q[1],q[2],q[3],f.half+r))return true}}
  return false
}
// The harbours are kept open, and no ice of the road lies beyond its reach.
const rh=lines.find(q=>q.id==='RH').route,rs=lines.find(q=>q.id==='RS').route
const harbours=[[rh[0],berthFree],[rs[0],165],[rh.at(-1),300]]
export function iceAt(x,z){
  for(let i=0;i<harbours.length;i++){const h=harbours[i],dx=x-h[0][0],dz=z-h[0][1];if(dx*dx+dz*dz<h[1]*h[1])return false}
  measure(x,z);if(F[2]>reach+ragged(z*.6,x*.6)*3)return false
  return !inChannel(x,z)
}
export const box=[Math.min(...X)-reach-60,Math.min(...Z)-reach-60,Math.max(...X)+reach+60,Math.max(...Z)+reach+60]
export const sheet={id:'vainameri',shape:iceAt,box,level:-14.35} // level: the height of its top

// ---- The seams: cracks of the sea across both ways that open anew each winter, with planks laid over them. Real roads have them too;
// the sign before one says how fast. s: metres from Rohuküla.
export const seams=[2900,6100,9400,12800,16200,19300].map((s,i)=>({i,s}))
export const seamSpeed=20
// How hard a car of t tonnes at v km/h hits the edge of one.
export const jolt=(v,t)=>v<=seamSpeed+7?0:Math.min(.6,(v-seamSpeed)/40*.34*Math.min(1.3,burden(t)))

// ---- When it is open. The ice needs `freeze` of winter to carry at all, and lies `thaw` longer than that: nobody on it is dropped in the
// sea, for the shore is never more than ten minutes of driving away.
export const freeze=10*60e3,thaw=12*60e3,warn=12*60e3
export const day=[7*60,19*60] // city minutes of the daylight the road is open in
// cm of ice when it has been winter for ms: 24 at once, as the smallest car needs, 30 after four hours and 50 in the middle of the week.
export const thickness=ms=>ms<freeze?0:Math.min(56,24+3*Math.sqrt((ms-freeze)/36e5))
export const storm=.7 // so much snow in the air (forecast().rain) and one does not see 300 m
export function snowAt(now,weather){
  const f=seasonal(Math.max(0,now-epoch)/1000,'winter')
  return (weather&&weather.until>now-blend*1000?steer(f,weather.kind,Math.max(0,Math.min(1,(now-weather.until+hold)/1000/blend,(weather.until-now)/1000/blend+1)),'winter',now/1000):f).rain
}
const epoch=Date.UTC(2026,0,1)
// Why it is shut: '' when open. ice: {since: when the winter began (0: none), until: when it is known to end}.
export function shut(now,ice,weather){
  if(!ice.since||now>=ice.until+thaw)return 'suvi'
  if(now-ice.since<freeze)return 'jaa'
  if(ice.until-now<warn)return 'sula'
  const m=cityMinutes(now);if(m<day[0]||m>=day[1])return 'pime'
  return snowAt(now,weather)>=storm?'tuisk':''
}
// What the boards, the phone and the guards say: {open, why, next: when that changes, or 0 when nobody knows}.
export function opening(now,ice,weather){
  const why=shut(now,ice,weather);if(why==='suvi')return {open:false,why,next:0}
  if(why==='sula')return {open:false,why,next:ice.until+thaw}
  const step=10e3,end=Math.min(now+36e5*2,ice.until)
  for(let t=(Math.floor(now/step)+1)*step;t<end;t+=step){const then=shut(t,ice,weather);if(!why!==!then)return {open:!why,why,next:t,then}}
  return {open:!why,why,next:ice.until-warn,then:'sula'}
}
export const reasons={suvi:'Jääd ei ole',jaa:'Jää alles külmub',sula:'Jää sulab',pime:'Suletud pimedal ajal',tuisk:'Suletud: tuisk, nähtavus alla 300 m'}

// ---- What those on it do to the ice. Tonnes of what one drives, its load not counted.
export const tonnes=(type,specs)=>type?(specs[type]?.mass||light[type]||120)/1000+.08:.08
const light={Quad:350,Moto:220,Sidecar:290,Horse:520,Cargo:30,Bike:14}
// q: {t: tonnes, v: km/h, still: seconds it has stood, s, d, dir, gap: metres to the next car of its way, on: near a shore}; limit: tonnes.
// into: {rate, cap, why}: how fast the strain grows, how far that alone may bring it, and the word for it.
export function causes(q,limit,into){
  into.rate=0;into.cap=1;into.why=''
  const k=burden(q.t),firm=Math.min(q.s,length-q.s)<110&&q.far<60
  const heavy=over(q.t,limit);let top=0
  const add=(rate,why,cap=1)=>{into.rate+=rate;if(rate>top){top=rate;into.why=why;into.cap=cap}else if(cap>into.cap)into.cap=cap}
  if(heavy)add(heavy,'raske')
  if(!k||firm)return into
  const side=Math.abs(Math.abs(q.d)-off(q.s))
  if(q.v>law.slow[1]+2&&q.v<law.fast[0]-2)add(.075*k,'laine')
  if(q.v<3&&q.still>6)add(.028*k*Math.min(2,.6+q.still/40),'seisab')
  if(side>LANE.half+7)add((.03+Math.min(.09,side*.0005))*k,'korval')
  if(q.gap<law.apart-15)add((.02+.05*(1-q.gap/law.apart))*k,'vahe',q.gap<45?1:.72)
  return into
}
// The line of the task of who drives there (docs/ui/hud.md: a verb first, at most 72 signs). me: what the server says of them, road: of the road.
const num=v=>String(Math.round(v*10)/10).replace('.',',')
export const speedWords='10–25 või 40–70 km/h'
export function lineOf({me,road,to,left,t,melts=0}){
  if(me.stage>=3)return 'Sõida minema: jää murdub su all!'
  if(me.strain>=.12)switch(me.why){
    case 'raske':return 'Keera tagasi: jää kannab '+num(road.limit)+' t, su masin kaalub '+num(t)+' t'
    case 'laine':return 'Kiirenda üle 40 või võta hoog alla 25 km/h: jää lainetab'
    case 'seisab':return 'Sõida edasi: seisva auto all jää vajub'
    case 'korval':return 'Sõida tagasi okste vahele: mujal on jää õhem'
    case 'vahe':return 'Hoia vahet 250 m: eesoleva autoni on '+Math.round(me.gap/10)*10+' m'
    case 'pragu':return 'Sõida üle laudade vaikselt, kuni 20 km/h'
    case 'auk':return 'Hoia pragudest eemale: jää on siin katki'
  }
  if(melts>0)return 'Sõida kaldale: jää sulab ja kannab veel '+Math.ceil(melts/60e3)+' min'
  return 'Sõida üle jää '+to+' · '+num(left/1000)+' km · '+speedWords
}
// ---- The marks: spruce and juniper tops on both edges of both ways; the law's red and yellow post on
// the left every 100 m (60 m in a bend), and a kilometre sign. k: the number of the mark along the way (it stands at k*25 m).
export const MARK=25
const bend_=s=>{const a=spot(s-60).a,b=spot(s+60).a;return Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))>.05}
const bent=new Uint8Array(Math.floor(length/MARK)+1).map((_,k)=>k*MARK>100&&bend_(k*MARK)?1:0)
export const nearSeam=s=>seams.some(q=>Math.abs(q.s-s)<160)
export const branchAt=k=>{const s=k*MARK;return s>30&&s<length-30}
export const postAt=k=>{const s=k*MARK;return s>60&&s<length-60&&(k%4===0||bent[k]===1&&k%2===0)}
export const kmAt=s=>Math.round(s/1000)
// Those who fish through the ice by the way, each a little off it on its south side.
export const anglers=[{s:420,d:-58,look:'nou'},{s:452,d:-71,look:'kirp'},{s:11300,d:-74,look:'kirp'},{s:length-520,d:-64,look:'nou'}]
// The way from the nearest street to the ice at each end, [x, z], the bar over it and the guard's hut beside it.
export const access=[[[-74744,59639],[-74746,59665],[-74752,59695],[-74758,59722]],[[-96712,63899],[-96660,63903],[-96580,63902],[-96497,63903]]]
const bar=(p,back)=>{const [a,b]=[p.at(-2),p.at(-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {x:b[0]-f[0]*back,z:b[1]-f[1]*back,f,r:[-f[1],f[0]],a:headingOf(f[0],f[1])}} // f: towards the ice
export const gates=[bar(access[0],9),bar(access[1],22)].map((g,end)=>({...g,end,half:3.6}))
// Past the bar, metres towards the ice, and to the right of who goes there.
export const atGate=(g,x,z)=>({u:(x-g.x)*g.f[0]+(z-g.z)*g.f[1],v:(x-g.x)*g.r[0]+(z-g.z)*g.r[1]})
export const gatePoint=(g,u,v)=>({x:g.x+g.f[0]*u+g.r[0]*v,z:g.z+g.f[1]*u+g.r[1]*v})
// Nothing of the city stands on them, and no tree.
export function roadGround(x,z){
  for(let e=0;e<2;e++){
    const g=gates[e];if(Math.abs(x-g.x)>260||Math.abs(z-g.z)>200)continue
    const q=atGate(g,x,z);if(Math.abs(q.u)<30&&Math.abs(q.v)<12)return true
    for(let i=1;i<access[e].length;i++){const a=access[e][i-1],b=access[e][i];if(near(x,z,a[0],a[1],b[0],b[1],7.5))return true}
  }
  return false
}
export {bears,within}
