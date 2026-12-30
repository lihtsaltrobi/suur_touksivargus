// B1888: rides ski lifts from the bottom to the top with real keys on your DEBUG=1 server and skis down past what stands
// on the pistes: one lift of each kind, the skier on the cable's own chair or bar all the way, off it at the top on the
// snow, then runs down several slopes with nobody stuck, fallen through or left in the air. Some four minutes.
//   node dev/lift-check.mjs http://127.0.0.1:8252 [folder for the pictures] [--lifts 0.0,1.0] [--runs 0.0,1.0] [--no-lifts] [--no-runs]
// A lift or a run is area.number, as in public/slopes-data.js. A run: area.piste[.metres aside].
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
const args=process.argv.slice(2),flag=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1]},[url,given]=args.filter((a,i)=>!a.startsWith('--')&&!['--lifts','--runs'].includes(args[i-1])),dir=given||'.debug/shots'
if(!url)throw Error('node dev/lift-check.mjs http://127.0.0.1:PORT [folder]')
const lifts=args.includes('--no-lifts')?[]:flag('lifts','0.0,1.0,1.1,2.0').split(','),runs=args.includes('--no-runs')?[]:flag('runs','0.0.5,2.2.-3,2.3.5,3.7.-5,4.2.3,4.0.-2').split(',')
mkdirSync(dir,{recursive:true})
const failed=[],ok=(name,good,note='')=>{console.log(good?'ok  ':'FAIL',name,note);if(!good)failed.push(name)}
const {browser}=await launch(),{page,errors}=await open(browser,url,{size:[1100,680],season:'winter',time:'13:00',weather:'clear',renderer:'webgl',hud:true,'no-freeze':true},'ski')
const wait=ms=>new Promise(r=>setTimeout(r,ms)),key=page.keyboard,held=new Set()
const hold=async(code,on)=>{if(on!==held.has(code)){on?held.add(code):held.delete(code);await key[on?'down':'up'](code)}}
const free=async()=>{for(const c of [...held])await hold(c,false)}
await page.evaluate(async()=>{
  window.S=await import('./ski.js');window.L=await import('./ski-lift-rules.js');window.P=await import('./ski-park.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('shots')},50)
  window.__see=()=>{const p=test.w.p,s=test.ski.state;return {x:p.x,y:p.y,z:p.z,a:p.a,speed:p.speed,ride:p.ride,fall:p.fall,air:s.air,ground:test.town.height(p.x,p.z),lifting:test.slope.lifting,d:test.slope.taken?.d??null,text:test.ski.text,
    prompt:document.querySelector('#prompt').textContent,health:test.w.stats?.health,slalom:test.hill.slalom,counts:test.hill.counts}}
})
const see=()=>page.evaluate(()=>__see())
const settled=()=>page.waitForFunction(()=>!debug.landing&&debug.ready()&&!test.loading.active&&!window.__cut?.active(),null,{timeout:90000})
const to=async(x,z,a)=>{await page.evaluate(([x,z,a])=>debug.teleport(x,z,a),[x,z,a]);await wait(400);await settled()}
// A picture from beside the skier (metres right, up, ahead).
const beside=async(name,[r,u,f]=[3.2,1.6,-3.4])=>{
  await page.evaluate(([r,u,f])=>{const p=test.w.p,c=Math.cos(p.a),s=Math.sin(p.a),x=p.x+c*r-s*f,z=p.z-s*r-c*f,y=p.y+u,ty=p.y+1.2;debug.flyMode(true,{x,y,z,yaw:Math.atan2(x-p.x,z-p.z),pitch:Math.atan2(y-ty,Math.hypot(r,f))})},[r,u,f])
  await wait(90);await page.screenshot({path:join(dir,name+'.jpg'),type:'jpeg',quality:88});await page.evaluate(()=>debug.flyMode(false))
}
// A teleport takes the skis off; E on the snow puts them on again.
const clip=async()=>{for(let k=0;k<25;k++){const s=await see();if(s.ride)return true;if(/^E ?Pane|Pane (suusad|lumelaud)/.test(s.prompt))await key.press('KeyE');await wait(350)}return false}
const rent=async i=>{
  const h=await page.evaluate(i=>{const a=S.areas[+i],[x,z]=a.lifts.reduce((b,l)=>l.length>b.length?l:b).line[0],d=Math.hypot(x-a.hut.x,z-a.hut.z);return [a.hut.x+(x-a.hut.x)/d*3.7,a.hut.z+(z-a.hut.z)/d*3.7]},i)
  await to(...h);for(let n=0;n<12;n++){const s=await see();if(s.ride)return true;if(/Laenuta/.test(s.prompt))await key.press('KeyE');await wait(300)}
  return false
}
for(const id of lifts){
  const [i,n]=id.split('.'),q=await page.evaluate(([i,n])=>{const a=S.areas[i],q=a.lifts[n],p=S.liftAt(q.line,0),e=S.liftAt(q.line,q.length);return {name:a.name+' '+L.kindOf(q),kind:L.kindOf(q),x:p.x,z:p.z,a:p.a,length:q.length,end:[e.x,e.z]}},[i,n])
  if(!(await see()).ride)ok(q.name+': skis from the hut',await rent(i))
  await to(q.x+Math.sin(q.a)*1.5,q.z+Math.cos(q.a)*1.5,q.a)
  await page.evaluate(()=>{test.w.p.ride='Ski'}) // at a station E takes the lift, not the skis
  let s;for(let k=0;k<20;k++){s=await see();if(/tõstukiga/.test(s.prompt))break;await wait(200)}
  await key.press('KeyE');await wait(250);s=await see();ok(q.name+': on it with the skis on',s.lifting&&s.ride==='Ski',s.prompt)
  const t0=Date.now();let off=0,shots=0,last=null,jump=0
  while(Date.now()-t0<60000){
    s=await see();if(!s.lifting)break
    const want=await page.evaluate(([i,n,d])=>{const q=S.areas[i].lifts[n],p=S.liftAt(q.line,d);return {x:p.x,z:p.z,y:L.kindOf(q)==='chair'?L.chairY(q,d):test.town.height(p.x,p.z)}},[i,n,s.d])
    off=Math.max(off,Math.hypot(want.x-s.x,want.z-s.z),Math.abs(want.y-s.y)-.25);if(last)jump=Math.max(jump,Math.abs(s.y-last.y)-Math.abs(s.d-last.d)*.8-.3);last=s
    if(shots<3&&s.d>[2,q.length*.45,q.length-6][shots]){await beside(`${q.name.replace(/ /g,'-')}-${shots}`,[[3.2,1.6,-3.6],[3.4,1.2,3.6],[-4,2,-4.5]][shots]);shots++}
    await wait(40)
  }
  const took=(Date.now()-t0)/1000;await wait(700);s=await see()
  ok(q.name+': carried up in place',off<.6&&jump<1,`off ${off.toFixed(2)} m, jump ${jump.toFixed(2)} m, ${took.toFixed(0)} s`)
  ok(q.name+': off at the top, on the snow',!s.lifting&&Math.hypot(s.x-q.end[0],s.z-q.end[1])<12&&Math.abs(s.y-s.ground-.08)<.3,`${Math.hypot(s.x-q.end[0],s.z-q.end[1]).toFixed(1)} m past, ${(s.y-s.ground).toFixed(2)} m over it, on ${s.ride||'foot'}`)
  await beside(q.name.replace(/ /g,'-')+'-top',[-4,2.2,-5])
  // And away from there under one's own power, turning left on the way: behind some stations it goes on uphill.
  const from=[s.x,s.z]
  for(let k=0;k<3&&Math.hypot(s.x-from[0],s.z-from[1])<4;k++){await hold('KeyW',true);await hold('KeyA',true);await wait(1900);await hold('KeyA',false);await wait(2200);await free();s=await see()}
  ok(q.name+': skis on from there',Math.hypot(s.x-from[0],s.z-from[1])>4,Math.hypot(s.x-from[0],s.z-from[1]).toFixed(0)+' m')
}
let rented=null
for(const id of runs){
  const [i,n,aside='0']=id.split('.')
  const info=await page.evaluate(([i,n])=>({name:S.areas[i].name+' '+P.pisteName(S.areas[i],+n),length:S.areas[i].pistes[n].length}),[i,n])
  if(rented!==i){await page.evaluate(()=>{test.w.p.ride=''});await rent(i);rented=i}
  const at=await page.evaluate(([i,n,v])=>{const p=P.onPiste(S.areas[i],+n,12,+v);return [p.x,p.z,p.a]},[i,n,aside]);await to(...at)
  await clip()
  let s,falls=0,slow=Date.now(),most=0,worst=0,high=0,down=0,shots=0;const where=[],t0=Date.now(),texts=new Set()
  while(Date.now()-t0<100000){
    s=await see();if(s.text)texts.add(s.text.join(' | '))
    if(!s.ride){falls++;where.push(Math.round(down));await free();await wait(1900);await clip();slow=Date.now();if(falls>3)break;continue}
    const g=await page.evaluate(([i,n,v,x,z])=>{const a=S.areas[i],q=a.pistes[n],{at}=S.along(q.line,x,z)
      // Through the slalom's gates where there are some, else straight down the given side.
      const c=P.courses.find(c=>c.area===a&&c.piste===+n),gate=c?.gates.find(g=>(x-g.x)*g.dx+(z-g.z)*g.dz<-1),t=gate&&at>c.from-30?{x:gate.x+gate.dx*2,z:gate.z+gate.dz*2}:P.onPiste(a,+n,Math.min(q.length,at+12),+v)
      return {at,x:t.x,z:t.z}},[i,n,aside,s.x,s.z])
    down=g.at;worst=Math.min(worst,s.y-s.ground);high=Math.max(high,s.y-s.ground);most=Math.max(most,s.speed);if(s.speed>.5)slow=Date.now()
    if(g.at>info.length-18||Date.now()-slow>9000)break
    const off=Math.atan2(s.x-g.x,s.z-g.z)-s.a,turn=off-2*Math.PI*Math.round(off/2/Math.PI)
    await hold('KeyA',turn>.06);await hold('KeyD',turn<-.06);await hold('KeyW',s.speed<5);await hold('KeyS',s.speed>13&&!s.air)
    if(shots<3&&g.at>info.length*[.3,.5,.7][shots]){await page.screenshot({path:join(dir,`run-${id}-${shots}.jpg`),type:'jpeg',quality:85});shots++}
  }
  await free()
  if(Date.now()-slow>8000||falls>3){await page.screenshot({path:join(dir,`stuck-${id}.jpg`),type:'jpeg',quality:85});console.log('stuck',JSON.stringify(s))}
  ok(info.name+' ('+aside+' m aside) down to the foot',down>info.length-22&&worst>-.35&&falls<4,`${down.toFixed(0)} of ${info.length.toFixed(0)} m, ${falls} falls${falls?' at '+where.join(', ')+' m':''}, at most ${most.toFixed(0)} m/s, ${worst.toFixed(2)}…${high.toFixed(1)} m over the snow ${[...texts].filter(t=>/Slaalom/.test(t)).join(' ')}`)
}
if(!errors.length)ok('no page errors',true);else ok('no page errors',false,errors.slice(0,5).join(' / '))
await browser.close();console.log(failed.length?'FAILED: '+failed.join('; '):'all good');process.exit(failed.length?1:0)
