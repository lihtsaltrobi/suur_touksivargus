// B1969: a street door that several places share (public/door-plates.js): its name plates, each looked at in turn, E and a
// finger going in at the one meant.
//   node dev/door-plates-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--part all|phone] [--upright] [--first] [--time 13:00]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},part:{type:'string',default:'all'},upright:{type:'boolean'},first:{type:'boolean'},time:{type:'string',default:'13:00'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),phone=o.part==='phone',tag='door-'+o.part+(o.upright?'-upright':'')+(o.first?'-first':'')+(o.time==='13:00'?'':'-'+o.time.slice(0,2))+'-'
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${tag}${name}.jpg`,type:'jpeg',quality:92})}
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext({...a,...phone&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})).newPage()}
  const {page}=await open(wrap,o.url,{size:phone?(o.upright?[390,844]:[844,390]):[1280,720],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async([name,first])=>{window.g=await import('./game.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('lift');g.p.input=g.net.now()},50)},[name])
  // A new player's first key starts Jasper's scene, which takes the keys; the line above stops it.
  if(phone)await page.touchscreen.tap(o.upright?200:420,240);else await page.keyboard.press('KeyD')
  await sleep(3500);if(o.first)await page.keyboard.press('Comma')
  return page
}
// Where several places share a door (B1969's count): the old town, the harbour, by the sea, near the office.
const spots=[['Raekoda',623,166],['Admiraliteedi',1149,204],['Rattakaevu',443,165],['Toompuiestee',-309,-158]].slice(0,phone?1:9)
let done=0
try{
  const page=await join('Mari')
  for(const [name,x,z] of spots){
    await page.evaluate(([x,z])=>debug.teleport(x,z+3),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:90000,polling:300}).catch(()=>console.log('     not all of the town is up yet'))
    await page.waitForFunction(()=>{const a=[...g.town.tiles.values()].filter(t=>Math.hypot(t.x-g.p.x,t.z-g.p.z)<215);return a.length&&a.every(t=>t.built&&(!t.places?.length||t.doors))},null,{timeout:90000,polling:500}).catch(()=>{})
    const d=await page.evaluate(([x,z])=>[...g.town.tiles.values()].flatMap(t=>t.doors||[]).filter(d=>d.places.length>1&&!d.live&&!d.info&&Math.hypot(d.x-x,d.z-z)<90).sort((a,b)=>b.places.length-a.places.length).map(d=>({x:d.x,y:d.y,z:d.z,a:d.a,n:d.places.length,sides:d.sides}))[0],[x,z])
    if(!d){console.log('     no shared door at '+name);continue}
    const stand=async far=>{if(await page.evaluate(()=>!!g.ui.modal))await page.keyboard.press('Escape');await page.evaluate(([d,far])=>{debug.teleport(d.x+Math.sin(d.a)*far,d.z+Math.cos(d.a)*far);g.p.a=d.a;g.G.pitch=.126},[d,far]);await sleep(1500);await page.evaluate(d=>{g.p.a=d.a},d);await sleep(400)}
    await stand(4.5);await picture(page,name+'-1-far');await stand(1.9)
    done++;const list=await page.evaluate(()=>test.plates.list);say(list.length===d.n,name+': '+d.n+' plates on '+d.sides.length+' side(s): '+list.map(q=>q.name).join(' | '));await picture(page,name+'-2-near')
    const seen=new Set()
    for(let s=-.9;s<=.9;s+=.09)for(const pitch of [-.25,-.1,.05,.2,.35,.5]){await page.evaluate(([a,p,x,z])=>{g.p.a=a;g.G.pitch=p;if(Math.hypot(g.p.x-x,g.p.z-z)>.5){g.p.x=x;g.p.z=z}},[d.a+s,pitch,d.x+Math.sin(d.a)*1.9,d.z+Math.cos(d.a)*1.9]);await sleep(45);const on=await page.evaluate(()=>test.plates.on);if(on&&!seen.has(on)){seen.add(on);if(seen.size===2)await picture(page,name+'-3-other')}}
    say(seen.size===new Set(list.map(q=>q.name)).size,'each can be looked at: '+seen.size)
    await page.evaluate(d=>{g.p.a=d.a-.45;g.G.pitch=.1},d);await sleep(600)
    let want,label
    if(phone){const q=await page.evaluate(()=>test.plates.list.find(q=>q.x>90&&q.x<innerWidth-90&&q.y>150&&q.y<innerHeight-150)||test.plates.list[0]);want=q.name;await page.touchscreen.tap(q.x,q.y)}
    else{[want,label]=await page.evaluate(()=>[test.plates.on,g.G.action?.text||g.G.action?.label]);say(String(label).includes(want),'the prompt names it: '+label);await page.keyboard.press('KeyE')}
    const inside=await page.waitForFunction(()=>g.w.game?.manifest?.name,null,{timeout:12000}).then(h=>h.jsonValue(),()=>null);say(inside===want,'in at '+want+': '+inside);await sleep(600);await picture(page,name+'-4-in')
    if(inside){if(phone)await page.getByText('Lahku',{exact:true}).first().tap();else await page.keyboard.press('KeyX');say(await page.waitForFunction(()=>!g.w.game,null,{timeout:8000}).then(()=>true,()=>false),'and out')}
  }
}catch(e){bad.push(e);console.log(e)}
for(const e of errors.slice(0,6)){console.log(e);bad.push(e)}
if(!done)bad.push('no shared door found');console.log(tag+(bad.length?' '+bad.length+' BAD':' all well'));await browser.close();process.exit(bad.length?1:0)
