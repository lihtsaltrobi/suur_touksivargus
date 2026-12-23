// B883: Kevadtuli, an invented spring festival with a bonfire on the meadow of Stroomi rand, once an hour on the clock
// everybody shares. The crowd gathers and wood is carried to one shared stack (a bundle from the pile at the edge, or
// pallets from a hardware shop), someone lights it, people dance in a ring round it, and it burns down to embers. Pure:
// the clock, the places, where each guest stands, the amounts and the pay, for the page and the server
// (server/kevadtuli.mjs), which checks every bundle, purchase and dance step against its own copy of the player.
import {headingOf} from './facing.js'

export const name='Kevadtuli',place='Stroomi rand'
// The middle of the open meadow between the beach path and the trees, over 20 m from every path, lamp and tree.
export const site={x:-2814,z:-470}
// Seconds. The fire is lit just after the half hour's song festival (laulupidu) has ended and is out before the
// club's concert at :45; the 45-minute city day makes it burn at dusk (21:04), at dawn (05:04) and by day (13:04).
export const every=3600,offset=1590
export const lens={gather:300,light:30,burn:300,embers:150}
export const from={gather:0,light:300,burn:330,embers:630},total=780
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=f=>{f=clamp(f);return f*f*(3-2*f)}
// Where the festival is at server milliseconds ms: id (its start in seconds, the same for everybody), t seconds into it
// (up to an hour: 'rest' until the next one), the phase, and seconds left of the phase.
export function at(ms,out={}){
  const s=ms/1000,id=Math.floor((s-offset)/every)*every+offset,t=s-id
  out.id=id;out.t=t
  out.phase=t<from.light?'gather':t<from.burn?'light':t<from.embers?'burn':t<total?'embers':'rest'
  out.left=(t<total?from[out.phase]+lens[out.phase]:every)-t
  return out
}
export const nextStart=ms=>{const q=at(ms);return (q.phase==='rest'?q.id+every:q.id)*1000}
export const upcoming=ms=>(at(ms).id+every)*1000 // the one after the running one
const hhmm=new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export const wall=ms=>hhmm.format(ms)

// ---- Places, by the bearing from the fire (radians, 0 east, growing towards the south) and metres.
export const spot=(deg,r)=>({x:site.x+Math.cos(deg*Math.PI/180)*r,z:site.z+Math.sin(deg*Math.PI/180)*r})
const towards=q=>headingOf(site.x-q.x,site.z-q.z)
export const pile={...spot(180,20),a:Math.PI/2},board={...spot(135,19),a:-Math.PI/4}
export const stall={...spot(315,14),a:Math.atan2(-1,1)},stage={...spot(225,10)}
export const benches=[0,45,90,270].map(deg=>{const q=spot(deg,9.2);return {...q,a:towards(q)}})
export const near={pile:2.6,stack:4.4,board:2.4,stall:2.6,light:6.5,ring:9,slack:2.5} // slack: the server's allowance for lag
export const ringR=4.9,outerR=6.6
export const seats=24 // players in the ring at most

// ---- Wood. A bundle is one point, a load of pallets four; the festival's own people bring some while they gather.
export const kinds={
  small:{points:1,most:5,name:'sületäis puid'},
  big:{points:4,most:3,price:3,name:'alused ja kuivad lauad'},
}
export const crowdWood=t=>Math.round(8*clamp((t-60)/200)),full=32
// How high the stack is and how big the fire gets: .4 (the crowd's own wood) to 1.
export const sizeOf=(wood,t=Infinity)=>.2+.8*clamp((crowdWood(t)+wood)/full)
// How strong the fire burns at t: 0 before it is lit, a small flame once someone has put a torch to it, all of it a few
// seconds into the burning, and down to nothing in the embers.
export function strength(t,lit){
  if(t<from.light||t>=total)return 0
  if(t<from.burn)return lit?.16:0
  if(t<from.embers)return .16+.84*ease((t-from.burn)/14)
  return Math.max(0,1-ease((t-from.embers)/45))
}
// What of the wood still stands: it sinks as it burns.
export const standing=t=>t<from.burn?1:t<from.embers?1-.62*clamp((t-from.burn)/lens.burn):.38*(1-ease((t-from.embers)/60))
export const heat=t=>t<from.embers||t>=total?0:1-ease((t-from.embers-90)/55) // the embers' own glow

