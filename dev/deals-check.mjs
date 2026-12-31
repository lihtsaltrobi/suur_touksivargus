// B2317: the bank's deals played in the page from the phone's Pank to the pay: the three stories, walking up to people, talking and choosing by the
// keyboard, with a finger or with a controller alone; the long ways are jumped. Each story ends once well and once badly (the server's
// luck is set, a test server only).
//   node dev/deals-check.mjs --url http://127.0.0.1:9030 [--only keys,phone,small,pad] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {people,firms,goods} from '../public/deal-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},only:{type:'string',default:'keys,phone,small,pad'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch(),plans={
  keys:{size:[1440,900],play:[['tookoda','bold',1000,true],['talupood','careful',500,true],['kohvik','bold',500,true]]},
  phone:{size:[390,844],touch:true,play:[['kohvik','careful',500,true],['tookoda','careful',200,false]]},
  small:{size:[360,740],touch:true,play:[['talupood','bold',500,false],['kohvik','bold',500,false]]},
  pad:{size:[1440,900],pad:true,play:[['talupood','bold',500,true]]}}
for(const part of o.only.split(',').filter(k=>plans[k])){
  const {size,touch,pad,play}=plans[part],ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},...touch&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})
  if(pad)await ctx.addInitScript(plug)
  const {page:p,errors}=await open({newPage:()=>ctx.newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},part)
  p.setDefaultTimeout(9000);const ev=(f,a)=>p.evaluate(f,a),h=pad&&padHand(p),ok=(what,yes,more='')=>{console.log((yes?'✓ ':'✗ ')+part+' · '+what+(more===''?'':' '+JSON.stringify(more)));if(!yes)bad.push(part+' · '+what)}
  const until=async(f,ms=9000,a)=>{for(const t=Date.now();Date.now()-t<ms;){const r=await ev(f,a);if(r)return r;await sleep(120)}return null},shot=n=>o.shots&&p.screenshot({path:o.shots+'/'+n+'-'+part+'.png'})
  await ev(async()=>{const c=await import('./cutscene.js');window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(c.active())c.stop();g.stats.health=100;g.p.input=g.net.now()},200)});await sleep(1500)
  await until(()=>!!test.deals.view,20000);if(!touch&&!pad)await p.keyboard.press('ShiftLeft') // the first key of a page is only heard
  // Money on an account: the test's own way, not a part of what is tried here.
  await ev(async()=>{const {banks}=await import('./bank-rules.js'),{purse}=await import('./purse.js'),b=banks[0];for(let i=0;i<4;i++){earning(g.stats,900,'game');await new Promise(r=>setTimeout(r,150))}debug.teleport(b.x,b.z);await new Promise(r=>setTimeout(r,2500));await purse.bank({choose:b.id});await purse.bank({deposit:3500})})
  const account=()=>ev(async()=>(await import('./purse.js')).purse.account().balance)
  ok('money on the account',await account()>3000,await account())
  const go=async(x,z)=>{await ev(([x,z])=>debug.teleport(x,z),[x,z]);await sleep(300);await until(()=>debug.ready()&&!debug.landing,60000);await sleep(900)}
  // To somebody: set down some metres away, then on one's own feet, with the keys, the finger's stick or the controller's.
  async function walk(who){
    const q=people[who],d=6;await go(q.x+Math.sin(q.a+Math.PI)*d,q.z+Math.cos(q.a+Math.PI)*d)
    const near=()=>ev(q=>Math.hypot(g.p.x-q.x,g.p.z-q.z),{x:q.x,z:q.z})
    let was=await near();const face=()=>ev(q=>{const a=Math.atan2(-(q.x-g.p.x),-(q.z-g.p.z));g.p.a=a;if('yaw' in g.p)g.p.yaw=a;test.look?.(a)},{x:q.x,z:q.z})
    for(let i=0;i<14&&await near()>2.4;i++){await face();if(pad){await h.stick(0,-1,260)}else if(touch){await ev(async()=>{dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));await new Promise(r=>setTimeout(r,260));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))})}else{await p.keyboard.down('KeyW');await sleep(260);await p.keyboard.up('KeyW')}await sleep(120)}
    if(await near()>2.7){console.log('  walked '+was.toFixed(1)+' → '+(await near()).toFixed(1)+', set down nearer');await go(q.x+Math.sin(q.a+Math.PI)*1.9,q.z+Math.cos(q.a+Math.PI)*1.9)}
  }
  const answers=()=>ev(()=>[...document.querySelectorAll('#askMenu li button,#panel #choose>button')].filter(b=>b.getClientRects().length).map(b=>b.innerText.replace(/\s+/g,' ').trim())),words=()=>ev(()=>[document.querySelector('#askSays'),document.querySelector('#choose p')].filter(e=>e?.getClientRects().length).map(e=>e.innerText).join(' '))
  async function pick(re){
    const l=await until(re=>{const l=[...document.querySelectorAll('#askMenu li button,#panel #choose>button')].filter(b=>b.getClientRects().length),i=l.findIndex(b=>new RegExp(re).test(b.innerText.replace(/\s+/g,' ')));return i<0?null:{i,text:l[i].innerText}},9000,re.source)
    if(!l){ok('an answer '+re,false,await answers());return false}
    await sleep(350)
    if(pad){for(let i=0;i<l.i;i++)await h.press('down');await h.press('A')}
    else if(touch){const b=p.locator('#askMenu li button:visible,#panel #choose>button:visible').nth(l.i);await b.tap()}
    else await p.keyboard.press(l.i<9?'Digit'+(l.i+1):'Enter')
    await sleep(600);return true
  }
  async function say(who){
    await walk(who);await until(()=>/Räägi/.test(document.querySelector('#prompt')?.textContent||''),5000)
    if(pad)await h.press('X',120);else if(touch)await p.locator('#prompt').tap().catch(()=>p.keyboard.press('KeyE'));else await p.keyboard.press('KeyE')
    const up=await until(()=>[...document.querySelectorAll('#askMenu li button,#panel #choose>button')].some(b=>b.getClientRects().length),5000);await sleep(300);if(!up)ok('talk with '+who,false,await ev(()=>document.querySelector('#prompt')?.textContent));return up
  }
  const st=()=>ev(()=>test.deals.view.open),step=async s=>!!await until(s=>test.deals.view.open?.step===s,7000,s)
  // By car: one is made beside the player, driven off and set down at the other end.
  async function drive(who){const q=people[who];await go(q.x+3,q.z+7);await ev(()=>{const {p,net,G}=g;if(p.ride)return;const id='check:'+net.id,o={type:'Estate',id,x:p.x,z:p.z,a:p.a,wear:0,tyres:0,color:0x7d3f4b,owner:net.id};net.change({['ride:'+id]:o},()=>{p.ride='Estate';G.rideId=id})});await until(()=>!!g.p.ride,6000);if(!await ev(()=>g.p.ride))ok('in a car',false)}
  for(const [firm,how,cap,well] of play){
    const f=firms[firm],name=firm+(well?'-hea':'-halb'),was=await account(),t0=Date.now()
    await go(people[f.owner].x+20,people[f.owner].z+8)
    // From the phone: Pank, Tehingud, the firm.
    await ev(()=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('bankapp')});await sleep(500)
    const row=p.locator('#bankApp [data-key="deals"]'),take=p.locator('#bankApp [data-key="take-'+firm+'"]')
    if(pad){const press=async l=>{for(let i=0;i<40&&!await l.evaluate(e=>e===document.activeElement);i++)await h.press('down');await h.press('A');await sleep(400)};await press(row);await shot('pank-'+firm);await press(take)}
    else if(touch){await row.tap();await sleep(500);await shot('pank-'+firm);await take.tap()}
    else{await row.focus();await p.keyboard.press('Enter');await sleep(500);await shot('pank-'+firm);await take.focus();await p.keyboard.press('Enter')}
    ok(firm+' taken in Pank',await step('terms'));await sleep(400);await shot('pank-oma-'+firm);await ev(()=>{if(g.phoneApp.open)g.phoneApp.toggle()});await sleep(400)
    ok(firm+' on the screen',!!await until(()=>/^Räägi/.test(g.G.objective||''),4000));ok(firm+' on the map',await ev(q=>{const d=g.w.destination;return !!d&&Math.hypot(d.x-q.x,d.z-q.z)<30},people[f.owner])||await ev(q=>Math.hypot(g.p.x-q.x,g.p.z-q.z)<46,people[f.owner]))
    await say(f.owner);await shot('omanik-'+firm);await pick(how==='bold'?/Julge/:/Ettevaatlik/);await shot('raha-'+firm);await pick(new RegExp('€'+cap+' · '));await shot('kinnitus-'+firm)
    ok(firm+' loss told before',/Läheb halvasti: kaotad €\d+/.test(await words()),(await words()).slice(0,160));await pick(/Panen raha/)
    ok(firm+' money in',!!await until(()=>test.deals.view.open?.cap>0)&&Math.abs(was-await account()-cap)<3,[was,await account()]);await shot('kokkulepe-'+firm);await pick(/Selge/)
    if(firm==='tookoda'){
      const {note}=await st(),[,hole,old,more]=note.match(/auk (\d+) mm\. Vanal rattal oli (\d+) hammast, uuel peab olema (\d+)/),want=+old+ +more+' hammast, auk '+hole+' mm'
      await say('onne');const mood=await words();await shot('mure-'+name);const l=await answers();await pick(well?new RegExp(want+'$'):new RegExp(l.map(t=>t.replace(/^\d(?=\d\d )/,'').trim()).find(t=>!t.endsWith(want))))
      ok(firm+' odds told',/Halva lõpu oht/.test(await words()),(await words()).slice(0,120));await pick(/Edasi/);await shot('kauplemine-'+name)
      const right=/Kiiresti/.test(mood)?'Maksan':/postiljon/.test(mood)?'Küsin':'Kiidan',all=['Maksan','Küsin','Kiidan'];await pick(new RegExp(well?right:all.find(a=>a!==right)));await pick(/Selge/)
      ok(firm+' wants a car',await step('load'));await drive('onne');ok(firm+' wheel in the car',await step('bring'),await ev(()=>g.p.ride));await shot('auto-'+name);await drive('rein');ok(firm+' wheel at the workshop',await step('end'))
      await ev(async()=>(await import('./rides.js')).dismount());await sleep(700)
    }
    if(firm==='talupood'){
      const {note}=await st(),[,ware,fact]=note.match(/Kaup: (.+), (.+)\.$/),good=Object.values(goods).find(q=>q.name===ware),talks=(await st()).talk
      const fit=Object.keys(good.needs).filter(k=>talks[k].text.startsWith(good.needs[k])),poor=/kunagi|telesse|võlgu|jälle räägivad/i,to=fit.find(k=>poor.test(talks[k].text)!==well),not=Object.keys(good.needs).find(k=>!fit.includes(k))
      await say(not);await shot('ostja-'+name);if(well)await pick(/Küsin enne/);else{await pick(/Pakun/);ok(firm+' a refusal',/hoopis muud/.test(await words()));await pick(/Selge/)}
      await say(to);await shot('mure-'+name);await pick(/Pakun/);await pick(/Edasi/);const l=await answers();await pick(new RegExp(well?fact+'$':l.find(t=>!t.endsWith(fact)).slice(-20)+'$'));await shot('oht-'+name);await pick(/Selge/)
    }
    if(firm==='kohvik'){
      await say('elle');const l=await answers(),t=await words();await shot('mure-'+name)
      const lines=l.map(s=>{const m=s.match(/([A-ZÕÄÖÜ][\p{L}]+) · (\d+) × €(\d+) = €(\d+)/u);return m&&{name:m[1],n:+m[2],price:+m[3],sum:+m[4]}}).filter(Boolean),came=q=>+t.match(new RegExp(q.name.toLowerCase()+' (\\d+)'))[1],i=lines.findIndex(q=>q.n!==came(q)||q.sum!==q.n*q.price),q=lines[i]
      ok(firm+' five lines to read',lines.length===5&&i>=0,l)
      if(!well){await pick(new RegExp(lines[(i+1)%5].name));await pick(/Edasi/);await pick(new RegExp(lines[(i+2)%5].name))}else await pick(new RegExp(q.name))
      ok(firm+' odds told',/Halva lõpu oht/.test(await words()),(await words()).slice(0,140));await pick(/Selge/);await say('valdek');await shot('ladu-'+name)
      const over=q.sum-came(q)*q.price,a=await answers();await pick(new RegExp(well?'€'+over+'$':a.find(s=>/Tagasi/.test(s)&&!s.endsWith('€'+over)).match(/€\d+$/)[0]+'$'));await shot('oht-'+name);await pick(/Selge/)
    }
    ok(firm+' two things '+(well?'well':'badly'),(await st())?.well===(well?2:0)&&(await st()).step==='end',[(await st())?.well,(await st())?.bad])
    await ev(l=>test.deals.test({ms:200000,luck:l}),well?.999:0);await sleep(400)
    await say(f.owner);await pick(/Vaatame/);const sum=await until(()=>test.deals.view.open?null:test.deals.view.last);await sleep(900);await shot('lopp-'+name)
    ok(firm+' ended '+(well?'well':'badly'),sum?.how===(well?'good':'bad')&&(sum.d>0)===well&&new RegExp(well?'tuli juurde':'läks kaotsi').test(await words()),sum);await pick(/Head päeva/)
    await sleep(500);ok(firm+' account',Math.abs(await account()-was-sum.d)<6,[was,await account(),sum.d]);console.log('  '+firm+' '+Math.round((Date.now()-t0)/1000)+' s')
  }
  ok('no errors',!errors.length,errors.slice(0,3));await ctx.close()
}
await browser.close();console.log(bad.length?'VIGA '+bad.length+': '+bad.join(' | '):'KORRAS');process.exit(bad.length?1:0)
