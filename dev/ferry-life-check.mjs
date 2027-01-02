// B2421: plays the things to do aboard an island ferry as a player would, with one input or two players, on a ferry that sails.
//   node dev/ferry-life-check.mjs --url http://127.0.0.1:8696 --hand keys|touch|pad [--line 0] [--two] [--shots dir] [--renderer own|webgl] [--only cafe,rail]
// Each thing: the player is put beside it on the moving deck, its prompt must come, the hand does it, the page must show it done.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {layout} from '../public/ferry-rules.js'
import * as R from '../public/ferry-life-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8696'},hand:{type:'string',default:'keys'},line:{type:'string',default:'0'},two:{type:'boolean'},shots:{type:'string'},renderer:{type:'string',default:'own'},only:{type:'string'},at:{type:'string',default:'60'},size:{type:'string'},season:{type:'string',default:'summer'},time:{type:'string',default:'13:00'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now();let bad=0
const say=(what,ok,more='')=>{if(!ok)bad++;console.log((ok?'ok   ':'VIGA ')+((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s  '+what+(more?'  · '+more:''))}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:o.renderer==='own'}),line=+o.line,size=line<2?'big':'small',L=layout(size),touch=o.hand==='touch',dims=o.size?o.size.split('x').map(Number):touch?[844,390]:[1280,720]
async function join(name,how){
  const from=how==='touch'?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser
  const {page,errors,logs}=await open(from,o.url,{size:dims,season:o.season,time:o.time,weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,...how==='pad'&&{init:plug}},name)
  page.setDefaultTimeout(20000)
  await page.evaluate(async line=>{
    window.g=await import('./game.js');window.fr=await import('./ferry-rules.js');const c=await import('./cutscene.js')
    setInterval(()=>{if(c.active())c.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    g.stats.money=Math.max(g.stats.money,80)
  },line)
  const q={page,errors,logs,how,pad:how==='pad'&&padHand(page)}
  q.until=async(e,ms=9000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  q.prompt=()=>page.evaluate(()=>(g.G.action?.label||'')+'')
  q.use=async()=>{if(q.pad)return q.pad.press('X',100,200);if(how==='touch'){const b=await page.$('#pad .act,.act[data-key="KeyE"]');const r=b&&await b.boundingBox();if(r)return page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)}return page.keyboard.press('KeyE',{delay:70})}
  q.coin=async()=>{if(q.pad)return q.pad.press('Y',100,200);if(how==='touch'){const ok=await page.evaluate(()=>{const b=[...document.querySelectorAll('#pad button')].find(b=>/⋯|…/.test(b.textContent)&&b.getClientRects().length);if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});if(!ok)return;await page.touchscreen.tap(...ok);await sleep(1300);await page.getByText('münt merre').last().tap({timeout:4000}).catch(e=>console.log('tap',String(e).slice(0,300)));return}return page.keyboard.press('KeyF',{delay:70})}
  q.walk=async ms=>{if(q.pad)return q.pad.stick(0,-1,ms);if(how==='touch'){q.cdp||=await page.context().newCDPSession(page);const r=await page.locator('#pad .stick').first().boundingBox(),x=r.x+60,y=r.y+r.height-90,f=(type,...touchPoints)=>q.cdp.send('Input.dispatchTouchEvent',{type,touchPoints});await f('touchStart',{x,y});await sleep(60);await f('touchMove',{x,y:y-55});await sleep(ms);return f('touchEnd')}await page.keyboard.down('KeyW');await sleep(ms);await page.keyboard.up('KeyW')}
  // Aboard the ferry of the line that has sailed some `at` seconds by the real clock (the server lets the horn blow by it).
  q.board=async(at,k)=>{
    for(;;){
      const r=await page.evaluate(([line,at,k])=>{
        const l=fr.lines[line],t=g.net.now()/1000,list=l.ships.map((_,k)=>fr.ferry(l,k,t)).filter(s=>k==null?s.doing==='merel'&&l.sail-s.arrives>at&&s.arrives>190:s.k===k);if(!list.length)return null
        const s=list.sort((a,b)=>b.arrives-a.arrives)[0];window.shipK=s.k;debug.teleport(s.x,s.z,s.a);return {k:s.k,left:Math.round(s.arrives)}
      },[line,at,k]);if(r){console.log('ferry',JSON.stringify(r));return r.k}await sleep(2000)
    }
  }
  q.put=(u,v,y,a)=>page.evaluate(async([u,v,y,a])=>{const l=test.ferryLife;l.end(false);l.put(u,v,y,a);g.G.promptAt=0;g.net.update()},[u,v,y+.06,a])
  q.pic=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+[o.hand,...o.renderer==='webgl'?['webgl']:[],...o.two?['kahekesi']:[],n].join('-')+'.png'})}
  // On this crossing's deck, whatever tile comes.
  q.aboard=async()=>{
    for(let i=0;i<60;i++){await page.evaluate(line=>{const s=fr.ferry(fr.lines[line],shipK,g.net.now()/1000);if(!test.ferries.aboard){g.p.x=s.x;g.p.z=s.z;g.p.y=test.ferries.sea+s.deck+.1}},line);if(await q.until('!!test.ferryLife.mate()&&debug.ready()&&!debug.landing&&document.querySelector("#loading")?.hidden!==false',1000))return true}
    return false
  }
  return q
}
const only=o.only?.split(','),want=n=>!only||only.includes(n)
let code=0
try{
  const a=await join('Praami Paul',o.hand),k=await a.board(+o.at);say('aboard at sea',await a.aboard(),JSON.stringify(await a.page.evaluate(()=>({at:test.ferryLife.at(),doing:test.ferries.aboard?.doing,own:test.renderer?.name}))))
  const b=o.two&&await join('Meri Mari','keys');if(b){await b.board(0,k);say('the second is aboard',await b.aboard());await a.until('g.w.others.some(q=>q.sea)')}
  await sleep(5000)
  const does=async(name,at,label,done,{more=async()=>{},pic=true,view}={})=>{
    await a.put(...at);const ok=await a.until(`(${label}).test(g.G.action?.label||'')`,6000);say(name+': the prompt',ok,await a.prompt());if(!ok){await a.pic(name+'-viga');return false}
    await a.use();const r=await a.until(done,7000);say(name+': done',r);await more();if(pic)await a.pic(name);return r
  }
  const S=L.decks.sun,H=L.decks.lounge,b2=L.beam/2
  if(size==='big'&&want('cafe')){
    await does('kohvik',[7,2.25,H,R.facing(0,-1)],'/€/','!!test.laid.open?.armed||!!g.stats.snack',{pic:false});await a.pic('kohvik-lett');await sleep(450) // the second E pays only 350 ms after the first (laid-out-rules.js)
    await a.use();say('food in the hand',await a.until('!!g.stats.snack'),JSON.stringify(await a.page.evaluate(()=>({money:g.stats.money,snack:g.stats.snack}))));await sleep(500);await a.pic('kohvik-ostetud')
  }
  if(want('seat')){
    const q=size==='big'?R.seats(size).find(q=>q.kind==='tool'&&q.u>20&&q.v>0):R.seats(size)[0];let taken=q
    for(const k of R.seats(size).filter(k=>k.kind===(size==='big'?'tool':'pink')))if(!(await a.page.evaluate(([u,v])=>{const s=test.ferryLife.mate(),R=test.ferryLife.rules;return R.kept(s.size,s.id+'@'+Math.round(s.departs),fr.lines[s.line].sail).some(o=>Math.hypot(o.u-u,o.v-v)<.6)},[k.u,k.v]))){taken=k;break}
    await does('iste',[taken.out.u,taken.out.v,taken.out.y,R.facing(0,1)],'/Istu/','test.ferryLife.busy?.w==="seat"&&!!g.p.bench',{more:()=>sleep(1500)})
    const was=await a.page.evaluate(()=>test.ferryLife.at());await sleep(2500);const is=await a.page.evaluate(()=>test.ferryLife.at());say('the seat holds on a moving ship',Math.hypot(is.u-was.u,is.v-was.v)<.02,JSON.stringify(is))
    if(b){
      say('the other sees one sit',await b.until('g.w.others.some(q=>q.bench&&q.sea?.w==="seat")'))
      await b.put(taken.out.u,taken.out.v,taken.out.y,R.facing(0,Math.sign(taken.v)));await sleep(1200);say('a taken seat is not offered again',await b.page.evaluate(([u,v])=>{const s=test.ferryLife.mate();return test.ferryLife.rules.seatNear(s.size,test.ferryLife.at(),g.w.others.filter(q=>q.sea?.w).map(q=>({u:-q.sea.z,v:q.sea.x})))?.u!==u},[taken.u,taken.v]),await b.prompt());await b.pic('teise-silmist-iste')
    }
    await a.use();say('up again',await a.until('!test.ferryLife.busy&&!g.p.bench'))
  }
  if(want('rail')){
    // The prompt of a second ago, as after a picture that took that long: the ship has gone on and the place with it.
    if(size==='big')await a.put(-3,b2-.9,S,R.facing(0,1));else await a.put(12.9,-3,S,R.facing(1,0));await a.until('/reelingule/.test(g.G.action?.label||"")')
    const late=await a.page.evaluate(async()=>{const f=g.G.action.fn;await new Promise(r=>setTimeout(r,1100));f();await new Promise(r=>setTimeout(r,200));const l=test.ferryLife.mate()&&test.ferryLife.at(),q=test.ferryLife.busy?.at;return l&&q?Math.hypot(l.u-q.u,l.v-q.v):null});say('an old prompt still leads to the rail',late!=null&&late<.05,String(late))
    const u=size==='big'?-3:0,at=size==='big'?[u,b2-.9,S]:[12.9,-3,S]
    await a.page.evaluate(()=>{g.stats.snack=null});await sleep(300)
    await does('reeling',[...at,size==='big'?R.facing(0,1):R.facing(1,0)],'/reelingule/','test.ferryLife.busy?.w==="lean"',{more:()=>sleep(900)})
    await a.use();say('bread flies',await a.until('test.ferryLife.deed?.e==="feed"'));await sleep(1150);await a.pic('reeling-kajakas')
    if(b){await b.put(at[0]+(size==='big'?2.2:-1),at[1]+(size==='big'?-.6:1.9),S,size==='big'?R.facing(-2,1.2):R.facing(1.4,-1.8));await sleep(900);await a.use();say('the other sees the bread',await b.until('g.w.others.some(q=>q.sea?.e==="feed")'));await sleep(500);await b.pic('teise-silmist-reeling')}
    await sleep(1500);const had=await a.page.evaluate(()=>g.stats.money);await a.coin();say('a coin is thrown and paid',await a.until(`test.ferryLife.deed?.e==="coin"&&g.stats.money===${had-1}`),String(had));await sleep(900);await a.pic('reeling-munt')
    await a.walk(700);say('walking off ends it',await a.until('!test.ferryLife.busy'))
  }
  if(size==='big'&&want('balls')){
    await does('pallimeri',[-23,-1.2,H,R.facing(0,-1)],'/pallimerre/','test.ferryLife.deed?.e==="splash"',{pic:false});await sleep(260);await a.pic('pallimeri-hupe');await sleep(1700);await a.pic('pallimeri')
    say('balls flew out',await a.page.evaluate(()=>[...test.ferryLife.alive.values()].some(o=>o.flew>3)))
    await a.walk(900);say('one wades in it',await a.page.evaluate(()=>{const l=test.ferryLife.at();return test.ferryLife.rules.inPit('big',l,.2)}),JSON.stringify(await a.page.evaluate(()=>test.ferryLife.at())))
    if(b){await b.put(-20,-1,H,R.facing(-1,-1));await sleep(900);say('the other sees one in the balls',await b.until('g.w.others.some(q=>q.sea?.w==="balls")'));await b.pic('teise-silmist-pallimeri')}
    await a.until('/Roni/.test(g.G.action?.label||"")');await a.use();say('out of the balls',await a.until('!test.ferryLife.busy'))
  }
  if(size==='big'&&want('bino')){
    await does('kiikar',[27,4,S,R.facing(1,0)],'/kiikriga/','!!g.G.bino&&test.ferryLife.busy?.w==="bino"',{pic:false});await sleep(900)
    const ids=await a.page.evaluate(()=>{const R=test.ferryLife.rules;return R.sights.filter(q=>q.far&&Math.hypot(q.x-g.p.x,q.z-g.p.z)<q.far&&Math.hypot(q.x-g.p.x,q.z-g.p.z)>900).map(q=>[q.id,Math.round(Math.hypot(q.x-g.p.x,q.z-g.p.z)),R.past('big',test.ferryLife.at(),Math.atan2(g.p.x-q.x,g.p.z-q.z)-test.ferryLife.mate().a)])});console.log('in sight',JSON.stringify(ids))
    for(const [id,,clear] of ids.slice(0,4)){if(!clear){await a.page.evaluate(id=>{const q=test.ferryLife.rules.sights.find(q=>q.id===id);g.p.a=Math.atan2(g.p.x-q.x,g.p.z-q.z)},id);say('not named through the ship: '+id,!(await a.until(`test.ferryLife.last===${JSON.stringify(id)}`,2200)));continue}await a.page.evaluate(id=>{const q=test.ferryLife.rules.sights.find(q=>q.id===id);g.p.a=Math.atan2(g.p.x-q.x,g.p.z-q.z)},id);say('named: '+id,await a.until(`test.ferryLife.last===${JSON.stringify(id)}`,6000));await a.pic('kiikar-'+id)}
    await a.use();say('the glasses are down',await a.until('!g.G.bino&&!test.ferryLife.busy'));say('kept in the collection',await a.page.evaluate(()=>Object.keys(test.ferryLife.book()).length>0),JSON.stringify(await a.page.evaluate(()=>test.ferryLife.book())))
  }
  if(size==='big'&&want('shop')){
    await does('pood',[-4,2.25,H,R.facing(0,-1)],'/€/','!!test.laid.open?.armed||!!g.stats.snack');await a.use();await sleep(700);await a.pic('pood-ostetud')
  }
  if(size==='big'&&b&&want('card')){
    const had=await a.page.evaluate(()=>{g.stats.money=Math.max(g.stats.money,20);return g.stats.money});let seen=false
    const till=R.tills(size).find(q=>q.id==='shop');for(const s of [.5,.3,.1,-.1,-.3,-.5,.8,-.8])if(!seen){await a.put(till.u+s*till.counter.to,2.25,H,R.facing(0,-1));await sleep(900);seen=await a.until('/postkaart/i.test(g.G.action?.label||"")',700)}
    say('the seller is asked for a postcard',seen,await a.prompt());await a.use();await sleep(900);await a.pic('postkaart-kellele')
    await a.page.locator('#choose button').first().click({timeout:5000}).catch(e=>console.log('pick',String(e).slice(0,200)))
    say('the postcard is paid',await a.until(`g.stats.money===${had-2}`,9000),JSON.stringify(await a.page.evaluate(()=>g.stats.money)));await a.pic('postkaart-saadetud')
    say('the other hears of it',await b.until("/Kuller on teel/.test(document.body.textContent)",9000));await b.pic('postkaart-teisel')
  }
  if(want('captain')){
    const c=await a.page.evaluate(()=>{const c=test.ferryLife.rules.captainAt(test.ferryLife.mate());return c})
    await does('kapten',[c.u-.5*c.d,1.25,c.y,R.facing(0,-1)],'/kapteni/','test.ferryLife.talk.n===1',{more:()=>sleep(700)})
    for(let i=0;i<3;i++){await sleep(900);await a.use()}
    say('he lets one at the horn',await a.until('/pasunat/.test(g.G.action?.label||"")'));await a.use();say('it blows',await a.until('!!test.ferryLife.blown',5000));if(b)say('the other hears it',await b.until('!!test.ferryLife.blown',5000));await sleep(600);await a.pic('kapten-pasun');await sleep(1500);say('only once in a trip',!/pasunat/.test(await a.prompt()),await a.prompt())
  }
  for(const q of [a,b])if(q)console.log('errors',JSON.stringify(q.errors.slice(0,4)),[...q.logs.keys()].filter(k=>/hook .* threw|TypeError|ferry-life|WGSL|shader/i.test(k)).slice(0,5))
  say('no errors',!a.errors.length)
}catch(e){console.log('threw',e);bad++}finally{await browser.close()}
console.log(bad?bad+' wrong':'all well');process.exitCode=bad?1:0
