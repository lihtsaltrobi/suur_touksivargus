// B1888: what makes each ski hill its own place, as data. Pure: ski-kickers.js puts the bumps into the height the skier
// rides, ski-hills.js draws it all, ski-crowd.js sends skiers round it and times the slalom, tests/ski-hills.test.mjs
// checks that everything lies on its piste and clear of the lifts. Lines are [piste number in slopes-data.js, metres down
// it, …, metres aside (right going down is positive)], as in ski-kickers.js.
import {areas,liftAt} from './ski.js'

// The colour and the word of a difficulty; the piste's own level, or the hill's `levels` where the map has none.
export const levels={novice:[0x14ac75,'Algajale'],easy:[0x1568c9,'Lihtne'],intermediate:[0xdf3521,'Keskmine'],advanced:[0x202838,'Raske']}
// accent: the colour of its lifts and huts. moguls and waves: [piste, at, long, aside, wide, high]; boxes, arches:
// [piste, at, aside]; slalom: [piste, from, gates, aside]; trees: [piste, from, long, aside, wide, how many];
// nets, fences: [piste, from, to, side]; lights: [piste, from, to]; cannons: [piste, at, side];
// cafe.at: metres ahead and to the right of the foot of the longest lift, and how far its counter is turned to the left
// of the way up, in degrees; groomer: the same for the parked piste basher; skiers: how many ski about.
export const hills={
  'Nõmme':{accent:0x1f8f5f,names:['Nõmme nõlv'],cafe:{kind:'kiosk',name:'KAKAOPUTKA',at:[-17,-13,0]},waves:[[0,122,27,5.5,8,.5]],
    lights:[[0,8,160]],cannons:[[0,34,-1]],nets:[[0,126,150,-1]],snowmen:1,skiers:4},
  'Viimsi':{accent:0xf07f22,names:['Peanõlv','Hüppenõlv','Lastenõlv'],levels:['easy','easy','novice'],cafe:{kind:'kiosk',name:'SOE KELK',at:[17,15,90]},
    arches:[[2,14,4],[2,26,6],[2,38,4]],waves:[[1,56,26,6,8,.45]],lights:[[0,10,215],[2,8,56]],cannons:[[0,80,1],[1,20,1]],snowmen:3,skiers:6},
  'Väike Munamägi':{accent:0x2f6fd0,names:[],cafe:{kind:'cafe',name:'KOHVIK LUMEPALL',at:[-25,-13,0]},
    slalom:[2,36,13,-3],moguls:[[3,140,42,5,12,.55]],boxes:[[1,62,-5],[1,104,5],[1,262,-5]],waves:[[1,292,27,5,8,.7]],
    lights:[[0,12,345],[1,150,365]],cannons:[[0,60,1],[0,200,1],[2,70,1],[3,40,1]],nets:[[2,60,132,1],[3,90,150,1]],groomer:[-14,27,60],snowmen:1,skiers:9},
  'Kuutsemägi':{accent:0xc8342b,names:[,,,,,'Järvevaade'],cafe:{kind:'cafe',name:'SUUSATARE SOE NURK',at:[-9,17,70]},
    slalom:[0,206,10,-1.5],moguls:[[4,42,48,5,11,.55]],boxes:[[7,32,-5],[7,104,-5]],arches:[[6,36,6],[6,52,8],[6,68,6]],waves:[[7,190,27,5.5,8,.7],[1,140,36,5,9,.6]],
    trees:[[3,130,90,8,9,16]],lights:[[2,12,425],[6,10,120]],cannons:[[2,90,1],[2,250,1],[7,20,1],[0,60,-1],[4,30,1]],nets:[[4,50,130,-1],[7,60,130,-1]],groomer:[-9,-33,20],snowmen:2,skiers:11},
  'Kütioru':{accent:0x4c6b3a,names:[],cafe:{kind:'cafe',name:'ORU ONN',at:[-20,-11,-15]},fire:1,
    trees:[[0,180,88,6.5,12,24],[1,176,46,8,11,12]],moguls:[[2,128,48,3.5,11,.65]],waves:[[1,66,42,-7,10,.95]],
    cannons:[[0,40,1]],fences:[[0,60,180,-1],[1,40,130,1],[2,60,110,1]],skiers:5},
}
export const pisteName=(area,i)=>area.pistes[i].name||hills[area.name].names[i]||area.name
export const levelOf=(area,i)=>levels[area.pistes[i].level||hills[area.name].levels?.[i]||'easy']
// A place on a piste: at metres down it and `aside` to the right, a the way down.
export function onPiste(area,i,at,aside=0){
  const p=liftAt(area.pistes[i].line,at)
  return {x:p.x+Math.cos(p.a)*aside,z:p.z-Math.sin(p.a)*aside,a:p.a}
}

