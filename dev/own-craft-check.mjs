// B2069: helicopters and boats of one's own in the running game, all by the real keys, by touch and by a made-up controller:
// bought in the phone, brought, boarded, used, left, brought again and sold, while a second player watches and must see the same thing at
// the same place; at the end what is left is there after a reload.
//   DEBUG=1 PORT=9110 MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/own-craft-check.mjs http://127.0.0.1:9110 [folder for pictures] [--input keys,touch,pad]
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {hand,plug} from './pad-hand.mjs'
import {boughtCraft} from './salon-buy.mjs'

const argv=process.argv.slice(2),k=argv.indexOf('--input'),inputs=(k<0?'keys,touch,pad':argv.splice(k,2)[1]).split(','),[url='http://127.0.0.1:9110',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
// On open ground by the quays of Noblessner; the watcher beside.
const home=[-90,-1618]
async function join(name,{touch=false,pad=false}={}){
  const wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{...parseArgs(['--at','0,0']),size:touch?[844,390]:[1280,720],hud:true,'no-freeze':true,init:pad?plug:undefined},name),{page}=side
  await page.evaluate(async()=>{
    window.g=await import('./game.js');window.S=await import('./own-craft-state.js')
    setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');g.p.input=g.net.now()},300)
  })
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:120000,polling:200})
  return side
}
// What this page knows of the thing: the entry, who uses it, and where its model is drawn.
const seen=(page,id)=>page.evaluate(id=>{
  const {net,G,outside}=g,v=net.state['craft:'+id];if(!v)return null
  const flown=v.owner!=null&&(v.owner===net.id?'me':net.players.some(q=>q.id===v.owner)?v.owner:null),actor=flown&&G.actors.get(flown),o=actor?.heli||actor?.boat
  let still=null;if(!flown)outside.traverse(o=>{if(!still&&o.visible&&/^Kopter|paat|Kaater|Purjekas/.test(o.name)&&!/seotud/.test(o.name)&&Math.hypot(o.position.x-v.x,o.position.z-v.z)<1.5)still=o})
  const at=flown?o&&actor.position:still?.position
  return {x:v.x,z:v.z,wear:v.wear||0,flown:!!flown,mine:v.owner===net.id,drawn:at?[+at.x.toFixed(1),+at.y.toFixed(1),+at.z.toFixed(1)]:null,name:(o||still)?.name}
},id)
const app=page=>page.evaluate(()=>document.querySelector('#autodApp')?.innerText||'')
async function round(input,watch){
  const {page,errors}=await join(input,{touch:input==='touch',pad:input==='pad'}),h=input==='pad'?hand(page):null
  const name=s=>input+' · '+s,shot=n=>out&&page.screenshot({path:`${out}/${input}-${n}.jpg`,type:'jpeg',quality:88})
  await page.evaluate(()=>test.bank.purse.change(60000,'test'));await sleep(700)
  // One press of a button of the phone whose text has this in it.
  const pick=async(re,skip=0)=>{
    if(h)return h.pick(re,160)
    if(input==='touch'){
      const at=await page.evaluate(async s=>{
        const b=[...document.querySelectorAll('#phone button,#phoneApps button')].filter(b=>b.getClientRects().length&&new RegExp(s,'i').test(b.innerText.trim())).at(-1);if(!b)return null
        b.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,250));const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,Math.round(r.width),Math.round(r.height)]
      },re.source)
      if(!at)throw Error('no button '+re)
      if(at[3]<39)ok(name('large enough for a finger: '+re.source),false,at.slice(2))
      return page.touchscreen.tap(at[0],at[1])
    }
    let left=skip
    for(let i=0;i<160;i++){
      if(await page.evaluate(s=>{const a=document.activeElement;return a?.matches('button')&&new RegExp(s,'i').test(a.innerText)&&!!a.closest('#phone,#phoneApps')},re.source)&&left--<=0)return page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
    }
    throw Error('Tab does not get to '+re)
  }
  const phone=async on=>{
    if(await page.evaluate(()=>g.phoneApp.open)===on)return
    if(h)on?await h.press('View',80,900):await (async()=>{for(let i=0;i<5&&await page.evaluate(()=>g.phoneApp.open);i++)await h.press('B',80,350)})()
    else if(input==='touch')on?await page.evaluate(()=>document.querySelector('#phoneButton').click()):await page.locator('#phoneShut').tap()
    else await page.keyboard.press('KeyO')
    await sleep(700)
  }
  const autod=async()=>{await phone(true);if(await page.evaluate(()=>g.phoneApp.app)!=='autod'){await pick(/^Sõidukid$/);await sleep(600)}}
  const press=async code=>{
    if(h)return h.press('X',120,250)
    if(input==='touch')return page.locator('#pad .act').tap()
    await page.keyboard.press(code)
  }
  // Held for a while: up, down, gas, back.
  const hold=async(what,ms)=>{
    if(h){const b={up:'RT',down:'LT',gas:'RT',back:'LT'}[what];if(what==='ahead')await h.stick(0,-1,ms);else{await h.set(b,1);await sleep(ms);await h.set(b,0)}return}
    if(input==='touch'){
      await page.evaluate(async([what,ms])=>{
        const f=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,clientX:x,clientY:y}));window.Element.prototype.setPointerCapture=()=>{}
        const el=document.querySelector(what==='up'?'#pad [data-key="Space"]':what==='down'?'#pad [data-key="ShiftLeft"]':'#pad .stick'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
        f(el,'pointerdown',x,y);if(/stick/.test(el.className))f(el,'pointermove',x,y+(what==='back'?52:-52));await new Promise(q=>setTimeout(q,ms));f(el,'pointerup',x,y)
      },[what,ms]);return
    }
    const c={up:'Space',down:'ShiftLeft',gas:'KeyW',ahead:'KeyW',back:'KeyS'}[what];await page.keyboard.down(c);await sleep(ms);await page.keyboard.up(c)
  }
  const cash=()=>page.evaluate(()=>test.bank.purse.cash),mine=()=>page.evaluate(()=>[...Object.values(g.net.state)].filter(v=>v?.id?.startsWith?.('own-')).length)
  const both=async(what,id,near=1.5)=>{
    let a,b,d=99;for(let i=0;i<20&&!(d<near);i++){await sleep(250);[a,b]=await Promise.all([seen(page,id),seen(watch.page,id)]);d=a?.drawn&&b?.drawn?Math.hypot(a.drawn[0]-b.drawn[0],a.drawn[1]-b.drawn[1],a.drawn[2]-b.drawn[2]):99}
    ok(name(what+': both players see it at one place'),d<near&&a.name===b.name,{a:a?.drawn,b:b?.drawn,name:b?.name});return a
  }
  for(const [kind,shelf,thing,price] of [['heli',/^Kopterid$/,/Sääsk S-2/,22000],['boat',/^Paadid$/,/Kummipaat Hüljes/,2200]]){
    await page.evaluate(([x,z])=>debug.teleport(x,z),home);await sleep(1200)
    const c0=await cash();await autod();await pick(shelf);await sleep(300);await pick(thing);await sleep(200);await shot(kind+'-shop')
    // B2344: a helicopter is bought at its yard, B2345: a boat at its quay (heli-yard-check.mjs, boat-quay-check.mjs); the phone has the price and the way.
    const t=await app(page);ok(name('the phone shows the price and the way, and sells none'),/Juhata kohale/.test(t)&&t.replace(/\D/g,'').includes(String(price))&&!/Osta(?! · €1[0-9]{2})/.test(t),t.slice(0,300));await phone(false)
    const m=await boughtCraft(page,kind==='heli'?'saask':'rib');if(!m.bought)throw Error('not bought: '+m.error);await autod();await pick(/^Minu$/);await sleep(300)
    ok(name('bought '+thing.source),await cash()===c0-price&&thing.test(await app(page)),[c0,await cash()])
    const id=await page.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m.crafts.at(-1).id)};setTimeout(()=>g.net.send({autod:{view:true}}),400)}))
    await sleep(700);await pick(/^Too siia/,input==='keys'&&kind==='boat'?1:0);await sleep(900);await shot(kind+'-mine')
    const v=await both('brought',id);await phone(false)
    ok(name('it was brought for free'),await cash()===c0-price)
    // To its side: a boat's step ashore, a helicopter's door.
    const go=()=>page.evaluate(async([id,kind])=>{
      const v=g.net.state['craft:'+id];let q={x:v.x+Math.cos(v.a)*2.6,z:v.z-Math.sin(v.a)*2.6}
      if(kind==='boat'){const {stepFrom}=await import('./own-place-rules.js');q=stepFrom(v,v.y,test.own.ground())}
      Object.assign(g.p,{x:q.x,z:q.z,y:q.y??g.floor(q.x,q.z),a:Math.atan2(q.x-v.x,q.z-v.z)});g.G.vy=0;g.net.update()
    },[id,kind])
    await go();await sleep(1200)
    const hint=await page.evaluate(()=>g.G.action?.text||g.G.action?.label||'');await press('KeyE');await sleep(900)
    const on=await page.evaluate(k=>!!g.G[k],kind);ok(name('boarded by the hint'),on,hint);if(!on)continue
    let a
    if(kind==='heli'){
      await hold('up',5200);await hold('ahead',1300);a=await seen(page,id);await shot('heli-flight')
      ok(name('it flies'),a.drawn[1]>g0(v)+6&&Math.hypot(a.drawn[0]-v.x,a.drawn[2]-v.z)>4,[v.drawn,a.drawn])
      await sleep(1500);await both('in the air',id,3)
      for(let i=0;i<9&&!await page.evaluate(()=>g.G.heli?.landed);i++)await hold('down',1500)
      ok(name('it lands'),await page.evaluate(()=>!!g.G.heli?.landed));await press('KeyE')
    }else{
      await hold('gas',2200);a=await seen(page,id);await shot('boat-sailing');ok(name('it sails'),Math.hypot(a.drawn[0]-v.x,a.drawn[2]-v.z)>6,[v.drawn,a.drawn])
      await sleep(4500);await both('on the water',id,3)
      await press('KeyE')
    }
    await sleep(1300);const left=await both('left there',id);ok(name('got out, and it stays'),!left.flown&&Math.hypot(left.x-v.x,left.z-v.z)>3,[left.x,left.z])
    if(kind==='boat'){await page.evaluate(([x,z])=>debug.teleport(x,z),home);await sleep(1200)}
    await autod();await pick(/^Minu$/);await sleep(500);await pick(/^Too siia/,input==='keys'&&kind==='boat'?1:0);await sleep(900)
    const again=await both('brought again',id);ok(name('it left where it stood'),Math.hypot(again.x-left.x,again.z-left.z)>2&&(await page.evaluate(id=>Object.keys(g.net.state).filter(k=>k==='craft:'+id).length,id))===1,await page.evaluate(()=>document.querySelector('#toast')?.innerText))
    if(input==='keys'){ // kept for the reload below
      await phone(false);continue
    }
    await pick(/^Müü$/);await sleep(400);await shot(kind+'-sale');await pick(/^Müü · /);await sleep(900)
    ok(name('sold for half'),await cash()===c0-price/2&&await seen(watch.page,id)===null,[c0,await cash()]);await phone(false)
  }
  if(input==='keys'){
    const had=await mine();await page.reload();await page.locator('#join button[type=submit]').click({timeout:15000}).catch(()=>{});await page.waitForFunction(()=>import('./game.js').then(g=>(window.g=g).net.online&&!!window.test?.bank?.purse?.ready),null,{timeout:60000,polling:500})
    await sleep(6000)
    const l=await page.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m.crafts)};g.net.send({autod:{view:true}})}))
    ok(name('both are there after a reload'),l.length===2&&l.every(c=>c.out)&&had===2,l.map(c=>[c.type,c.out]))
  }
  ok(name('no page errors'),!errors.length,errors.slice(0,3));await page.close()
}
const g0=v=>v.drawn[1]
try{
  const watch=await join('watcher');await watch.page.evaluate(([x,z])=>debug.teleport(x+14,z+10),home)
  for(const input of inputs)try{await round(input,watch)}catch(e){ok(input+' to the end',false,e.message.slice(0,300))}
  ok('the watcher\'s page has no errors',!watch.errors.length,watch.errors.slice(0,3))
}finally{await browser.close()}
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
