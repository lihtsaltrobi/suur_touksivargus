// B1394: the ships in Tallinn's harbours. Four ferries sail by a timetable: out of the Old City Harbour, a round
// on the bay and back, stern first, to their own quay. Everything follows from the server clock alone, so every
// player sees the same ship in the same place. Pure rules; ships.js draws them and makes them solid.
import {jetties as mapped,moorings} from './harbour-data.js'
import {smooth,measured,along,runs,reached} from './ways.js'
// B2074: and one beside the luxury home Paadimaja, on the shore, where anybody's boat may lie.
import {piers as kardlaPiers,berths as kardlaBerths} from './kardla-place.js' // B2378
export const jetties={...mapped,kardla:kardlaPiers,paadimaja:[[4824.9,-2936.2,4844.7,-2920.3,2]]}

// Metres: length, beam and how high the superstructure stands. All names and liveries are made up.
export const kinds={
  ferry:{length:184,beam:27,high:30},express:{length:168,beam:25,high:27},
  freight:{length:150,beam:23,high:24},cruise:{length:172,beam:24,high:32},
  icebreaker:{length:92,beam:20,high:25},steamer:{length:74,beam:19,high:17}
}
// Where a quay runs, [from the shore end, to the sea end], and on which side of it the ship lies (1 right, -1 left).
const quays={
  1:[2259,-779,2431,-960,-1],3:[2100,-592,2234,-797,-1],5:[2005,-641,2101,-842,1],7:[1920,-655,2078,-851,-1],
  15:[1881,-1041,2048,-1175,1],17:[2126,-1234,2302,-1201,1],D:[129,-1860,228,-1860,1]
}
const fender=3.2
function berth(quay,kind,shift=0){
  const [x,z,u,v,side]=quays[quay],l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l,off=kinds[kind].beam/2+fender+(quay===7?12:0)
  const d=l/2+shift
  return {x:x+dx*d-dz*off*side,z:z+dz*d+dx*off*side,a:Math.atan2(-dx,-dz)}
}
// The sea way every ferry shares once it is out of the harbour: T is where it turns round before backing in.
const turn=[2960,-1330]
const round=[turn,[3170,-1500],[3230,-1800],[3000,-2350],[2650,-2950],[2550,-3500],[2850,-3900],[3350,-3800],
  [3780,-3200],[3950,-2500],[3830,-1850],[3500,-1500],[3180,-1380],turn]
// offset in seconds: searched for, so that no two ships meet in the fairway or where they turn round.
export const ferries=[
  {name:'TÕUKSITÄHT',home:'TALLINN',kind:'ferry',quay:5,look:0,shift:-6,offset:0},
  {name:'MEGATÕUKS',home:'TALLINN',kind:'ferry',quay:7,look:1,shift:10,offset:160},
  {name:'PUNANE EKSPRESS',home:'TALLINN',kind:'express',quay:3,look:2,shift:-26,offset:2520},
  {name:'LAHEPIIGA',home:'TALLINN',kind:'express',quay:1,look:3,shift:28,offset:2200}
]
// The way out of the harbour for each quay, between its berth and the turning place.
const out={5:[[2190,-994],[2300,-1090],[2470,-1160],[2700,-1247]],7:[[2196,-1006],[2400,-1118],[2680,-1240]],3:[[2316,-936],[2460,-1090],[2690,-1235]],1:[[2560,-1096],[2740,-1228]]}

