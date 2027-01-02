// B2421: what one does aboard the island ferries, without drawing: where one may sit, lean and look, who of the passengers is
// where, how crumbs, coins, gulls and the balls of the ball pit fly. Everything is in the ship's own frame: u towards the
// island, v starboard, y above the car deck; for the figures x = v and z = -u, so that the yaw 0 looks towards the island.
import {layout} from './ferry-rules.js'
import {lights} from './island-place.js'
import {project} from './projection.js'

export const frameOf=(s,sea)=>({x:s.x,y:sea+s.deck,z:s.z,a:s.a})
export const facing=(du,dv)=>Math.atan2(-dv,du)
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(a,b,k)=>a+(b-a)*k,ease=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
// A number 0..1 that follows from a text or two numbers, the same on every page.
export function luck(...of){let h=2166136261;for(const c of of.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return (h>>>0)/4294967296}

// ---- In the snapshot: {id, x, y, z, a, w, e, t}. id: the ferry; w: what one is busy with; e, t: the last thing done and when.
export const ways=['seat','lean','bino','balls'],deeds=['feed','coin','splash','horn']
const round=v=>Math.round(v*1000)/1000
export function validSea(o){
  if(!o||typeof o!=='object'||typeof o.id!=='string'||!/^(VK|RH|RS|MK)\d$/.test(o.id)||![o.x,o.y,o.z,o.a].every(Number.isFinite))return undefined
  if(Math.abs(o.x)>12||Math.abs(o.z)>62||o.y<-2||o.y>22)return undefined
  const out={id:o.id,x:round(o.x),y:round(o.y),z:round(o.z),a:round(wrap(o.a))}
  if(ways.includes(o.w))out.w=o.w
  if(deeds.includes(o.e)&&Number.isFinite(o.t)){out.e=o.e;out.t=Math.round(o.t)}
  return out
}

// ---- Seats. y: the top of the cushion; out: where one stands up.
const plans=Object.create(null)
export function seats(size){
  if(plans[size])return plans[size]
  const o=layout(size),list=[]
  for(const q of o.walls){
    if(q.kind==='seat'){const s=Math.sign(q.v);list.push({kind:'tool',u:q.u,v:q.v,y:q.y+.58,a:facing(q.dir,0),sea:s,out:{u:q.u,v:s*4.23,y:q.y},table:true})}
    if(q.kind==='sofa')for(const k of [-1.5,0,1.5]){const s=Math.sign(q.v);list.push({kind:'diivan',u:q.u+k,v:q.v+q.dir*.08,y:q.y+.555,a:facing(0,q.dir),sea:s,out:{u:q.u+k,v:s*5.75,y:q.y},table:!k})}
    if(q.kind==='bench')for(const k of [-.75,.75]){const s=Math.sign(q.v);list.push({kind:'pink',u:q.u+k,v:q.v+q.dir*.04,y:q.y+.555,a:facing(0,q.dir),sea:s,out:{u:q.u+k,v:q.v+q.dir*.85,y:q.y}})}
  }
  list.forEach((q,i)=>{q.i=i})
  return plans[size]=list
}
// The free seat nearest to l {u,v,y}; taken: [{u,v}] of whoever sits or is going to.
export function seatNear(size,l,taken=[],most=1.35){
  let best=null,d=most
  for(const q of seats(size)){
    if(Math.abs(q.out.y-l.y)>.8)continue
    const e=Math.min(Math.hypot(q.u-l.u,q.v-l.v),Math.hypot(q.out.u-l.u,q.out.v-l.v)+.25)
    if(e<d&&!taken.some(o=>Math.hypot(o.u-q.u,o.v-q.v)<.6)){best=q;d=e}
  }
  return best
}

// ---- The rail. One leans on it anywhere along it where there is room for the feet.
export const off=.46
export function clear(size,u,v,y,r=.28){
  const o=layout(size)
  for(const q of o.walls){
    if(q.angle||q.kind==='rail'&&q.w===.12&&Math.abs(q.v)<.01)continue
    if(q.y+q.h<y+.3||q.y>y+1.8)continue
    if(Math.abs(u-q.u)<q.l/2+r&&Math.abs(v-q.v)<q.w/2+r)return false
  }
  for(const q of o.stairs){const top=q.y+q.h;if(top>y-.3&&q.y<y+1&&Math.abs(u-q.u)<q.l/2+r&&Math.abs(v-q.v)<q.w/2+r)return false}
  return true
}
export function rails(size){
  const o=layout(size),b=o.beam/2,out=[]
  const S=o.decks.sun,E=size==='big'?o.casing.u:o.roof.u
  for(const s of [-1,1]){
    out.push({u0:-E+.5,u1:E-.5,v:s*(b-off),y:S,a:facing(0,s)})
    out.push({v0:-b+.6,v1:b-.6,u:s*(E-off),y:S,a:facing(s,0)})
    if(size==='big')out.push({v0:-b+.6,v1:b-.6,u:s*(o.roof.u-off),y:o.decks.lounge,a:facing(s,0)})
  }
  return out
}
export function railNear(size,l,taken=[]){
  let best=null,d=.95
  for(const r of rails(size)){
    if(Math.abs(r.y-l.y)>.6)continue
    const u=r.u??Math.max(r.u0,Math.min(r.u1,l.u)),v=r.v??Math.max(r.v0,Math.min(r.v1,l.v)),e=Math.hypot(u-l.u,v-l.v)
    if(e<d&&!taken.some(o=>Math.hypot(o.u-u,o.v-v)<.62)&&clear(size,u,v,r.y)){best={u,v,y:r.y,a:r.a};d=e}
  }
  return best
}

// ---- The binoculars on their posts, the ball pit, the people who work here.
export const glasses=size=>layout(size).places.filter(q=>q.kind==='binoculars').map(q=>({u:q.u+Math.sign(q.u)*.42,v:q.v,y:q.y,a:q.facing}))
export const pit=size=>{const q=layout(size).walls.find(q=>q.kind==='ballpit');return q?{u:q.u,v:q.v,y:q.y,l:q.l-.44,w:q.w-.44,rim:q.h,fill:.5}:null}
export const inPit=(size,l,m=0)=>{const q=pit(size);return !!q&&Math.abs(l.u-q.u)<q.l/2+m&&Math.abs(l.v-q.v)<q.w/2+m&&Math.abs(l.y-q.y)<1.4}
// The captain sits at the wheel of the end the ferry goes to, and looks there.
export const ahead=s=>s.doing==='merel'?s.dir:s.at===1?-1:1
export function captainAt(s){
  const o=layout(s.size),d=ahead(s),u=d*(o.bridge.u-2.35)
  return {u,v:0,y:o.bridge.base,a:facing(d,0),d}
}
export const byCaptain=(s,l)=>{const c=captainAt(s);return Math.abs(l.y-c.y)<.7&&Math.hypot(l.u-c.u,l.v-c.v)<(s.size==='big'?2.3:1.9)}
export const tills=size=>layout(size).walls.filter(q=>q.kind==='cafe'||q.kind==='shop').map(q=>({id:q.kind,u:q.u,v:q.v,y:q.y,l:q.l,
  seller:{u:q.u-.4,v:.56,a:facing(0,1)},counter:{v:1.17,y:1.05,from:-(q.l/2-.75),to:q.l/2-.75}}))
// One stands before the counter of it.
export const atTill=(q,l)=>Math.abs(l.y-q.y)<.6&&Math.abs(l.u-q.u)<q.l/2+.1&&l.v>1.5&&l.v<3

// ---- Bread for the gulls and a coin for luck. Out from the rail, `dir` outwards in u, v; seconds since the throw.
export const swing=.34,reachOut=4.2
export function thrown(e,age){
  const t=age-swing;if(t<0)return null
  if(e==='feed')return t>1.05?null:{out:.35+t*3.5,up:1.5+2.7*t-3.2*t*t}
  return {out:.35+t*4.4,up:1.45+3.1*t-4.9*t*t,spin:t*16}
}
export const meets=.95 // when a gull has the bread, seconds after it left the hand
// Where gull i of n flies about the ship, in its frame; they hang on the wind by the stern, and come along the sides.
export const gulls=5
export function gullAt(size,i,t,dir){
  const o=layout(size),q=luck('kajakas',i),s=i%2?1:-1,w=.16+.09*q,ph=q*40
  const top=o.decks.sun+2.7+1.9*q
  const u=-dir*(o.length*.2+i*o.length*.045)+Math.sin(t*w+ph)*o.length*.15,v=s*(o.beam/2+2.6+1.9*Math.sin(t*w*1.7+ph*2))
  const u2=-dir*(o.length*.2+i*o.length*.045)+Math.sin((t+.25)*w+ph)*o.length*.15,v2=s*(o.beam/2+2.6+1.9*Math.sin((t+.25)*w*1.7+ph*2))
  // It holds itself over the ship: the nose points the way the ship goes, a little to where it drifts.
  return {u,v,y:top+.7*Math.sin(t*.53+ph),a:facing(dir*9+(u2-u)*4,(v2-v)*4),bank:-(v2-v)*.5,flap:Math.sin(t*.7+ph*3)>.25}
}
// The one that takes the bread thrown at `at` {u,v,y} towards `a`, and how it flies for it: k 0 its own way, 1 at the bread.
export const taker=(list,at)=>list.reduce((b,q,i)=>{const d=Math.hypot(q.u-at.u,q.v-at.v,q.y-at.y);return d<b.d?{i,d}:b},{i:0,d:Infinity}).i
export const dive=age=>{const t=age-swing;return t<-.3||t>meets+2.2?0:t<meets?ease((t+.3)/(meets+.3)):1-ease((t-meets)/2.2)}

// ---- The balls. A small world of its own on every page: each lies where it belongs until somebody pushes it.
export const ball=.145,colours=[0xe8692c,0x2f9a94,0xc23f63,0xf0bd33,0x4a86c9]
export function fill(q){
  const out=[],nu=Math.floor(q.l/(ball*2)),nv=Math.floor(q.w/(ball*1.9)),du=(q.l-ball*2-.06)/(nu-1),dv=(q.w-ball*2)/(nv-1)
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const r=luck('pall',i,j),u=-q.l/2+ball+.03+i*du+(j%2?.03:-.03),v=-q.w/2+ball+j*dv,y=q.fill-ball*.6+.075*Math.sin(i*1.9+j*2.7)+.05*r
    out.push({u,v,y,hu:u,hv:v,hy:y,su:0,sv:0,sy:0,out:0,c:Math.floor(r*colours.length)})
  }
  return out
}
// bodies: [{u,v,r,pace}] in the pit's own middle; dt at most a twentieth of a second. True while anything still moves.
export function roll(list,q,bodies,dt){
  let busy=false
  for(const b of list){
    if(b.out){
      b.out+=dt;busy=true
      b.sy-=9.8*dt;b.u+=b.su*dt;b.v+=b.sv*dt;b.y+=b.sy*dt
      const inside=Math.abs(b.u)<q.l/2&&Math.abs(b.v)<q.w/2,ground=inside?b.hy:ball
      if(b.y<ground){b.y=ground;b.sy=Math.abs(b.sy)*.55;b.su*=.72;b.sv*=.72;if(b.sy<.4)b.sy=0}
      // The rim keeps a low one in; the wall of the ferry and the counter's end keep the others near.
      if(!inside&&b.v<-4.1){b.v=-4.1;b.sv=Math.abs(b.sv)*.5}
      // After a while it hops home by itself, as if somebody tidied up.
      if(inside&&b.out>1.2&&!b.sy||b.out>24){b.out=0;if(!inside)b.sy=3.4}
      continue
    }
    let fu=(b.hu-b.u)*26,fv=(b.hv-b.v)*26,fy=(b.hy-b.y)*40
    for(const o of bodies){
      const du=b.u-o.u,dv=b.v-o.v,d=Math.hypot(du,dv)||.01,k=o.r-d
      if(k>0){const g=k/o.r;fu+=du/d*g*85;fv+=dv/d*g*85;fy+=g*(18+22*Math.min(2,o.pace||0))*(.6+.8*luck(b.hu,b.hv))}
    }
    const drag=Math.exp(-7*dt);b.su=(b.su+fu*dt)*drag;b.sv=(b.sv+fv*dt)*drag;b.sy=(b.sy+fy*dt)*drag
    b.u+=b.su*dt;b.v+=b.sv*dt;b.y+=b.sy*dt
    b.u=Math.max(-q.l/2+ball,Math.min(q.l/2-ball,b.u));b.v=Math.max(-q.w/2+ball,Math.min(q.w/2-ball,b.v))
    if(Math.abs(b.su)+Math.abs(b.sv)+Math.abs(b.sy)>.02||Math.abs(fu)+Math.abs(fv)+Math.abs(fy)>.4)busy=true
  }
  return busy
}
// Somebody lands among them at u, v: those near jump, some of them out over the rim.
export function splash(list,u,v,seed=0){
  let n=0
  for(const b of list){
    const du=b.u-u,dv=b.v-v,d=Math.hypot(du,dv)
    if(b.out||d>1.15)continue
    const r=luck('hüpe',seed,b.hu,b.hv)
    if(r<.5&&n<16){n++;const g=(1.5+2.2*r*2)/(d+.3)*.55;b.out=.001;b.su=du/(d||1)*g+(r-.25)*1.2;b.sv=dv/(d||1)*g+(.25-r)*1.1;b.sy=3+r*3.2}
    else{b.sy+=2.2*(1.15-d);b.su+=du*2;b.sv+=dv*2}
  }
  return n
}
// The joke of the pit: now and then a snorkel goes round in it, and dives when somebody comes near. Nobody has seen who it is.
export function snorkel(t,bodies=[]){
  const turn=46,k=(t%turn+turn)%turn;if(k>19)return null
  const u=Math.sin(t*.37)*1.25,v=Math.cos(t*.29+1)*.95,near=bodies.some(o=>Math.hypot(o.u-u,o.v-v)<1.05)
  const up=near?0:ease(k/1.6)*ease((19-k)/1.6)
  return {u,v,up,a:facing(Math.cos(t*.37)*1.25*.37,-Math.sin(t*.29+1)*.95*.29)}
}
// What one's foot finds at the bottom, the first time in a trip.
export const finds=['ühe lapse soki. Number 24.','prillid. Need on kellelgi ninal olnud.','2019. aasta praamipileti. Tagasisõiduks.','pooliku kohukese. Pehme veel.','telefoni, mis heliseb: „Ema“.','teise täiskasvanu. Mõlemad vaatate mujale.']
export const findOf=(trip,name)=>finds[Math.floor(luck(trip,name)*finds.length)]