// ---- What a player may do; an error text or ''. q is a player's copy {room,x,z,ride,seat,dead}; the server gives slack.
const on=(q,to,r)=>q.room==='city'&&Math.hypot(q.x-to.x,q.z-to.z)<=r
const afoot=q=>!q.ride&&!q.seat&&!(q.dead>0)
const open=c=>c.phase==='gather'||c.phase==='light'||c.phase==='burn'
export function mayTake(q,c,mine,slack=0){
  if(!open(c))return 'Puid tuuakse siis, kui kevadtule rahvas koguneb'
  if(!afoot(q)||!on(q,pile,near.pile+slack))return 'Puuriit on kaugel'
  if(mine?.load)return 'Käed on juba puid täis'
  if((mine?.small||0)>=kinds.small.most)return 'Sinu selg on oma töö teinud · jäta teistele ka'
  return ''
}
export function mayBuy(c,mine){
  if(mine?.load)return 'Käed on juba puid täis'
  if((mine?.big||0)>=kinds.big.most&&c.phase!=='rest')return 'Kolm koormat ühe lõkke kohta · rohkem ei müü'
  return ''
}
export function mayBring(q,c,mine,slack=0){
  if(!mine?.load)return 'Sul pole puid'
  if(!open(c))return 'Lõke ei põle praegu · hoia puud alles'
  if(!afoot(q)||!on(q,site,near.stack+slack))return 'Lõke on kaugel'
  if((mine[mine.load]||0)>=kinds[mine.load].most)return 'Sinu selg on oma töö teinud · jäta teistele ka'
  return ''
}
export function mayLight(q,c,mine,by,slack=0){
  if(c.phase!=='light')return 'Süütamise aeg pole käes'
  if(by)return 'Lõke juba võttis tule'
  if(!mine?.small&&!mine?.big)return 'Süütab see, kes puid tõi'
  if(!afoot(q)||!on(q,site,near.light+slack))return 'Lõke on kaugel'
  return ''
}
export function mayDance(q,c,n,slack=0){
  if(c.phase!=='burn')return 'Ringtants algab, kui lõke põleb'
  if(!afoot(q)||!on(q,site,near.ring+slack))return 'Ring on kaugel'
  if(n>=seats)return 'Ring on täis'
  return ''
}
// ---- Pay, once for each fire: for the wood by its points and for having danced long enough; the first few a day.
export const pay={wood:5,points:10,dance:8,danced:40,aDay:3},most=pay.wood+pay.points+pay.dance
export const pointsOf=q=>(q?.small||0)*kinds.small.points+(q?.big||0)*kinds.big.points
export function payOf(q){
  const n=pointsOf(q)
  return (n?pay.wood+Math.min(pay.points,n):0)+((q?.dance||0)>=pay.danced?pay.dance:0)
}
export const dayOf=ms=>Math.floor((ms+2*3600e3)/864e5)

// ---- The guests. Eight dance, each coming and going along their own bearing, so nobody walks through the benches, the
// stall or another guest; one keeps the fire, one plays and one sells sausages.
export const walkIn=44,pace=1.35
export const guests=[
  ...Array.from({length:8},(_,k)=>({role:'tantsija',deg:22.5+45*k,r:7.2,seed:311+k*13,come:6+(k*37)%150,go:18+(k*29)%60})),
  {role:'tulehoidja',deg:146,r:3.9,seed:404,come:2,go:62},
  {role:'mängija',deg:225,r:10,seed:0,come:10,go:6},
  {role:'müüja',deg:315,r:15.1,seed:421,come:0,go:30},
]
// The ring sways to and fro, back where it began when the burning ends. Radians at t.
export const swing=t=>t<=from.burn||t>=from.embers?0:1.2*Math.sin(2*Math.PI*(t-from.burn)/50)
// Slot n of the players' places: every second one of the inner ring lies between two guests, the rest go outside.
export function slot(n,t,out={}){
  const inner=n<8,a=(inner?45*n:22.5*(n-8)+11.25)*Math.PI/180+swing(t),r=inner?ringR:outerR
  out.x=site.x+Math.cos(a)*r;out.z=site.z+Math.sin(a)*r;out.a=headingOf(-Math.cos(a),-Math.sin(a))
  return out
}
// Guest g at t: x, z, a (rotation.y), walking (forward), dancing 0..1, shown. out is reused, nothing is allocated.
export function guestAt(g,t,out={}){
  const long=(walkIn-g.r)/pace,back=from.embers+g.go
  let r=g.r,turn=0,out1=0
  out.shown=t>=g.come&&t<back+long;out.walking=false;out.dance=0
  if(t<g.come+long){r=walkIn-pace*Math.max(0,t-g.come);out.walking=out.shown}
  else if(t>=back){r=g.r+pace*(t-back);out1=1;out.walking=out.shown}
  else if(g.role==='tantsija'){
    // Into the ring in the last seconds before the burning, out of it when it ends.
    const k=ease((t-from.burn+4)/4)*(1-ease((t-from.embers)/5))
    r=g.r+(ringR-g.r)*k;turn=swing(t);out.dance=k
  }
  const a=g.deg*Math.PI/180+turn,c=Math.cos(a),s=Math.sin(a)
  out.x=site.x+c*r;out.z=site.z+s*r
  // Facing the fire; the last steps of the way out looking ahead.
  out.a=out1?headingOf(c,s):headingOf(-c,-s)
  return out
}
// The benches, the stall and the pile are put up one after another as the people come, and packed up at the end: 0..1.
export const up=(k,t)=>t>=total?0:ease((t-8-k*5)/1.2)*(1-ease((t-from.embers-60-k*8)/1.2))