// The hull lies on its way with bow and stern, so it turns as gently as a ship does.
function lie(way,s,length){
  const r=length*.3,[x,z]=along(way,s-r),[u,v]=along(way,s+r),cut=Math.min(1,(Math.min(s+r,way.length)-Math.max(0,s-r))/r)
  const [mx,mz]=along(way,s);return {x:mx,z:mz,a:cut>0?Math.atan2(x-u,z-v):0}
}
export const period=2700,spin=55,port=4.2,back=3.2,cruise=12.5
const sea=measured(smooth(round))
const seaRun=runs(sea,()=>cruise)
const ease=t=>t*t*(3-2*t),bend=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const plans=ferries.map((f,i)=>{
  const at=berth(f.quay,f.kind,f.shift),c=-Math.sin(at.a),s=-Math.cos(at.a),lead=kinds[f.kind].length*.5
  // Straight off the quay first, then round the bends.
  const way=measured(smooth([[at.x-c*lead,at.z-s*lead],[at.x,at.z],[at.x+c*lead,at.z+s*lead],...out[f.quay],turn]))
  let from=0,best=99
  for(let d=0;d<lead*2;d+=.1){const [x,z]=along(way,d),gap=Math.hypot(x-at.x,z-at.z);if(gap<best){best=gap;from=d}}
  const leg={...way,from,length:way.length}
  const limit=d=>Math.min(port,1.2+d/60),go=runs({length:way.length-from},limit),come=runs({length:way.length-from},d=>Math.min(back,1+(way.length-from-d)/70))
  const sailing=go.time+spin+seaRun.time+spin+come.time
  return {...f,...kinds[f.kind],i,at,leg,go,come,dwell:period-sailing,offset:f.offset}
})
export const dwells=plans.map(q=>q.dwell)
// B2187: where they sail, for a yacht that must not lie there (yacht-way.js): the round on the bay, which all of them share, the place where they turn round, and each one's
// way out of the harbour but for the first 220 m by its quay.
export const fairways=[{line:sea.line,wide:29,ships:sailing},{line:[turn,[turn[0]+1,turn[1]]],wide:190,ships:sailing},...plans.map(q=>({line:q.leg.line.filter((_,i)=>q.leg.at[i]>q.leg.from+220),wide:q.beam,ships:t=>[under(q,t)]}))]
// Every ferry at this time: place, heading (0 north, as p.a), speed over ground and what it is doing.
export function sailing(time){return plans.map(q=>under(q,time))}
// B1982: the headings at which it leaves its berth and meets the sea do not change; one object for a ferry, not four.
function under(q,time){
  const whole=((time-q.offset)%period+period)%period,leaves=(period-whole+q.dwell)%period
  const done=(x,z,a,speed,doing,astern)=>({id:q.i,name:q.name,kind:q.kind,look:q.look,length:q.length,beam:q.beam,high:q.high,quay:q.quay,x,z,a,speed,doing,astern,leaves})
  let t=whole
  if(t<q.dwell)return done(q.at.x,q.at.z,q.at.a,0,'kai',false)
  t-=q.dwell
  if(t<q.go.time){const r=reached(q.go,t),o=lie(q.leg,q.leg.from+r.s,q.length);return done(o.x,o.z,o.a,r.speed,'väljub',false)}
  t-=q.go.time
  const berthEnd=q.berthEnd??=lie(q.leg,q.leg.length,q.length).a,a=q.seaStart??=lie(sea,0,q.length).a,b=q.seaEnd??=lie(sea,sea.length,q.length).a
  if(t<spin)return done(turn[0],turn[1],berthEnd+bend(berthEnd,a)*ease(t/spin),0,'pöörab',false)
  t-=spin
  if(t<seaRun.time){const r=reached(seaRun,t),o=lie(sea,r.s,q.length);return done(o.x,o.z,o.a,r.speed,'merel',false)}
  t-=seaRun.time
  if(t<spin)return done(turn[0],turn[1],b+bend(b,berthEnd)*ease(t/spin),0,'pöörab',false)
  t-=spin
  const r=reached(q.come,t),o=lie(q.leg,q.leg.length-r.s,q.length);return done(o.x,o.z,o.a,r.speed,'saabub',true)
}
// Ships that stay at their quay the whole time. Cruise ships come in summer; in winter an icebreaker lies there.
export function moored(season){
  return [
    {name:'KAUBIK',home:'TALLINN',kind:'freight',quay:15,look:0},
    season==='winter'?{name:'JÄÄMURDJA TÕUKUR',home:'TALLINN',kind:'icebreaker',quay:17,look:0}:{name:'SUVEUNISTUS',home:'TALLINN',kind:'cruise',quay:17,look:0},
    // The museum's steam icebreaker at the seaplane harbour.
    {name:'VANA TÕUKS',home:'TALLINN',kind:'steamer',quay:'D',look:0,shift:8}
  ].map((f,i)=>({...f,...kinds[f.kind],id:'m'+i,...berth(f.quay,f.kind,f.shift),speed:0,doing:'kai',standing:true}))
}
// The outline of a hull on the water, bow first, clockwise: four corners and the pointed bow.
export function outline({x,z,a,length,beam},grow=0){
  const c=-Math.sin(a),s=-Math.cos(a),l=length/2+grow,b=beam/2+grow
  return [[l,0],[l*.72,b],[-l,b],[-l,-b],[l*.72,-b]].map(([u,v])=>[x+c*u-s*v,z+s*u+c*v])
}
// Whether a point lies in a hull.
export function aboard(ship,x,z,grow=0){
  const c=-Math.sin(ship.a),s=-Math.cos(ship.a),dx=x-ship.x,dz=z-ship.z,u=dx*c+dz*s,v=Math.abs(dz*c-dx*s),l=ship.length/2+grow,b=ship.beam/2+grow
  return u>-l&&u<l&&v<(u<l*.72?b:b*(l-u)/(l*.28))
}
// The yachts at the jetties of one harbour: [x, z, heading in hundredths, type]. Most are ashore in winter.
export function yachts(harbour,season){
  return (harbour==='kardla'?kardlaBerths:moorings[harbour]||[]).map(([x,z,a,type],i)=>({x,z,a:a/100,type,tone:(i*7+type)%6,i})).filter(q=>(q.i*37%100)<(season==='winter'?22:season==='summer'?88:60))
}
