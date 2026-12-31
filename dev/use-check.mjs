// B2077: the things at home used in the page. solo: every kind of thing alone in a room, from its prompt to what it does and up
// again. pair: an owner and a guest in Korter 62 on the server: both see the same, and everything ends cleanly. pad and phone: the
// same keys with a controller and with a finger.
//   GRAFFITI_DB=.debug/g.db PORT=8700 node server.mjs    (the owner of the pair gets the money for its things in that file)
//   node dev/use-check.mjs --url http://127.0.0.1:8700 --db .debug/g.db [--only solo,pair,pad,phone] [--things sofa,dartboard] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {catalog,wire,fresh,angle,lift,windowsOf,canPlace} from '../public/plugins/home/layout.js'
import {useOf,placesOf,modelOf,stepsOf,keyOf} from '../public/plugins/home/use-rules.js'
import {listings,roomOf,byId} from '../public/plugins/maakler/rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string',default:'solo,pair,pad,phone'},db:{type:'string',default:'.debug/g.db'},things:{type:'string'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch()
const ok=(part,what,yes,more='')=>{if(!yes){bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}}
const until=(page,fn,arg,ms=5000)=>page.waitForFunction(fn,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
async function join(name,size=[1000,640],init){
  const {page,errors}=await open(size[0]<900?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init,renderer:'webgl'},name)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.home=await import('./plugins/home/index.js');window.rules=await import('./plugins/home/use-rules.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=Math.max(60,g.stats.health);g.p.input=g.net.now()},200)})
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:60000})
  page.see=()=>page.evaluate(()=>{const u=home.using();return {me:u?.me&&{k:u.me.k,n:u.me.n,pose:u.me.pose},state:JSON.parse(JSON.stringify(u?.state||null)),art:u?.art.facts,prompt:document.querySelector('#prompt')?.textContent||'',line:document.querySelector('#objective')?.textContent||'',toast:document.querySelector('#toast')?.textContent||'',at:[g.p.x,g.p.y,g.p.z],win:document.querySelector('dialog[open]')?.id||''}})
  page.stand=async(x,z,a,q=.12)=>{await page.evaluate(([x,z,a,q])=>{g.w.warp(x,z,a);g.G.pitch=q},[x,z,a,q]);await sleep(260)}
  page.key=async(k,ms=260)=>{await page.keyboard.press(k);await sleep(ms)}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'})
  page.visit=async(id,layout)=>{await page.evaluate(([id,layout])=>{const m=test.plugins.find(q=>q.id==='maakler');if(g.w.game)test.exit();m.pickGuest({id,host:'Proov',layout});test.enter(m)},[id,wire(layout)]);await until(page,()=>!!home.using())}
  page.setDefaultTimeout(6000);page.errors=errors;return page
}
const terrace=listings.find(l=>roomOf(l).plan?.zones.some(z=>z.kind==='terrass')&&l.w>=8),plainHome=listings.find(l=>!roomOf(l).plan?.zones.some(z=>z.kind==='terrass')&&l.w>=8&&l.w<=12)
// One thing in the middle of the room, or on the back wall; where one stands before it.
function alone(t){
  const c=catalog[t],l=c.out?terrace:plainHome,rm=roomOf(l),z=rm.plan?.zones.find(q=>q.kind==='terrass'),item={t,r:0,x:0,z:0},items=[item]
  if(c.window)Object.assign(item,{x:windowsOf(rm)[0]??0,z:-rm.depth/2+c.d/2,y:c.window-c.h})
  else if(c.at==='wall')Object.assign(item,{r:1,x:-rm.width/2+c.d/2,z:0,y:t==='dartboard'?1.27:1.2})
  else if(c.at==='top'){items.unshift({t:'table',r:0,x:0,z:0});item.y=.75}
  else if(c.out)Object.assign(item,{x:z.x,z:z.z})
  // Large things: a little aside, till the room takes them.
  if(!c.window&&c.at!=='wall'&&c.at!=='top')search:for(const dz of [0,.5,-.5,1,-1,1.5])for(const dx of [0,.5,-.5,1,-1,1.5,-1.5,2,-2])for(const r of [0,1,2,3]){const o={...item,r,x:item.x+dx,z:item.z+dz};if(canPlace(o,[],rm)){Object.assign(item,o);break search}}
  const q=angle(item),far=c.d/2+(t==='dartboard'?1.6:.75),x=item.x+Math.sin(q)*far,zz=item.z+Math.cos(q)*far
  return {l,item,layout:{...fresh(),items},at:[x,zz,q]}
}
const parts={
  async solo(){
    const page=await join('Proov'),things=o.things?.split(',')||Object.keys(catalog).filter(t=>useOf(t)&&(!catalog[t].colours||modelOf(t)===t))
    for(const t of things){
      const say=(w,y,m)=>ok('solo '+t,w,y,m),{l,item,layout,at}=alone(t),use=useOf(t),k=keyOf(item)
      if(use==='cups')continue // its owner's results: pair
      if(use==='billiard'||use==='poker')continue // a game with a window of its own: billiards-check.mjs
      await page.visit(l.id,layout);await page.stand(...at)
      const there=await page.evaluate(k=>home.furnishing().layout.items.some(o=>rules.keyOf(o)===k),k);if(!there){say('it has its place in the room',false,layout.items);continue}
      await until(page,()=>document.querySelector('#prompt')?.textContent?.length>2,null,1500)
      let s=await page.see();const asked=s.prompt;await page.key('KeyE',420);s=await page.see()
      if(placesOf(t).length||use==='dart'){
        say('one is on it',s.me?.k===k,[asked,s.toast]);if(!s.me)continue
        if(o.shots){await sleep(500);await page.evaluate(()=>{g.p.a+=.9;g.G.pitch=.2});await sleep(350);await page.shot(t)}
        if(use==='play'){say('the game is open',await page.evaluate(()=>test.retro.on));await page.key('Escape',400)}
        else if(use==='dart'){for(let i=0;i<3;i++){await sleep(600);await page.key('KeyE',300)}s=await page.see();say('three darts',s.state.darts[k]?.shots.length===3&&s.state.darts[k].best.length===1&&s.art.darts[0]===3,s);await page.shot(t);await page.keyboard.down('KeyS');await sleep(600);await page.keyboard.up('KeyS')}
        else if(['bath','lie','sit'].includes(use)){await page.keyboard.down('KeyS');await sleep(420);await page.keyboard.up('KeyS')}
        else await page.key('KeyE')
        await sleep(250);s=await page.see();say('up again on the floor',!s.me&&!Object.keys(s.state.users).length&&s.at[1]<.4,[s.me,s.at])
      }else if(stepsOf(t)){
        const on=()=>use==='music'?s.state.music?.v||0:s.state.on[k]?.v??(t==='neon'?1:0),first=on();say('it changes',first!==(t==='neon'?1:0),[asked,s.state]);await sleep(300)
        if(o.shots){await sleep(600);await page.shot(t)}
        for(let i=0;i<stepsOf(t)-1;i++){await page.key('KeyE');s=await page.see()}say('and is as it was',on()===(t==='neon'?1:0),s.state);if(t!=='neon')say('nothing is left of it',!s.art.live.some(q=>q.startsWith(t+'@')),s.art)
      }else{const said=await page.evaluate(k=>rules.sayings[rules.pokeOf(rules.parse(k).t)],k),told=await until(page,said=>said.some(q=>(document.querySelector('#toast')?.textContent||'').includes(q)),said,9000);say('it says something',told,[asked,(await page.see()).toast]);if(o.shots&&['feed','bell'].includes(use)){await sleep(700);await page.shot(t)}}
    }
    return page
  },
  async pair(){
    const say=(w,y,m)=>ok('pair',w,y,m),db=new DatabaseSync(o.db);db.exec('PRAGMA busy_timeout=4000')
    const a=await join('Omanik',[1000,640],()=>{const W=globalThis.WebSocket;globalThis.WebSocket=class extends W{constructor(...x){super(...x);globalThis.__ws=this}}}),who=db.prepare('SELECT who FROM money ORDER BY made DESC,rowid DESC').get().who,b=await join('Kylaline'),front=p=>p.bringToFront()
    db.prepare('UPDATE money SET cash=6000,rev=rev+1 WHERE who=?').run(who);await a.evaluate(()=>{test.estate.money=6000})
    await front(a);await a.evaluate(()=>test.enter(test.plugins.find(q=>q.id==='home')));say('at home',await until(a,()=>test.homelock.here&&home.using()&&g.w.pieces.known,null,15000))
    const L={...fresh(),items:[{t:'sofa',r:0,x:0,z:-1},{t:'bigtv',r:1,x:-5.96,z:-3,y:1},{t:'dartboard',r:1,x:-5.94,z:1,y:1.27},{t:'neon',r:3,x:5.965,z:0,y:1.6},{t:'trophyshelf',r:3,x:5.885,z:-2.5,y:1.1},{t:'fireplace',r:0,x:0,z:-4.7},{t:'aquarium',r:3,x:5.7,z:2.5},{t:'speaker',r:0,x:3,z:-4.5},{t:'bathtub',r:0,x:3,z:1}]}
    const bought=await a.evaluate(async([l,t])=>{for(const x of t)await g.w.pieces.buy(x);home.preset(l);const n=home.furnishing().layout.items.find(q=>q.t==='neon');if(n)home.using();return home.furnishing().layout.items.map(q=>q.t)},[wire(L),L.items.map(q=>q.t).filter(t=>t!=='sofa')]);say('all stand',bought.length===L.items.length,bought)
    // The neon sign gets its words in the window, and with them the home is saved.
    const [neon]=L.items.filter(q=>q.t==='neon'),k=t=>keyOf(L.items.find(q=>q.t===t))
    await a.stand(5,0,-Math.PI/2,.1);let s=await a.see();say('the owner may change the sign',/Muuda silti/.test(s.prompt),s.prompt);await a.key('KeyE',500);await a.keyboard.type('Mari <baar>');await a.shot('pair-neon-window');await a.keyboard.press('Enter');await sleep(900)
    s=await a.see();say('the words are on the wall',await a.evaluate(()=>home.furnishing().layout.items.find(q=>q.t==='neon')?.s)==='Mari baar',s);await a.shot('pair-neon')
    // The guest at the door.
    await a.evaluate(()=>test.homelock.setLock('korter',false));await sleep(600);const id=await a.evaluate(()=>g.net.id)
    const visit=async()=>{await front(b);await until(b,id=>g.net.players.find(q=>q.id===id)?.open,id,15000);await b.evaluate(async()=>{const r=await import('./homelock-rules.js');debug.teleport(r.korterDoor.x,r.korterDoor.z)});await sleep(900);await until(b,()=>debug.ready()&&!debug.landing,null,30000);await b.evaluate(id=>test.homelock.visit({id}),id);return until(b,()=>g.w.game&&test.homelock.guest&&home.using(),null,8000)}
    say('let in',await visit());await sleep(900);say('the guest has the words too',await b.evaluate(()=>home.furnishing().layout.items.find(q=>q.t==='neon')?.s)==='Mari baar')
    const both=async(what,fn,arg)=>{for(const [n,p] of [['owner',a],['guest',b]]){await front(p);say(what+' ('+n+')',await until(p,fn,arg,4000),(await p.see()).state)}},idB=await b.evaluate(()=>g.net.id)
    // Both on one sofa.
    await b.stand(.5,.2,0);await b.key('KeyE',500);s=await b.see();say('the guest sits',s.me?.k===k('sofa'),s);await front(a);await a.stand(-.5,.2,0);await a.key('KeyE',500)
    await both('two on one sofa',k=>{const u=Object.values(home.using().state.users);return u.length===2&&u.every(q=>q.k===k)&&u[0].n!==u[1].n},k('sofa'))
    await front(a);await a.evaluate(()=>{g.p.a=Math.PI;g.G.pitch=.25});await sleep(900);await a.shot('pair-sofa')
    say('the guest’s body is on the seat',await a.evaluate(id=>{const o=g.G.actors.get(id);return !!o?.body.userData.athome&&o.body.rotation.order==='YXZ'},idB))
    // The television, music, the fire: on for both, by either.
    await front(b);await b.evaluate(k=>{const n=g.net;n.send({homeuse:{set:{k:k[0],v:1}}})},[k('bigtv')]);await b.evaluate(k=>g.net.send({homeuse:{set:{k,v:2}}}),k('speaker'));await b.evaluate(k=>g.net.send({homeuse:{set:{k,v:1}}}),k('fireplace'))
    await both('all of it is on',([t,m,f])=>{const s=home.using().state;return s.on[t]?.v===1&&s.music?.v===2&&s.on[f]?.v===1&&home.using().art.facts.live.length>=4},[k('bigtv'),k('speaker'),k('fireplace')]);await sleep(600);await b.shot('pair-on')
    say('the home’s music plays',await b.evaluate(async()=>!!(await import('./plugins/home/sounds.js')).playing()))
    // The owner takes the sofa away while the guest sits there: up, on the floor.
    await front(a);await a.keyboard.down('KeyS');await sleep(450);await a.keyboard.up('KeyS');s=await a.see();say('the owner is up',!s.me&&s.at[1]<.4,s)
    await a.evaluate(()=>home.key('KeyB'));await sleep(500);if((await a.see()).win)await a.keyboard.press('Escape');await sleep(300);await a.stand(0,1.2,0,.42)
    for(let i=0;i<9;i++){await a.evaluate(()=>{const c=g.camera,v=c.position.clone().set(0,.5,-1).project(c),t=Math.tan(c.fov*Math.PI/360);g.p.a-=Math.atan(v.x*t*c.aspect)*.8;g.G.pitch-=Math.atan(v.y*t)*.8});await sleep(90)}
    await sleep(300);await a.shot('pair-aim');await a.key('Delete',700);say('the sofa is gone',await a.evaluate(()=>!home.furnishing().layout.items.some(q=>q.t==='sofa')),await a.evaluate(()=>[home.furnishing().at,home.furnishing().layout.items.length]))
    await front(b);await sleep(400);s=await b.see();say('the guest stands again',!s.me&&!Object.keys(s.state.users).length&&s.at[1]<.4,s)
    // Furnishing while in the bath: out of it.
    await front(a);await a.evaluate(()=>home.key('KeyB'));await sleep(400);await a.stand(3,2.3,0);await a.key('KeyE',600);s=await a.see();say('in the bath',s.me?.pose==='bath',s);await a.evaluate(()=>home.key('KeyB'));await sleep(500);s=await a.see();say('furnishing takes one out',!s.me&&s.at[1]<.4,s);if((await a.see()).win)await a.keyboard.press('Escape');await sleep(200);await a.evaluate(()=>home.key('KeyB'));await sleep(300)
    // Darts: one throws, the other is told so.
    await a.stand(-4.4,1,Math.PI/2);await a.key('KeyE',500);s=await a.see();say('at the line',s.me?.pose==='dart',s);await sleep(700);await a.key('KeyE',400);await front(b);await b.stand(-4.4,1.6,Math.PI/2);s=await b.see();say('the guest sees the dart',s.state.darts[k('dartboard')]?.shots.length===1&&s.art.darts[0]===1,s.state)
    await b.evaluate(k=>g.net.send({homeuse:{take:{k,n:0}}}),k('dartboard'));say('and waits for the turn',await until(b,()=>/viskab/.test(document.querySelector('#toast')?.textContent||''),null,6000),(await b.see()).toast)
    // The owner's connection breaks: nobody holds the line, and after it is back one can play on.
    await front(a);await a.evaluate(()=>{__ws.close(3000)});await sleep(300);say('the lost connection ends it',await until(a,()=>!home.using()?.me,null,9000));await sleep(2500)
    // The guest is put out when the door is locked (or the owner went): the picture and the sound of the home are gone.
    await front(b);if(!await b.evaluate(()=>!!g.w.game)){await front(a);await until(a,()=>g.net.online&&test.homelock.here,null,9000);await a.evaluate(()=>test.homelock.setLock('korter',false));await sleep(800);const again=await a.evaluate(()=>g.net.id);await front(b);await until(b,id=>g.net.players.find(q=>q.id===id)?.open,again,9000);await b.evaluate(id=>test.homelock.visit({id}),again);say('in again',await until(b,()=>g.w.game&&home.using(),null,8000));await b.evaluate(k=>g.net.send({homeuse:{set:{k,v:1}}}),k('speaker'));await sleep(700)}
    await front(a);await a.evaluate(()=>test.homelock.setLock('korter',true));await front(b);say('put out',await until(b,()=>!g.w.game,null,6000));say('no sound left',await b.evaluate(async()=>!(await import('./plugins/home/sounds.js')).playing()&&!home.using()))
    // At home again: the words are still there.
    await front(a);await a.evaluate(()=>test.exit());await sleep(500);await a.evaluate(()=>test.enter(test.plugins.find(q=>q.id==='home')));await until(a,()=>home.using()&&home.furnishing().layout.items.length>3,null,8000);say('kept by the server',await a.evaluate(()=>home.furnishing().layout.items.find(q=>q.t==='neon')?.s)==='Mari baar')
    if(b.errors.length)say('no errors',false,b.errors);await b.close();return a
  },
  async pad(){
    const page=await join('Pult',[1000,640],plug),h=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await h.press('RS',90,900);await sleep(4000) // the first seconds of a page still make shaders
    for(const t of ['sofa','dartboard','bigtv','arcade','neon']){
      const {l,item,layout,at}=alone(t),k=keyOf(item);await page.visit(l.id,layout);await page.stand(...at);await until(page,()=>document.querySelector('#prompt')?.textContent?.length>2,null,1500);await h.press('X',90,500);let s=await page.see()
      if(t==='bigtv'){say('X puts the television on',s.state.on[k]?.v===1,s);await page.shot('pad-tv')}
      else if(t==='neon')say('X puts the sign out',s.state.on[k]?.v===0,s)
      else{
        say('X · '+t,s.me?.k===k,s)
        if(t==='dartboard'){await sleep(500);await h.press('X',90,500);s=await page.see();say('X throws',s.state.darts[k]?.shots.length===1,s);await page.shot('pad-darts')}
        if(t==='arcade'){say('the game is open',await page.evaluate(()=>test.retro.on));await h.press('B',90,600)}else await h.stick(0,1,500)
        await sleep(300);s=await page.see();say('up from '+t,!s.me,s)
      }
    }
    return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m)
    for(const t of ['sofa','dartboard','bigtv','neon','hottub']){
      const {l,item,layout,at}=alone(t),k=keyOf(item);await page.visit(l.id,layout);await page.stand(...at);const tap=async(ms=500)=>{await page.locator('.act[data-key=KeyE]').first().tap();await sleep(ms)}
      await tap();let s=await page.see();if(t==='bigtv')say('a tap puts it on',s.state.on[k]?.v===1,s);else if(t==='neon')say('a tap puts it out',s.state.on[k]?.v===0,s)
      else{say('a tap · '+t,s.me?.k===k,s);if(t==='dartboard'){await sleep(600);await tap();s=await page.see();say('a tap throws',s.state.darts[k]?.shots.length===1,s)}}
      await sleep(400);await page.shot('phone-'+t);const over=await page.evaluate(()=>{const r=document.querySelector('.act[data-key=KeyE]').getBoundingClientRect();return r.height<43||r.x<0||r.right>innerWidth+1?[r.x,r.y,r.width,r.height]:null});say('the button is large enough and on the screen · '+t,!over,over)
      if(s.me&&t!=='dartboard'){await tap();say('and up',!(await page.see()).me)}
    }
    return page
  }
}
for(const k of o.only.split(',')){if(!parts[k])continue;const t=Date.now();try{const page=await parts[k]();if(page){if(page.errors.length)ok(k,'no errors',false,page.errors);await page.close()}}catch(e){bad.push(k+': '+e.stack.slice(0,400));for(const c of browser.contexts())for(const q of c.pages())await q.close()}console.log(k+' '+((Date.now()-t)/1000).toFixed(0)+' s')}
await browser.close()
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS');process.exit(bad.length?1:0)
