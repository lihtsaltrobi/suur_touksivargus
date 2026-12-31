// B2105: from the first fish to the museum's hint and the book in the phone, on a DEBUG=1 server:
//   node dev/fish-play.mjs --url http://127.0.0.1:8594 --out .debug/play [--mode keys|touch|pad]
// A fish on Šnelli tiik and one that must go back, the hint that there is a book, Meremuheum's door, the submarine, the book, a hint,
// the phone, and out through the door on foot. Invented players only.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8594'},out:{type:'string',default:'.debug/play'},mode:{type:'string',default:'keys'}}})
mkdirSync(o.out,{recursive:true});const {browser}=await launch(),errors=[],touch=o.mode==='touch',pad=o.mode==='pad'
const wait=ms=>new Promise(r=>setTimeout(r,ms)),must=(ok,text)=>{console.log(ok?'ok   ':'VIGA ',text);if(!ok)errors.push(text)}
const page=await open({newPage:async a=>{
  const c=await browser.newContext({...a,...touch?{hasTouch:true,isMobile:true}:{}})
  if(pad)await c.addInitScript(()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));window.__pad={id:'Controller (check)',connected:true,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[window.__pad]})
  return c.newPage()}},o.url,{size:touch?[844,390]:[1100,620],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'Mari').then(r=>r.page||r)
