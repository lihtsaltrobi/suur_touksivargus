// B2014: what a mission costs a page: the script time of whole frames and the memory taken per frame, at the same place
// without the mission and in one step of it, and which mission files take the memory.
//   node dev/mission-frames.mjs --url http://127.0.0.1:8890 --mission poollinna --step 1 [--players 6] [--renderer webgpu] [--secs 8]
import {parseArgs} from 'node:util'
import {launch,open} from './shots.mjs'
import {client} from './mission-client.mjs'
import {missionOf} from '../public/missions.js'
import {cpOf} from '../public/mission-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},mission:{type:'string'},step:{type:'string',default:'0'},players:{type:'string',default:'6'},renderer:{type:'string',default:'webgl'},secs:{type:'string',default:'8'},shot:{type:'string'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),def=missionOf(o.mission),step=+o.step,at=cpOf(def,step),tag=Date.now().toString(36).slice(-3)
const init=()=>{/* in the page */const raf=globalThis.requestAnimationFrame.bind(globalThis),l=globalThis.spent=[];let last=-1;globalThis.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);const d=performance.now()-a;if(t===last)l[l.length-1][1]+=d;else{l.push([t,d]);last=t}})}
const {browser}=await launch({webgpu:o.renderer==='webgpu'}),bots=[]
try{
  const {page}=await open(browser,o.url,{size:[1200,760],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,init},'Mari'+tag)
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{g.p.input=g.net.now()},300)})
  await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a||0},[at.x,at.z,at.a]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:180000,polling:300});await sleep(6000)
  const cdp=await page.context().newCDPSession(page);await cdp.send('HeapProfiler.enable')
  async function measure(name){
    await cdp.send('HeapProfiler.startSampling',{samplingInterval:4096,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
    await page.evaluate(()=>{spent.length=0});await sleep(+o.secs*1000)
    const l=await page.evaluate(()=>spent.map(q=>[...q])),{profile}=await cdp.send('HeapProfiler.stopSampling')
    const by=new Map();let all=0
    const walk=n=>{all+=n.selfSize;const f=n.callFrame.url.replace(/\?.*/,'').split('/').pop();by.set(f,(by.get(f)||0)+n.selfSize);n.children.forEach(walk)};walk(profile.head)
    const ms=l.map(q=>q[1]).sort((a,b)=>a-b),gap=l.slice(1).map((q,i)=>q[0]-l[i][0]).sort((a,b)=>a-b),q=(s,p)=>(s[Math.floor(s.length*p)]??0).toFixed(1)
    const mine=[...by].filter(([f])=>/^mission|tram|scene-rules/.test(f)).sort((a,b)=>b[1]-a[1]),kb=n=>(n/l.length/1024).toFixed(2)
    console.log(name.padEnd(22),l.length+' frames, script '+q(ms,.5)+' / '+q(ms,.95)+' ms (middle / 95 %), frame '+q(gap,.5)+' / '+q(gap,.95)+' ms, memory '+kb(all)+' kB a frame, of it missions '+kb(mine.reduce((s,m)=>s+m[1],0))+': '+mine.slice(0,4).map(([f,n])=>f+' '+kb(n)).join(', '))
  }
  await measure(o.renderer+' without')
  const y=await page.evaluate(()=>g.p.y)
  for(let i=1;i<+o.players;i++){const q=await client(o.url,'Uku'+i+tag,{x:at.x+(i%3),z:at.z+1+(i>>1),y});q.bot=false;bots.push(q);await page.evaluate(id=>test.party.send({invite:id}),q.id);for(let k=0;k<50&&!q.asks.length;k++)await sleep(100);q.send({party:{yes:q.asks[0]?.id}});await sleep(1500)}
  await page.evaluate(id=>test.mission.send({start:id}),def.id);await sleep(1200)
  await page.evaluate(i=>test.mission.send({test:{step:i}}),step);await sleep(500)
  await page.waitForFunction(()=>!g.G.filming&&test.mission.view?.s,null,{timeout:90000,polling:200});await sleep(3000)
  await measure(o.renderer+' '+def.id+' '+def.steps[step].id)
  console.log('  line: '+await page.evaluate(()=>test.mission.line()))
  if(o.shot)await page.screenshot({path:o.shot,type:'jpeg',quality:88})
}finally{for(const q of bots)q.close?.();await browser.close()}
