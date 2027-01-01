// B2263: drives a car along a highway in the running game, by the game's own movement (movement.js, airborne.js), and tells how often and
// how high it left the ground. The page's clock goes on by one picture at a time (held-clock.mjs), and waits for the tiles ahead.
// The car is kept in its lane, 1.75 m right of the middle, at a steady speed; it is not steered by hand.
// --speed bends: 90, but less in a bend that is not taken at that speed (server/highway-norm.mjs), in towns too.
//   node dev/highway-drive.mjs --url http://127.0.0.1:9170 [--before http://127.0.0.1:9171] --road "Tallinn — Tartu" --at x,z[;x,z…] [--km 2] [--speed 90|bends] [--fps 30]
// B2284: --lines file.json goes along given lines instead, [{name, line:[[x,z]…], walk?, speed? km/h}], both ways, and tells as well where
// something held it back and the sharpest step in its height (metres in a metre).
import {readFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {clock,held} from './held-clock.mjs'
import {highways,network,drives} from '../tools/highways.mjs'
import {speeds} from '../server/highway-norm.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const name=opt('road',''),km=+opt('km',2),signs=opt('speed','90')==='bends',v=(signs?90:+opt('speed',90))/3.6,fps=+opt('fps',30),given=opt('lines')?JSON.parse(readFileSync(opt('lines'),'utf8')):null,spots=given?[]:opt('at').split(';').map(q=>q.split(',').map(Number))
const sides=[...opt('before')?[['before',opt('before')]]:[],['after',opt('url','http://127.0.0.1:9170')]]
// The road with the place in the middle: a point each metre, its lane.
async function lane([x,z]){
  const I=Math.round(x/300),J=Math.round(z/300),R=Math.ceil(km*1000/300)+3
  let best=null
  for(const d of drives(network(await highways((i,j)=>Math.abs(i-I)<=R&&Math.abs(j-J)<=R,true)))){
    if(name&&!d.parts.some(p=>p.e.name.includes(name)))continue
    const pts=[];let s=0,p=0
    for(let k=1;k<d.line.length;k++){const [a,b]=d.line[k-1],[c,e]=d.line[k],l=Math.hypot(c-a,e-b);if(l<1e-6)continue;for(;p<=s+l;p++){const f=(p-s)/l;pts.push([a+(c-a)*f,b+(e-b)*f])}s+=l}
    pts.forEach((q,k)=>{const o=Math.hypot(q[0]-x,q[1]-z);if(!best||o<best.o)best={o,k,pts,d}})
  }
  const {pts,k,d}=best
  const fast=signs?speeds(pts,pts.map((_,q)=>q),()=>90):null,from=Math.max(0,Math.round(k-km*500)),to=pts.slice(from,from+km*1000)
  return to.map((q,i)=>{const a=to[Math.max(0,i-4)],b=to[Math.min(to.length-1,i+4)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;return [+(q[0]-uz*1.75).toFixed(2),+(q[1]+ux*1.75).toFixed(2),+ux.toFixed(4),+uz.toFixed(4),fast?+(fast[from+i]/3.6).toFixed(2):v]})
}
// A given line and its way back, a point each metre.
function both(q){
  const pts=[];let s=0,p=0
  for(let k=1;k<q.line.length;k++){const [a,b]=q.line[k-1],[c,e]=q.line[k],l=Math.hypot(c-a,e-b);if(l<1e-6)continue;for(;p<=s+l;p++){const f=(p-s)/l;pts.push([a+(c-a)*f,b+(e-b)*f])}s+=l}
  return [pts,pts.toReversed()].map((to,k)=>Object.assign(to.map((o,i)=>{const a=to[Math.max(0,i-3)],b=to[Math.min(to.length-1,i+3)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [+o[0].toFixed(2),+o[1].toFixed(2),+((b[0]-a[0])/l).toFixed(4),+((b[1]-a[1])/l).toFixed(4),(q.speed||(q.walk?6:90))/3.6]}),{title:q.name+(k?' back':''),walk:!!q.walk}))
}
const board=async([pts,walk])=>{
  const {G,p,floor}=await import('./game.js'),[x,z,ux,uz]=pts[0],a=Math.atan2(-ux,-uz)
  G.keys.clear();p.x=x;p.z=z;p.y=floor(x,z)+.09
  let got=p.ride==='Car';if(walk){if(p.ride){test.breakables.leave();for(let i=0;i<100&&p.ride;i++)await new Promise(r=>setTimeout(r,50))}Object.assign(p,{x,z,y:floor(x,z)+.09});got=!p.ride}for(let i=0;i<5&&!got&&!walk;i++){got=await test.breakables.enter('Car',x,z,a,'way'+Math.random().toString(36).slice(2,7));if(!got)await new Promise(r=>setTimeout(r,500))}
  if(!got)throw Error('did not get into the car')
  p.chill=true;window.__way={pts,walk,s:0,flights:[],up:false,n:0,waits:0,worst:0,held:[],last:null,low:1e9,top:-1e9}
  return p.ride
}
const run=async([fps,many])=>{
  const {p,G,floor,town}=await import('./game.js'),w=window.__way,at=s=>w.pts[Math.min(w.pts.length-1,Math.floor(s))]
  if(!w.n)Object.assign(p,{x:w.pts[0][0],z:w.pts[0][1],y:floor(w.pts[0][0],w.pts[0][1])+.09})
  for(let n=0;n<many&&w.s<w.pts.length-2;n++){
    // The tiles ahead, with their ground.
    for(const m of [0,60,150]){const [x,z]=at(w.s+m);if(!town.current(x,z)?.grid){w.waits++;window.__pc.step(1);await new Promise(r=>setTimeout(r,40));return {s:w.s,wait:true}}}
    const [x,z,ux,uz,v]=at(w.s),f=w.s%1
    if(w.walk){ // on foot it goes by itself towards the line a little ahead
      const [X,Z]=at(w.s+3);p.a=Math.atan2(p.x-X,p.z-Z);G.keys.clear();G.keys.add('KeyW');const was=[p.x,p.z];window.__pc.step(1000/fps);await 0
      while(w.s<w.pts.length-2&&(p.x-at(w.s)[0])*at(w.s)[2]+(p.z-at(w.s)[1])*at(w.s)[3]>1)w.s++
      w.still=Math.hypot(p.x-was[0],p.z-was[1])<.01?(w.still||0)+1:0
      if(w.still>40){w.held.push([w.s,Math.round(p.x),Math.round(p.z)]);w.s+=3;const q=at(w.s);Object.assign(p,{x:q[0],z:q[1]});w.still=0}
    }else{
    Object.assign(p,{x:x+ux*f,z:z+uz*f,a:Math.atan2(-ux,-uz),speed:v,side:0,yaw:0,steer:0,wear:0});G.keys.clear();G.keys.add('KeyW')
    window.__pc.step(1000/fps);await 0
    }
    const on=(p.x-x-ux*f)*ux+(p.z-z-uz*f)*uz;if(!w.walk&&w.n>3&&on<v/fps*.3)w.held.push([Math.round(w.s),Math.round(x),Math.round(z)])
    if(w.last&&G.grounded!==false){const g=Math.abs(p.y-w.last[1])/Math.max(1,w.s-w.last[0]);if(g>w.worst){w.worst=g;w.where=[Math.round(p.x),Math.round(p.z)]}}
    if(!w.last||w.s-w.last[0]>=1)w.last=[w.s,p.y];w.low=Math.min(w.low,p.y);w.top=Math.max(w.top,p.y)
    const up=G.grounded===false,over=p.y-.09-floor(p.x,p.z,p.y-.9)
    if(up){if(!w.up)w.flights.push({s:Math.round(w.s),x:Math.round(p.x),z:Math.round(p.z),high:0});const l=w.flights.at(-1);l.high=Math.max(l.high,+over.toFixed(2))}
    w.up=up;w.n++;if(!w.walk)w.s+=v/fps
  }
  return {s:w.s,done:w.s>=w.pts.length-2}
}
const lanes=given?given.flatMap(both):[];for(const q of spots)lanes.push(await lane(q))
const {browser}=await launch({})
for(const [label,url] of sides){
  const {page,errors}=await open(browser,url,{size:[960,540],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true,init:clock},label)
  for(const [i,pts] of lanes.entries()){
    await page.evaluate(()=>window.__pc.hold(false));await page.evaluate(([x,z])=>debug.teleport(x,z),pts[0]);await page.waitForTimeout(1500)
    await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000}).catch(()=>{});await page.waitForTimeout(2500)
    await page.evaluate(board,[pts,!!pts.walk]);await page.waitForTimeout(1600);await held(page)
    const t0=Date.now();let r
    do r=await page.evaluate(run,[fps,120]);while(!r.done&&Date.now()-t0<+opt('limit',240)*1000)
    const w=await page.evaluate(()=>({flights:window.__way.flights,n:window.__way.n,waits:window.__way.waits,s:window.__way.s,held:window.__way.held,worst:window.__way.worst,where:window.__way.where,low:window.__way.low,top:window.__way.top}))
    if(given){console.log(label,pts.title+':',Math.round(w.s)+' of '+pts.length+' m, height '+(w.low+14.71).toFixed(1)+'–'+(w.top+14.71).toFixed(1)+', sharpest step '+w.worst.toFixed(2)+' at '+w.where+', in the air '+w.flights.length+' times'+(w.flights.length?' (highest '+Math.max(...w.flights.map(f=>f.high)).toFixed(2)+' at '+w.flights.map(f=>[f.x,f.z]).slice(0,4).join(' ')+')':'')+', held back '+w.held.length+(w.held.length?' at '+w.held.slice(0,3).map(h=>h.slice(1)).join(' '):''));continue}
    console.log(label,name,spots[i].join(),Math.round(w.s)+' of '+pts.length+' m at '+(signs?'up to ':'')+Math.round(v*3.6)+' km/h, left the ground '+w.flights.length+' times, highest '+Math.max(0,...w.flights.map(f=>f.high)).toFixed(2)+' m',w.flights.sort((a,b)=>b.high-a.high).slice(0,4).map(f=>f.x+','+f.z+':'+f.high).join(' '))
  }
  if(errors.length)console.log(label,'page errors',errors.slice(0,3))
  await page.close()
}
await browser.close()
process.exit(0)
