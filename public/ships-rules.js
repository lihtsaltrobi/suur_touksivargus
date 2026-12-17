// B1394: the ships in Tallinn's harbours. Four ferries sail by a timetable: out of the Old City Harbour, a round
// on the bay and back, stern first, to their own quay. Everything follows from the server clock alone, so every
// player sees the same ship in the same place. Pure rules; ships.js draws them and makes them solid.
import {jetties,moorings} from './harbour-data.js'
export {jetties}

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

// A smooth line through the points, as [x,z] every two metres or so.
function smooth(points){
  const line=[points[0]]
  for(let i=1;i<points.length;i++){
    const p0=points[i-2]||points[i-1],p1=points[i-1],p2=points[i],p3=points[i+1]||p2,n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/2)
    // Centripetal tangents: no loops where a long stretch meets a short one.
    const d1=Math.max(1,Math.hypot(p1[0]-p0[0],p1[1]-p0[1])**.5),d2=Math.hypot(p2[0]-p1[0],p2[1]-p1[1])**.5,d3=Math.max(1,Math.hypot(p3[0]-p2[0],p3[1]-p2[1])**.5)
    const m=k=>{
      const a=(p1[k]-p0[k])/d1-(p2[k]-p0[k])/(d1+d2)+(p2[k]-p1[k])/d2,b=(p2[k]-p1[k])/d2-(p3[k]-p1[k])/(d2+d3)+(p3[k]-p2[k])/d3
      return [p0===p1?p2[k]-p1[k]:a*d2,p3===p2?p2[k]-p1[k]:b*d2]
    }
    const [ax,bx]=m(0),[az,bz]=m(1)
    for(let k=1;k<=n;k++){
      const t=k/n,h=t*t*(3-2*t),g=t*(1-t)*(1-t),f=-t*t*(1-t)
      line.push([p1[0]+(p2[0]-p1[0])*h+ax*g+bx*f,p1[1]+(p2[1]-p1[1])*h+az*g+bz*f])
    }
  }
  return line
}
function measured(line){
  const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {line,at,length:at.at(-1)}
}
// The place s metres along a way and its heading.
export function along({line,at},s){
  let a=1,b=at.length-1
  while(a<b){const m=a+b>>1;if(at[m]<s)a=m+1;else b=m}
  const f=Math.max(0,Math.min(1,(s-at[a-1])/(at[a]-at[a-1]||1))),[x,z]=line[a-1],[u,v]=line[a]
  return [x+f*(u-x),z+f*(v-z)]
}
// The hull lies on its way with bow and stern, so it turns as gently as a ship does.
function lie(way,s,length){
  const r=length*.3,[x,z]=along(way,s-r),[u,v]=along(way,s+r),cut=Math.min(1,(Math.min(s+r,way.length)-Math.max(0,s-r))/r)
  const [mx,mz]=along(way,s);return {x:mx,z:mz,a:cut>0?Math.atan2(x-u,z-v):0}
}
// Seconds from rest to rest over a way: gathers speed slowly, keeps to the limit there and slows down in time.
const gather=.09
function runs(way,limit){
  const n=Math.ceil(way.length/2),d=way.length/n,v=new Float64Array(n+1)
  for(let i=1;i<=n;i++)v[i]=Math.min(limit(i*d),Math.sqrt(v[i-1]**2+2*gather*d))
  v[n]=0;for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*gather*d))
  const t=new Float64Array(n+1);for(let i=1;i<=n;i++)t[i]=t[i-1]+2*d/(v[i]+v[i-1])
  return {t,v,d,time:t[n]}
}
function reached({t,v,d},time){
  let a=1,b=t.length-1
  while(a<b){const m=a+b>>1;if(t[m]<time)a=m+1;else b=m}
  // Between two marks the speed changes evenly.
  const q=Math.max(0,Math.min(1,(time-t[a-1])/(t[a]-t[a-1]))),span=t[a]-t[a-1]
  return {s:(a-1)*d+(v[a-1]*q+(v[a]-v[a-1])*q*q/2)*span,speed:v[a-1]+(v[a]-v[a-1])*q}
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
// Every ferry at this time: place, heading (0 north, as p.a), speed over ground and what it is doing.
export function sailing(time){
  return plans.map(q=>{
    let t=((time-q.offset)%period+period)%period
    const info={id:q.i,name:q.name,kind:q.kind,look:q.look,length:q.length,beam:q.beam,high:q.high,quay:q.quay}
    const done=(o,speed,doing,astern=false)=>({...info,...o,speed,doing,astern,leaves:(period-(((time-q.offset)%period+period)%period)+q.dwell)%period})
    if(t<q.dwell)return done(q.at,0,'kai')
    t-=q.dwell
    if(t<q.go.time){const r=reached(q.go,t);return done(lie(q.leg,q.leg.from+r.s,q.length),r.speed,'väljub')}
    t-=q.go.time
    const berthEnd=lie(q.leg,q.leg.length,q.length).a,seaStart=lie(sea,0,q.length).a,seaEnd=lie(sea,sea.length,q.length).a
    const [x,z]=turn
    if(t<spin)return done({x,z,a:berthEnd+bend(berthEnd,seaStart)*ease(t/spin)},0,'pöörab')
    t-=spin
    if(t<seaRun.time){const r=reached(seaRun,t);return done(lie(sea,r.s,q.length),r.speed,'merel')}
    t-=seaRun.time
    if(t<spin)return done({x,z,a:seaEnd+bend(seaEnd,berthEnd)*ease(t/spin)},0,'pöörab')
    t-=spin
    const r=reached(q.come,t);return done(lie(q.leg,q.leg.length-r.s,q.length),r.speed,'saabub',true)
  })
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
  return moorings[harbour].map(([x,z,a,type],i)=>({x,z,a:a/100,type,tone:(i*7+type)%6,i})).filter(q=>(q.i*37%100)<(season==='winter'?22:season==='summer'?88:60))
}
