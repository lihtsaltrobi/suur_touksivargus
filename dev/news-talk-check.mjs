// B1834: stands by a talking pair and listens: node dev/news-talk-check.mjs URL [outdir] [news,over,own] (2-4 min each)
// news: the news talks come and none twice · over: three days later only the usual ones · own: how often, left alone.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8080',out='.debug/news',which='news,over',at='-20,40',size='1280x800']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const has=k=>which.split(',').includes(k);let failed=0
const ok=(what,yes,more='')=>{if(!yes)failed++;console.log((yes?'✓ ':'✗ ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch()
try{
  const {page,errors}=await open(browser,url,{...parseArgs(['--at',at,'--weather','clear']),size:size.split('x').map(Number),hud:true,'no-freeze':true},'main')
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=20000)=>page.waitForFunction(f,a,{timeout,polling:100}).then(()=>true,()=>false)
  await wait(2500);await until(()=>!test.loading.active,null,90000);await ev(()=>window.__cut?.stop())
  ok('the page has the edition',await until(()=>!!test.newsTalk.edition,null,5000),await ev(()=>test.newsTalk.edition?.date))
  // The nearest pair whose two stand together, seen from the side so that both faces show; places are tried by turns.
  const places=[[-160,-120],[-330,-420],[250,-200],[420,150],[-420,120],[0,-420]];let place=0
  const go=async()=>{
    for(let i=0;i<places.length*2;i++){
      const [x,z]=places[place++%places.length];await ev(([x,z])=>debug.teleport(x,z,0),[x,z])
      await wait(2500);await until(()=>!test.loading.active,null,60000);await ev(()=>window.__cut?.stop())
      const q=await until(()=>test.chats.meetings.some(m=>m?.together),null,8000)&&await ev(()=>{
        const l=test.chats.pairs.filter((q,i)=>q.lang==='et'&&test.chats.meetings[i]?.together&&q.people.every(k=>k.seen))[0]
        if(!l)return null
        const [a,b]=l.people,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1,x=mx-dz/d*4.2,z=mz+dx/d*4.2
        debug.teleport(x,z,Math.atan2(x-mx,z-mz));return [Math.round(mx),Math.round(mz)]
      })
      if(q){await wait(1500);await until(()=>!test.loading.active,null,60000);await ev(()=>window.__cut?.stop());console.log('pair',q);await page.screenshot({path:join(out,'pair'+place+'.jpg'),type:'jpeg'});return q}
    }
    return null
  }
  const now=()=>ev(()=>({said:test.bubbles?.texts,talks:test.chats.talks.filter(Boolean),log:test.chats.stats.log.map(l=>l.about),heard:test.newsTalk.heard.length,shown:[...document.querySelectorAll('.chatsBubble')].filter(e=>!e.hidden).map(e=>e.textContent)}))
  // Listens for so many seconds and prints every new line.
  async function listen(seconds,shots='',end=()=>false){
    let last='',n=0;const t=Date.now()
    while(Date.now()-t<seconds*1000){
      const s=await now(),line=s.shown.join(' | ');if(line&&line!==last){last=line;console.log('   '+line);if(shots)await page.screenshot({path:join(out,shots+'-'+n+++'.jpg'),type:'jpeg',quality:90})}
      if(end(s))break;await wait(250)
    }
    return now()
  }
  const subjects=await ev(()=>test.newsTalk.edition?.talks.map(t=>t.about)||[]),isNews=a=>subjects.includes(a)
  ok('a pair to listen to',!!await go())
  console.log('season',await ev(()=>import('./season.js').then(m=>m.now.season)))
  if(has('news')){
    for(let i=0;i<10&&(await now()).heard<3;i++){
      const before=(await now()).heard
      await ev(()=>{test.newsTalk.since=99})
      const s=await listen(45,'news'+i,s=>s.heard>before&&!s.shown.length)
      if(s.heard===before){console.log('nothing here',JSON.stringify(await ev(()=>({me:[test.w.p.x,test.w.p.z,test.w.p.room,test.w.paused,test.w.cutscene],hidden:document.hidden,pairs:test.chats.pairs,meet:test.chats.meetings,talks:test.chats.talks,hooks:test.hooks.disabled,failed:test.hooks.failed,since:test.newsTalk.since,stats:test.chats.stats,ed:test.newsTalk.edition?.date}))));await page.screenshot({path:join(out,'nothing.jpg'),type:'jpeg'});await go()}
      else await ev(()=>{test.newsTalk.since=99})
    }
    const s=await now(),said=s.log.filter(isNews);ok('news talks were heard',said.length>0,said);ok('none twice',new Set(said).size===said.length)
    ok('kept for the next visit',await ev(()=>localStorage.newsHeard?.split(',').length)===said.length)
  }
  if(has('one')){await listen(50);console.log(JSON.stringify(await ev(()=>({talks:test.chats.talks,stats:test.chats.stats,meet:test.chats.meetings.map(m=>[m?.x,m?.phase]),failed:test.hooks.failed,disabled:test.hooks.disabled}))))}
  if(has('own')){const s=await listen(240);console.log('order',s.log.map(a=>isNews(a)?'['+a+']':a).join(' · '))}
  if(has('over')){
    await ev(()=>{localStorage.removeItem('newsHeard');test.newsTalk.days(3)})
    await listen(25);const from=(await now()).log.length
    for(let i=0;i<4;i++){await ev(()=>{test.newsTalk.since=99});await listen(25,'over'+i)}
    const l=(await now()).log.slice(from);ok('three days on: usual talks only',l.length>0&&!l.some(isNews),l)
  }
  ok('no errors',!errors.length,errors.slice(0,3))
}finally{await browser.close();console.log(failed?failed+' failed':'all good')}