// ---- What one sees through the glasses. far: metres from which it can be told.
const place=(id,name,lon,lat,far,line)=>{const [x,z]=project([lon,lat]);return {id,name,x,z,far,line}}
const words={viirelaid:'punane tipp keset Suurt väina',ristna:'punane torn',kopu:'vanemaid maailmas'}
export const sights=[
  place('viirelaid','Viirelaid',23.452,58.536,9000,'tuletorn ja kadakad Suures väinas'),
  place('kesselaid','Kesselaid',23.383,58.631,9000,'väike saar, millel on oma pank'),
  place('hobulaid','Hobulaid',23.4,58.955,9000,'väike saar Rohuküla ja Vormsi vahel'),
  place('vohilaid','Vohilaid',22.98,58.915,8000,'madal laid Hiiumaa idarannikul'),
  place('vormsi','Vormsi',23.25,58.975,12000,'rootslaste vana saar'),
  place('muhu','Muhu',23.28,58.57,12000,'Koguva kiviaedade saar'),
  place('hiiumaa','Hiiumaa',22.82,58.87,12000,'Tahkuna, Kõpu ja Ristna taga on juba avameri'),
  place('kihnu','Kihnu',23.99,58.135,12000,'triibuliste kördiseelikute saar'),
  place('manilaid','Manilaid',24.115,58.208,9000,'kõre ja mõne taluga Manija'),
  place('sorgu','Sorgu',24.187,58.178,9000,'väike saar punase tuletorniga'),
  ...lights.map(q=>({id:'tuli-'+q.id,name:q.name,x:q.x,z:q.z,far:9000,tower:true,line:words[q.id]||'kui pime on, siis vilgub'})),
  {id:'kajakas',name:'Hõbekajakas',line:'vaatab su võileiba'},
  {id:'hallhuljes',name:'Hallhüljes',line:'vaatab vastu'}
]
export const sightIds=sights.map(q=>q.id)
export function reviveSights(o){const out={};for(const id of sightIds)if(o&&typeof o==='object'&&Number.isFinite(o[id])&&o[id]>0)out[id]=Math.floor(o[id]);return out}
// Is the sea seen past the ship itself, from l {u,v,y} along the yaw a in the ship's frame? Boats, rafts and the casing stand in the way.
export function past(size,l,a,eye=1.55){
  const du=Math.cos(a),dv=-Math.sin(a),h=l.y+eye
  return !layout(size).walls.some(q=>{
    if(q.kind==='binoculars'||q.y>h||q.y+q.h<h)return false // not the stand one looks through
    const c=Math.cos(q.angle||0),s=Math.sin(q.angle||0),u=l.u-q.u,v=l.v-q.v,o=[u*c+v*s,v*c-u*s],d=[du*c+dv*s,dv*c-du*s],half=[q.l/2,q.w/2];let t0=.05,t1=80
    for(let i=0;i<2;i++){if(Math.abs(d[i])<1e-6){if(Math.abs(o[i])>half[i])return false;continue}const a=(-half[i]-o[i])/d[i],b=(half[i]-o[i])/d[i];t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b))}
    return t0<t1
  })
}
// The one in the middle of the glasses; from {x,z}, yaw a; things: [{id,x,z,wide}] that move (the gulls, the seals).
export const hold=1.3
export function seen(from,a,things=[]){
  let best=null,least=Infinity
  const fx=-Math.sin(a),fz=-Math.cos(a)
  const look=(q,wide,far)=>{
    const dx=q.x-from.x,dz=q.z-from.z,d=Math.hypot(dx,dz);if(d>far||d<12)return
    const off=Math.abs(Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz))
    if(off<Math.max(wide,40/d)&&off-(q.near?.2:0)<least){least=off-(q.near?.2:0);best=sights.find(s=>s.id===q.id)}
  }
  for(const q of sights)if(q.far)look(q,.05,q.far)
  for(const q of things)look({...q,near:true},.05,260)
  return best
}
// Seals lie in the water by the way and look at the ferry: one place each some minutes' sailing, a head or two that dives in turn.
export function seals(s,t){
  if(s.doing!=='merel'||s.speed<3)return []
  const out=[]
  for(let i=0;i<2;i++){
    const slot=Math.floor(t/26+i*.5),k=t/26+i*.5-slot,side=luck('hüljes',s.id,slot,i)>.5?1:-1,far=46+34*luck('kaugus',s.id,slot,i)
    if(luck('kas',s.id,slot,i)<.25)continue
    const up=ease(k/.06)*ease((.62-k)/.06);if(up<=0)continue
    // It lies still in the sea, so beside the ship it falls behind, at the pace of a ferry that is seen close to.
    out.push({u:ahead(s)*(70-k*26*Math.min(9,s.speed)),v:side*(s.beam/2+far),up,a:facing(0,-side)+(luck(slot,i)-.5)})
  }
  return out
}