page.on('pageerror',e=>errors.push('leht: '+e.message));page.on('dialog',d=>d.dismiss())
const cdp=touch?await page.context().newCDPSession(page):null
await page.evaluate(async()=>{setInterval(()=>{if(window.__cut?.active())window.__cut.stop('people')},300);window.g=await import('./game.js');window.F=await import('./fish-rules.js')})
const shot=n=>page.screenshot({path:o.out+'/'+o.mode+'-'+n+'.jpg',type:'jpeg',quality:88}),money=()=>page.evaluate(()=>g.stats.money),view=()=>page.evaluate(()=>test.nature.view('fish')),label=()=>page.evaluate(()=>g.G.action?.label||'')
const go=async(x,z)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000,polling:300});await wait(2500)}
// The controller's button and stick are held for some pictures, not for a time: the page looks at it once a picture.
const set=(i,on)=>page.evaluate(([i,on])=>new Promise(r=>{window.__pad.buttons[i]={pressed:on,value:on?1:0};let n=0;const f=()=>++n>3?r():requestAnimationFrame(f);f()}),[i,on])
const tap=async i=>{await set(i,true);await set(i,false);await wait(120)}
const act=async on=>{
  if(pad)return set(2,on)
  if(!touch)return page.keyboard[on?'down':'up']('KeyE')
  if(!on)return cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  const b=await page.evaluate(()=>{const r=document.querySelector('#pad .act').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});return cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...b,id:1}]})
}
const press=async()=>{await act(true);await wait(60);await act(false)}
async function pick(re){
  await page.waitForFunction(()=>document.querySelector('#choose button'),null,{timeout:20000});await wait(1000)
  const n=await page.evaluate(re=>[...document.querySelectorAll('#choose button')].filter(b=>b.offsetParent).findIndex(b=>new RegExp(re).test(b.textContent)),re.source);if(n<0)return false
  if(pad){const at=()=>page.evaluate(()=>[...document.querySelectorAll('#choose button')].filter(b=>b.offsetParent).findIndex(b=>b.classList.contains('on')||b===document.activeElement));for(let i=0,k;i<12&&(k=await at())!==n;i++)await tap(k<n?13:12);await tap(0)}
  else if(touch)await page.locator('#choose button',{hasText:re}).first().tap();else await page.locator('#choose button',{hasText:re}).first().click()
  await wait(1300);return true
}
async function fish(name,kg,r=.3){
  await page.evaluate(([n,k])=>test.fishing.wish(n,k),[name,kg]);await wait(1700);await act(true)
  await page.waitForFunction(r=>{const s=test.fishing.state;return s?.stage==='aim'&&Math.abs(s.r-r)<.07},r,{timeout:15000,polling:15});await act(false)
  await page.waitForFunction(()=>test.fishing.state?.stage==='wait',null,{timeout:15000,polling:30});await page.waitForFunction(()=>test.fishing.bites,null,{timeout:25000,polling:20});await press();await wait(1200)
  return page.evaluate(()=>JSON.stringify(test.fishing.card()))
}
const at=await page.evaluate(()=>({x:F.spots.tiik.x,z:F.spots.tiik.z,a:Math.atan2(-F.spots.tiik.out.x,-F.spots.tiik.out.z)}))
await go(at.x,at.z);await page.evaluate(s=>{g.p.x=s.x;g.p.z=s.z;g.p.y=1.6;g.p.a=s.a},at);await wait(2500)
let card=await fish('linask',.3);await shot('back');must(/Alammõõt on 30 cm/.test(card),'alamõõduline läks tagasi: '+card)
let v=await view();must(v?.seen.linask?.n===1&&!v.own,'linask on kirjas ka ilma raamatuta')
must(await pick(/Märgi kaardile/),'vihje raamatu kohta tuli');must(await page.evaluate(()=>!!g.w.trip?.goal),'muuseum on kaardil')
card=await fish('särg',.2);await shot('catch');must(/2\/30/.test(card),'särg: '+card)
const m1=await money(),step=await page.evaluate(()=>test.fishRoom.step);await go(step.x,step.z+.3);await page.evaluate(()=>{g.p.a=0;g.G.pitch=.05});await wait(1500);await shot('door')
must(/Meremuheum/.test(await label()),'uks: '+await label());await press();await page.waitForFunction(()=>g.w.game?.id==='meremuuseum',null,{timeout:20000});await wait(2200);await shot('room')
const stand=(x,z,a)=>page.evaluate(([x,z,a])=>{g.p.x=x;g.p.z=z;g.p.a=a},[x,z,a])
await stand(3.3,-1.2,0);await wait(1200);must(/Arvo Periskoop/.test(await label()),await label());await press();await wait(1000);await shot('submarine');must(await pick(/nägemist/),'allveelaev')
await stand(3.2,1.7,Math.PI);await wait(1200);must(/kalapaati/.test(await label()),await label());await shot('boat')
await stand(-4.2,-1.3,0);await wait(1200);must(/Ankru-Anu/.test(await label()),await label());await press();await wait(1000);await shot('desk')
must(await pick(/Osta Kalaraamat/),'raamatut müüakse');v=await view();must(v.own&&await money()===m1-15,'raamat käes, makstud €'+(m1-await money()))
must(await pick(/Küsi vihjet/),'vihjeid müüakse');await shot('hint');v=await view();must(v.hints.length===1&&!v.seen[v.hints[0]]&&await money()===m1-21,'vihje püüdmata kalast: '+v.hints);await pick(/Aitäh/)
await page.evaluate(()=>{g.phoneApp.toggle();g.phoneApp.use('fish')});await wait(1800);await shot('phone');const text=await page.evaluate(()=>test.nature.text('fish'));must(/Ostetud vihjed/.test(text)&&/Särg/.test(text)&&/Suurimad kalad/.test(text)&&/lahti lastud/.test(text),'raamat telefonis')
if(pad){for(let i=0;i<40&&!await page.evaluate(()=>/Särg/.test(document.activeElement?.textContent||'')&&!!document.activeElement.closest('#fishApp'));i++)await tap(13);await tap(0)}
else{const b=page.locator('#fishApp button',{hasText:'Särg'}).first();if(touch)await b.tap();else await b.click()}
await wait(1000);await shot('page');must(/Rutilus/.test(await page.evaluate(()=>test.nature.text('fish'))),'kala oma leht');await page.evaluate(()=>g.phoneApp.toggle());await wait(600)
// Out on one's own feet, away from the desk and through the door.
await stand(0,3.4,Math.PI);await wait(500)
if(pad)await page.evaluate(()=>{window.__pad.axes[1]=-1});else if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:290,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:120,y:235,id:2}]})}else await page.keyboard.down('KeyW')
await page.waitForFunction(()=>!g.w.game,null,{timeout:12000,polling:100}).catch(()=>{});if(pad)await page.evaluate(()=>{window.__pad.axes[1]=0});else if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up('KeyW')
must(await page.evaluate(()=>!g.w.game&&g.p.room==='city'),'uksest välja');await wait(1500);await shot('out')
console.log(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');await browser.close();process.exit(errors.length?1:0)
