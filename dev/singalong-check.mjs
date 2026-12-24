// B1928: plays the sing-along hall with real keys: node dev/singalong-check.mjs URL [outdir] [door,good,bad,stage,uni,two,late,show,cost,phone,tall] (each part 1-3 min)
// (the server with DEBUG=1 and GRAFFITI_DB=:memory:). It taps by the chart as a player taps by the ball.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8080',out='.debug/sing',which='door,good,bad,stage,uni,two,late,show,cost,phone,tall']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const has=k=>which.split(',').includes(k),t0=Date.now();let failed=0
const ok=(what,yes,more='')=>{if(!yes)failed++;console.log((yes?'✓ ':'✗ ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const {browser}=await launch()
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function player(label,{size=[1280,800],phone=false,at='0,0',inside=true}={}){
  const {page,errors}=await open(phone?{newPage:o=>browser.newPage({...o,hasTouch:true,isMobile:true})}:browser,url,{...parseArgs(['--at',at,'--weather','clear']),size,hud:true,'no-freeze':true},label)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=20000)=>page.waitForFunction(f,a,{timeout,polling:100}).then(()=>true,()=>false)
  await wait(2500);await until(()=>!test.loading.active,null,90000);await ev(()=>__cut.stop())
  const see=()=>ev(()=>{const s=__hall.state();return s&&{id:s.round?.id,lead:s.round?.lead,leading:s.leading,voices:s.voices,t:s.t,card:s.card,want:s.want,said:s.said,best:s.best,marks:s.mine?.marks.length,percentRow:s.mine?.best,who:s.who,drawn:s.drawn}})
  const go=async()=>{await ev(async()=>{__hall=await import('./plugins/rahvamaja/index.js');test.enter(test.plugins.find(g=>g.id==='rahvamaja'))});await wait(1500)}
  if(inside)await go()
  const shot=n=>page.screenshot({path:join(out,(label==='main'?'':label+'-')+n+'.jpg'),type:'jpeg',quality:88})
  const touch=phone?await page.context().newCDPSession(page):null
  const press=async(k,down)=>{
    if(!phone)return down?page.keyboard.down(k):page.keyboard.up(k)
    const r=down&&await ev(k=>{const b=document.querySelector('#singPads [data-key='+k+']').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]},k)
    return touch.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x:r[0],y:r[1],id:1}]:[]})
  }
  // Sings the whole round: skill 1 in time, 0 all over the place. shots: {seconds: name}.
  async function sing(skill=1,shots={}){
    await until(()=>__hall.state().t>-1.2,null,60000)
    const chart=await ev(()=>{const s=__hall.state();return s.chart.map(c=>[c.at,c.lane,c.hold||0])}),off=await ev(()=>__hall.state().t),t1=performance.now()
    const t=()=>off+(performance.now()-t1)/1000,due=Object.keys(shots).map(Number).sort((a,b)=>a-b);let lag=.012
    for(const [i,[at,lane,hold]] of chart.entries()){
      if(skill<1&&i%3)continue
      const bad=skill<1&&i%5?(i%2?.3:-.25):0,when=at+bad-lag
      while(due.length&&t()>due[0]&&when-t()>.02){const d=due.shift();shot(shots[d]).catch(()=>{})}
      const left=when-t();if(left>0)await wait(left*1000);else if(left<-.14)continue
      const k=lane?'KeyJ':'KeyF';await press(k,true);if(hold&&!bad)await wait(Math.max(40,(at+hold-t())*1000));else await wait(38);await press(k,false)
    }
    await until(()=>__hall.state().card,null,9000);const r=await see();return r.card
  }
  return {page,ev,until,see,shot,sing,press,go,errors,tap:async(k,ms=45)=>{await page.keyboard.down(k);await wait(ms);await page.keyboard.up(k)}}
}
const text=q=>q&&[q.voices,q.mine]
try{
  if(has('door')){
    const p=await player('door',{at:'-300,-670',inside:false})
    for(const [n,x,z,a] of [['door',-301,-668.5,-.6],['door-far',-312,-655,-.6]]){await p.ev(([x,z,a])=>debug.teleport(x,z,a),[x,z,a]);await wait(4500);await p.tap('Escape',1500);await p.until(()=>!test.loading.active,null,60000);await wait(1500);await p.shot(n)}
    await p.tap('Escape',1500);await p.ev(()=>debug.teleport(-293.8,-681.3,-.6));await wait(3000);await p.shot('door-near')
    await p.ev(async()=>{__hall=await import('./plugins/rahvamaja/index.js')});await p.tap('KeyE');ok('E at the door opens the hall',await p.until(()=>test.w.game?.id==='rahvamaja',null,5000));await wait(1500);await p.shot('door-in');await p.tap('KeyX');ok('X leaves it',await p.until(()=>!test.w.game,null,5000))
    ok('door: no errors',!p.errors.length,p.errors.slice(0,3));await p.page.close()
  }
  let main=['good','bad','stage','uni','two','late','show','cost'].some(has)?await player('main'):null
  // The evening of the game's own clock would come in between: it is put off for as long as this takes.
  const quiet=async()=>{await main.ev(()=>test.w.net.send({sing:{test:{show:24e5}}}));await wait(400);await main.until(()=>!__hall.state().round,null,5000)}
  if(main){await quiet();await main.shot('hall')}
  if(has('good')){
    await main.tap('Digit1');ok('1 starts Kaera-Jaan',await main.until(()=>__hall.state().round?.song==='kaerajaan',null,3000));await wait(3500);await main.shot('ready')
    const r=await main.sing(1,{4:'good-start',18:'good-1',30:'good-verse',50:'good-2'});await wait(700);await main.shot('good-card');ok('sung well',r.voices>=125&&r.mine.percent>=85&&r.mine.paid>0,text(r));await wait(9000)
  }
  if(has('bad')){
    await main.tap('Digit5');await main.until(()=>!!__hall.state().round,null,3000);await wait(900);if((await main.see()).leading)await main.tap('KeyE') // seen from the floor
    const r=await main.sing(0,{14:'bad-1',22:'bad-2',30:'bad-3',45:'bad-4'});await wait(700);await main.shot('bad-card');ok('sung badly: it falls apart',r.voices<60&&r.mine.percent<45,text(r));await wait(9000)
  }
  if(has('stage')){
    await main.tap('KeyE');ok('hand up',await main.until(()=>__hall.state().want,null,3000));await main.tap('Digit2');ok('on the stage',await main.until(()=>__hall.state().leading,null,3000),await main.see());await wait(1500);await main.shot('stage-up')
    const r=await main.sing(1,{6:'stage-behind',25:'stage-verse',31:'stage-verse2'});await main.shot('stage-card');ok('led a verse',r.mine.percent>=85,text(r));await wait(9500)
  }
  if(has('uni')){
    await main.tap('KeyE');await main.until(()=>__hall.state().want,null,3000);await main.tap('Digit4');await main.until(()=>__hall.state().leading,null,3000);await wait(800);await main.tap('KeyE');ok('one may stay in the hall',await main.until(()=>!__hall.state().leading,null,3000),(await main.see()).lead)
    const u=await main.sing(1,{9:'uni-hold',20:'uni-hum'});ok('the lullaby with long notes',u.mine.percent>=85,text(u));await wait(9500)
  }
  if(has('two')||has('late')){
    const b=await player('other');if(has('two')){await main.page.bringToFront();await main.tap('Digit3');await b.until(()=>!!__hall.state().round,null,4000);ok('both have the same song',(await main.see()).id===(await b.see()).id)
    const both=Promise.all([main.sing(1,{20:'two-a'}),b.sing(1,{24:'two-b'})]),[x,y]=await both;ok('two sing together',x.voices===y.voices&&x.singers===2&&y.mine.percent>=80,[text(x),text(y)]);await main.shot('two-card');await wait(9000)}
    if(has('late')){await main.tap('Digit2');await b.until(()=>!!__hall.state().round,null,4000);const half=main.sing(1);await wait(22000);await b.ev(()=>test.exit());await wait(3000);const s=await main.see();ok('one leaves in the middle, the other sings on',s.voices>40&&!s.card,s);await b.go();await wait(1000);const q=await b.see();ok('and comes back into the same song',q.id===s.id&&q.t>0,q.t);await b.shot('late');const z=await half;ok('to the end',z.mine.percent>=80,text(z))}
    ok('two: no errors',!b.errors.length,b.errors.slice(0,3));await b.page.close();await wait(9500)
  }
  if(has('show')){
    await main.ev(()=>test.w.net.send({sing:{test:{show:1500}}}));ok('the evening begins',await main.until(()=>__hall.state().round?.show,null,8000));await wait(2500);await main.shot('show-hello');await wait(6000);await main.shot('show-pick')
    const r=await main.sing(1);ok('its first song',r.voices>100,text(r));ok('the next one follows by itself',await main.until(id=>__hall.state().round&&__hall.state().round.id!==id,r.id,20000));await wait(3000);await main.shot('show-next')
  }
  if(has('cost')){
    const measure=()=>main.ev(async()=>{const H=await import('./plugins/rahvamaja/hall.js'),out=[];const go=test.sample;let calls=0;test.sample=(n,c,g,i)=>{calls=i.drawCalls??i.calls};await new Promise(r=>setTimeout(r,1500));
      const g=test.plugins.find(g=>g.id==='rahvamaja'),old=g.tick;return await new Promise(r=>{const l=[];const f=()=>{const a=performance.now();g.tick(.016);l.push(performance.now()-a);l.length<200?requestAnimationFrame(f):(l.sort((a,b)=>a-b),test.sample=go,r({tickMedian:l[100],tick95:l[190],calls,drawn:__hall.state().drawn}))};requestAnimationFrame(f)})})
    console.log('cost idle',await measure());if(!(await main.see()).id)await main.tap('Digit1');await main.until(()=>__hall.state().t>3,null,40000);console.log('cost singing',await measure())
  }
  if(main){ok('no errors on the page',!main.errors.length,main.errors.slice(0,3));await main.page.close()}
  if(has('phone')){
    const p=await player('phone',{phone:true,size:[844,390]});await p.shot('hall');await p.page.locator('#singBook button').nth(2).tap();ok('phone: a touch starts a song',await p.until(()=>!!__hall.state().round,null,3000));await wait(4000);await p.shot('ready')
    const r=await p.sing(1,{8:'sing',22:'claps',33:'sing2'});await p.shot('card');ok('phone: sung with the big buttons',r.mine.percent>=80,text(r));ok('phone: no errors',!p.errors.length,p.errors.slice(0,3));await p.page.close()
  }
  if(has('tall')){
    const q=await player('tall',{phone:true,size:[390,844]});await q.shot('hall');await q.page.locator('#singBook button').nth(3).tap();await q.until(()=>__hall.state().t>-1.2,null,15000);const u=await q.sing(1,{6:'sing',20:'hum'});await q.shot('card');ok('upright phone',u.mine.percent>=80,text(u));await q.page.close()
  }
}finally{await browser.close()}
console.log((failed?failed+' FAILED':'all ok')+' · '+Math.round((Date.now()-t0)/1000)+' s · '+out)
process.exit(failed?1:0)