// ---- The horn: once in a trip, at sea, by whoever the captain lets. The server asks this (server/msg/ferry-life.mjs).
export const mayBlow=(s,l)=>s?.doing==='merel'&&byCaptain(s,l)
// What the captain says; o: {to, minutes, rain, snow, dark, wind, name, island, free}.
export function captainLines(o){
  const out=[]
  out.push(o.doing==='merel'?'Tulge aga sisse, uks on lahti. '+o.to+' on '+(o.minutes>1?o.minutes+' minuti':'minuti')+' kaugusel.':'Seisame veel kai ääres. '+o.to+' poole lähme õige pea.')
  out.push(o.snow?'Lumi sõidab vastu ja radar näitab ainult lund. Sõidame vaikselt.':o.rain>.45?'Kajutiaknast on näha ainult vett. Õues ka.':o.rain>.1?'Tibutab. Kapteni jaoks on see kuiv ilm.':o.dark?'Öösel on meri must ja tuled räägivad. Punane jääb vasakule.':o.wind?'Lainet on natuke. Kohvitassi ma täis ei vala.':'Täna on meri sile nagu praetud muna.')
  out.push({VK:'Kui väin korralikult külmub, sõidetakse jääd mööda ja mina puhkan.',RH:'Hiiumaale viib kõige pikem jäätee Euroopas. Kui jääd on. Muidu viin mina.',RS:'Räägitakse, et Vormsil on rohkem põtru kui inimesi. Inimesed vähemalt ostavad pileti.',MK:'Kihnus sõidavad naised mootorratastega. Ärge kaile ette jääge.'}[o.line])
  out.push(o.free?'Näete seda nuppu? See on pasun. Üks kord võite. Ainult üks.':'Pasun on täna juba lastud. Lehmad kaldal alles rahunevad.')
  return out
}

