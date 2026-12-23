// B1937: two players meet Santa (public/santa.js): two pages in one browser see him in the same place, he stops, both get
// 20 €, the second gift is refused kindly, a shot only makes him shake his head, and the traffic keeps out of him.
//   node dev/santa-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--season autumn] [--time 13:00] [--drive 60]
// Needs a DEBUG=1 server: it moves Santa's clock.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},season:{type:'string',default:'autumn'},time:{type:'string',default:'13:00'},drive:{type:'string',default:'60'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
let shot=0
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${String(++shot).padStart(2,'0')}-${name}.jpg`,type:'jpeg',quality:90})}
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext(a)).newPage()}
  const {page}=await open(wrap,o.url,{size:[960,600],season:o.season,time:o.time,weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'||/anta/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{window.g=await import('./game.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('santa');g.p.input=g.net.now()},200)},name)
  return page
}
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300})
  if(look)await page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},look)
}
try{
  const a=await join('Mari'),b=await join('Jaan'),cash=p=>p.evaluate(()=>g.stats.money)
  const at=s=>a.evaluate(s=>({...test.santa.S.point(s)}),s)
  await a.evaluate(()=>test.santa.drive(3300));await sleep(500) // out of the way while they come
  const q=await at(2800),dir=await at(2805),dx=(dir.x-q.x)/5,dz=(dir.z-q.z)/5
  // One on each side of the street, a few steps from his way.
  await go(a,q.x-dz*3.4,q.z+dx*3.4,[q.x-dx*20,q.z-dz*20]);await go(b,q.x+dz*3.6,q.z-dx*3.6,[q.x-dx*20,q.z-dz*20])
  const before=[await cash(a),await cash(b)];await picture(a,'before')
  await a.evaluate(()=>test.santa.drive(2755))
  await a.waitForFunction(()=>test.santa.drawn&&test.santa.at.v>4,null,{timeout:30000});await sleep(2500);await picture(a,'comes')
  const same=await Promise.all([a,b].map(p=>p.evaluate(()=>{const t=g.net.now();return {t,...test.santa.S.place(t,test.santa.state),state:test.santa.state}})))
  say(JSON.stringify(same[0].state)===JSON.stringify(same[1].state)&&Math.abs((same[1].s-same[0].s)-(same[1].t-same[0].t)/1000*same[0].v)<.3,'both pages have him at the same metre: '+same.map(u=>u.s.toFixed(2)).join(' and '))
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>/20|eurot/.test(test.santa.last)&&test.santa.next>5e5,null,{timeout:30000}).catch(()=>{})))
  await sleep(450);await picture(a,'gift-mari');await picture(b,'gift-jaan');await sleep(1500)
  const after=[await cash(a),await cash(b)];say(after[0]-before[0]===20&&after[1]-before[1]===20,'both got 20 €: '+before+' → '+after)
  const stand=await a.evaluate(()=>test.santa.at);say(stand.v===0,'he stands: v '+stand.v.toFixed(2)+', holding '+stand.holding)
  // Again, by hand past the page's own waiting: refused.
  await a.evaluate(()=>test.santa.ask());await sleep(700);say((await cash(a))===after[0]&&/käes/.test(await a.evaluate(()=>test.santa.last)),'the second gift: '+await a.evaluate(()=>test.santa.last))
  const e=await a.evaluate(()=>{const {p}=g,q=test.santa.at;p.x+=(q.x-p.x)*.3;p.z+=(q.z-p.z)*.3;g.runPrompt();const t=g.G.action?.text||g.G.action?.label||'';g.G.action?.fn();return t+' → '+test.santa.last})
  say(/käes|Santa|jõuluvana/i.test(e),'E: '+e);await sleep(300);await picture(a,'talk')
  await b.evaluate(async()=>{const {standing}=await import('./local-npcs.js');standing().find(o=>o.name==='Jõuluvana').hit('shot',g.p)});await sleep(300)
  say(await b.evaluate(()=>test.santa.drawn&&/tulistata|tohi|mõtle|vabandust/.test(test.santa.last)),'shot at: '+await b.evaluate(()=>test.santa.last));await picture(b,'shot')
  // The big map.
  await a.evaluate(()=>document.getElementById('mapButton').click());await sleep(1500);await picture(a,'map');await a.evaluate(()=>{document.querySelector('dialog[open]')?.close?.()});await a.keyboard.press('Escape')
  // Along a stretch of his way in the traffic: does anything drive through him, does he go through a house?
  await a.evaluate(()=>test.santa.drive(900));const n=+o.drive
  const r=await a.evaluate(async n=>{
    const {hulls}=await import('./thing-rules.js'),{inside}=await import('./shapes.js'),S=test.santa.S,end=performance.now()+n*1000,out={frames:0,cars:0,buses:0,houses:0,hops:0,where:[],s:[]}
    let k=0
    while(performance.now()<end){
      await new Promise(requestAnimationFrame);const q=test.santa.at
      if(k++%30===0){const u=S.point(q.s-14);g.p.x=u.x;g.p.z=u.z;g.p.a=q.a}
      if(!test.santa.drawn)continue
      out.frames++;out.s[0]??=q.s;out.s[1]=q.s;if(q.lift>1)out.hops++
      const pts=[-1.2,0,1.2,...S.team].map(d=>({...S.point(q.s+d)}))
      const hit=(o,hl,hw)=>pts.some(u=>{const dx=u.x-o.x,dz=u.z-o.z,s=Math.sin(o.a),c=Math.cos(o.a);return Math.abs(dx*s+dz*c)<hl+.3&&Math.abs(dx*c-dz*s)<hw+.4})
      for(const t of g.town.tiles.values())for(const c of t.cars){const o=c.actor.position,h=hulls[c.type];if(!c.stolen&&c.actor.visible&&q.lift<(h?.high||1.5)-.35&&hit({x:o.x,z:o.z,a:c.actor.rotation.y},(h?.size[1]||4.6)/2,(h?.size[0]||1.9)/2)){out.cars++;out.where.push(Math.round(q.s)+':'+c.type+':'+q.lift.toFixed(1)+':v'+(c.speed||0).toFixed(0))}}
      for(const o of g.town.transit.bodies())if(q.lift<2.9&&hit(o,o.hl,o.hw)){out.buses++;out.where.push(Math.round(q.s)+':bus:'+q.lift.toFixed(1))}
      if(g.G.walls.some(w=>w.h>q.lift+g.p.y+.5&&pts.some(u=>inside(w,u.x,u.z,.3)))){out.houses++;out.where.push(Math.round(q.s)+':wall')}
    }
    out.where=[...new Set(out.where)].slice(0,25);return out
  },n)
  console.log(JSON.stringify(r));say(r.frames>50&&r.houses===0&&(r.cars+r.buses)/r.frames<.01,'driven '+r.s.map(Math.round).join('–')+' m: in a car '+r.cars+', a bus '+r.buses+', a wall '+r.houses+' of '+r.frames+' frames, hopping '+r.hops)
  await picture(a,'street')
}catch(e){bad.push(e.message);console.log(e)}
finally{for(const e of [...new Set(errors)].slice(0,10))console.log('page:',e);await browser.close()}
console.log(bad.length?bad.length+' BAD':'all well');process.exit(bad.length?1:0)
