// B1967: what is asked and chosen in the world (public/question.js, public/laid-out.js), played with real keys, clicks and taps:
// the gang's table, three people by the keyboard, a price that a careless E must not pay, walking off in the middle, a shop's
// counter, the seedling stand, two by touch on a phone, and two players each with a choice of their own.
//   node dev/choices-check.mjs --url http://127.0.0.1:8670 [--shots dir] [--only crew,people,money,walk,shop,garden,touch,two,lock,farm,standup,kiosks,phone,ride,pad] [--part street,museum,house,hall,map] [--before]
// The server must run with DEBUG=1 (farm: also OFFLINE=1 and GRAFFITI_DB=:memory:). --before: only pictures, of a version that still opens the card.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},before:{type:'boolean'},part:{type:'string'},only:{type:'string',default:'crew,people,money,walk,shop,garden,touch,two,lock,farm,standup,kiosks,phone,ride,pad'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch(),errors=[],bad=[],parts=o.only.split(',')
if(o.shots)mkdirSync(o.shots,{recursive:true})
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
async function join(name,size=[1100,700],cash=900){
  const small=size[0]<900&&size[0]<=844,wrap={newPage:async a=>(await browser.newContext(small?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('pageerror',e=>errors.push(name+': '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(name+': '+m.text().slice(0,200))})
  await page.evaluate(async([name,cash])=>{
    window.g=await import('./game.js');window.__cut=await import('./cutscene.js');setInterval(()=>{if(window.__cut.active())window.__cut.stop('shots');g.stats.health=g.p.health=100;g.w.wanted=0},300)
    g.p.name=name;g.stats.money=cash
  },[name,cash])
  await page.bringToFront();return page
}
const shot=async(page,name)=>{if(o.shots)await page.screenshot({path:o.shots+'/'+name+'.png'})}
// The loading screen may come a moment after a jump and holds every key while it covers the view (loading.js); so does a story's scene.
const clear=page=>page.evaluate(()=>new Promise(r=>{let n=0;const f=()=>{n=test.loading.active||window.__cut.active()?0:n+1;n>60?r():requestAnimationFrame(f)};f()}))
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:60000,polling:300}).catch(async e=>{console.log('landing',await page.evaluate(()=>[debug.ready(),debug.landing,g.p.x,g.p.z,g.p.room]));throw e})
  await sleep(900);await clear(page);if(look)await face(page,look);await sleep(500)
}
const face=(page,[x,z])=>page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},[x,z])
// Beside a figure or place found on the page, looking at it.
const beside=async(page,q,d=1.7,side=0)=>{const a=Math.PI/2*side;await page.evaluate(([x,z])=>{Object.assign(g.p,{x,z})},[q.x+Math.sin(a)*d,q.z+Math.cos(a)*d]);await face(page,[q.x,q.z]);await sleep(900)}
const label=page=>page.evaluate(()=>{g.runPrompt();return g.G.action?.label||''})
const asked=page=>page.evaluate(()=>test.question?.open||null),things=page=>page.evaluate(()=>test.laid?.open||null)
const card=page=>page.evaluate(()=>!!document.querySelector('dialog[open]')),key=async(page,k,ms=350)=>{await page.keyboard.press(k,{delay:60});await sleep(ms)}
const money=page=>page.evaluate(()=>g.stats.money)
// The figure whose name begins with this.
const figure=(page,name)=>page.evaluate(async name=>{
  const {all}=await import('./folk.js'),{T}=await import('./art.js');let best=null
  for(const e of all)if(e.name?.startsWith(name)){const v=e.body.getWorldPosition(new T.Vector3()),d=Math.hypot(v.x-g.p.x,v.z-g.p.z);if(!best||d<best.d)best={x:v.x,y:v.y,z:v.z,d}}
  return best
},name)
const spots={Enn:async page=>page.evaluate(async()=>{const m=await import('./enn-rules.js');const s=m.enn.spot||m.enn.at||m.enn;return s.x!==undefined?{x:s.x,z:s.z}:null})}
async function crew(){
  const a=await join('Mari',[1100,700],3000),tag=Date.now().toString(36).slice(-4),send=async q=>{await sleep(350);await a.evaluate(q=>test.crew.send(q),q)}
  const h=await a.evaluate(()=>test.hideouts.list[0]);await go(a,h.x+6,h.z+18,[h.x,h.z]);await sleep(1500);await a.evaluate(()=>{g.stats.money+=1900});await sleep(1500);
  await sleep(1500);await send({make:{name:'Kilu '+tag,colour:1,sign:'kilu'}});await a.waitForFunction(()=>test.crew.view,null,{timeout:15000}).catch(async()=>console.log('no gang',await a.evaluate(()=>[g.stats.money,g.net.online,document.querySelector('#toast')?.textContent])));await send({put:1500});await a.waitForFunction(()=>test.crew.view.till===1500,null,{timeout:8000}).catch(async()=>console.log('till',await a.evaluate(()=>[g.stats.money,test.crew.view.till])))
  await send({buy:h.id});await a.waitForFunction(i=>test.crew.view.hideout===i&&test.hideouts.doorOf(i),h.id,{timeout:60000});await send({test:{job:'rest',fresh:1}});await sleep(800)
  const stand=(x,z,u,v)=>a.evaluate(([x,z,u,v])=>{const d=test.hideouts.doorOf(test.crew.view.hideout),s=Math.sin(d.a),c=Math.cos(d.a),f={x:d.x-s*8.85,z:d.z-c*8.85},at=(x,z)=>({x:f.x+x*c+z*s,z:f.z-x*s+z*c}),q=at(x,z),l=at(u,v);Object.assign(g.p,{x:q.x,z:q.z,a:Math.atan2(q.x-l.x,q.z-l.z)})},[x,z,u,v])
  await stand(0,1,0,-1.2);await sleep(4000);await stand(0,1,0,-1.2);await sleep(1500)
  if(o.before){await key(a,'e',900);await shot(a,'laud-enne');return a}
  await shot(a,'laud')
  let t=await things(a);say(t?.items.length===3,'three jobs on the table, '+t?.on+' is meant');say(!await card(a),'no card')
  const seen=new Set();for(const x of [-1.1,-.1,.95]){await stand(x,.8,x,-.6);await sleep(900);t=await things(a);seen.add(t?.on);if(x>.5)await shot(a,'laud-samm')}
  say(seen.size===3,'by stepping along the table each is meant in turn: '+[...seen])
  await key(a,'e',900);const job=await a.evaluate(()=>test.crewJob.state?.kind);say(job==='sildid','E takes the one meant: '+job);say(!await things(a),'the labels are gone')
  await a.context().close()
}
// Three people by the keyboard: one answered with a number, one by the arrows and E, one with X.
async function people(){
  const a=await join('Juku'),list=[]
  const meet=async(name,x,z,stand)=>{
    await go(a,x,z);if(stand)await a.evaluate(([x,z])=>Object.assign(g.p,{x,z}),[x,z]);let q=null;for(let i=0;i<20&&!q;i++){q=await figure(a,name);if(!q||q.d>60){q=null;await sleep(500)}}
    if(!q){say(false,name+' is there');return false}
    if(stand){await face(a,[q.x,q.z]);await sleep(900)}else for(const side of [0,2,1,3]){q=await figure(a,name);await beside(a,q,1.5,side);const l=await label(a);if(l.includes(name.split(' ').at(-1)))break}
    await key(a,'e',500);return true
  }
  for(const [name,x,z,how,stand] of await a.evaluate(async()=>{
    const out=[],at=(n,q,how,s=0)=>q&&out.push([n,q.x+2-2*s,q.z+2-2*s,how,!!s]);const s=await import('./secret-rules.js'),j=await import('./jasper-rules.js'),k=await import('./kapajev-rules.js')
    at(s.villem.name,s.villem.front,'digit',1);at('Jasper',j.spot||j.site||j.home||j.places?.[0],'arrows');at('Kapajev',k.spot||k.site,'x');return out
  })){
    if(!await meet(name,x,z,stand))continue
    if(o.before){await shot(a,name.split(' ')[0].toLowerCase()+'-enne');await key(a,'Escape');continue}
    const q=await asked(a);say(!!q&&!await card(a),name+' asks in the street: '+(q?.title+' | '+q?.answers.join(' / ')));if(!q){console.log(name,x,z,await a.evaluate(()=>[g.p.x,g.p.z,g.p.ride,g.p.room,g.G.action?.label,document.querySelector('dialog[open]')?.textContent.slice(0,120),test.question.whoIs('Vana Villem')?.name]));await shot(a,'viga-'+how);await key(a,'Escape');continue}
    await shot(a,name.split(' ')[0].toLowerCase());list.push(name)
    if(how==='digit'){await key(a,'1',500);say((await asked(a))?.text!==q.text,name+': 1 answers')}
    if(how==='arrows'){const was=q.on;await key(a,'ArrowDown');const now=(await asked(a))?.on;say(q.answers.length<2||now!==was,name+': the arrow marks another ('+was+' → '+now+')');await key(a,'ArrowUp');await key(a,'e',500);say((await asked(a))?.text!==q.text,name+': E takes the marked one')}
    await key(a,'x');say(!await asked(a)&&!await a.evaluate(()=>g.ui.modal),name+': X is a no')
  }
  say(list.length===3||o.before,'three people were spoken to');await a.context().close()
}
// The plane tickets: the first answer costs, so E alone buys nothing.
async function cost(){
  const a=await join('Rein'),d=await a.evaluate(async()=>{const m=await import('./flight-rules.js');return m.desk||m.kiosk});await go(a,d.x,d.z+5,[d.x,d.z])
  let q=null;for(let i=0;i<30&&!q;i++){q=await figure(a,'Piletimüüja');await sleep(500)}
  for(const side of [0,1,2,3]){await beside(a,q||d,2.2,side);if(/Lennupiletid/.test(await label(a)))break}
  await key(a,'e',400);if(o.before){await shot(a,'pilet-enne');return}
  const was=await money(a),c=await asked(a);say(/€/.test(c?.answers[0]||''),'the first answer costs: '+c?.answers[0]);say(c?.on===-1,'nothing is marked');await shot(a,'pilet')
  await key(a,'e',400);say(await money(a)===was&&!!await asked(a),'one more E pays nothing');say((await asked(a))?.on===0,'it only marks the first')
  await key(a,'x');say(!await asked(a)&&await money(a)===was,'X: nothing was paid')
  await key(a,'e',500);await key(a,'e',400);await key(a,'e',900);say(await money(a)<was,'marked and E again: paid €'+(was-await money(a)));await a.context().close()
}
async function walk(){
  const a=await join('Kati'),s=await a.evaluate(async()=>(await import('./secret-rules.js')).villem.front);await go(a,s.x,s.z);await a.evaluate(s=>{Object.assign(g.p,s);g.p.a=Math.atan2(s.x-34.26,s.z+250.28)},s);await sleep(1200);await key(a,'e',500);say(!!await asked(a),'asked by '+(await asked(a))?.title)
  const from=await a.evaluate(()=>[g.p.x,g.p.z,g.p.a]);await a.keyboard.down('s');await sleep(300);await shot(a,'eemale')
  const mid=await a.evaluate(()=>[g.p.x,g.p.z]);console.log('went',Math.hypot(mid[0]-from[0],mid[1]-from[1]).toFixed(2));say(Math.hypot(mid[0]-from[0],mid[1]-from[1])>.3&&!!await asked(a),'one walks while asked');await sleep(3500);await a.keyboard.up('s')
  say(!await asked(a)&&!await a.evaluate(()=>g.ui.modal),'walked off: it is closed');await a.context().close()
}
async function shop(){
  const a=await join('Tiit');await go(a,-56.95,-410,[-56.95,-418]);await a.evaluate(()=>test.shops.visit('kribu'));await sleep(2500)
  await a.evaluate(()=>{Object.assign(g.p,{x:-1.2,z:-2,a:0})});await sleep(900);if(o.before){await key(a,'e',700);await shot(a,'pood-enne');return}
  const was=await money(a);await shot(a,'pood');const seen=new Set()
  for(let x=-1.9;x<=1.9;x+=.2){await a.evaluate(x=>{Object.assign(g.p,{x,z:-2,a:0})},x);await sleep(300);seen.add((await things(a))?.on)}
  const all=(await things(a)).items.map(i=>i.id);say(all.every(i=>seen.has(i)),'by stepping along the counter all '+all.length+' are meant; not: '+all.filter(i=>!seen.has(i)))
  await a.evaluate(()=>{Object.assign(g.p,{x:-1.9,z:-2,a:0})});await sleep(900);const t=await things(a)
  await key(a,'e',500);say(await money(a)===was&&(await things(a)).armed,'the first E only asks: '+t.on);await shot(a,'pood-kindel');await key(a,'e',900);say(was-await money(a)>0,'the second pays €'+(was-await money(a)));await a.context().close()
}
// B1972: one's own turn at the morning ring: Tabeli-Tiiu asks, the ring is seen, three answers go to the server.
async function standup(size){
  const a=await join('Tiina',Array.isArray(size)?size:undefined),tag=Array.isArray(size)?'-'+size[0]:'',c=await a.evaluate(()=>test.standup.centre);await a.evaluate(()=>test.standup.hold?.(4));await go(a,c.x+4,c.z+3,[c.x,c.z]);await a.evaluate(()=>test.standup.hold?.(4))
  await a.waitForFunction(()=>test.standup.crew.filter(k=>k.seen).length>5,null,{timeout:20000}).catch(()=>{});
  await a.evaluate(()=>{const t=test.standup.crew.find(k=>k.who==='T'),c=test.standup.centre,d=Math.hypot(t.x-c.x,t.z-c.z);Object.assign(g.p,{x:c.x-(t.x-c.x)/d*2.6,z:c.z-(t.z-c.z)/d*2.6});g.p.a=Math.atan2(g.p.x-t.x,g.p.z-t.z)});await sleep(1500)
  say(/koosolekul/.test(await label(a)),'E in the ring: '+await label(a));if(tag)await a.locator('#pad .act').first().tap().then(()=>sleep(900));else await key(a,'e',700)
  for(let i=0;i<3;i++){const q=await asked(a);say(q?.title.includes((i+1)+'/3')&&q.bubble&&!await card(a),'turn '+(i+1)+': '+q?.title+' '+q?.text);await shot(a,'koosolek-'+(i+1)+tag);if(tag)await a.locator('#choose button').nth(i).tap().then(()=>sleep(700));else await key(a,String(i+1),700)}
  say(!await asked(a)&&!await card(a),'nothing is left open');await sleep(1200);await shot(a,'koosolek-parast'+tag);await a.context().close()
}
// B1983: a finger on the first thing of a counter slid to the last means each on the way, with its name and those beside it;
// a tap on a thing itself (not on its name) means it, two more taps pay.
async function slide(a,id){
  const c=await a.context().newCDPSession(a),touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  const list=async()=>Object.entries((await things(a)).at).map(([id,[x,y]])=>({id,x,y})).sort((p,q)=>p.x-q.x),l=await list(),W=await a.evaluate(()=>[g.p.a,innerWidth]);if(l.length<2)return say(false,id+': too few things on the screen')
  const seen=new Set(),near=new Set(),t0=Date.now();const Y=l.filter(q=>!/^chat/.test(q.id)).at(-1).y;await touch('touchStart',l[0].x,Y)
  for(let x=l[0].x;x<=l.at(-1).x+1;x+=6){await touch('touchMove',x,Y);await sleep(40);const n=await a.evaluate(()=>[test.laid.open?.on,[...document.querySelectorAll('#laid button:not(.dot) b')].map(b=>b.textContent)]);seen.add(n[0]);for(const k of n[1])near.add(k)}
  await sleep(120);await shot(a,'libista-'+id+'-'+W[1]);await touch('touchEnd')
  const not=l.filter(q=>!seen.has(q.id)&&!/^chat/.test(q.id)).map(q=>q.id),t=await things(a);say(!not.length,id+': one slide of the finger means '+seen.size+' of '+l.length+(not.length?', not '+not:'')+'; names read on the way '+near.size+' of '+t.items.length+', '+(Date.now()-t0)+' ms')
  say(t.on===l.at(-1).id&&!t.armed&&Math.abs(await a.evaluate(()=>g.p.a)-W[0])<.01,id+': the last stays meant, nothing is asked, the view did not turn')
  // The thing itself: its place on the screen where no name lies.
  await sleep(300);const goods=(await list()).filter(q=>!/^chat/.test(q.id)),free=await a.evaluate(q=>q.filter(k=>document.elementFromPoint(k.x,k.y+8)?.id==='game').map(k=>k.id),goods),k=goods.find(q=>free.includes(q.id)&&q.id!==t.on)
  if(!k)return console.log('     '+id+': every thing lies under a name or a button')
  await a.touchscreen.tap(k.x,k.y+8);await sleep(300);say((await things(a))?.on===k.id,id+': a tap on the thing itself means '+k.id)
}
// The wares of the kiosks in the street, of the shops in houses of their own, of the coach station and of the shops of the map.
async function kiosks(size){
  const a=await join('Kioski',Array.isArray(size)?size:undefined),tag=Array.isArray(size)?'-'+size[0]:''
  const buy=async(id,places)=>{
    let t=null;const seen=new Set();for(const q of places){await a.evaluate(q=>Object.assign(g.p,q),q);await sleep(450);t=await things(a);if(t)seen.add(t.on)}
    if(!seen.size)return say(false,id+': nothing laid out; E: '+await label(a))
    await a.evaluate(q=>Object.assign(g.p,q),places[places.length>>1]);await sleep(900);t=await things(a);await shot(a,'lett-'+id+tag)
    const all=t.items.filter(i=>!/^chat/.test(i.id)).map(i=>i.id),not=all.filter(i=>!seen.has(i)),dots=await a.evaluate(()=>[document.querySelectorAll('#laid button').length,document.querySelectorAll('#laid button.dot').length])
    say(!not.length,id+': '+all.length+' things, each meant on the way along'+(not.length?', not: '+not:'')+'; dots '+dots[1]+' of '+dots[0])
    if(tag)await slide(a,id)
    await a.evaluate(()=>{g.stats.snack=null;g.stats.money=900});await sleep(500);const was=await money(a);await key(a,'e',600);const one=await money(a);await key(a,'e',1100);say(one===was&&await money(a)<was,id+': the first E asks, the second pays €'+(was-await money(a)));await a.evaluate(()=>{g.stats.snack=null})
  }
  const along=(q,a0,b0,front,n=9)=>Array.from({length:n},(_,i)=>{const u=a0+(b0-a0)*i/(n-1);return {x:q.x+u*Math.cos(q.a)+front*Math.sin(q.a),z:q.z-u*Math.sin(q.a)+front*Math.cos(q.a),a:q.a}})
  if(!o.part||/street/.test(o.part))for(const [id,x0,x1] of [['part',-1.3,1.3],['putka',-1,1],['raim',-1.3,1.3],['soorik',-.7,1.7]]){
    const s=await a.evaluate(id=>{const s=test.shops.list.find(s=>s.id===id);return {x:s.x,z:s.z,a:s.a}},id);await go(a,s.x+3*Math.sin(s.a),s.z+3*Math.cos(s.a));const f=await a.evaluate(id=>{const f=test.shops.fronts[id];return f&&{x:f.x,z:f.z,a:f.a}},id);if(!f){say(false,id+' is there');continue}
    await buy(id,along(f,x0,x1,.7))
  }
  if(!o.part||/museum/.test(o.part))for(const id of ['kolu','lau']){const f=await a.evaluate(async id=>(await import('./vabaohu-place.js')).tills[id],id);await go(a,f.x+2,f.z+2);await buy(id,along(f,-1.1,1.1,.6))}
  if(!o.part||/house/.test(o.part))for(const id of ['rita','puhvet','raeapteek']){await go(a,488,1300);await a.evaluate(id=>test.shops.visit(id),id);await sleep(2500);await buy(id,Array.from({length:20},(_,i)=>({x:-1.9+i*.2,z:-2,a:0})));await a.evaluate(()=>test.exit());await sleep(800)}
  if(!o.part||/hall/.test(o.part)){await go(a,488,1300);await a.evaluate(()=>test.busstationHall.enter());await sleep(3500);await buy('ootepaus',Array.from({length:9},(_,i)=>({x:.6+i*.4,z:4.05,a:Math.PI})));await buy('ootekohvik',Array.from({length:15},(_,i)=>({x:23.4,z:-.7+i*.2,a:-Math.PI/2})));await a.evaluate(()=>test.exit());await sleep(800)}
  if(!o.part||/map/.test(o.part))for(const shop of ['toit','kiosk','apteek','pagar','alko']){
    await go(a,488,1300);const l=await a.evaluate(async shop=>{const R=await import('./shop-room-rules.js');(await import('./rooms.js')).enter((await import('./places.js')).visit({id:-780,name:'Pood Test',kind:'pood',type:'Pood',shop}));const l=R.layout(shop,R.sizes[0]);return {till:l.till,ware:R.wareRow(l)}},shop);await sleep(2800)
    const {x0,x1,z0,z1}=l.till,turned=l.ware.a!==0,n=14
    await buy('kaart-'+shop,Array.from({length:n},(_,i)=>{const u=l.ware.row.from+(l.ware.row.to-l.ware.row.from)*i/(n-1);return turned?{x:x1-.35,z:l.ware.z+u,a:-Math.PI/2}:{x:l.ware.x+u,z:z0+.4,a:0}}))
    await a.evaluate(()=>test.exit());await sleep(800)
  }
  await a.context().close()
}
// Asked at the wheel and in a boat (no conversation of the game does so by itself today: the question is opened by script):
// W goes on driving, the digit answers.
async function ride(){
  const a=await join('Roolis');await go(a,488,1300);const ask=()=>a.evaluate(()=>{window.__said=null;g.ui.choose('Küsimus sõidul','Kas pöörame vasakule?',[['Jah',()=>{window.__said='jah'}],['Ei',()=>{window.__said='ei'}]],{here:true})})
  for(const kind of ['auto','paat']){
    if(kind==='auto')await a.evaluate(()=>{const t=g.town.current(g.p.x,g.p.z),w=t.ways.find(w=>w.width>=7&&w.line.length>1),[q,r]=w.line;Object.assign(g.p,{x:(q[0]+r[0])/2,z:(q[1]+r[1])/2,a:Math.atan2(q[0]-r[0],q[1]-r[1]),ride:'Car',color:0x2f7ad0,speed:0})})
    else{await a.evaluate(()=>{g.p.ride=null});const l=await a.evaluate(()=>{const l=test.boats.landings[0];return {id:l.id,x:l.step.x-2,z:l.step.z-2}});await go(a,l.x+2,l.z+2);await a.evaluate(id=>test.boats.board('jaht',id),l.id);await sleep(2500);if(!await a.evaluate(()=>!!g.G.boat)){say(false,'no boat boarded');continue}}
    await sleep(1200);await ask();await sleep(300);say(!!await asked(a)&&!await card(a),kind+': asked')
    const pos=()=>a.evaluate(()=>g.G.boat?[g.G.boat.x??g.p.x,g.G.boat.z??g.p.z]:[g.p.x,g.p.z]),was=await pos();await a.keyboard.down('KeyW');await sleep(1500);await shot(a,'sidul-'+kind);const still=!!await asked(a);await a.keyboard.up('KeyW');const now=await pos()
    say(Math.hypot(now[0]-was[0],now[1]-was[1])>1.5&&still,kind+': W drives on '+Math.hypot(now[0]-was[0],now[1]-was[1]).toFixed(1)+' m and the question stays: '+still)
    await key(a,'2');say(await a.evaluate(()=>window.__said)==='ei'&&!await asked(a),kind+': the digit answers')
  }
  await a.context().close()
}
// A made-up gamepad in place of navigator.getGamepads: the D-pad marks, the cross takes, the circle is a no, the stick walks.
async function pad(){
  const a=await join('Pult'),s=await a.evaluate(()=>{const q=test.codriver.posts[0];return {x:q.x-1.7*Math.sin(q.a),z:q.z-1.7*Math.cos(q.a),fx:q.x,fz:q.z}})
  await a.evaluate(()=>{const b=Array.from({length:17},()=>({pressed:false,touched:false,value:0}));window.__pad={id:'Made-up Pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b,get timestamp(){return performance.now()}};navigator.getGamepads=()=>[window.__pad,null,null,null];const e=new Event('gamepadconnected');e.gamepad=window.__pad;dispatchEvent(e)})
  const push=async(i,ms=500)=>{await a.evaluate(i=>{const b=__pad.buttons[i];b.pressed=b.touched=true;b.value=1},i);await sleep(130);await a.evaluate(i=>{const b=__pad.buttons[i];b.pressed=b.touched=false;b.value=0},i);await sleep(ms)}
  await go(a,s.x,s.z);await sleep(1500);const stand=()=>a.evaluate(s=>{Object.assign(g.p,{x:s.x,z:s.z});g.p.a=Math.atan2(s.x-s.fx,s.z-s.fz)},s);await stand();await sleep(900);await label(a)
  await push(0);if(!await asked(a)){await push(2)}let q=await asked(a);say(!!q,'✕ (or □) at '+(q?.title||'nobody')+' opens the question');await shot(a,'pult')
  const on=q?.on;await push(13);say((await asked(a))?.on===on+1,'D-pad down: answer '+on+' → '+(await asked(a))?.on);await push(12);say((await asked(a))?.on===on,'D-pad up: back to '+(await asked(a))?.on)
  const w=await a.evaluate(()=>[g.p.x,g.p.z]);await a.evaluate(()=>{__pad.axes[1]=1});await sleep(700);const w2=await a.evaluate(()=>{__pad.axes[1]=0;return [g.p.x,g.p.z]});say(Math.hypot(w2[0]-w[0],w2[1]-w[1])>.5,'the stick walks while asked: '+Math.hypot(w2[0]-w[0],w2[1]-w[1]).toFixed(1)+' m')
  await push(1);say(!await asked(a),'○ closes it');await stand();await sleep(600);await label(a);await push(0);if(!await asked(a))await push(2);q=await asked(a);await push(0,700);say(q&&(await asked(a))?.text!==q.text,'✕ takes the marked answer of '+q?.title);if(await asked(a))await push(1)
  await push(1);const st=await a.evaluate(()=>test.garden.world(test.garden.stand));await go(a,st.x+1.35,st.z,[st.x,st.z]);await sleep(900);const was=await money(a),t=await things(a);await push(0,600);if(!(await things(a))?.armed)await push(2,600);say((await things(a))?.armed,'laid out things: ✕ asks for '+t?.on);await push(0,900);if(await money(a)===was)await push(2,900);say(await money(a)<was,'and pays')
  await a.context().close()
}
async function garden(){
  const a=await join('Mall'),s=await a.evaluate(()=>test.garden.world(test.garden.stand));await go(a,s.x+3,s.z+1,[s.x,s.z])
  for(const [dx,dz] of [[1.35,0]]){await a.evaluate(([x,z])=>Object.assign(g.p,{x,z}),[s.x+dx,s.z+dz]);await face(a,[s.x,s.z]);await sleep(2000);if((o.before?/Aiataimed/.test(await label(a)):await things(a))&&dx>0)break}
  if(o.before){await key(a,'e',700);await shot(a,'aed-enne');return}
  const t=await things(a);say(t?.items.length===6,'six things on the stand: '+t?.items.map(i=>i.name).join(', '));await shot(a,'aed')
  const was=await money(a);await key(a,'e',500);await key(a,'e',700);say(await money(a)<was,'bought with the second E');await a.context().close()
}
// Two by touch, on a phone held upright, then across.
async function touch(){
  for(const [size,tag] of [[[390,844],'pusti'],[[844,390],'pikali']]){
    const a=await join('Fon',size),s=await a.evaluate(async()=>(await import('./secret-rules.js')).villem.front)
    await go(a,s.x,s.z);await sleep(1500);await a.evaluate(s=>{Object.assign(g.p,s);g.p.a=Math.atan2(s.x-34.26,s.z+250.28)},s);await sleep(900);await label(a)
    await a.locator('#pad .act').first().tap().catch(e=>say(false,'the yellow button: '+e.message.slice(0,80)));await sleep(600);if(o.before){await shot(a,'telefon-'+tag+'-enne');await a.context().close();continue}
    const q=await asked(a);say(!!q,tag+': '+q?.title+' asks');await shot(a,'telefon-'+tag)
    const fits=await a.evaluate(()=>[...document.querySelectorAll('#askMenu button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b}));say(fits,tag+': each answer is on the screen and free')
    await a.locator('#choose button').first().tap();await sleep(500);say((await asked(a))?.text!==q?.text,tag+': a tap answers');if(await asked(a)){await a.locator('#askMenu .no').tap();await sleep(300)}say(!await asked(a),tag+': × is a no')
    const st=await a.evaluate(()=>test.garden.world(test.garden.stand));await go(a,st.x+1.5,st.z,[st.x,st.z]);await sleep(800);let t=await things(a);say(!!t,tag+': the seedling stand');await shot(a,'aed-'+tag)
    const was=await money(a),other=t?.items.find(i=>i.id!==t.on)?.id
    if(other){const tap=()=>a.evaluate(n=>[...document.querySelectorAll('#laid button')].find(b=>b.firstChild.textContent===n).getBoundingClientRect().toJSON(),t.items.find(i=>i.id===other).name).then(r=>a.touchscreen.tap(r.x+r.width/2,r.y+r.height/2))
      await tap();await sleep(300);say((await things(a)).on===other&&await money(a)===was,tag+': a tap means '+other);await tap();await sleep(500);say(await money(a)===was,tag+': the second asks for the money');await tap();await sleep(600);say(await money(a)<was,tag+': the third pays')}
    await a.context().close()
  }
}
async function two(){
  const a=await join('Üks'),s=await a.evaluate(async()=>(await import('./secret-rules.js')).villem.front),b=await join('Kaks')
  for(const [q,side] of [[a,0],[b,1]]){await q.bringToFront();await go(q,s.x,s.z);await q.evaluate(([s,k])=>{Object.assign(g.p,{x:s.x-k*1.2,z:s.z-k*.8});g.p.a=Math.atan2(g.p.x-34.26,g.p.z+250.28)},[s,side]);await sleep(900)
    if(!side){await key(q,'e',500);console.log('first:',(await asked(q))?.title,await q.evaluate(()=>[g.p.x,g.p.z,g.G.action?.label,g.ui.modal].join()))}else{await q.evaluate(()=>{g.ui.choose('Vana Villem','„Tere!“',[['Tere',()=>{}],['Head aega',()=>{}]])});await sleep(400)}} // so near each other E would rob the other player
  say(!!await asked(a)&&!!await asked(b),'both are asked at once'+(await asked(b)?'':': '+JSON.stringify(await b.evaluate(()=>[g.p.x,g.p.z,g.G.action?.label,g.ui.modal]))));await shot(b,'kaks');await key(b,'x');say(!!await asked(a)&&!await asked(b),'the no of one leaves the other’s');await a.bringToFront();await key(a,'1',500);say(true,'the first answers: '+((await asked(a))?.text||'closed').slice(0,50));await a.context().close();await b.context().close()
}
// The mouse stays caught while one is asked, turns the view, and its wheel marks another answer.
async function lock(){
  const a=await join('Mihkel');const j=await a.evaluate(async()=>(await import('./jasper-rules.js')).spot);await go(a,j.x+2,j.z+2)
  for(const side of [0,2,1,3]){await beside(a,await figure(a,'Jasper'),1.5,side);if(/Jasper/.test(await label(a)))break}
  const held=()=>a.evaluate(()=>!!document.pointerLockElement);await a.mouse.click(550,300,{delay:80});await sleep(1500);if(!await held())console.log(await a.evaluate(async()=>{const e=document.elementFromPoint(550,300);let r='';try{await document.querySelector('#game').requestPointerLock()}catch(x){r=x.message}return [e.id,e.tagName,g.ui.modal,r,!!document.pointerLockElement,document.hasFocus()].join()}));say(await held(),'the mouse is caught')
  await key(a,'e',600);say(!!await asked(a)&&await held(),'asked, and still caught');const from=await a.evaluate(()=>g.p.a);await a.mouse.move(650,300,{steps:5});await sleep(300);say(Math.abs(await a.evaluate(()=>g.p.a)-from)>.02,'one looks round')
  const was=(await asked(a))?.on;await a.mouse.wheel(0,120);await sleep(300);say((await asked(a))?.on!==was,'the wheel marks another');await key(a,'x',400);say(!await asked(a),'X closed it');say(await held(),'and the mouse is still caught');await a.context().close()
}
// One player puts goods on the own farm stall, another buys them there.
async function farm(){
  const a=await join('Talu'),b=await join('Ostja'),n=3,s=await a.evaluate(i=>test.trade.stall(i),n) // the last plot, free on a new server
  for(const q of [a,b]){await q.bringToFront();await go(q,s.x,s.z-1);await sleep(2500)}
  await a.evaluate(async()=>(await import('./farm.js')).lapitalu.send({claim:3}));await sleep(1500);await a.evaluate(()=>test.trade.give('kartulid',4));await sleep(1200);await a.evaluate(()=>test.trade.put('kartulid',3,Math.ceil(test.trade.price('kartulid'))));await sleep(1500);await a.evaluate(()=>{g.p.x+=14;g.p.z-=14});await sleep(600)
  await b.evaluate(s=>{Object.assign(g.p,{x:s.x,z:s.z})},s);await b.evaluate(()=>test.trade.look());await sleep(1500);await b.evaluate(async()=>{const {world}=await import('./farm-rules.js'),{stallAt}=await import('./farm-trade-rules.js'),q=stallAt(3),o=world(q.x,q.z);g.p.a=Math.atan2(g.p.x-o.x,g.p.z-o.z)});await sleep(1500)
  const t=await things(b);if(!t)console.log(JSON.stringify([await label(b),await b.evaluate(()=>[test.trade.view?.stalls,g.p.x,g.p.z]),await a.evaluate(()=>[test.trade.last,test.trade.have('kartulid')])]));say(!!t,'the heap on the stall: '+t?.items.map(i=>i.name+' '+i.line));await shot(b,'talulett');const was=await money(b);await key(b,'e',500);say(await money(b)===was,'the first E pays nothing');await key(b,'e',1500);say(await money(b)<was,'the second pays €'+(was-await money(b)))
  await a.context().close();await b.context().close()
}
const phone=async()=>{for(const s of [[390,844],[844,390]]){if(!o.part||/standup/.test(o.part))await standup(s);await kiosks(s)}}
const all={standup,kiosks,phone,ride,pad,crew,people,money:cost,walk,shop,garden,touch,two,lock,farm}
for(const k of parts){console.log('--',k);try{await all[k]()}catch(e){say(false,k+': '+e.message.slice(0,300))}for(const c of browser.contexts())await c.close()}
console.log(errors.length?'page errors:\n'+[...new Set(errors)].slice(0,12).join('\n'):'no page errors');console.log(bad.length?bad.length+' BAD':'all ok');await browser.close();process.exit(bad.length||errors.length?1:0)