// ---- What they sell. Prices as in the other cafés of the game.
export const cafe={id:'praam',name:'Laevakohvik',kind:'Kohvik pardal',line:'Supp on kuum ja merehaigus tasuta.',menu:[
  {id:'kohv',name:'Laevakohv',price:2,boost:25,look:'cup'},
  {id:'kohuke',name:'Vanillikohuke',price:1,heal:5,look:'kohuke'},
  {id:'hernesupp',name:'Hernesupp leivaga',price:5,heal:24,look:'bowl'},
  {id:'wrap',name:'Praelooma wrap',price:6,heal:27,look:'wrap'},
  {id:'pirukas',name:'Lihapirukas',price:2,heal:12,look:'pasty'},
  {id:'limonaad',name:'Kadakalimonaad',price:2,boost:20,look:'soda'}]}
export const shop={id:'praamipood',name:'Praamipood',kind:'Pood pardal',line:'Kui midagi maha jäi, siis meil on see kallim.',menu:[
  {id:'krõps',name:'Küüslaugukrõpsud',price:2,heal:8,look:'chips'},
  {id:'saareleib',name:'Kadakasuitsujuustu leib',price:3,heal:15,look:'sandwich'},
  {id:'mahl',name:'Astelpajumahl',price:2,boost:20,look:'soda'},
  {id:'praamike',name:'Puust praam riiulile',price:14,curio:'praamike'},
  {id:'majakas',name:'Kõpu tuletorn pudelis',price:19,curio:'majakas'}]}

