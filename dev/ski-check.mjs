// B1887: a run down Viimsi with real keys, on your DEBUG=1 server: rents skis at the hut, takes the lift, lands a jump
// upside down and falls, clips in again, skis over a kicker with a backflip and a 360 and lands clean for points and
// speed, down to the total at the foot, then onto the lift again and out of the skis with X. About a minute, page load included.
//   node dev/ski-check.mjs http://127.0.0.1:8252 [folder for the pictures] [--board] [--full: the whole lift and piste]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'

const [url,dir='.debug/shots']=process.argv.slice(2).filter(a=>!a.startsWith('--')),board=process.argv.includes('--board'),full=process.argv.includes('--full')
if(!url)throw Error('node dev/ski-check.mjs http://127.0.0.1:PORT [folder] [--board] [--full]')
mkdirSync(dir,{recursive:true})
const t0=Date.now(),failed=[],ok=(name,good,note='')=>{console.log(((Date.now()-t0)/1000).toFixed(1).padStart(5)+'s',good?'ok  ':'FAIL',name,note);if(!good){failed.push(name);throw Error('stopped at: '+name)}}
const {browser}=await launch(),{page,errors}=await open(browser,url,{size:[1100,680],season:'winter',time:'13:00',weather:'clear',renderer:'webgl',hud:true,'no-freeze':true},'ski')
process.on('uncaughtException',async e=>{console.error(e.message);await page.screenshot({path:join(dir,'stopped.jpg'),type:'jpeg'}).catch(()=>{});await browser.close();process.exit(1)})
const key=page.keyboard,held=new Set(),wait=ms=>new Promise(r=>setTimeout(r,ms))
const hold=async(code,on)=>{if(on!==held.has(code)){on?held.add(code):held.delete(code);await key[on?'down':'up'](code)}}
const letGo=async()=>{for(const c of [...held])await hold(c,false)}
const shot=name=>page.screenshot({path:join(dir,name+'.jpg'),type:'jpeg',quality:88})
const place=await page.evaluate(async board=>{
  window.__ski=await import('./ski.js');window.__kick=await import('./ski-kickers.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('shots')},50) // the story scenes of a new player
  const a=__ski.areas[1],k=__kick.kickers.find(k=>k.area===a&&k.size==='M')
  window.__at=d=>{const p=__ski.liftAt(a.pistes[0].line,d);return [p.x,p.z,p.a]}
  window.__see=()=>{const p=test.w.p,s=test.ski.state,X=p.x-k.x,Z=p.z-k.z;return {x:p.x,y:p.y,z:p.z,a:p.a,speed:p.speed,ride:p.ride,fall:p.fall,air:s.air,airT:s.airT,flip:s.flip,yaw:s.yaw-s.yaw0,load:s.load,u:X*k.dx+Z*k.dz,v:Z*k.dx-X*k.dz,at:__ski.along(a.pistes[0].line,p.x,p.z).at,
    text:test.ski.text,run:{...test.ski.run},last:test.ski.last,prompt:document.querySelector('#prompt').textContent}}
  // Beside the hut, on the lift's side.
  const [lx,lz]=a.lifts[0].line[0],far=Math.hypot(lx-a.hut.x,lz-a.hut.z)
  debug.teleport(a.hut.x+(lx-a.hut.x)/far*3.7,a.hut.z+(lz-a.hut.z)/far*3.7)
  return {k:{x:k.x,z:k.z,dx:k.dx,dz:k.dz,long:k.long},line:a.pistes[0].line,lift:a.lifts[0].line[0],length:a.lifts[0].length}
},board)
const see=()=>page.evaluate(()=>__see())
const until=async(test,ms=15000,each)=>{const end=Date.now()+ms;for(;;){const s=await see();if(test(s))return s;if(Date.now()>end)return null;await each?.(s);await wait(12)}}
const wrap=a=>a-2*Math.PI*Math.round(a/2/Math.PI)
// Turns towards a point with A and D.
const steer=async(s,x,z)=>{const off=wrap(Math.atan2(s.x-x,s.z-z)-s.a);await hold('KeyA',off>.07);await hold('KeyD',off<-.07)}
const ramp=(u,v=0)=>[place.k.x+place.k.dx*u-place.k.dz*v,place.k.z+place.k.dz*u+place.k.dx*v]

// E as soon as it is offered; again when a story scene took the first press.
const clipIn=async()=>{for(let i=0;i<8;i++){await until(s=>/Pane/.test(s.prompt),2000);await key.press('KeyE');const s=await until(s=>!!s.ride,700);if(s)return s}}

await page.waitForFunction(()=>!debug.landing&&debug.ready()&&!test.loading.active&&!window.__cut?.active(),null,{timeout:60000})
let s=await until(s=>/Laenuta/.test(s.prompt),8000);ok('the hut offers skis',!!s,s?.prompt)
await key.press('KeyE');s=await until(s=>s.ride==='Ski',3000);ok('E rents them',!!s);await wait(400)
if(board){await key.press('KeyE');s=await until(s=>s.ride==='Board',3000);ok('E swaps to a snowboard',!!s)}
await shot('hint');s=await see();ok('a hint is on the screen',!!s.text,s.text?.join(' | '))
const toLift=()=>until(s=>/tõstukiga/.test(s.prompt),15000,async s=>{await steer(s,...place.lift);await hold('KeyW',s.speed<3)})
await toLift();await letGo()
s=await until(s=>/tõstukiga/.test(s.prompt),8000);ok('the lift takes a skier',!!s,s?.prompt)
await key.press('KeyE');await wait(800);await shot('lift')
if(full){s=await until(s=>!/Tõstuk/.test(s.prompt)&&s.at<60,30000);ok('it goes to the top',!!s,'at '+s?.at.toFixed(0)+' m of the piste')}
else{
  const y=s.y;s=await until(s=>s.y>y+2,8000);ok('it carries them up',!!s)
  await page.evaluate(()=>{const [x,z,a]=__at(40);debug.teleport(x,z,a)});await page.waitForFunction(()=>!debug.landing)
  s=await clipIn();ok('E on the snow puts the skis on',!!s)
}

await wait(300)
// Straight on past the top station's hut first, then over to the piste.
s=await see();const out=[s.x-Math.sin(s.a)*8,s.z-Math.cos(s.a)*8]
if(full)await until(s=>Math.hypot(s.x-out[0],s.z-out[1])<3,8000,async s=>{await steer(s,...out);await hold('KeyW',s.speed<4)})
s=await until(s=>s.speed>7,20000,async s=>{await steer(s,...await page.evaluate(at=>__at(at),s.at+14));await hold('KeyW',s.speed<4)})
await letGo();ok('it glides down the piste',!!s,'at '+s?.at.toFixed(0)+' m')
// A bad landing: half a flip.
await hold('Space',true);await until(s=>s.load>=1,2000);await shot('loaded');await hold('Space',false);await until(s=>s.air,1500)
await hold('KeyS',true);await until(s=>s.flip>2.4||!s.ride,2500);await hold('KeyS',false);await shot('upside-down')
s=await until(s=>!s.ride,4000);ok('upside down is a wipeout: the skis come off',!!s&&s.fall>0);await wait(250);await shot('fall')
s=await clipIn();ok('E on the snow puts them on again',!!s)
// Down to the kicker: along the piste, then onto the line of the ramp.
const down=async s=>{
  const [x,z]=s.u>-32?ramp(Math.min(s.u+9,place.k.long+4)):ramp(-30);await steer(s,x,z)
  await hold('KeyW',s.speed<4);await hold('Space',s.u>-10&&s.u<place.k.long-1)
}
let shots=0
s=await until(s=>s.air&&s.u>place.k.long-2||s.u>place.k.long+20,40000,async s=>{await down(s);if(!shots&&s.u>-22&&s.u<-5){shots++;await shot('approach')}})
ok('the kicker throws the skier up',!!s?.air,'at '+s?.speed.toFixed(1)+' m/s, '+s?.at.toFixed(0)+' m down')
const from=s?.speed||0;await letGo()
await hold('KeyS',true);await hold('KeyA',true)
const pics=[]
let snap=null,high=0
const grab=s=>{if(!snap)snap=page.screenshot({type:'jpeg',quality:90}).then(async buffer=>{pics.push({buffer,flip:s.flip,yaw:s.yaw,air:s.air});snap=null})}
s=await until(s=>!s.air||!s.ride,6000,async s=>{high=Math.max(high,s.airT);if(s.flip>5.3)await hold('KeyS',false);if(s.yaw>5.4)await hold('KeyA',false);grab(s)})
await letGo();await snap;s=await see()
ok('a backflip with a 360, landed clean',s.last?.verdict==='clean'&&/Tagurpidi salto \+ Pööre 360/.test(s.last.name),JSON.stringify(s.last)+' '+high.toFixed(2)+' s in the air')
ok('points on the screen',!!s.text&&/\+\d+/.test(s.text[1]),s.text?.join(' | '));ok('a little speed on top',s.speed>from-1,from.toFixed(1)+' → '+s.speed.toFixed(1)+' m/s')
await shot('landed')
const {writeFileSync}=await import('node:fs');pics.forEach((p,i)=>writeFileSync(join(dir,'air'+i+'.jpg'),p.buffer))
console.log('      in the air:',pics.map((p,i)=>i+': flip '+p.flip.toFixed(1)+' spin '+p.yaw.toFixed(1)).join(', '))
// On down to the foot: the total.
s=await until(s=>s.run.over,20000,async s=>{const e=place.line.at(-1);await steer(s,...e);await hold('KeyW',s.speed<4)})
await letGo();ok('the total at the foot of the slope',!!s,(await see()).text?.join(' | '));await shot('total')
// The lift again and X.
s=await toLift();await letGo();await key.press('KeyE');await wait(500);s=await see();ok('the lift still works after the fall',/Tõstuk/.test(s.prompt),s.prompt)
await key.press('KeyX');s=await until(s=>!s.ride,3000);ok('X takes them off',!!s)
if(errors.length)ok('no page errors',false,errors.join(' / '))
await browser.close()
console.log(failed.length?'FAILED: '+failed.join('; '):'all good','in',((Date.now()-t0)/1000).toFixed(0)+' s')
process.exit(failed.length?1:0)
