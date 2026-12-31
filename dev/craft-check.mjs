// B2332: node dev/craft-check.mjs --url http://127.0.0.1:8604 [--out .debug/craft] [--only heli,plane,boat]
// Two pages: one crashes a helicopter and a plane, the other stands by; where the wreck lies on each. Then a boat: its bow, lean and slide.
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const arg=(k,or)=>{const i=process.argv.indexOf('--'+k);return i<0?or:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8604'),out=arg('out','.debug/craft'),only=arg('only','heli,plane,boat').split(',');mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:true}),say=(n,v)=>console.log(n.padEnd(26),JSON.stringify(v))
const come=async name=>{const o=await open(browser,url,{size:[960,600],time:'13:00',season:'summer',weather:'clear',renderer:arg('renderer','own'),hud:false,'no-freeze':true},name);await o.page.evaluate(()=>window.__cut?.stop?.('shots'));return o}
const go=async(page,x,z,a=0)=>{await page.evaluate(([x,z,a])=>debug.teleport(x,z,a),[x,z,a]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active&&test.topple?.phys,null,{timeout:120000});await page.waitForTimeout(2500)}
const lies=page=>page.evaluate(()=>test.craftFall.fallen.map(o=>({k:o.f.k,at:o.holder.position.toArray().map(n=>+n.toFixed(2)),up:+(1-2*(o.holder.quaternion.x**2+o.holder.quaternion.z**2)).toFixed(2),lies:!!o.lies,wet:o.wet,rotor:o.rotor&&!!o.rotor.lies})))
const eye=(page,[x,y,z],off=[14,8,14])=>page.evaluate(async([x,y,z,a,b,c])=>{const {camera,onFrame}=await import('./game.js');window.__eye=[x,y,z,a,b,c];if(window.__eyed)return;window.__eyed=true
  onFrame(999.5,()=>{const e=window.__eye;if(!e)return;if(e[6]){const q=e[6].position,a=e[6].rotation.y,c=Math.cos(a),s=Math.sin(a);e[0]=q.x;e[1]=q.y+.6;e[2]=q.z;e[3]=c*e[7]+s*e[8];e[5]=-s*e[7]+c*e[8]};camera.position.set(e[0]+e[3],e[1]+e[4],e[2]+e[5]);camera.lookAt(e[0],e[1],e[2])})},[x,y,z,...off])
const A=await come('Piloot'),B=await come('Vaataja')
async function crash(name,x,z,start){
  await go(A.page,x+4,z);await go(B.page,x+30,z+30)
  say(name+': sees',await A.page.evaluate(start));
  const till=Date.now()+16000;let a=[],n=0
  while(Date.now()<till){a=await lies(A.page);if(a.length){await eye(A.page,a.at(-1).at,[16,7,16]);await eye(B.page,a.at(-1).at,[16,7,16]);if(n<4)await A.page.screenshot({path:`${out}/${name}-${n++}.png`});if(a.at(-1).lies)break}await A.page.waitForTimeout(250)}
  await B.page.waitForTimeout(2500);const b=await lies(B.page)
  await A.page.screenshot({path:`${out}/${name}-A.png`});await B.page.screenshot({path:`${out}/${name}-B.png`})
  say(name+': piloot',a);say(name+': vaataja',b)
  if(a.length&&b.length)say(name+': vahe m',+Math.hypot(...a.at(-1).at.map((n,i)=>n-b.at(-1).at[i])).toFixed(2))
  await A.page.evaluate(()=>{window.__eye=null});await B.page.evaluate(()=>{window.__eye=null})
}
if(only.includes('heli'))await crash('kopter',...await A.page.evaluate(()=>[test.heli.helipad.x,test.heli.helipad.z]),async()=>{
  const {test,requestAnimationFrame}=globalThis // it runs in the page
  test.heli.board();for(let i=0;i<40&&!test.heli.at;i++)await new Promise(r=>setTimeout(r,100));const h=test.heli.at;if(!h)return 'no helicopter'
  Object.assign(h,{landed:false,spin:1,y:h.y+16,vx:-6,vz:5,vy:-11});for(const t=performance.now();test.heli.at&&performance.now()-t<6000;){h.vy=Math.min(h.vy,-11);await new Promise(requestAnimationFrame)}return !test.heli.at?'crashed':'still flies'})
if(only.includes('plane'))await crash('lennuk',...await A.page.evaluate(()=>[test.plane.hangar.x,test.plane.hangar.z]),async()=>{
  const {test,requestAnimationFrame}=globalThis // it runs in the page
  test.plane.board();for(let i=0;i<40&&!test.plane.at;i++)await new Promise(r=>setTimeout(r,100));const h=test.plane.at;if(!h)return 'no plane'
  Object.assign(h,{landed:false,power:1,speed:34,pitch:-.45,roll:.3,y:h.y+22,vy:-14});for(const t=performance.now();test.plane.at&&performance.now()-t<9000;){h.pitch=Math.min(h.pitch,-.4);await new Promise(requestAnimationFrame)}return !test.plane.at?'crashed':'still flies'})
if(only.includes('boat')){
  const spot=await A.page.evaluate(async()=>{return [1458,-1600]});await go(A.page,...spot);await go(B.page,...spot)
  for(const type of ['rib','kala']){
    const r=await A.page.evaluate(async type=>{
      const {G,actors,p}=await import('./game.js').then(m=>({G:m.G,actors:m.G.actors,p:m.p})),wait=n=>new Promise(r=>setTimeout(r,n))
      test.boats.board(type,'aegna');for(let i=0;i<50&&!test.boats.at;i++)await wait(100);const b=test.boats.at;if(!b)return 'no boat'
      Object.assign(b,{x:1700,z:-1900,a:0,speed:0});p.x=b.x;p.z=b.z;await wait(1500)
      const o=()=>actors.get('me'),most={pitch:0,roll:0,slip:0,low:9,high:-9};const look=async(ms,keys)=>{G.keys.clear();for(const k of keys)G.keys.add(k);const t=performance.now();while(performance.now()-t<ms){await new Promise(requestAnimationFrame);const a=o();most.pitch=Math.max(most.pitch,a.rotation.x);most.roll=Math.max(most.roll,Math.abs(a.rotation.z));most.slip=Math.max(most.slip,Math.abs(b.slip||0));most.low=Math.min(most.low,a.boat?.position.y??9);most.high=Math.max(most.high,a.boat?.position.y??-9)}}
      await look(1300,['KeyW']);const rise=o().rotation.x;await look(4500,['KeyW']);const speed=b.speed;await look(2500,['KeyW','KeyA']);for(const k in most)most[k]=+most[k].toFixed(3);window.__most={speed:+speed.toFixed(1),rise:+rise.toFixed(3),x:Math.round(b.x),z:Math.round(b.z),...most};return window.__most},type)
    say('paat '+type,r)
    // From beside it (beside, behind: m), as it gathers way and in a turn.
    await eye(A.page,[0,0,0],[0,1.6,0]);const keys=l=>A.page.evaluate(async l=>{const {G}=await import('./game.js');G.keys.clear();for(const k of l)G.keys.add(k)},l)
    const see=(beside,behind)=>A.page.evaluate(async([u,v])=>{const {G}=await import('./game.js');Object.assign(window.__eye,{6:G.actors.get('me'),7:u,8:v})},[beside,behind])
    await A.page.evaluate(()=>{test.boats.at.speed=0});await keys([]);await A.page.waitForTimeout(1500)
    await see(9,0);await keys(['KeyW']);await A.page.waitForTimeout(1100);await A.page.screenshot({path:`${out}/paat-${type}-vöör.png`})
    await A.page.waitForTimeout(3500);await see(2,11);await keys(['KeyW','KeyA']);await A.page.waitForTimeout(1400);await A.page.screenshot({path:`${out}/paat-${type}-pööre.png`})
    await A.page.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();window.__eye=null;test.boats.land?.()}).catch(()=>{});await go(A.page,...spot)
  }
}
say('vead',[...A.errors,...B.errors].slice(0,6));await browser.close();process.exit()
