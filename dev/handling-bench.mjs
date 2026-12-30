// B1997: how the vehicles of public/motion.js handle, in numbers: cornering grip, stops, a street corner, the slide and laps of
// the Ringrada tracks by one and the same careful driver. No browser. Before/after of a change to the tyres:
//   node dev/handling-bench.mjs [--repo /path/to/another/worktree] [--only grip,brake,corner,slide,laps,cost,tyres] [--types Car,Sport]
//     [--ground compacted|gravel|dirt|grass [--track 0..1] [--wash 0..1] [--wet 0..1] [--snow]]   B2265: on an unpaved road
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const repo=resolve(opt('repo','.')),load=f=>import(pathToFileURL(join(repo,f)))
const {controls,vehicles}=await load('public/motion.js'),{drive}=await load('public/physics.js')
const {tracks,at,lapLength,radii,pace,rivals}=await load('public/plugins/race/laps.js')
const only=opt('only','grip,brake,corner,slide,laps,cost').split(','),types=opt('types',Object.keys(vehicles).filter(t=>vehicles[t].mass&&vehicles[t].speed>15).join(',')).split(',')
const G=9.81,dt=1/60,fresh=(ride,speed=0)=>({ride,x:0,y:0,z:0,a:0,speed}),pad=(s,n)=>String(s).padEnd(n)
// B2265: --track 1 in the wheel tracks, 0 on the loose stones; --wash how much washboard.
const ground=args.includes('--ground')&&opt('ground'),loose=ground&&await load('public/gravel-rules.js')
const under=ground&&{track:+opt('track',1),wash:+opt('wash',0),wet:+opt('wet',0),snow:args.includes('--snow')}
const step=(p,gas,steer,brake,hold=1)=>drive(p,gas,dt,[],[],ground?{steer,brake,hold:loose.holdOn(ground,{...under,ride:p.ride,speed:p.speed}),
  loose:loose.looseOn(ground,under.track,under.snow),pace:loose.paceOn(p.ride,under.track)}:{steer,brake,hold})
