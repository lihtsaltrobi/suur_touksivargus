// B2147: under the ceiling of every home, the flat and the broker's office: the player walks through each room, turns round and looks
// all the way down and up while the camera is read each frame. It never gets into or over the ceiling, never jumps to and fro, and
// it rests when nobody touches it. Homes of one kind and size are one: --all takes every one of them.
//   node dev/ceiling-check.mjs --url http://127.0.0.1:8700 [--only id,id] [--phone] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {listings,starter,plan} from '../public/plugins/maakler/rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string',default:''},all:{type:'boolean'},phone:{type:'boolean'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch(),bad=[]
const {page}=await open(browser,o.url,{size:o.phone?[390,844]:[1100,700],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:false},'lagi')
await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s')},200)
  // Read once a frame after the camera has its place.
  window.seen=null;const r=test.renderer,old=r.render.bind(r);let last=null
  r.render=(s,c)=>{if(seen&&c===test.camera&&g.w.game){const p=c.position,q=seen;q.n++;q.top=Math.max(q.top,p.y)
    const rel=[p.x-g.p.x,p.y-g.p.y,p.z-g.p.z];if(last&&q.still>2){const d=Math.hypot(rel[0]-last[0],rel[1]-last[1],rel[2]-last[2]);q.jump=Math.max(q.jump,d)}last=rel;q.still++}
    return old(s,c)}})
await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:60000})
const sizes=new Set(),shape=l=>[l.cls,l.w,l.d,l.rooms]+'',one=l=>o.all||o.only||!sizes.has(shape(l))&&sizes.add(shape(l))
const rooms=[...listings.filter(one).map(l=>({id:l.id,l})),{id:'maakler',office:true},{id:'korter',flat:true}].filter(q=>!o.only||o.only.split(',').includes(q.id))
let most=0,jump=0
for(const q of rooms){
  await page.evaluate(([id,office,flat,layout])=>{const m=test.plugins.find(q=>q.id==='maakler'),h=test.plugins.find(q=>q.id==='home')
    if(flat){h.guest({host:'Lagi',layout:null});test.enter(h)}else{if(!office)m.pickGuest({id,host:'Lagi',layout});test.enter(m)}},[q.id,q.office,q.flat,q.l?starter(q.l):null])
  await sleep(250)
  const lid=await page.evaluate(()=>g.w.lid?.y);if(!lid)bad.push(q.id+': no ceiling')
  const spots=q.l?plan(q.l).zones.filter(z=>z.kind!=='köögiNurk'&&z.kind!=='saun').map(z=>[z.x,z.z]):[[0,0],[-3,2]]
  const r=await page.evaluate(async([spots,lid])=>{
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));let top=0,jump=0,n=0,rest=0
    for(const [x,z] of spots){
      g.w.warp(x,z,0);seen={n:0,top:0,jump:0,still:0};g.G.pitch=.126
      // Round once, the look going down and up on the way, softly as a hand does.
      const t0=performance.now();for(;;){const t=(performance.now()-t0)/700;if(t>1)break;g.p.a=t*6.28;g.G.pitch=.4+Math.sin(t*12.6)*.7;await new Promise(requestAnimationFrame)}
      top=Math.max(top,seen.top);jump=Math.max(jump,seen.jump);n+=seen.n
      // Then without a touch, looking steeply down, level and up: the camera comes to rest and stays there.
      for(const v of [1.1,-.3]){g.G.pitch=v;await sleep(300);seen={n:0,top:0,jump:0,still:0};await sleep(90);rest=Math.max(rest,seen.jump);top=Math.max(top,seen.top)}
    }
    seen=null;return {top,jump,n,rest}
  },[spots,lid])
  most=Math.max(most,r.top/lid);jump=Math.max(jump,r.jump)
  if(r.top>lid-.12)bad.push(q.id+': the camera at '+r.top.toFixed(2)+' m under a ceiling at '+lid)
  if(r.rest>.05)bad.push(q.id+': the camera at rest moves '+r.rest.toFixed(2)+' m in a frame')
  if(r.n<8)bad.push(q.id+': only '+r.n+' frames read')
  if(o.shots){await page.evaluate(()=>{g.G.pitch=.05});await sleep(700);await page.screenshot({path:o.shots+'/'+q.id+'.png'})}
  await page.evaluate(()=>test.exit());await sleep(120)
}
await browser.close()
console.log('highest camera '+(most*100).toFixed(0)+' % of the ceiling, largest step of the camera in a frame '+jump.toFixed(2)+' m')
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS · '+rooms.length+' tuba');process.exit(bad.length?1:0)
