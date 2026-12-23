// B1942: the city run for real, with keys only (E, W, Shift, Space, X; the script only looks where to go, as the mouse does).
//   DEBUG=1 PORT=8560 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/run-check.mjs http://127.0.0.1:8560 [folder for pictures] [alone,ghost,fall,leave,two,phone]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8560',out='.debug/run',only='alone,ghost,fall,leave,two,phone']=process.argv.slice(2),t0=Date.now(),has=k=>only.split(',').includes(k)
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
async function player(label,size=[1280,800]){
  const phone=label==='phone',{page,errors}=await open(phone?{newPage:o=>browser.newPage({...o,hasTouch:true,isMobile:true})}:browser,url,{...parseArgs(['--at','0,0','--weather','clear']),size,hud:true,'no-freeze':true},label)
  page.setDefaultTimeout(60000)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=15000)=>page.waitForFunction(f,a,{timeout}).then(()=>true,()=>false)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await until(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false})
  await ev(async()=>{
    const R=window.__R=await import('./run-rules.js');__toasts=[];new MutationObserver(()=>{const t=document.querySelector('#toast').textContent;if(t&&__toasts.at(-1)!==t)__toasts.push(t)}).observe(document.querySelector('#toast'),{childList:true,subtree:true,characterData:true})
    __way=null;__near=null
    // Looks along the track; the keys do the running. __near: the hurdle a jump is due for.
    setInterval(()=>{
      const p=test.w.p,m=test.run.mine
      if(!__way)return
      while(__way.length>1&&Math.hypot(__way[0].x-p.x,__way[0].z-p.z)<1.8)__way.shift()
      p.a=Math.atan2(p.x-__way[0].x,p.z-__way[0].z)
      const h=m&&R.hurdles.find((h,i)=>!(m.run.met>>i&1)&&h.gate===m.run.next&&Math.hypot(h.x-p.x,h.z-p.z)<4)
      __near=h?Math.hypot(h.x-p.x,h.z-p.z):null
    },16)
  })
  const shot=n=>page.screenshot({path:join(out,label+'-'+n+'.png')}),line=()=>ev(()=>document.querySelector('#objective').textContent||document.querySelector('#goal').textContent),said=()=>ev(()=>__toasts.slice(-5))
  const tap=async k=>{await page.keyboard.down(k);await page.waitForTimeout(60);await page.keyboard.up(k)}
  const put=async(x=97.5,z=542)=>{await ev(([x,z])=>debug.teleport(x,z,-1.6),[x,z]);await page.waitForTimeout(900);await until(()=>!test.loading.active);await page.waitForTimeout(400)}
  async function join_(){
    if(!await until(()=>/Linnajooks/.test(document.querySelector('#prompt').textContent+(document.querySelector('#pad .act')?.textContent||'')),null,8000))console.log('  offered instead:',await ev(()=>document.querySelector('#prompt').textContent+' '+[test.w.p.x,test.w.p.z,test.w.p.fall]))
    for(let i=0;i<4;i++){ // a passer-by's prompt or a hitch can take the first press
      if(phone)await page.locator('#pad .act').tap();else await tap('KeyE')
      if(await until(()=>[...document.querySelectorAll('dialog[open] button')].some(b=>/Liitu/.test(b.textContent)),null,2500))break
      console.log('  pressed again · '+await ev(()=>[document.querySelector('#prompt').textContent,document.querySelector('dialog[open]')?.textContent.slice(0,60),'loading '+test.loading.active,'asleep '+document.hidden].join(' | ')))
    }
    await page.locator('dialog[open] button',{hasText:'Liitu'}).click({timeout:8000});return until(()=>!!test.run.mine?.heat,null,5000)
  }
  // way: 0 over the hurdles, 1 the smooth one. jump: false runs into the hurdles. rest: jogs before the breath is out.
  async function run({way=0,jump=true,stop=null,snap={},rest=true,secs=110}={}){
    await ev(way=>{__way=__R.pathOf(way).slice(1)},way);await until(()=>test.run.mine?.signal,null,30000)
    await page.keyboard.down('KeyW');await page.keyboard.down('ShiftLeft');let shift=true,easy=false,air=0;const from=Date.now(),taken=new Set(),gaps=[]
    while(Date.now()-from<secs*1000){
      const s=await ev(()=>{const m=test.run.mine;return m?{next:m.run.next,near:__near,wind:m.breath.wind,out:m.breath.out,gap:m.gap,falls:m.falls||0,clean:m.clean||0,round:m.run.round}:null})
      if(!s)break
      if(s.gap!=null)gaps.push(Math.round(s.gap));run.last=s
      if(jump&&s.near!=null&&s.near<2.9&&Date.now()-air>900){air=Date.now();await page.keyboard.down('Space');await page.waitForTimeout(50);await page.keyboard.up('Space')}
      if(rest){if(s.wind<8)easy=true;if(s.wind>48)easy=false;if(easy===shift){shift=!easy;await page.keyboard[shift?'down':'up']('ShiftLeft')}}
      if(snap[s.next]&&!taken.has(s.next)){taken.add(s.next);await page.waitForTimeout(250);await shot(snap[s.next])}
      if(stop&&await stop(s))break
      await page.waitForTimeout(16)
    }
    await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');await ev(()=>{__way=null})
    return {secs:Math.round((Date.now()-from)/100)/10,...run.last,gaps:gaps.filter((_,i)=>i%Math.ceil(gaps.length/8)===0)}
  }
  await put()
  return {page,errors,ev,until,shot,line,said,tap,put,join:join_,run,card:()=>ev(()=>test.run.card)}
}
try{
  const main=await (['alone','ghost','fall','leave','two'].some(has)?player('main'):null)
  if(has('alone')){
    ok('the arch offers the run',await main.until(()=>/Linnajooks/.test(document.querySelector('#prompt')?.textContent||''),null,8000));await main.shot('0-arch')
    ok('signed up',await main.join(),await main.line());const j=Date.now();await main.page.waitForTimeout(1500);await main.shot('1-waiting')
    ok('the start comes about ten seconds later',await main.until(()=>test.run.mine?.signal,null,20000)&&Date.now()-j<13000,(Date.now()-j)/1000)
    const r=await main.run({snap:{1:'2-first',2:'3-fork',3:'4-short-way',7:'5-second-fork'}});ok('all the way round, over the hurdles',r.next>=9&&r.falls===0&&r.clean>=6,r)
    ok('the result is shown',await main.until(()=>!!test.run.card,null,5000),await main.card());await main.page.waitForTimeout(400);await main.shot('6-finish')
  }
  if(has('ghost')){
    await main.put();ok('ghost: signed up again',await main.join());const g=await main.ev(()=>({name:test.run.mine.ghost.name,time:test.run.mine.ghost.time,own:test.run.mine.record?.own}))
    ok('the record runs along',!only.includes('alone')||g.own===true,g);const r=await main.run({way:1,snap:{0:'7-ghost-start',3:'8-ghost',5:'9-ghost-later'}});ok('the smooth way, with drinks',r.next>=9&&r.round===0,r);await main.until(()=>!!test.run.card,null,5000);ok('compared to the record',/Rekord/.test(await main.card()),await main.card());await main.shot('10-second-finish')
  }
  if(has('fall')){
    await main.put();await main.join();const r=await main.run({jump:false,stop:s=>s.falls>0});ok('a hurdle not jumped lays one down',r.falls===1&&await main.ev(()=>!!test.w.p.fall),r);await main.page.waitForTimeout(300);await main.shot('11-fall')
    ok('and one runs on',await main.ev(()=>!!test.run.mine))
    await main.until(()=>!(test.w.p.fall&&test.w.net.now()-test.w.p.fall<1800))
    const full=await main.ev(()=>test.run.mine.breath.wind),t=Date.now(),on=await main.run({rest:false,stop:()=>Date.now()-t>3000});ok('and a fall does not make the breath endless',on.wind<full-10,[full,on.wind])
  }
  if(has('leave')){
    if(!await main.ev(()=>!!test.run.mine)){await main.put();await main.join();await main.run({stop:s=>s.next>1})}
    await main.until(()=>!(test.w.p.fall&&test.w.net.now()-test.w.p.fall<1800)) // no key works on the ground
    await main.tap('KeyX');ok('X leaves in the middle and takes the track away',await main.until(()=>!test.run.mine,null,3000),(await main.said()).slice(-1));await main.page.waitForTimeout(500);ok('no line and no bar are left',!/Linnajooks/.test(await main.line())&&await main.ev(()=>document.querySelector('#wind').hidden),await main.line())
  }
  if(has('two')){
    const other=await player('other');await main.page.bringToFront();await main.put(97,541.2);await main.join();await main.page.waitForTimeout(3000);await other.page.bringToFront();await other.put(97,543);ok('two: the other joins the same start',await other.join())
    const heats=await Promise.all([main,other].map(q=>q.ev(()=>({id:test.run.mine.heat.id,at:test.run.mine.heat.at,n:test.run.mine.heat.runners.length}))));await main.page.waitForTimeout(400)
    ok('one start for both',heats[0].id===heats[1].id&&heats[1].n===2,heats)
    const rs=await Promise.all([main.run({snap:{1:'12-two'}}),other.run({way:1,snap:{1:'1-two'}})]);await Promise.all([main,other].map(q=>q.until(()=>!!test.run.card,null,6000)));const cards=[await main.card(),await other.card()]
    ok('both finish with a place',/koht 2-st/.test(cards[0])&&/koht 2-st/.test(cards[1]),[cards,rs.map(r=>r.secs)]);await other.shot('2-finish');ok('no errors for the other',!other.errors.length,other.errors.slice(0,3));await other.page.close();await main.page.bringToFront()
  }
  if(main){ok('no errors on the page',!main.errors.length,main.errors.slice(0,3));await main.page.close()}
  if(has('phone')){
    const ph=await player('phone',[390,844]);ok('phone: touch controls and the yellow button',await ph.until(()=>document.body.classList.contains('touch')&&/Linnajooks/.test(document.querySelector('#pad .act')?.textContent||''),null,8000));await ph.join();await ph.page.waitForTimeout(1500);await ph.shot('1-waiting')
    // The thumb on the stick: up to its rim sprints, halfway jogs; the jump button jumps.
    await ph.until(()=>test.run.mine?.signal,null,20000);await ph.ev(()=>{__way=__R.pathOf(1).slice(1)})
    const cdp=await ph.page.context().newCDPSession(ph.page),box=await ph.ev(()=>{const r=document.querySelector('#pad .stick,#pad .zone')?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]}),jump=await ph.ev(()=>{const b=[...document.querySelectorAll('#pad button')].find(b=>b.dataset.key==='Space'||/Hüppa/.test(b.textContent)),r=b?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]})
    const pt=(x,y,id)=>({x,y,id});let up=70,jumping=false,air=0;const [sx,sy]=box||[90,762],touch=(type,l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l})
    await touch('touchStart',[pt(sx,sy,1)]);await touch('touchMove',[pt(sx,sy-up,1)]);const t=Date.now();let last=null,shots=0
    while(Date.now()-t<110000){
      const s=await ph.ev(()=>{const m=test.run.mine;return m?{next:m.run.next,near:__near,wind:m.breath.wind,sprint:test.w.pad?.sprint,falls:m.falls||0,clean:m.clean||0}:null});if(!s)break
      last=s;const want=s.wind<8?26:s.wind>48?70:up;if(want!==up){up=want;await touch('touchMove',[pt(sx,sy-up,1)])}
      if(s.near!=null&&s.near<3&&Date.now()-air>900&&jump){air=Date.now();await touch('touchStart',[pt(sx,sy-up,1),pt(...jump,2)]);await ph.page.waitForTimeout(50);await touch('touchMove',[pt(sx,sy-up,1)])}
      if(s.next===3&&!shots++)await ph.shot('2-running')
      await ph.page.waitForTimeout(16)
    }
    await touch('touchEnd',[]);ok('phone: round with the thumb, over the hurdles',last?.next>=9&&last.clean>0,last);ok('phone: the result',await ph.until(()=>!!test.run.card,null,6000),await ph.card());await ph.shot('3-finish')
    ok('phone: the card fits',await ph.ev(()=>{const r=document.querySelector('#runCard').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}));ok('phone: no errors',!ph.errors.length,ph.errors.slice(0,3))
  }
}finally{await browser.close()}
console.log((bad.length?bad.length+' FAILED':'all ok')+' · '+((Date.now()-t0)/1000).toFixed(0)+' s · '+out)
process.exit(bad.length?1:0)
