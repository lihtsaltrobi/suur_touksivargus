// B2133: how firmly a car answers the wheel, in numbers: the tyres (motion.js), the body on its springs (lean-rules.js) and the
// camera behind it (ride-camera-rules.js), chained as in the game. No browser.
//   node dev/steer-bench.mjs [--repo /path/to/another/worktree] [--types Car,SUV] [--kmh 60,90,130] [--fps 60,30] [--trace Car,90]
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const main=process.argv[1]?.endsWith('steer-bench.mjs'),repo=resolve(main?opt('repo','.'):fileURLToPath(new URL('..',import.meta.url))),load=f=>import(pathToFileURL(join(repo,'public',f)))
const {drive}=await load('physics.js'),{fresh,feel,swing}=await load('lean-rules.js'),{start,heading}=await load('ride-camera-rules.js')
const D=180/Math.PI,wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// The car held at a speed, the wheel by steer(t); every frame's yaw rate (°/s), slide, body roll, camera lag (°) and pull (g).
export function run(type,kmh,steer,secs,fps=60,hold=1){
  const v=kmh/3.6,dt=1/fps,p={ride:type,x:0,y:0,z:0,a:0,speed:v},s=fresh(0,0,0),c=start(0),out=[]
  for(let i=0;i<Math.round((secs+1)*fps);i++){
    const t=i*dt-1,a=p.a,now=Math.hypot(p.speed,p.side||0)
    drive(p,Math.max(0,Math.min(1,(v-now)*1.5+.25)),dt,[],[],{steer:t<-1e-9?0:steer(t),brake:false,hold})
    const rate=wrap(p.a-a)/dt
    swing(feel(s,p.x,p.z,p.a,dt),type,dt);heading(c,p.a,dt)
    if(t>=-1e-9)out.push({t:t+dt,yaw:rate*D,slide:(p.drift||0)*D,side:Math.atan2(p.side||0,Math.abs(p.speed))*D,roll:s.roll*D,pitch:s.pitch*D,cam:wrap(c.yaw-p.a)*D,g:rate*p.speed/9.81,kmh:now*3.6})
  }
  return out
}
// Of a value that goes from rest to a steady one: s to 63 and 90 % of it, how far past it goes (%), how often it turns back by
// more than `noise` on the way, and the s after which it stays within 10 %.
export function answer(rows,key,from,to,noise){
  const list=rows.filter(r=>r.t>from&&r.t<=to+1e-9),tail=list.slice(-Math.ceil(list.length*.2)),end=tail.reduce((s,r)=>s+r[key],0)/tail.length,sign=Math.sign(end)||1,first=list[0]?.[key]||0,size=Math.abs(end-first)||1
  const at=f=>(list.find(r=>(r[key]-first)/(end-first||1)>=f)?.t??NaN)-from,peak=Math.max(...list.map(r=>r[key]*sign))
  let settled=list[0].t;for(const r of list)if(Math.abs(r[key]-end)>Math.max(noise,size*.1))settled=r.t
  return {end,t63:at(.63),t90:at(.9),over:(peak-Math.abs(end))/Math.max(Math.abs(end),1e-6)*100,swings:turns(list,key,noise),settled:settled-from}
}
export function turns(list,key,noise){let n=0,dir=0,top=list[0][key];for(const r of list){const d=r[key]-top;if(!dir){if(Math.abs(d)>noise)dir=Math.sign(d),top=r[key];continue}if(d*dir>0)top=r[key];else if(-d*dir>noise){n++;dir=-dir;top=r[key]}}return n}
if(main){
  const f=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'-'
  if(opt('trace')){const [type,kmh]=opt('trace').split(',');for(const r of run(type,+kmh,t=>t<1.5?1:0,3).filter((_,i)=>i%4===0))console.log(Object.entries(r).map(([k,v])=>k+' '+f(v,k==='t'||k==='g'?2:1)).join('  '))}
  else for(const fps of opt('fps','60,30').split(',').map(Number))for(const type of opt('types','Car,SUV,Van,Sport').split(','))for(const kmh of opt('kmh','60,90,130').split(',').map(Number)){
    const r=run(type,kmh,t=>t<2?1:0,4,fps),q=['yaw','side','roll'].map((k,i)=>answer(r,k,0,2,[1,.3,.15][i])),back=['yaw','roll'].map((k,i)=>{const l=r.filter(r=>r.t>2);return [turns(l,k,[1,.15][i]),(l.findLast(r=>Math.abs(r[k])>[2,.3][i])?.t??2)-2]})
    const s=run(type,kmh,t=>t%1.6<.8?1:-1,6.4,fps).filter(r=>r.t>1.6),most=k=>Math.max(...s.map(r=>Math.abs(r[k])))
    console.log(fps,type.padEnd(6),String(kmh).padStart(3),'| yaw',q[0].end.toFixed(0)+'°/s t63',f(q[0].t63),'t90',f(q[0].t90),'over',f(q[0].over,0)+'% swings',q[0].swings,'settled',f(q[0].settled),'| slide',f(q[1].end,1)+'° over',f(q[1].over,0)+'% settled',f(q[1].settled),'| roll',f(q[2].end,1)+'° at',f(r[Math.round(1.9*fps)].g)+'g over',f(q[2].over,0)+'% swings',q[2].swings,'settled',f(q[2].settled),'| let go: yaw swings',back[0][0],f(back[0][1])+'s roll swings',back[1][0],f(back[1][1])+'s | slalom roll',f(most('roll'),1),'slide',f(most('side'),1),'cam',f(most('cam'),1))
  }
}
