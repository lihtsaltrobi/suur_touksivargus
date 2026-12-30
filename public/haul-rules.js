// B2113: the long-haul lorry driver of the forwarding firm „Otse ja Edasi“: the loads, how a trailer rolls, folds up, is coupled and set
// against a dock, what its weight and its bends do to it, and what a haul pays. Pure, for the page (haul.js), the server
// (server/haul.mjs) and the tests. The lorry is the game's Rig (motion.js) and the trailer has its measures (trucks-rules.js tow.Rig).
// A trailer is {x, z, a}: the pin its lorry holds it by, and its heading.
import {tow} from './trucks-rules.js'
import {vehicles,lockAngle,loaded} from './motion.js'

export const firm={name:'Otse ja Edasi',who:'Malle Telg',sort:'veofirma'}
export const T=tow.Rig,TAIL=T.to
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),g=9.81

// ---- The loads. kg: with the trailer 7 t more; tip: the sideways pull (g) at which it begins to go over; soft: what a knock (bump),
// a bend (lean) and hard braking (brake) do to it; slosh: how much of a tank runs to the side; pay and time: times the plain haul.
export const loads={
  luugid:{name:'Kaevukaaned',of:'kaevukaasi',kg:26000,tip:.44,bump:.35,lean:.2,brake:.3,pay:1.12,time:1.25,body:'tent',note:'Raske. Pidurda vara.'},
  klaas:{name:'Aknaklaas',of:'aknaklaasi',kg:14000,tip:.42,bump:2.6,lean:1.5,brake:1.8,pay:1.4,time:1.35,body:'klaas',note:'Õrn. Iga koputus loeb.'},
  piim:{name:'Piim',of:'piima',kg:22000,tip:.36,bump:.6,lean:.5,brake:.4,slosh:.55,pay:1.25,time:1.15,body:'paak',note:'Loksub. Kurvis tuleb laine järele.'},
  palgid:{name:'Palgid',of:'palke',kg:25000,tip:.38,bump:.4,lean:.7,brake:.6,pay:1.15,time:1.25,body:'palk',note:'Kõrge koorem. Kurvi aeglaselt.'},
  lehmad:{name:'Lehmad',of:'lehmi',kg:12000,tip:.43,bump:1.8,lean:2.2,brake:1.6,pay:1.32,time:1.2,body:'loom',note:'Nad kaebavad kõva häälega.'},
  maasikad:{name:'Maasikad',of:'maasikaid',kg:6000,tip:.48,bump:1.2,lean:.8,brake:.8,pay:1.45,time:.8,body:'kylm',note:'Kiire. Hilinenud mari on moos.'}
}
export const EMPTY=7000 // the trailer itself
export const massOf=load=>EMPTY+(loads[load]?.kg||0)
export const brakeWay=(kg,v)=>v*v/(2*loaded(kg).brake)

// ---- The trailer rolls after the pin without slipping sideways, forwards and backwards alike.
export const FOLD=1.22 // the cab touches the trailer's corner here
export const pinOf=p=>[p.x+Math.sin(p.a)*T.hitch,p.z+Math.cos(p.a)*T.hitch]
export const straight=(p,a=p.a)=>{const [x,z]=pinOf(p);return {x,z,a}}
export const bendOf=(s,p)=>wrap(s.a-p.a)
// The trailer after its lorry has moved to p; past the fold it says so (jam) and stays at the last bend it could have.
export function roll(s,p){
  const [u,v]=pinOf(p)
  if(!s||Math.hypot(u-s.x,v-s.z)>8)return {x:u,z:v,a:p.a,jam:false}
  const a=Math.atan2(s.x+Math.sin(s.a)*T.reach-u,s.z+Math.cos(s.a)*T.reach-v),b=wrap(a-p.a),jam=Math.abs(b)>FOLD
  return {x:u,z:v,a:jam?p.a+Math.sign(b)*FOLD:a,jam}
}
export const along=(s,d,side=0)=>[s.x+Math.sin(s.a)*d+Math.cos(s.a)*side,s.z+Math.cos(s.a)*d-Math.sin(s.a)*side]
export const tailOf=s=>along(s,TAIL)
// Circles that cover the trailer on the ground, for what stands in its way: two rows, so its corners are sharp.
export const R=.36
export const feet=(()=>{const l=[];for(let d=T.from+R;;d=Math.min(T.to-R,d+.95)){for(const side of [-1,1])l.push([d,side*(T.wide/2-R)]);if(d>=T.to-R)break}l.push([T.to-R,0]);return l})()