// The same for one who skis it: their line rounds the corners of the mapped piste instead of jumping there.
export function onLine(area,i,at,aside){
  const q=area.pistes[i],a=liftAt(q.line,Math.max(0,at-14)),b=liftAt(q.line,Math.min(q.length,at+14)),p=liftAt(q.line,at),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1
  // The middle of the three rounds the corner itself.
  const x=(a.x+b.x+2*p.x)/4,z=(a.z+b.z+2*p.z)/4,end=Math.min(1,Math.min(at,q.length-at)/14)
  return {x:p.x+(x-p.x)*end-dz/l*aside,z:p.z+(z-p.z)*end+dx/l*aside,a:Math.atan2(-dx,-dz)}
}
// Beside a piste, `out` metres past its edge; a snow gun stands there.
export const edgeOf=(area,i,at,side,out)=>onPiste(area,i,at,side*(area.pistes[i].width/2+out))
export const guns=area=>(hills[area.name].cannons||[]).map(([i,at,side])=>{const p=edgeOf(area,i,at,side,2.6);return {...p,a:p.a+side*1.15}})

// ---- The bumps. Each has u metres down it from its start, v to the right of its middle; rise() is its height there.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t),TURN=2*Math.PI
export const boxSize={long:6,wide:1.6,high:.55,ramp:3,off:.5,side:.7}
const shapes={
  // Staggered heaps, 6 m apart each way, fading out at the edge of the field.
  moguls:(b,u,v)=>b.high*(.5+.5*Math.cos(TURN*u/6.4)*Math.cos(TURN*v/6))*ease(Math.min(u,b.long-u)/3)*ease((b.wide/2-Math.abs(v))/1.6),
  // Waves from side to side, whole ones, so both ends are flat.
  waves:(b,u,v)=>{const n=Math.max(1,Math.round(b.long/(8+6*b.high)));return b.high*(.5-.5*Math.cos(TURN*n*u/b.long))*ease((b.wide/2-Math.abs(v))/1.2)},
  // A ramp of snow, the box, a short drop; banks of snow along its sides.
  box:(b,u,v)=>{
    const s=boxSize,h=u<s.ramp?u/s.ramp:u<s.ramp+s.long?1:1-(u-s.ramp-s.long)/s.off
    return s.high*Math.max(0,h)*Math.max(0,Math.min(1,(s.wide/2+s.side-Math.abs(v))/s.side))
  },
}
const made=(area,kind,piste,at,long,aside,wide,high)=>{
  const p=onPiste(area,piste,at,aside),dx=-Math.sin(p.a),dz=-Math.cos(p.a)
  // The middle and the reach, for kickersAt().
  return {area,kind,piste,at,long,aside,wide,high,...p,dx,dz,far:Math.hypot(long,wide/2),
    rise(x,z){
      const X=x-p.x,Z=z-p.z,u=X*dx+Z*dz
      if(u<=0||u>=long)return 0
      const v=Z*dx-X*dz
      return Math.abs(v)>=wide/2?0:shapes[kind](this,u,v)
    }}
}
export const bumps=areas.flatMap(area=>{
  const h=hills[area.name]||{},s=boxSize
  return [...['moguls','waves'].flatMap(kind=>(h[kind]||[]).map(([piste,at,long,aside,wide,high])=>made(area,kind,piste,at,long,aside,wide,high))),
    ...(h.boxes||[]).map(([piste,at,aside])=>made(area,'box',piste,at,s.ramp+s.long+s.off,aside,s.wide+2*s.side,s.high))]
})

// ---- The trees of a tree run, the same for everyone: {x, z, size, far down the piste, aside}, 4.5 m apart at least.
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
export const groves=areas.flatMap(area=>(hills[area.name]?.trees||[]).map(([piste,from,long,aside,wide,count],k)=>{
  const trees=[]
  for(let i=0;trees.length<count&&i<count*30;i++){
    const at=from+noise(i*3+k*71+from)*long,v=aside+(noise(i*3+1+k*71+from)-.5)*wide
    if(trees.some(t=>Math.hypot(t.at-at,t.v-v)<4.5))continue
    trees.push({at,v,size:.8+.55*noise(i*3+2),...onPiste(area,piste,at,v)})
  }
  return {area,piste,from,long,aside,wide,trees}
}))

