// B1654: the rap battle in front of Linnahall (public/rap.js) in play, with real keys. --part show: the crowd comes, a
// verse is told line by line, a cheer, a vote, the hands; stage: a player steps up, answers three times and wins; two: the
// other player sees and hears the same; cost: draw calls and frame times with the show and without it.
//   node dev/rap-check.mjs --url http://127.0.0.1:8252 [--shots dir] [--part show|stage|two|cost] [--time 21:01] [--phone]
// Needs a DEBUG=1 server: it moves the battle's clock (test.rap.go(second of the show, number of the show)).
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},part:{type:'string',default:'show'},time:{type:'string',default:'15:01'},phone:{type:'boolean'}}})
const {browser}=await launch(),bad=[],errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),tag=(o.phone?'phone-':'')+(+o.time.slice(0,2)>19?'night-':'')
const from=Date.now(),say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text+'  '+((Date.now()-from)/1000).toFixed(0)+' s');if(!ok)bad.push(text)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(page,name)=>{if(o.shots)await page.screenshot({path:`${o.shots}/${tag}${name}.jpg`,type:'jpeg',quality:92})}
async function join(name,x=.9,z=9.2){
  const size=o.phone?[844,390]:[1280,720],wrap={newPage:async a=>(await browser.newContext({...a,...o.phone&&{hasTouch:true,isMobile:true,deviceScaleFactor:2}})).newPage()}
  const {page}=await open(wrap,o.url,{size,season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{window.g=await import('./game.js');g.p.name=name;setInterval(()=>{if(window.__cut?.active())window.__cut.stop('rap');g.p.input=g.net.now()},200)},name)
  await put(page,x,z);return page
}
// To (x,z) of the stage's frame, looking at the middle of the deck.
const put=async(page,x,z)=>{
  await page.evaluate(([x,z])=>{const q=test.rap.R.site.world(x,z);debug.teleport(q.x,q.z)},[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:120000,polling:300})
  await page.evaluate(()=>{const {p}=g,q=test.rap.R.site.world(0,0);p.a=Math.atan2(p.x-q.x,p.z-q.z)});await sleep(400)
}
const show=1+2*Math.ceil(Date.now()/1000%5000) // one nobody has voted in on this server
const jump=async(page,t,id)=>{await page.evaluate(([t,id])=>test.rap.go(t,id),[t,id]);await page.waitForFunction(([t,id])=>{const m=test.rap.time();return m?.id===id&&Math.abs(m.t-t)<3},[t,id],{timeout:8000})}
const built=async page=>{
  await page.waitForFunction(()=>test.rap.made?.crowd===17,null,{timeout:20000})
  const up=await page.evaluate(()=>{const {R,made}=test.rap,q=R.site.world(0,R.deck.d/2);return made.top-g.floor(q.x,q.z)});if(up<.1||up>1)say(false,'the deck is '+up.toFixed(2)+' m over the grass')
}
const until=(page,t)=>page.waitForFunction(t=>test.rap.time()?.t>=t,t,{timeout:60000,polling:50})
const label=page=>page.evaluate(()=>[...document.querySelectorAll('#prompt,#hint,#action,.prompt')].map(e=>e.textContent).join('|')+'|'+(g.G.action?.text||g.G.action?.label||''))
const press=async(page,want)=>{
  let now='';for(let i=0;i<50&&!want.test(now=await label(page));i++)await sleep(100)
  if(!want.test(now))return say(false,'no offer '+want+': '+now)
  if(o.phone)await page.locator('.act[data-key=KeyE]').first().tap();else await page.keyboard.press('KeyE')
}
const pick=async(page,k)=>{const b=page.locator('#choose button').nth(k);await b.waitFor({timeout:8000});await sleep(250);const text=(await b.textContent()).replace(/^\d/,'');if(o.phone)await b.tap();else await page.keyboard.press('Digit'+(k+1));return text}
const watch=page=>page.evaluate(()=>{window.told=[];setInterval(()=>{for(const e of document.querySelectorAll('.chatsBubble:not([hidden])'))if(!told.includes(e.textContent))told.push(e.textContent)},50)})
const T=page=>page.evaluate(()=>{const {R}=test.rap;return {times:R.times,bar:R.bar,guest:R.guest}})
try{
  const a=await join('Mari',...o.part==='stage'||o.part==='two'?[.2,4]:[]),{times,bar,guest}=await T(a)
  if(o.part==='show'){
    await jump(a,-60,show).catch(()=>{});say(!await a.evaluate(()=>!!test.rap.made),'nothing there a minute before')
    await jump(a,-17,show);await built(a);await until(a,-15);await picture(a,'1-coming')
    await watch(a);await jump(a,9.9*bar,show);await until(a,11.6*bar);await picture(a,'2-verse');await until(a,12*bar);await jump(a,17.8*bar,show);await until(a,18.5*bar);await picture(a,'3-hands')
    const got=await a.evaluate(()=>[told,test.rap.R.plan(test.rap.time().id).lines.filter(l=>l.kind==='rap'&&l.pair).slice(0,1).map(l=>l.both)])
    say(got[1].every(t=>got[0].includes(t)),'the first pair was read: '+got[0].length+' bubbles')
    await a.evaluate(()=>{const q=test.rap.R.site.world(.2,4);g.p.x=q.x;g.p.z=q.z});await press(a,/Ela kaasa/);await sleep(500);await picture(a,'4-cheer')
    await jump(a,times.vote+1,show);const was=await a.evaluate(()=>test.rap.state.votes.k);await press(a,/Hääleta/);const who=await pick(a,0);await picture(a,'5-vote')
    await a.waitForFunction(n=>test.rap.state.votes.k===n+1,was,{timeout:4000}).then(()=>say(true,'voted: '+who),()=>say(false,'the vote did not come'))
    await jump(a,times.count+2,show);await sleep(900);await picture(a,'6-count');await jump(a,times.won-.2,show);await until(a,times.won+1.4);await picture(a,'7-won')
    const sound=await a.evaluate(()=>test.rap.sound);say(!!sound.voice||sound.beat>=0,'sound: '+JSON.stringify(sound))
    // One who comes in the middle of a show: the stage waits for the ground (it stood eight metres up in the air).
    await a.evaluate(()=>debug.teleport(test.rap.R.site.x,test.rap.R.site.z+2500));await a.waitForFunction(()=>!test.rap.made,null,{timeout:9000});await jump(a,12*bar,show)
    await put(a,.9,9.2);await built(a);await sleep(700);await picture(a,'12-came-late');say(true,'came in the middle of it')
  }else if(o.part==='cost'){
    // Every draw the card is given, shadows and passes too.
    await a.evaluate(()=>{window.draws=0;const P=WebGL2RenderingContext.prototype;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=P[k];P[k]=function(...q){draws++;return f.apply(this,q)}}})
    const cost=async t=>{await a.evaluate(t=>test.rap.hold(t,2),t);if(t>0)await built(a);await sleep(1500);return a.evaluate(()=>new Promise(done=>{
      const s=test.rap.stats,m0=s.ms,f0=s.frames,times=[],old=test.sample;const d0=draws;let calls=0,tris=0,last=performance.now(),n=0
      test.sample=(x,y,z,i)=>{calls+=i.drawCalls??i.calls;tris+=i.triangles;n++}
      const f=now=>{times.push(now-last);last=now;if(times.length<180)return requestAnimationFrame(f)
        test.sample=old;times.sort((x,y)=>x-y);done({median:+times[90].toFixed(1),p95:+times[171].toFixed(1),own:+((s.ms-m0)/Math.max(1,s.frames-f0)).toFixed(3),calls:Math.round(calls/n),draws:Math.round((draws-d0)/180),tris:Math.round(tris/n)})}
      requestAnimationFrame(f)}))}
    for(const [name,t] of [['without',-300],['with   ',60],['without',-300],['with   ',90]])console.log('     '+name+' '+JSON.stringify(await cost(t)))
  }else{
    const b=o.part==='two'?await join('Jaan',-.3,8.6):null
    await jump(a,times.free+1,show);await built(a);if(b)await built(b)
    await press(a,/Astu lavale/);await a.waitForFunction(()=>test.rap.state.stage,null,{timeout:5000});const st=await a.evaluate(()=>test.rap.state.stage)
    if(b){await b.waitForFunction(()=>test.rap.state.stage,null,{timeout:5000});await watch(b);say(!/Astu lavale/.test(await label(b)),'the stage is not offered to the other: '+await label(b))}
    const words=[]
    for(let r=0;r<3;r++){
      await jump(a,st.from+(guest.call+r*guest.round)*bar-.3,show);await until(a,st.from+(guest.call+r*guest.round+1)*bar+.5)
      const k=await a.evaluate(r=>{const q=test.rap,s=q.state.stage;return q.R.duel(q.state.show,s.n).rounds[r].picks.findIndex(p=>p.kind==='2')},r)
      await a.locator('#choose button').first().waitFor({timeout:8000});await sleep(500);if(!r)await picture(a,'8-question')
      words.push(await pick(a,k));await a.waitForFunction(r=>test.rap.state.stage?.picks[r]!=null,r,{timeout:4000})
      const at=st.from+(guest.call+r*guest.round+6)*bar;await jump(a,at-.4,show);await until(a,at+1.2);if(r===(b?0:1)){await picture(a,'9-answer');if(b)await picture(b,'9-other-sees')}
    }
    console.log('     '+words.join(' / '));const cash=await a.evaluate(()=>g.stats.money)
    const on=await a.evaluate(()=>{const {R,made}=test.rap,q=R.site.local(g.p.x,g.p.z);return {deck:R.onDeck(q),y:g.p.y-made.top}});say(on.deck&&Math.abs(on.y)<.05,'on the deck: '+JSON.stringify(on))
    await jump(a,st.from+guest.count*bar,show);await sleep(1400);await picture(a,'10-hands');await until(a,st.from+guest.won*bar+1.8);await picture(a,'11-winner')
    say((await a.evaluate(()=>g.stats.money))===cash+8,'won: '+cash+' → '+await a.evaluate(()=>g.stats.money))
    if(b){const told=await b.evaluate(()=>window.told);say(words.every(t=>told.includes(t)),'the other read all three answers');const p=await Promise.all([a,b].map(q=>q.evaluate(()=>test.rap.time().t)));say(Math.abs(p[0]-p[1])<.5,'both at the same second: '+p.map(t=>t.toFixed(2)))}
  }
}catch(e){bad.push(e.message);console.log(e)}
finally{for(const e of [...new Set(errors)].slice(0,10))console.log('page:',e);await browser.close()}
console.log(tag,o.part,bad.length?bad.length+' BAD':'all well');process.exit(bad.length?1:0)