// ---- Reversing. With the driver's aids on, the wheel says how far the trailer shall be bent, and the lorry steers so that it gets there:
// let go and it straightens. Held on it folds up all the same. Without aids the wheel is the wheel.
// want: the bend asked for so far; gives [want, wheel −1…1].
export const REVERSE=2.2
export function helm(want,wheel,bend,v,dt,level='normal'){
  if(level==='off')return [bend,wheel]
  const most=level==='strong'?.8:1.35,rate=level==='strong'?.4:.5
  const goal=wheel*most
  want+=clamp(goal-want,-(wheel?rate:.45)*dt,(wheel?rate:.45)*dt)
  const u=Math.max(.35,Math.abs(v)),turn=-u*Math.sin(-bend)/T.reach-(want-bend)*u // how the trailer turns by itself, and what is missing
  const lock=Math.atan(vehicles.Rig.wheelbase*turn/-u)
  return [want,clamp(lock/lockAngle(vehicles.Rig),-1,1)]
}

// ---- Coupling. Where the trailer's pin is, seen from the lorry's fifth wheel: back: metres still to go backwards, side: metres off to the
// right, turn: how askew.
export function mouth(p,s){
  const [u,v]=pinOf(p),dx=s.x-u,dz=s.z-v,c=Math.cos(p.a),n=Math.sin(p.a)
  return {back:dx*n+dz*c,side:dx*c-dz*n,turn:wrap(s.a-p.a)}
}
export const click={side:.38,turn:.3,back:.16,hard:1.1}
// free: not under it yet; under: sliding in; click; past: the plate goes by beside the pin; hit: the lorry's back against the trailer's nose.
export function coupling(p,s,v=0){
  const m=mouth(p,s),near=m.back<-T.from+1.35&&m.back>-9&&Math.abs(m.side)<2.7
  if(!near||m.back>6)return {...m,how:'free'}
  if(Math.abs(m.turn)>.62||Math.abs(m.side)>.95)return {...m,how:Math.abs(m.side)>2.45&&Math.abs(m.turn)<.2?'free':'hit'}
  if(m.back<=click.back)return {...m,how:Math.abs(m.side)<=click.side&&Math.abs(m.turn)<=click.turn?'click':m.back<-.35?'hit':'past',hard:Math.abs(v)>click.hard}
  return {...m,how:'under'}
}

