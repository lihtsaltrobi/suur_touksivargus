// B1881: the phone's Tööotsad for real, in under a minute (docs/jobs.md): a player at Balti jaam opens the phone, sees
// jobs nearest first and no side mission, picks one, gets the way and the step, arrives, the step moves on; it is
// cancelled; a destination of the player's own is left alone; paid work ends the guidance.
//   DEBUG=1 PORT=8295 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/jobs-check.mjs http://127.0.0.1:8295 [folder for pictures]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8295',out='.debug/jobs']=process.argv.slice(2),t0=Date.now()
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[1280,800],hud:true,'no-freeze':true},'jobs')
  const shot=n=>page.screenshot({path:join(out,n+'.png')}),ev=(f,a)=>page.evaluate(f,a)
  const until=(f,a)=>page.waitForFunction(f,a,{timeout:15000}).then(()=>true,()=>false)
  const step=()=>ev(()=>({on:test.jobbook.on,line:document.querySelector('#jobStep').hidden?'':document.querySelector('#jobStep span').textContent,goal:test.trip.goal&&{x:test.trip.goal.x,z:test.trip.goal.z,name:test.trip.goal.name}}))
  // The story's intro is played already: a debug address does not hold it back as ?test does.
  const intro=()=>until(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false})
  const home=await ev(async()=>{const {stops}=await import('./rail.js');return [stops[0].x+6,stops[0].z+6]})
  const go=(x,z)=>ev(([x,z])=>debug.teleport(x,z),[x,z])
  page.setDefaultTimeout(20000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await intro()
  await go(...home);await until(()=>test.town.current(test.w.p.x,test.w.p.z)?.built);await page.waitForTimeout(1500)

  ok('the first offer comes once',await ev(()=>test.jobbook.makeOffer()),await ev(()=>test.jobbook.offer?.text))
  await page.waitForTimeout(300);await shot('0-offer')
  ok('and is remembered',await ev(()=>test.jobbook.state.offered))
  await ev(()=>document.querySelector('#jobStep button:last-child').click())

  await page.keyboard.press('KeyO');await page.locator('#phoneApps [data-app=jobs]').click();await page.waitForTimeout(400)
  const seen=await ev(()=>({text:document.querySelector('#jobsApp').innerText,rows:test.jobbook.rows(),titles:[...document.querySelectorAll('#jobsApp .ph-list .ph-main b')].map(b=>b.textContent)}))
  ok('three jobs or more, nearest first',seen.rows.length>=3&&seen.rows.every((r,i,l)=>!i||l[i-1].d<=r.d),seen.rows.slice(0,6).map(r=>r.id+' '+r.d+' m '+r.pay))
  const side=await ev(async()=>(await import('./job-registry.js')).jobs().filter(j=>j.kind==='side').map(j=>j.title))
  ok('no side mission is named',side.length>5&&!side.some(t=>seen.text.includes(t)))
  await shot('1-list')

  await page.locator('#jobsApp [data-key="row:windows"]').click();await page.waitForTimeout(250);await shot('2-job')
  await page.locator('#jobsApp [data-key="go:windows"]').click()
  await until(()=>test.trip.goal);await page.waitForTimeout(1200)
  let s=await step();ok('the way and the first step',s.on?.i===0&&!!s.goal&&/turu/.test(s.line),s);await shot('3-step-one')
  const post=await ev(()=>{const q=test.tood.posts.windows;return [q.x,q.z]})
  await go(post[0]+1,post[1]+1)
  ok('there: the step moves on by itself',await until(()=>test.jobbook.on?.i===1));await page.waitForTimeout(600)
  s=await step();ok('and our way is off the map',!s.goal,s);await shot('4-step-two')
  const begun=await until(()=>test.w.game||/Aknapesija/.test(document.querySelector('#prompt').textContent));await page.keyboard.press('KeyE')
  ok('the work begun: the third step',begun&&await until(()=>test.jobbook.on?.i===2),(await step()).line);await page.waitForTimeout(500);await shot('5-step-three')
  await ev(()=>test.tood.finish());ok('paid: the guidance is over',await until(()=>!test.jobbook.on&&document.querySelector('#jobStep').hidden))
  ok('the rested job cannot be picked',!(await ev(()=>test.jobbook.pick('windows'))))

  await go(...home);await ev(()=>test.jobbook.pick('leaflets'));await until(()=>test.trip.goal)
  await ev(()=>document.querySelector('#jobStep button:last-child').click());await page.waitForTimeout(700)
  s=await step();ok('cancelled: line, way and step are gone',!s.on&&!s.line&&!s.goal,s)
  await ev(()=>{test.jobbook.pick('leaflets');test.trip.choose({kind:'place',name:'Minu koht',x:900,z:900})});await page.waitForTimeout(1300)
  s=await step();ok('the player\'s own destination stays',s.goal?.name==='Minu koht'&&s.on?.id==='leaflets',s)
  await ev(()=>test.jobbook.cancel());await page.waitForTimeout(700)
  s=await step();ok('also after cancelling',s.goal?.name==='Minu koht',s.goal);await ev(()=>test.trip.clear())
  await ev(()=>test.jobbook.pick('courier'));await page.waitForTimeout(800)
  s=await step();ok('the courier\'s order is taken by picking it',s.on?.i===0&&/pakk/.test(s.line),s);await shot('6-courier')
  await ev(()=>test.jobbook.cancel());ok('and dropped by cancelling',await ev(()=>!test.w.destination))
  await ev(()=>test.jobbook.pick('taxi'));await page.waitForTimeout(800);s=await step();ok('the taxi work asks for a car first, or says there is none',!s.on||s.on.i===0,s);await ev(()=>test.jobbook.cancel())

  await ev(()=>test.jobbook.pick('story'));await page.waitForTimeout(800);s=await step()
  ok('the main mission leads to its chapter',s.on?.id==='story'&&s.goal?.name==='Jasperi jutt',s);await shot('8-main');await ev(()=>test.jobbook.cancel())
  const there=await ev(async()=>{const {job}=await import('./job-registry.js');const q=job('sniper').at;return [q.x,q.z]})
  await go(...there);ok('a side mission is found by going there',await until(()=>test.jobbook.state.found.includes('sniper')))
  await ev(()=>{if(!test.phoneApp?.open)document.querySelector('#phoneButton').click()});await page.locator('#phoneApps [data-app=jobs]').click();await page.waitForTimeout(400)
  await ev(()=>{const b=document.querySelector('#jobsApp');b.scrollTop=b.scrollHeight});await page.waitForTimeout(200)
  ok('and then listed under Leitud',await ev(()=>/Leitud[\s\S]*Õhupallid tornist/i.test(document.querySelector('#jobsApp').innerText)));await shot('7-found')
  ok('no errors on the page',!errors.length,errors.slice(0,3))
}finally{await browser.close()}
console.log((bad.length?bad.length+' FAILED':'all ok')+' · '+((Date.now()-t0)/1000).toFixed(0)+' s · '+out)
process.exit(bad.length?1:0)