// ---- The passengers at sea. Each has a stair, two places it goes to one after the other, and goes down before the ferry is in.
// A place is a seat nobody of them shares, or a stand at the rail. The way goes round everything that stands on the decks.
const walks=Object.create(null),pace=1.25
const long=w=>{let m=0;const at=[0];for(let i=1;i<w.length;i++)at.push(m+=Math.hypot(w[i][0]-w[i-1][0],w[i][1]-w[i-1][1],(w[i][2]-w[i-1][2])*.6));return {w,at,m}}
// The ways of one quadrant: f the end (-1, 1), s the side.
function ways4(size,f,s){
  const o=layout(size),S=o.decks.sun,L=o.decks.lounge
  if(size==='small')return {up:[[f*11.8,s*5.56,0],[f*11,s*5.56,0],[f*4,s*5.56,S],[f*3.72,s*5.2,S],[f*3.72,s*4.1,S],[f*4.5,s*3.72,S]],
    spots:f===s?[{w:[[f*7.25,s*3.5,S],[f*7.25,s*2.85,S]],seat:[f*7.25,s*2]},{w:[[f*11.9,s*3.6,S],[f*13.5,s*2.9,S]],lean:[f*(14-off),s*2.9]}]:
      [{w:[[f*11.9,s*3.7,S],[f*13.5,s*4.4,S]],lean:[f*(14-off),s*4.4]}]}
  const top=[[f*28.8,s*8.9,0],[f*28,s*8.9,0],[f*20.5,s*8.9,L],[f*19.4,s*8.9,L]],hall=f>0?[[20.5,s*7,L],[20.5,s*3.2,L]]:[[-19.3,s*6,L],[-19.3,s*3.2,L]]
  const spots=[]
  for(const q of seats(size))if(q.kind==='tool'&&Math.sign(q.sea)===s&&f>0)spots.push({w:[...hall,[q.u,s*3.2,L],[q.u,s*4.23,L]],seat:[q.u,q.v]})
  for(const q of seats(size))if(q.kind==='diivan'&&!q.table&&Math.sign(q.sea)===s&&f<0)spots.push({w:[...hall,[q.u,s*3.2,L],[q.u,s*5.75,L]],seat:[q.u,q.v]})
  const sun=[[f*19.4,s*8.9,L],[f*18,s*8.9,L],[f*12.8,s*8.9,S],[f*12,s*8.9,S]]
  for(const q of seats(size))if(q.kind==='pink'&&Math.sign(q.sea)===s&&Math.sign(q.u)===f)spots.push({w:[...sun,[f*11.9,s*6.2,S],[q.u,s*6.2,S],[q.u,s*4.9,S]],seat:[q.u,q.v]})
  spots.push({w:[...sun,[f*11.4,s*9.2,S]],lean:[f*11.4,s*(o.beam/2-off)]},{w:[...sun,[f*11.9,s*6.2,S],[f*29,s*6.2,S]],lean:[f*(30-off),s*6.2]})
  return {up:top,spots}
}
const quarters=size=>walks[size]??=[[1,1],[-1,-1],[1,-1],[-1,1]].map(([f,s])=>ways4(size,f,s))
// Everybody of trip `key` on a ferry of this size, made once for a trip.
const trips=new Map()
export function passengers(size,key,sail){
  const id=size+key;let list=trips.get(id);if(list)return list
  const q=quarters(size),many=size==='big'?12:4,used=new Set();list=[]
  const o=layout(size)
  for(let i=0;i<many;i++){
    const k=i%4,free=q[k].spots.map((s,n)=>({s,n})).filter(({n})=>!used.has(k+':'+n)).sort((a,b)=>luck(key,i,a.n)-luck(key,i,b.n)+(i%3?(a.s.w.length>5)-(b.s.w.length>5):0)),picks=free.slice(0,size==='big'?2:1)
    if(!picks.length)continue
    picks.forEach(({n})=>used.add(k+':'+n))
    const up=long(q[k].up),legs=picks.map(({s})=>long([q[k].up.at(-1),...s.w])),comes=2+i*3.1+4*luck(key,'tuleb',i),leaves=sail-46-i*2.3
    const places=picks.map(({s})=>{
      const [u,v]=s.seat||s.lean,y=s.w.at(-1)[2],seat=s.seat&&seats(size).find(q=>Math.hypot(q.u-u,q.v-v)<.1)
      return {u,v,y:seat?seat.y:y,a:seat?seat.a:Math.abs(u)>Math.abs(v)*2&&Math.abs(Math.abs(u)-(size==='big'?30:14)+off)<.01?facing(Math.sign(u),0):facing(0,Math.sign(v)),seat:!!seat,eats:!!seat?.table&&luck(key,'sööb',i)>.3}
    })
    list.push({i,seed:(Math.floor(luck(key,'kes')*48)+i*7)%48+48*Math.floor(luck(key,'kes',i)*1e4),up,legs,places,comes,leaves,turn:picks.length>1?mix(.38,.58,luck(key,'vahetab',i)):1})
  }
  trips.set(id,list);if(trips.size>12)trips.delete(trips.keys().next().value)
  return list
}
// Where one is, `t` seconds into the crossing, or null below deck. k: what it does there: 'walk', 'seat', 'lean'.
const on=(l,m,back,out)=>{
  const d=back?l.m-m:m,{w,at}=l;let i=1;while(i<w.length-1&&at[i]<d)i++
  const k=Math.max(0,Math.min(1,(d-at[i-1])/(at[i]-at[i-1]||1))),[u0,v0,y0]=w[i-1],[u1,v1,y1]=w[i],e=back?-1:1
  out.u=mix(u0,u1,k);out.v=mix(v0,v1,k);out.y=mix(y0,y1,k);out.a=facing((u1-u0)*e,(v1-v0)*e);out.k='walk';return out
}
export function passengerAt(q,t,out={}){
  let c=t-q.comes;const last=q.legs.length-1,down=q.leaves-(q.up.m+q.legs[last].m)/pace
  if(c<0||t>q.leaves)return null
  out.n=0
  if(c*pace<q.up.m)return on(q.up,c*pace,false,out)
  const change=last?q.comes+(down-q.comes)*q.turn:Infinity
  const leg=(n,from,to)=>{ // to place n at `from`, back at the head of the stairs at `to`
    const l=q.legs[n],a=(t-from)*pace,b=(to-t)*pace,at=q.places[n];out.n=n
    if(a<l.m)return on(l,a,false,out)
    if(b<l.m)return on(l,b<0?l.m:l.m-b,true,out)
    out.k=at.seat?'seat':'lean';out.u=at.u;out.v=at.v;out.y=at.y;out.a=at.a;out.eats=at.eats;out.since=(a-l.m)/pace;out.until=(b-l.m)/pace
    return out
  }
  const first=q.comes+q.up.m/pace
  if(t<change)return leg(0,first,last?change:down+q.legs[0].m/pace)
  if(last&&t<down+q.legs[last].m/pace)return leg(last,change,down+q.legs[last].m/pace)
  return on(q.up,(t-down-q.legs[last].m/pace)*pace,true,out)
}
// The places kept for them all through the trip, so that nobody is ever sat upon.
export const kept=(size,key,sail)=>passengers(size,key,sail).flatMap(q=>q.places)