// The most a steady bend holds (g) at kmh, the wheel at `steer`: the speed is held there whatever the bend takes from it.
export function bend(type,kmh,steer=1,hold=1){
  const v=kmh/3.6,p=fresh(type,v);let w=0,skid=0,slide=0,n=0,was=null
  for(let i=0;i<300;i++){
    const {x,z}=p;step(p,.3,steer,false,hold)
    const now=Math.hypot(p.speed,p.side||0),way=Math.atan2(-(p.x-x),-(p.z-z)) // how fast the way turns, not the nose
    p.speed*=v/now;if(p.side)p.side*=v/now
    if(i>=180){w+=v*Math.abs(Math.atan2(Math.sin(way-was),Math.cos(way-was)))/dt/G;skid+=p.skid||0;slide+=Math.abs(p.drift||0);n++}
    was=way
  }
  return {g:w/n,skid:skid/n,slide:slide/n*180/Math.PI}
}
const best=(type,kmh,hold=1)=>{let m={g:0};for(let k=.3;k<=1.001;k+=.05){const b=bend(type,kmh,k,hold);if(b.g>m.g)m={...b,steer:k}}return m}
// A driver on a line: looks ahead along it, brakes in time for the bends. grip: how much of G they dare.
// The wheel for a bend of curvature k at v: the angle of the way and what the tyres slip meanwhile, out of what the wheel turns at that speed.
const wheel=(spec,v,k)=>{const L=spec.wheelbase,mu=spec.grip*G;return Math.max(-1,Math.min(1,(L*k+.13*Math.max(-1,Math.min(1,v*v*k/mu)))/Math.min((spec.lock||33)*Math.PI/180,.14+L*mu/Math.max(1,v*v))))}
function lap(type,t,dare,laps=2,far=.32){
  const len=lapLength(t),r=radii(t),n=r.length,spec=vehicles[type],p=Object.assign(fresh(type),(({x,z,a})=>({x,z,a}))(at(t,0)))
  const vmax=r.map(q=>Math.min(spec.speed,Math.sqrt(dare*G*Math.min(q,400)))),slow=spec.brake*.8
  let d=0,time=0,from=0,worst=0,i0=0
  for(let i=0;i<60*150;i++){
    let bestD=Infinity,k0=i0
    for(let k=-3;k<12;k++){const j=(i0+k+n)%n,[x,z]=t.line[j],q=Math.hypot(p.x-x,p.z-z);if(q<bestD){bestD=q;k0=j}}
    if(k0<i0-n/2)d+=len
    i0=k0;const here=d+i0/n*len;worst=Math.max(worst,bestD)
    if(here>=len*laps)return {time:time-from,race:time,worst}
    if(!from&&here>=len*(laps-1))from=time
    const v=Math.hypot(p.speed,p.side||0),ahead=at(t,here+4+v*far),dir=Math.atan2(-(ahead.x-p.x),-(ahead.z-p.z)),e=Math.atan2(Math.sin(dir-p.a),Math.cos(dir-p.a))
    let want=Infinity;for(let k=0;k*3<v*v/(2*slow)+6;k++)want=Math.min(want,Math.sqrt(vmax[(i0+k)%n]**2+2*slow*k*3))
    const reach=Math.hypot(ahead.x-p.x,ahead.z-p.z)
    step(p,v<want-.3?1:v>want+.5?-1:.2,wheel(spec,v,2*Math.sin(e)/reach),false)
    if(bestD>t.width/2)return {time:Infinity,worst:bestD}
    time+=dt
  }
  return {time:Infinity,worst}
}
export function bestLap(type,t,laps=2){let m={time:Infinity};for(const far of [.25,.4,.55])for(let g=.7;g<=1.9;g+=.06){const l=lap(type,t,g,laps,far);if(l.time<m.time)m={...l,dare:g}}return m}
// A right-angled street corner of radius R of the lane's middle: the fastest it is taken staying within `room` m of the line.
export function corner(type,R,room=1.6){
  const line=s=>{const q=Math.PI/2*R;if(s<0)return [0,-s,0];if(s<q){const f=s/R;return [-R+R*Math.cos(f),-R*Math.sin(f),f]}return [-R-(s-q),-R,Math.PI/2]}
  const go=kmh=>{
    const v=kmh/3.6,p=Object.assign(fresh(type,v),{z:30});let s=-30
    for(let i=0;i<60*20&&s<Math.PI/2*R+20;i++){
      let b=Infinity,k0=s;for(let k=-1;k<3;k+=.1){const [x,z]=line(s+k),q=Math.hypot(p.x-x,p.z-z);if(q<b){b=q;k0=s+k}}
      s=k0;if(b>room)return false
      const now=Math.hypot(p.speed,p.side||0),[x,z]=line(s+3+now*.3),dir=Math.atan2(-(x-p.x),-(z-p.z)),e=Math.atan2(Math.sin(dir-p.a),Math.cos(dir-p.a))
      step(p,Math.max(0,Math.min(1,(v-now)*1.5+.25)),Math.max(-1,Math.min(1,e*3.2)),false)
      if(now<v*.8)return false
    }
    return true
  }
  let k=15;while(k<140&&go(k+1))k++
  return k
}
const stop=(type,kmh,hold=1)=>{const p=fresh(type,kmh/3.6);let i=0;while(p.speed>.05&&i<2000){step(p,-1,0,false,hold);i++}return {m:-p.z,g:(kmh/3.6)**2/2/-p.z/G}}
if(process.argv[1]?.endsWith('handling-bench.mjs')){
  const f=(v,n=2)=>v.toFixed(n)
  if(only.includes('grip')){
    console.log('steady bend, g: at 50 / 80 / 110 km/h full lock (skid, slide) | the best with less wheel | wet, best at 50')
    for(const t of types)console.log(' ',pad(t,10),[50,80,110].map(k=>{const b=bend(t,k);return f(b.g)+' ('+f(b.skid,1)+' '+f(b.slide,0)+'°)'}).join('  '),'|',[50,80,110].map(k=>f(best(t,k).g)).join(' '),'|',f(best(t,50,.7).g))
  }
  if(only.includes('brake')){console.log('stop from 80 km/h, m (g)');for(const t of types){const s=stop(t,80);console.log(' ',pad(t,10),f(s.m,1),'('+f(s.g)+')')}}
  if(only.includes('corner')){console.log('a right-angled street corner, km/h, by the radius of the lane 8 / 12 / 18 / 25 m');for(const t of types)console.log(' ',pad(t,10),[8,12,18,25].map(R=>corner(t,R)).join('  '))}
  if(only.includes('slide')){
    // Full lock at 60 km/h with full gas: after how long the tyres are heard and at their most; then let go: how long until it holds.
    console.log('60 km/h, full lock and gas: s until skid .1 / .4, the most slide (deg); let go: s until it holds')
    for(const t of types){const p=fresh(t,60/3.6);let a=0,b=0,most=0,i=0;for(;i<120;i++){step(p,1,1,false);if(!a&&p.skid>.1)a=i*dt;if(!b&&p.skid>.4)b=i*dt;most=Math.max(most,Math.abs(p.drift))}let c=0;for(;c<240&&(p.skid>.05||Math.abs(p.drift)>.03);c++)step(p,.2,0,false);console.log(' ',pad(t,10),f(a),f(b),f(most*180/Math.PI,0)+'°',f(c*dt))}
  }
  // B2291: the tyres one can choose (public/tyre-rules.js): the best g in a bend at 50 km/h and the metres to a stop from there.
  if(only.includes('tyres')){
    const {order,about,treadHold}=await load('public/tyre-rules.js'),{hold:wetHold,ground:lying}=await load('public/grip-rules.js'),{holdOn}=await load('public/gravel-rules.js')
    const places=[['dry',1,{}],['soaked',wetHold(1),{wet:1}],['slush',wetHold(.3)*lying.slush,{lies:'slush',wet:.3}],['snow',lying.snow,{lies:'snow'}],['ice',lying.ice,{lies:'ice'}],
      ['gravel',holdOn('gravel',{track:.5}),{unpaved:true}],['gravel in winter',holdOn('gravel',{track:.5,snow:true}),{unpaved:true,winter:true}]]
    const stop=(t,h)=>{const p=fresh(t,50/3.6);let i=0;for(;i<3600&&p.speed>.3;i++)step(p,0,0,true,h);return Math.hypot(p.x,p.z)}
    console.log('tyres at 50 km/h: the best g in a bend / metres to a stop:',places.map(q=>q[0]).join(', '))
    for(const t of types)for(const k of order)console.log(' ',pad(t,8),pad(about(k).name,12),places.map(([,h,o])=>{const q=treadHold(k,h,o);return f(best(t,50,q).g)+' / '+f(stop(t,q),1)}).join('   '))
  }
  if(only.includes('laps')){
    console.log('best lap of one driver, s (lateral g dared):',tracks.map(t=>t.id+' '+t.width+' m').join(', '))
    for(const t of ['Car','Sport','SUV','Estate'])console.log(' ',pad(t,10),tracks.map(q=>{const l=bestLap(t,q);return f(l.time)+' ('+f(l.dare)+')'}).join('  '))
    console.log('  rivals    ',tracks.map(q=>rivals.map(r=>{const p=pace(q,r.skill,-8);return f(p.finish/q.laps,1)}).join('/')).join('  '),'(a race\'s mean lap)')
  }
  if(only.includes('cost')){
    const cost=type=>{const p=fresh(type,15);const run=n=>{const t=performance.now();for(let i=0;i<n;i++){p.speed=15;drive(p,.5,dt,[],[],{steer:Math.sin(i/40)})}return (performance.now()-t)/n*1000};run(20000);return Math.min(...Array.from({length:7},()=>run(20000)))}
    console.log('drive() µs a frame of 1/60 s:',['Car','Sport','Bolt','Moto'].map(t=>t+' '+f(cost(t))).join(', '))
  }
}
