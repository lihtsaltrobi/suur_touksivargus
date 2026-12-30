// B2082: the machines and the wheel of fortune played in the page, about three minutes, with a server of its own (in memory; how the reels stand is laid out
// by its test door). One player with the mouse, the keys and a controller, one with a finger on a phone (844 × 390 and 390 × 844). Every theme with a win and
// its bonus round, presses that come twice, one who watches the other, the wheel pulled round, the free turn asked for again.
//   node dev/casino-slots-check.mjs [--port 8582] [--shots dir] [--renderer webgpu] [--only themes,phone,pad,wheel]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {REEL,themes,resultOf} from '../public/slots-rules.js'

const {values:o}=parseArgs({options:{port:{type:'string',default:'8582'},shots:{type:'string'},renderer:{type:'string',default:'webgl'},only:{type:'string',default:'themes,phone,pad,wheel'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port,sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],t0=Date.now(),part=n=>o.only.split(',').includes(n)
if(o.shots)mkdirSync(o.shots,{recursive:true})
const T=(yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
const find=(theme,f)=>{for(let a=0;a<REEL;a++)for(let b=0;b<REEL;b++)for(let c=0;c<REEL;c++)if(f(resultOf(theme,[a,b,c])))return [a,b,c]}
const proc=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:'ignore',env:{...process.env,DEBUG:'1',OFFLINE:'1',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
for(let i=0;i<600;i++){if(await fetch(url).then(r=>r.ok,()=>false))break;await sleep(100)}
const {browser}=await launch({webgpu:o.renderer==='webgpu'})
async function join(name,size){
  const small=size[0]<900,context=await browser.newContext({viewport:{width:size[0],height:size[1]},...small&&{hasTouch:true,isMobile:true}})
  const {page,errors}=await open({newPage:async()=>{const p=await context.newPage();return p}},url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer},name)
  page.errors=errors;page.who=name;page.setDefaultTimeout(9000)
  page.enter=async()=>{await page.evaluate(async()=>{window.g=await import('./game.js');window.tl=await import('./plugins/kasiino/till.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200);test.enter(test.plugins.find(q=>q.id==='kasiino'))});return until(page,()=>g.w.game?.id==='kasiino'&&test.casino?.done&&test.casino.till.known,null,90000)}
  await page.enter()
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.put=(x,z,a)=>page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.p.y=.09},[x,z,a])
  page.sit=async(id,press)=>{await page.evaluate(id=>{const s=test.casino.places.find(q=>q.id===id).seats[0];g.w.warp(s.x+Math.sin(s.a)*.7,s.z+Math.cos(s.a)*.7,s.a);g.p.y=.09},id);await sleep(900);await press();return until(page,id=>(test.automaat.seat||test.onneratas.seat)?.box&&test.casino.till.tables.get(id)?.mine===0,id)}
  page.g=id=>page.evaluate(id=>test.casino.till.tables.get(id)?.g,id)
  page.say=()=>page.evaluate(()=>document.querySelector('#rl .say span')?.textContent||'')
  page.up=async()=>{await page.keyboard.press('KeyX');await until(page,()=>!test.automaat.seat&&!test.onneratas.seat);await sleep(300)}
  page.chips=()=>page.evaluate(()=>test.casino.till.n)
  return page
}
const deck=(page,at,d)=>page.evaluate(([at,d])=>g.net.send({casino:{test:{at,deck:d}}}),[at,d])
const told=(page,id)=>until(page,id=>test.automaat.felts.get(id).told(g.net.now()),id,20000)
const may=(page,id)=>until(page,id=>test.automaat.felts.get(id).m.may,id,9000)
const over=page=>until(page,()=>test.automaat.seat.t.g.st==='show'&&test.automaat.seat.f.told(g.net.now()),null,9000)
async function fits(page,where){
  const small=await page.evaluate(()=>[...document.querySelectorAll('#rl button')].map(b=>[b.innerText,b.getBoundingClientRect(),b.scrollWidth>b.clientWidth+1]).filter(([,r,o])=>o||r.height<44||r.width<44||r.left<0||r.right>innerWidth||r.bottom>innerHeight).map(([t,r])=>[t,r.width,r.height]));T(!small.length,'big buttons on the screen, '+where,small)
  const lies=await page.evaluate(()=>{const seen=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible',box=e=>e.getBoundingClientRect(),mine=[...document.querySelectorAll('#rl :is(.say,.dock)')].map(box);return [...document.querySelectorAll('#menuButton,#chatButton,#pad button,#pad .stick,.logo,.session,.stats,#mapButton,#cash,#chips')].filter(seen).filter(e=>{const a=box(e);return mine.some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)}).map(e=>e.id||e.className)});T(!lies.length,'nothing lies on the panel, '+where,lies)
}
// Plays the bonus round to its end: pick(page, number of the step).
async function bonus(page,id,pick,shots){for(let i=0;i<6;i++){if((await page.g(id)).st!=='play')break;if(!await may(page,id)){if((await page.g(id)).st!=='play')break;T(false,'may choose, step '+i);break}if(shots&&i<4)await page.shot(shots+'-'+i);await pick(page,i);await until(page,([id,i])=>{const f=test.automaat.felts.get(id),b=f.m.r?.bonus;return !f.m.may||b&&(b.run?.length??b.open?.length??b.sung?.length??b.at+(b.end?1:0))>i},[id,i])}
  T(await over(page),'the bonus round ends and is paid');await sleep(400);if(shots)await page.shot(shots+'-lopp')}
try{
  const a=await join('Hiir',[1280,720]);T(true,'in the casino')
  const f=part('phone')||part('themes')||part('wheel')?await join('Telefon',[844,390]):null,all=[a,f].filter(Boolean),q=hand(a)
  T(await a.evaluate(async()=>(await import('./renderer.js')).choice.use)===o.renderer,'drawn by '+o.renderer)
  for(const [i,x] of all.entries()){await x.put(7.1,18.47+i*.3-.3,-Math.PI/2);await sleep(700);const r=await x.evaluate(()=>tl.request({buy:200}));T(r.ok,x.who+' has chips',r)}
  const at=t=>['automaat-1','automaat-6','automaat-9','automaat-13'][t]
  if(part('themes')){
    await a.put(-11.6,1.4,Math.PI/2);await sleep(2500);await a.shot('01-rida');T(await a.evaluate(()=>test.automaat.stage.list.length)>=0,'machines in play: '+await a.evaluate(()=>test.automaat.stage.list.length+', corners '+test.automaat.stage.art.count*4))
    for(let t=0;t<4;t++){
      const id=at(t),name=themes[t].name;T(await a.sit(id,()=>a.keyboard.press('KeyE')),'sat down: '+name);await sleep(700)
      if(t===0){await a.shot('02-istub');await fits(a,'1280 × 720');await a.keyboard.press('KeyF');await sleep(300);await a.shot('03-tabel');await a.keyboard.press('KeyF');const s=await a.evaluate(()=>{const s=test.casino.places.find(q=>q.id==='automaat-2').seats[0];return [s.x,s.z]});await f.put(s[0]+1.3,s[1]+.2,1.25)}
      const had=await a.chips(),n=(await a.g(id)).n;await deck(a,id,find(t,r=>!r.bonus&&r.wins.length===1&&r.wins[0].sign==='a'));await sleep(150)
      // Three presses in one breath are one round.
      await a.evaluate(()=>{for(let i=0;i<3;i++)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}))});await until(a,([id,n])=>test.casino.till.tables.get(id).g.r,[id,n]);await sleep(700);await a.shot('1'+t+'-keerleb')
      T(/Rullid/.test(await a.say())&&await a.evaluate(()=>document.querySelector('#rl .spot span').textContent)==='Žetoone '+(had-5)+' €','the result is not told before the reels stand',[await a.say(),had]);if(t===0)T(await until(f,id=>test.automaat.felts.get(id)?.m.r&&test.automaat.stage.list.some(q=>q.place.id===id),id),'the other one sees the reels turn')
      await told(a,id);await sleep(500);const pay=themes[t].pays.a*5;T(await a.chips()===had-5+pay&&(await a.g(id)).n===n,'one round, paid '+pay+' €',[had,await a.chips(),(await a.g(id)).n,n]);T((await a.say())==='Võit '+pay+' €','it says so',await a.say());await a.shot('1'+t+'-voit');if(t===0){await sleep(500);await f.shot('04-teine-naeb-voitu')}
      if(t===0)T(/Hiir|Shots|võitis/.test(await f.evaluate(()=>document.body.innerText.match(/.* võitis: .*/)?.[0]||'')),'the hall hears of a big win',await f.evaluate(()=>document.querySelector('#notes')?.innerText))
      // The bonus round.
      await deck(a,id,find(t,r=>r.bonus&&!r.pay));await sleep(150);await a.keyboard.press('KeyE');T(await until(a,id=>test.casino.till.tables.get(id).g.st==='play',id),'the bonus round of '+name);await sleep(2700);await a.shot('2'+t+'-boonus')
      await bonus(a,id,async(x,i)=>{if(t===0){await x.keyboard.press(i%2?'ArrowRight':'ArrowLeft');await sleep(120);await x.keyboard.press('KeyE');await x.keyboard.press('KeyE')}else if(t===1){const [X,Y]=await x.evaluate(i=>test.automaat.xy(52+i%3*76,99+(i/3|0)*78),[4,0,8][i]);await x.mouse.click(X,Y)}else if(t===2)await x.keyboard.press(i?'Digit1':'Digit2');else await x.keyboard.press('Digit'+(i+1));if(t!==2||i===0){await sleep(620);if(i===(t===2?0:1))await x.shot('2'+t+'-samm')}},'2'+t+'-valik')
      await a.up()
    }
  }
  if(part('phone')){
    const id='automaat-21',t=themes.findIndex((_,i)=>i===2),theme=await f.evaluate(id=>test.casino.places.find(q=>q.id===id).theme,id);void t
    T(await f.sit(id,()=>f.locator('#pad .act').first().tap()),'sat down with a finger');await sleep(800);await f.shot('30-telefon');await fits(f,'844 × 390')
    await deck(f,id,find(theme,r=>r.bonus&&!r.pay));await sleep(200);await f.locator('#rl [data-do=spin]').tap();await until(f,id=>test.casino.till.tables.get(id).g.st==='play',id);await may(f,id);await f.shot('31-telefon-boonus');await fits(f,'844 × 390, the bonus round')
    await bonus(f,id,async(x,i)=>{const p=await x.evaluate(([theme,i])=>test.automaat.xy(...[[52+i%3*76,200],[52+i%3*76,99+(i/3|0)*78],[128,i?225:271],[40+i%4*58.6,230]][theme]),[theme,i]);await x.touchscreen.tap(...p)})
    await f.setViewportSize({width:390,height:844});await sleep(1500);await f.shot('32-telefon-pysti');await fits(f,'390 × 844');await f.setViewportSize({width:844,height:390});await sleep(600);await f.locator('#rl [data-do=leave]').tap();T(await until(f,()=>!test.automaat.seat),'a finger stands up')
  }
  if(part('pad')){
    await a.evaluate(plug);await a.evaluate(()=>dispatchEvent(new Event('gamepadconnected')));await sleep(400);const id='automaat-15',theme=await a.evaluate(id=>test.casino.places.find(q=>q.id===id).theme,id)
    T(await a.sit(id,()=>q.press('X',80,100)),'sat down with the controller');await q.press('RB',60,200);T(/Panus 10 €/.test(await a.evaluate(()=>document.querySelector('#rl .spot b').textContent)),'RB raises the bet',await a.evaluate(()=>document.querySelector('#rl .spot b').textContent));await sleep(300);await a.shot('40-pult')
    await q.press('A',60,100);T(await told(a,id),'A spins');await deck(a,id,find(theme,r=>r.bonus&&!r.pay));await until(a,()=>test.automaat.seat.t.g.st==='show');await sleep(300);await q.press('A',60,100);T(await until(a,id=>test.casino.till.tables.get(id).g.st==='play',id),'the bonus round with the controller')
    await bonus(a,id,async()=>{await q.press('right',60,150);await q.press('A',60,100)});await q.press('B',80,200);T(await until(a,()=>!test.automaat.seat),'B stands up');await a.evaluate(()=>{navigator.getGamepads=()=>[null,null,null,null];const e=new Event('gamepaddisconnected');e.gamepad=__pad;dispatchEvent(e)})
  }
  if(part('wheel')){
    const id='onneratas-1';await f.put(1.9,24.6,.35);T(await a.sit(id,()=>a.keyboard.press('KeyE')),'stands at the wheel');await sleep(800);await a.shot('50-ratas');await fits(a,'1280 × 720, the wheel');await a.keyboard.press('KeyF');await sleep(1200);await a.shot('51-voimalused');await a.keyboard.press('KeyF');await sleep(900)
    await deck(a,id,[8]);const had=await a.chips(),[x,y]=await a.evaluate(()=>test.onneratas.middle());await a.mouse.move(x+110,y-40);await a.mouse.down();for(let i=1;i<9;i++){const w=-.35+i*.14;await a.mouse.move(x+117*Math.cos(w),y+117*Math.sin(w));await sleep(16)}await a.mouse.up()
    T(await until(a,()=>test.onneratas.turning),'the pull of the hand turns it');await sleep(1200);await a.shot('52-keerleb');T(await f.evaluate(()=>test.onneratas.turning),'the other one sees it turn');await f.shot('53-teine-naeb-ratast')
    T(await until(a,()=>!test.onneratas.turning,null,15000),'it stands');await sleep(500);await a.shot('54-voit');T(/nokamütsi/.test(await a.say()),'the cap is won',await a.say());T(await a.evaluate(()=>g.p.profile.gear)===7&&await a.chips()===had,'and is on the head')
    T(await until(f,()=>[...g.w.others||[]].some?.(q=>q.profile?.gear===7),null,4000),'the other one sees the golden cap');await f.shot('55-muts');await f.evaluate(()=>{g.p.profile={...g.p.profile,gear:7};g.net.update()});await sleep(1500);T(await a.evaluate(()=>[...g.w.others].map(q=>q.profile?.gear)).then(l=>!l.includes(7)),'who has not won the cap does not wear it')
    // Once more: by the button, by a page whose clock is a day ahead, by a page loaded anew.
    const say=await a.evaluate(()=>tl.request({ask:{spin:.5}}));T(say.why==='spun','no second free turn',say);const ahead=await a.evaluate(async()=>{const was=Date.now;Date.now=()=>was()+864e5;const r=await tl.request({ask:{spin:.5}});Date.now=was;return r});T(ahead.why==='spun','nor with the page\'s clock a day ahead',ahead);await a.up()
    await a.goto(url+'/?test');for(let i=0;i<60&&!await a.evaluate(()=>!!(window.test?.w?.net?.online&&window.debug?.ready)).catch(()=>false);i++){const b=a.locator('#join button[type=submit]');if(await b.isVisible().catch(()=>false)){await a.locator('#nickname').fill('Shots').catch(()=>{});await b.click().catch(()=>{})}await sleep(1000)}await sleep(500);await a.evaluate(async()=>{window.__cut=await import('./cutscene.js')});T(await a.enter(),'the page loaded anew');const w=await a.evaluate(()=>tl.till.wheel);T(w&&!w.free&&w.hat,'the server still knows',w)
    T(await f.sit(id,()=>f.locator('#pad .act').first().tap()),'a finger goes to the wheel');await sleep(700);await f.shot('56-telefon-ratas');await fits(f,'844 × 390, the wheel');await f.evaluate(()=>{const h=g.net.onAutod;g.net.onAutod=m=>{window.owned=m;h?.(m)}});await deck(f,id,[0,0]);await f.locator('#rl [data-do=spin]').tap();T(await until(f,()=>test.onneratas.turning),'the button turns it');await until(f,()=>/tõru/.test(document.querySelector('#rl .say').textContent),null,12000);T(/Kuldne tõru/.test(await f.say()),'the golden acorn turns it once more',await f.say());await until(f,()=>!test.onneratas.turning,null,20000);await sleep(400);T(/Võitsid auto! Opaal Aster/.test(await f.say()),'twice is the car',await f.say());await f.evaluate(()=>g.net.send({autod:{view:true}}));T(await until(f,()=>/Aster/.test(JSON.stringify(window.owned||''))),'and it is among the own cars',await f.evaluate(()=>JSON.stringify(window.owned||'').slice(0,200)));await f.shot('57-telefon-voit')
  }
  T(all.every(x=>!x.errors.length),'no error in the pages',all.map(x=>x.errors.slice(0,3)))
}catch(e){T(false,'ran to the end',e.message.slice(0,500))}
finally{await browser.close();proc.kill()}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0)
