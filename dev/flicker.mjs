// B2322: whether the picture flickers, which no single picture shows. Every picture the page draws is copied small, one after another, and looked through for
// places that are as they were, then otherwise for a picture or a few, then as they were again: a thing that was left out and came back. Also counted: what the
// renderer itself had to leave out (own/frame.js stats), and how long a thing that should be there was missing.
//   node dev/flicker.mjs --url http://127.0.0.1:8603 [--renderer own|webgpu|webgl] [--scenes stand,walk,phone,blast,ride,own,phonewalk] [--size 1280x800: the phone comes in the hand] [--at x,z] [--seconds 6] [--out .debug/flicker]
// A DEBUG=1 server. Speeds are not measured here: the times are this computer's.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {find} from './flicker-rules.mjs'

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8603'),renderer=arg('renderer','own'),scenes=arg('scenes','stand,walk,phone,blast').split(','),seconds=+arg('seconds',6),out=arg('out','.debug/flicker'),[x,z]=arg('at','0,0').split(',').map(Number)
const W=240,H=150
mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:renderer!=='webgl'})
let bad=0
try{
  const {page,errors}=await open(browser,url,{size:arg('size','960x600').split('x').map(Number),time:'13:00',season:'summer',weather:'clear',renderer,hud:true,'no-freeze':true},renderer)
  await page.evaluate(async([x,z])=>{
    __cut.stop('shots');const q=window.__f={game:await import('/game.js'),blows:await import('/blows.js'),frames:[],on:false}
    const c=document.createElement('canvas');c.width=240;c.height=150;const g=c.getContext('2d',{willReadFrequently:true}),{game}=q
    const loop=()=>{requestAnimationFrame(loop);if(__cut.active())__cut.stop('shots');q.step?.();if(!q.on)return
      g.drawImage(game.renderer.domElement,0,0,240,150)
      const d=g.getImageData(0,0,240,150).data,n=new Uint8Array(240*150);for(let i=0;i<n.length;i++)n[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10
      const s=game.renderer.stats??{};q.frames.push({n,t:performance.now(),held:s.held??0,gone:s.gone??0,later:s.later??0,stood:s.stood??0})}
    requestAnimationFrame(loop)
    if(x||z)debug.teleport(x,z)
  },[x,z])
  for(let k=0;k<18;k++){await page.evaluate(()=>{if(__cut.active())__cut.stop('shots')});await page.waitForTimeout(500)}
  for(let k=0;k<60&&!await page.evaluate(()=>debug.ready()&&!__f.game.renderer.busy);k++)await page.waitForTimeout(500)
  for(const name of scenes){
    await page.evaluate(([name])=>{
      const q=__f,{p,town}=q.game;q.frames=[];q.step=null;q.on=true
      if(name==='walk'||name==='ride'||name==='phonewalk'){const a=p.a,v=name==='ride'?15:4;let t=performance.now();q.step=()=>{const n=performance.now(),d=Math.min(.1,(n-t)/1000)*v;t=n;p.x-=Math.sin(a)*d;p.z-=Math.cos(a)*d}}
      if(name==='own'){p.ride='Car';p.wear=0;p.crush=undefined;setTimeout(()=>q.blows.batter(3),2500)}
      if(name==='blast'){
        // The nearest car of the traffic in front of the player goes up.
        let best=null,far=1e9;for(const t of town.tiles.values())for(const c of t.cars){const d=Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z);if(d<far&&c.actor.visible){far=d;best=c}}
        if(best){const {x,y,z}=best.actor.position;q.blast={x,z,far,type:best.type};debug.teleport(x+6,z+6,Math.PI/4);const from={x:p.x,z:p.z};setTimeout(()=>{const {x,z}=best.actor.position;q.blast.at=[x,z];debug.teleport(x+6,z+6,Math.PI/4);setTimeout(()=>{const b=best.actor.position;q.blows.blown({x:b.x,y:b.y,z:b.z},d=>d<4?999:0,true)},300)},1200)}
      }
    },[name])
    if(name.startsWith('phone')){await page.keyboard.press('KeyO');await page.waitForTimeout(1500);await page.evaluate(()=>{__f.frames=[]})}
    const shots=[];for(let i=0;i<3;i++){await page.waitForTimeout(seconds*333);shots.push(await page.screenshot())}
    const glass=name.startsWith('phone')&&await page.evaluate(()=>{const r=document.getElementById('phone').getBoundingClientRect();return [r.left/innerWidth,r.right/innerWidth,r.top/innerHeight,r.bottom/innerHeight]})
    if(glass)await page.keyboard.press('KeyO')
    const r=await page.evaluate(()=>{const q=__f;q.on=false;q.step=null;const f=q.frames;let s='';const all=new Uint8Array(f.length*240*150);f.forEach((v,i)=>all.set(v.n,i*36000));for(let i=0;i<all.length;i+=32768)s+=String.fromCharCode(...all.subarray(i,i+32768));q.frames=[]
      return {data:btoa(s),of:f.map(({n,...r})=>r),blast:q.blast??null}})
    const data=Buffer.from(r.data,'base64'),frames=r.of.map((o,i)=>({...o,n:data.subarray(i*W*H,(i+1)*W*H)}))
    const moves=name==='walk'||name==='ride',hits=moves?[]:find(frames,W,H).filter(h=>name!=='phonewalk'||h.x>glass[0]*W&&h.x<glass[1]*W&&h.y>glass[2]*H&&h.y<glass[3]*H),a=frames[0],b=frames.at(-1)
    bad+=hits.length
    console.log(`${name}: ${frames.length} pictures; places that went and came back: ${hits.length}; left out ${b.held-a.held}, of them seen before ${b.gone-a.gone}, no time ${b.later-a.later}, drawn as they were ${b.stood-a.stood}${r.blast?' blast '+JSON.stringify(r.blast):''}`)
    for(const h of hits.slice(0,12))console.log(`   picture ${h.at} (${h.long} long) x ${h.x} y ${h.y}, ${h.size} px, by ${h.by}`)
    shots.forEach((s,i)=>writeFileSync(join(out,`${renderer}-${name}-${i}.png`),s))
    writeFileSync(join(out,`${renderer}-${name}.json`),JSON.stringify({hits,of:r.of}))
    // The pictures round the first few, to look at.
    for(const h of hits.slice(0,4)){const rows=[h.at-1,h.at,h.at+h.long].map(i=>frames[i].n);writeFileSync(join(out,`${renderer}-${name}-${h.at}.pgm`),Buffer.concat([Buffer.from(`P5 ${W} ${H*3} 255\n`),...rows]))}
  }
  if(errors.length)console.log('page errors:',errors.slice(0,5).join(' | '))
}finally{await browser.close()}
console.log(bad?`VIRVENDAB: ${bad} kohta`:'KORRAS: virvendust ei ole')