// ---- A yard: a place of haul-places.js. u metres to the right of one who comes in from the street, v metres in from it.
export const yard={half:19,deep:62,dock:50,floor:1.12,bays:[-12,-4,4,12],bumper:.12}
export const inward=q=>[-q.out[0],-q.out[1]]
export const headIn=q=>Math.atan2(q.out[0],q.out[1]),headOut=q=>Math.atan2(-q.out[0],-q.out[1])
export function toWorld(q,u,v){const [nx,nz]=inward(q);return {x:q.x-nz*u+nx*v,z:q.z+nx*u+nz*v}}
export function toYard(q,x,z){const [nx,nz]=inward(q),dx=x-q.x,dz=z-q.z;return {u:-dx*nz+dz*nx,v:dx*nx+dz*nz}}
export const inYard=(q,x,z,m=0)=>{const {u,v}=toYard(q,x,z);return Math.abs(u)<=yard.half+m&&v>=-m&&v<=yard.deep+m}
// The trailer that stands at a bay, its back `gap` metres from the wall, and the lorry `ahead` metres before it.
export function atBay(q,bay,gap=.15){const o=toWorld(q,yard.bays[bay],yard.dock-yard.bumper-gap-TAIL);return {x:o.x,z:o.z,a:headOut(q)}}
export function before(s,ahead=5){return {x:s.x-Math.sin(s.a)*(T.hitch+ahead),z:s.z-Math.cos(s.a)*(T.hitch+ahead),a:s.a}}
// How the trailer stands to a bay: gap and side in metres, turn in radians.
export function docking(q,bay,s){
  const [x,z]=tailOf(s),{u,v}=toYard(q,x,z)
  return {gap:yard.dock-yard.bumper-v,side:u-yard.bays[bay],turn:wrap(s.a-headOut(q))}
}
export const good={gap:.6,side:.75,turn:.12},clean={gap:.3,side:.3,turn:.045,v:.55}
export const docked=d=>d.gap<=good.gap&&d.gap>-1&&Math.abs(d.side)<=good.side&&Math.abs(d.turn)<=good.turn
export const isClean=(d,v)=>docked(d)&&d.gap<=clean.gap&&Math.abs(d.side)<=clean.side&&Math.abs(d.turn)<=clean.turn&&v<=clean.v
const cm=m=>Math.round(Math.abs(m)*100)
export const farWords=m=>m>=1.5?(Math.round(m*10)/10).toFixed(1).replace('.',',')+' m':cm(m)+' cm'
// One short hint at a time while backing. right: the side as the driver sees it who looks back in the mirrors is told by its side of
// the lorry: the trailer has to go towards the driver's left or right.
export function dockHint(d){
  if(Math.abs(d.turn)>.5&&d.gap<26)return 'Sõida ette ja võta haagis sirgeks'
  if(d.gap>16)return 'Tagurda laadimissilla ette'
  if(Math.abs(d.side)>.3)return farWords(d.side)+' juhi poolt '+(d.side<0?'vasakule':'paremale') // the bay is to the driver's left when the tail stands to the yard's left: facing out the two sides change
  if(d.gap>good.gap)return 'Otse tagasi · '+farWords(d.gap)
  if(Math.abs(d.turn)>good.turn)return 'Viltu. Võta ette ja proovi uuesti'
  return 'Kohal'
}
export function hookHint(m){
  if(m.back>14||m.back<-2)return 'Sõida haagise ette, tagaosaga selle poole'
  if(m.how==='hit'||m.how==='past')return 'Läks mööda. Sõida ette ja proovi uuesti'
  if(Math.abs(m.turn)>.3)return 'Pööra end haagisega ühele joonele'
  if(Math.abs(m.side)>.3)return 'Haagis on '+farWords(m.side)+' '+(m.side>0?'paremal':'vasakul')
  return 'Tagurda otse · '+farWords(Math.max(0,m.back))
}

// ---- What the bends do. o: {pull: smoothed sideways pull (g, + to the left), wave, waveV: the tank's, lift: 0…1 of the way over}
export const upright=()=>({pull:0,wave:0,waveV:0,lift:0,fell:0,ache:0})
export function sway(o,load,v,yaw,dt){
  const q=loads[load],tip=q?.tip||.6;let left=dt
  while(left>1e-6){
    const h=Math.min(left,1/60);left-=h
    o.pull+=(clamp(v*yaw/g,-1.2,1.2)-o.pull)*(1-Math.exp(-6*h))
    let pull=o.pull
    if(q?.slosh){o.waveV+=h*(-7.3*(o.wave-o.pull)-.9*o.waveV);o.wave+=h*o.waveV;pull+=(o.wave-o.pull)*q.slosh+o.wave*.08}
    const over=Math.abs(pull)-tip
    if(over>0&&(!o.lift||Math.sign(pull)===o.side)){o.side=Math.sign(pull);o.lift+=h*over*3.4}
    else o.lift=Math.max(0,o.lift-h*(.5+Math.max(0,-over)))
    o.ache+=h*Math.max(0,Math.abs(pull)-.2)*(q?.lean||0)*11
    if(o.lift>=1){o.lift=1;o.fell=o.side;break}
  }
  return o
}
export const leanOf=o=>-(clamp(o.pull,-.6,.6)*.09+(o.side||0)*o.lift*.42) // radians the body leans out of the bend
export const bumpHarm=(load,v)=>Math.max(0,v-.5)**1.25*(loads[load]?.bump||0)*2.1
export const brakeHarm=(load,ax,dt)=>Math.max(0,-ax/g-.28)*(loads[load]?.brake||0)*14*dt
export const FELL=52 // what going over takes of the load
export const SPOILT=20 // below this nobody wants it
export const stateWord=n=>n>=97?'terve':n>=80?'peaaegu terve':n>=50?'räsitud':n>=SPOILT?'suur osa katki':'rikutud'