// ---- The slalom: gates 14 m apart, 4.4 m between their poles, in turn left and right of the course.
export const gateSize={every:14,half:2.2,swing:2.4}
export const courses=areas.flatMap(area=>{
  const s=hills[area.name]?.slalom;if(!s)return []
  const [piste,from,n,aside]=s
  return [{area,piste,from,long:(n-1)*gateSize.every,aside,wide:2*(gateSize.swing+gateSize.half)+1,gates:Array.from({length:n},(_,i)=>{
    const p=onPiste(area,piste,from+i*gateSize.every,aside+(i===0||i===n-1?0:i%2?gateSize.swing:-gateSize.swing))
    return {...p,dx:-Math.sin(p.a),dz:-Math.cos(p.a)}
  })}]
})
// A run through the gates. step(run, course, from, to, seconds) with the skier's last and present place: the first gate
// starts the clock, the last stops it, a gate gone past is a miss. Returns the finished run {time, missed, of} or null.
export const missed=2 // seconds a missed gate costs
export const start=()=>({on:false,next:0,time:0,missed:0})
export function step(run,course,a,b,dt){
  if(run.on)run.time+=dt
  const last=course.gates.length-1
  if(run.on&&run.time>120){Object.assign(run,start());return null}
  for(let i=run.on?run.next:0;i<=(run.on?last:0);i++){
    const g=course.gates[i],u0=(a.x-g.x)*g.dx+(a.z-g.z)*g.dz,u1=(b.x-g.x)*g.dx+(b.z-g.z)*g.dz
    if(!(u0<0&&u1>=0))continue
    const f=u0/(u0-u1),x=a.x+(b.x-a.x)*f-g.x,z=a.z+(b.z-a.z)*f-g.z,v=Math.abs(z*g.dx-x*g.dz),through=v<gateSize.half
    if(!run.on){if(through)Object.assign(run,start(),{on:true,next:1,time:dt*(1-f)});return null}
    if(v>14)continue
    run.missed+=i-run.next+(through?0:1);run.next=i+1
    if(i<last)continue
    const done={time:run.time-dt*(1-f)+run.missed*missed,missed:run.missed,of:course.gates.length}
    Object.assign(run,start())
    return done
  }
  return null
}
const seconds=t=>t.toFixed(1).replace('.',',')+' s'
export const result=({time,missed:n,of},best)=>['Slaalom · '+seconds(time),
  (n?n+(n===1?' värav':' väravat')+' vahele · +'+n*missed+' s':'Kõik '+of+' väravat puhtalt')+(best==null?'':best>time?' · uus rekord':' · rekord '+seconds(best))]

// ---- The skiers of the crowd keep clear of the bumps, gates and trees of piste i: [from, to, side to keep to].
const kept=new Map()
export function busy(area,i,kickers){
  const key=area.name+i
  if(!kept.has(key)){
    const list=[],on=b=>b.area===area&&b.piste===i,zone=b=>[b.from??b.at,(b.from??b.at)+b.long,b.aside>0?-1:1]
    for(const b of [...groves,...courses].filter(on))list.push(zone(b))
    // Bumps are only snow: one that leaves no room to change sides is skied over.
    for(const b of [...bumps,...kickers.map(k=>({...k,from:k.at-4,long:k.long+16}))].filter(on)){
      const z=zone(b);if(!list.some(o=>o[2]!==z[2]&&z[0]<o[1]+14&&z[1]>o[0]-14))list.push(z)
    }
    kept.set(key,list.sort((a,b)=>a[0]-b[0]))
  }
  return kept.get(key)
}
// Skier n of a hill at `now` seconds, the same for everyone: on one of its pistes, swinging from side to side at 5 to 8 m/s,
// a little while away between two runs. {i, at, aside} or null.
const TAU=2*Math.PI,wave=(n,k)=>noise(n*17+k*5+3)
export function crowd(area,n,now,kickers,out={}){
  const i=Math.floor(wave(n,1)*area.pistes.length+n)%area.pistes.length,q=area.pistes[i],v=5+3*wave(n,2),L=q.length-10
  const d=(now*v+wave(n,3)*(L+60))%(L+60)
  if(d>L)return null
  const at=5+d,room=q.width/2-4.5
  // Turns of 3 to 5 m to each side of a line of their own.
  const swing=Math.min(room,3+2*wave(n,6))
  let side=Math.sin(TAU*at/(34+14*wave(n,4))+TAU*wave(n,5))*swing+(room-swing)*.7*Math.sin(TAU*at/190+n*2)
  // Smoothly over to the free side before what is in the way, and back after it.
  const list=busy(area,i,kickers)
  for(let k=0;k<list.length;k++){
    const [from,to,free]=list[k],lead=m=>Math.max(4,Math.min(28,m)),f=ease((at-from)/lead(from-(list[k-1]?.[1]??-99))+1)*ease((to-at)/lead((list[k+1]?.[0]??999)-to)+1)
    if(f>0)side+=(free*(Math.max(3.6,room*.55)+Math.sin(TAU*at/26+n)*1.4)-side)*f
  }
  side*=ease(Math.min(d,L-d)/16)
  out.i=i;out.at=at;out.aside=side
  return out
}