// ---- The sausage on its stick: raw at first, golden for a while, then charcoal. Seconds over the fire.
export const sausage={price:2,golden:[6,11],black:15}
export const doneness=s=>s<sausage.golden[0]?'toores':s<sausage.golden[1]?'kuldne':s<sausage.black?'krobe':'must'
export const roasts={
  toores:{name:'Pooltoores vorst',heal:4,say:'Seest külm, väljast ka. Kannatust!'},
  kuldne:{name:'Kuldpruun vorst',heal:24,say:'Täiuslik! Naabrid juba vaatavad.'},
  krobe:{name:'Krõbe vorst',heal:14,say:'Natuke krõbe, aga oma tehtud.'},
  must:{name:'Söestunud vorst',heal:2,say:'See on nüüd grillsüsi. Isu ikka on?'},
}

// ---- Words.
export const calls=[150,20] // seconds before the gathering when players within reach hear about it
export const reach={call:1500,seen:210,gone:250,music:150}
export const callText=s=>'🔥 '+name+' algab '+(s>=60?'paari minuti':s+' s')+' pärast · '+place+' · too puid, kaardil 🔥 (M)'
export const says={
  gather:'🔥 Kevadtule rahvas koguneb Stroomi rannas · võta riidast sületäis puid',
  light:'🔥 Lõke süüdatakse poole minuti pärast!',
  burn:'🔥 Kevadtuli põleb! Tule ringi tantsima',
  embers:'Lõke vajub söele. Aitäh, kevad on nüüd ametlikult kutsutud!',
}
export const lines={
  tantsija:['Kevad ise ei tule, teda peab kutsuma.','Üle lõkke ma ei hüppa. Eelmisel aastal hüppasin.','Kas sa puid ka tõid?'],
  tulehoidja:['Mina hoian tuld. Tuli hoiab mind soojas.','Ämber vett on ka kohal, igaks juhuks.'],
  mängija:[],
  müüja:['Vorst on toores, tuli on seal. Edasi on sinu teha.'],
}
export const people={tantsija:'Rannaline',tulehoidja:'Tule-Tiiu',mängija:'Lõõtsa-Lembit',müüja:'Vorsti-Volli'}
export const countdown=left=>left<=0?'':left<=3?['Üks!','Kaks!','Kolm!'][Math.ceil(left)-1]:String(Math.ceil(left))
export const litBy=by=>by?by+' süütas kevadtule':'Tule-Tiiu süütas kevadtule'
// The board by the path: what is on, or when the next one starts.
export function notice(ms,c=at(ms)){
  if(c.phase==='gather')return 'PUID SIIA! SÜÜTAME '+wall((c.id+from.burn)*1000)
  if(c.phase==='light')return 'KOHE SÜÜTAME!'
  if(c.phase==='burn')return 'LÕKE PÕLEB · TULE RINGI'
  return 'JÄRGMINE LÕKE '+wall(upcoming(ms))
}