// ---- Time and pay. A haul's clock runs only while its driver is in the game: a break or a closed page costs nothing.
export const pay={hand:20,rolled:3.4,road:.13,clean:6}
// Minutes a haul may take: the work by hand and the driven part; who drives the whole way gets the time for it.
export const minutesFor=(load,ferry,rolled=4500)=>Math.round((9+(ferry?5:0))*(loads[load]?.time||1)+Math.max(0,rolled-4500)/1000*.97)
export const base=(load,metres)=>Math.round((pay.hand+pay.road*metres/1000+pay.rolled*4.2)*loads[load].pay)
export function payFor({load,metres,rolled,state,used,limit,clean:neat,over}){
  if(state<SPOILT)return 0
  const late=used<=limit?1:Math.max(.6,1-(used-limit)/limit*.8),way=Math.min(rolled,metres*1.25)/1000
  const sum=(pay.hand+pay.road*metres/1000+pay.rolled*way)*loads[load].pay*(.35+.65*state/100)*late+(neat&&!over?pay.clean:0)
  return Math.round(sum)
}
export const levelWord=n=>n===0?'Esimene ots':n<5?'Algaja':n<15?'Vedaja':'Vana kala'

// ---- The offers at a place: always of four different kinds. n: hauls done, day: changes them. roads(a, b) → {m, ferry}.
const mix=(...l)=>{let h=2166136261;for(const c of l.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;return (h^h>>>15)>>>0}
export function offers(from,ids,roads,n=0,day=0){
  const far=ids.filter(q=>q!==from).map(id=>({id,...roads(from,id)})).sort((a,b)=>a.m-b.m),dry=far.some(q=>!q.ferry)?far.filter(q=>!q.ferry):far
  const pick=(list,key)=>list[mix(from,n,day,key)%list.length]
  if(!n)return [{load:'luugid',to:dry[0].id,first:true}]
  const near=dry.slice(0,3),long=far.slice(Math.floor(far.length/2)),mid=far.slice(2,-1),out=[]
  const add=(load,list,key)=>{const l=list.filter(q=>!out.some(o=>o.to===q.id));const q=pick(l.length?l:far,key);out.push({load,to:q.id})}
  add(pick(['luugid','palgid'],'a'),near,'b');add(pick(['klaas','lehmad'],'c'),long,'d');add('maasikad',mid,'e');add(pick(['piim','lehmad','klaas'].filter(k=>k!==out[1].load),'f'),far,'g')
  return out
}

// ---- The skip (K). On the open road the rest of the way is passed over to a spot some two kilometres before the next stop, once the
// lorry has rolled a while by itself.
export const skip={after:900,least:4200}
export const maySkip=({rolledSince,left})=>rolledSince>=skip.after&&left>=skip.least

// ---- What another page may be told of a trailer in a snapshot: [bend, lean, lying].
export const validRig=r=>Array.isArray(r)&&r.length===3&&r.every(Number.isFinite)&&Math.abs(r[0])<=FOLD+.05&&Math.abs(r[1])<=.8&&[-1,0,1].includes(r[2])?[Math.round(r[0]*200)/200,Math.round(r[1]*100)/100,r[2]]:undefined
export const steps=['hook','hoses','legs','lamps','road','over','dock']
export const lampCount=4
