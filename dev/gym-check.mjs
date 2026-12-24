// B1940: plays the gym with real keys: node dev/gym-check.mjs URL [outdir] [clean,fail,machines,record,two,leave,phone]
// (the server with DEBUG=1 and GRAFFITI_DB=:memory:). It looks at the set's plan as a player looks at the panel.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8080',out='.debug/gym',which='clean,fail,machines,record,two,leave,phone']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const has=k=>which.split(',').includes(k),t0=Date.now();let failed=0
const ok=(what,yes,more='')=>{if(!yes)failed++;console.log((yes?'✓ ':'✗ ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const {browser}=await launch()
async function player(label,size=[1280,800]){
  const phone=label==='phone',{page,errors}=await open(phone?{newPage:o=>browser.newPage({...o,hasTouch:true,isMobile:true})}:browser,url,{...parseArgs(['--at','0,0','--weather','clear']),size,hud:true,'no-freeze':true},label)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=15000)=>page.waitForFunction(f,a,{timeout}).then(()=>true,()=>false)
  await page.waitForTimeout(2500);await until(()=>!test.loading.active,null,90000)
  await ev(async()=>{__cut.stop();__gym=await import('./plugins/gym/index.js');__T=await import('./plugins/gym/train.js');test.enter(test.plugins.find(g=>g.id==='gym'))
    // What a player sees on the panel, for the hand on the keys: the step the set is at now and what is due.
    __see=()=>{const S=__gym.series();if(!S)return null;const s=S.s,q=s?.plan,o={phase:S.phase,level:S.level,i:S.i};if(!s)return o
      const n=(performance.now()-S.t0)/10,note=q.notes?.[s.p];return {...o,n,over:s.over,good:s.good,bad:s.bad,x:s.x,v:s.v,p:s.p,hold:s.hold!=null,free:s.free,rate:q.reps?.[s.p],low:q.low,due:note?.t,side:note?.side,tempo:__T.tempo(S.level)}}})
  await page.waitForTimeout(1800)
  const shot=n=>page.screenshot({path:join(out,label+'-'+n+'.png')}),see=()=>ev(()=>__see()),card=()=>ev(()=>document.querySelector('#gym').innerText.replace(/\s*\n+\s*/g,' | '))
  const touch=phone?await page.context().newCDPSession(page):null
  // A key, or on the phone the big button on the screen.
  const press=async(k,down)=>{
    if(!phone)return down?page.keyboard.down(k):page.keyboard.up(k)
    const r=down&&await ev(k=>{const b=document.querySelector('#gymPads [data-key='+k+']')?.getBoundingClientRect();return b&&[b.x+b.width/2,b.y+b.height/2]},k)
    return touch.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x:r[0],y:r[1],id:1}]:[]})
  }
  const tap=async(k,ms=45)=>{await press(k,true);await page.waitForTimeout(ms);await press(k,false)}
  // Plays the set to its end; sloppy: only every third try is any good. snap: a picture halfway.
  async function lift({sloppy=false,snap=null}={}){
    await until(()=>__see()?.phase==='set',null,8000);const from=Date.now();let way=0,tries=0,shotDone=false
    for(;;){
      const s=await see();if(!s||s.phase!=='set'){if(way)await press(way<0?'KeyA':'KeyD',false);return {...s,secs:(Date.now()-from)/1000}}
      if(snap&&!shotDone&&(s.i===0?s.n>420:s.p>=2)){shotDone=true;await shot(snap)}
      if(s.i===0){
        const x=s.x+s.v*.4,to=sloppy?0:x>.06?-1:x<-.06?1:0
        if(to!==way){if(way)await press(way<0?'KeyA':'KeyD',false);if(to)await press(to<0?'KeyA':'KeyD',true);way=to}
        await page.waitForTimeout(8)
      }else if(s.i===1){
        if(s.n<s.free+6){await page.waitForTimeout(15);continue}
        const bad=sloppy&&tries++%3;await press('KeyF',true)
        await ev(([bad])=>new Promise(r=>{const f=()=>{const S=__gym.series();if(!S||S.phase!=='set'||S.s.hold==null)return r();const at=((performance.now()-S.t0)/10-S.s.hold)*S.s.plan.reps[S.s.p];at>=(bad?.35:(S.s.plan.low+1)/2-.03)?r():setTimeout(f,2)};setTimeout(f,2)}),[bad]);await press('KeyF',false)
      }else{
        const bad=sloppy&&tries++%3
        const k=await ev(([p,bad])=>new Promise(r=>{const f=()=>{const S=__gym.series();if(!S||S.phase!=='set')return r(null);const o=S.s.plan.notes[S.s.p];if(!o||S.s.p<p)return r(null);if((performance.now()-S.t0)/10>=o.t-(bad?S.s.plan.window+12:1.2))return r(o.side===1?'KeyA':o.side===2?'KeyD':'KeyF');setTimeout(f,2)};f()}),[s.p,bad])
        if(k)await tap(k,25)
        if(bad)await until(p=>{const s=__see();return !s||s.phase!=='set'||s.p>p},s.p,3000)
      }
    }
  }
  const pick=()=>until(()=>__see()?.phase==='choice',null,6000)
  return {page,ev,until,shot,see,card,lift,tap,press,pick,errors,
    async rack(){if(phone)await page.locator('#pad .act').tap();else await tap('KeyE');return until(()=>!__gym.series(),null,5000)},
    async more(){await page.waitForTimeout(1000);await tap('KeyF');return until(()=>['ready','set'].includes(__see()?.phase),null,5000)},
    // On the phone one stands by the machine and presses the yellow button.
    begin:n=>(phone?ev(n=>{const [x,z]=__T.machines[n-1].at;test.w.warp(x,z,0)},n).then(()=>until(()=>/Alusta/.test(document.querySelector('#pad .act')?.textContent),null,5000)).then(()=>page.locator('#pad .act').tap()):tap('Digit'+n)).then(()=>until(()=>!!__see()?.n||__see()?.phase==='ready',null,5000))}
}
try{
  const main=await (['clean','fail','machines','record','two','leave'].some(has)?player('main'):null)
  if(main)await main.shot('0-room')
  if(has('clean')){
    await main.begin(2);const a=await main.lift({snap:'1-bench'});ok('bench: a clean set',await main.pick(),await main.card());await main.shot('2-choice')
    ok('one more, heavier',await main.more(),(await main.see()).level);const b=await main.lift();await main.pick();await main.more();const c=await main.lift();await main.pick()
    ok('every set is faster',a.secs>b.secs&&b.secs>c.secs,[a.secs,b.secs,c.secs]);ok('racked',await main.rack());await main.page.waitForTimeout(500);ok('it is a record',/REKORD/.test(await main.card())&&/60 kg/.test(await main.card()),await main.card());await main.shot('3-record')
    await main.page.waitForTimeout(6500)
  }
  if(has('fail'))for(const n of [1,2,3,4]){
    await main.begin(n);const r=await main.lift({sloppy:true});await main.page.waitForTimeout(900);await main.shot('4-fail-'+n)
    ok('machine '+n+': sloppy fails, with a word',r.phase==='fail'&&/Ebaõnnestus/.test(await main.card()),await main.card());await main.until(()=>!__gym.series(),null,5000)
  }
  if(has('machines'))for(const n of [1,3,4]){
    await main.begin(n);await main.lift({snap:'5-machine-'+n});ok('machine '+n+': a clean set',await main.pick(),await main.card())
    ok('racked',await main.rack());await main.page.waitForTimeout(700);await main.shot('6-racked-'+n);ok('on the card',/kg|km\/h/.test(await main.card()),await main.card());await main.page.waitForTimeout(2500)
  }
  if(has('record')){
    await main.begin(3);await main.lift();await main.pick();await main.more();await main.lift();await main.pick();await main.rack();await main.page.waitForTimeout(500);ok('beats the old record',/10 kg.*REKORD|REKORD.*10 kg/.test(await main.card())&&(!has('machines')||/enne 8 kg/.test(await main.card())),await main.card());await main.shot('7-new-record')
    await main.page.waitForTimeout(6500);await main.shot('8-signs')
  }
  if(has('leave')){
    await main.begin(4);await main.page.waitForTimeout(2600);await main.tap('KeyE');ok('E ends a set in the middle',await main.until(()=>!__gym.series(),null,3000),await main.card())
    await main.begin(4);await main.page.waitForTimeout(2600);await main.tap('KeyX');ok('X leaves the gym in the middle',await main.until(()=>!test.w.game,null,3000)&&!await main.ev(()=>document.querySelector('#gym,#gymPads')||document.body.classList.contains('gym-on')))
    await main.ev(()=>test.enter(test.plugins.find(g=>g.id==='gym')));await main.page.waitForTimeout(1500);await main.begin(4);ok('and the machine is free again',!!await main.see());await main.tap('KeyE');await main.page.waitForTimeout(600)
  }
  if(has('two')){
    const other=await player('other');await main.page.bringToFront();await main.begin(2);await other.page.bringToFront();await other.page.waitForTimeout(500)
    await other.tap('Digit2');await other.page.waitForTimeout(500);ok('two: a busy machine is not taken',!await other.see());await other.begin(1)
    const both=Promise.all([main.lift(),other.lift()]);await other.page.waitForTimeout(3500);await other.shot('two');await both
    const [a,b]=[await main.pick(),await other.pick()];ok('two: both sets clean',a&&b,[await main.card(),await other.card()]);await other.rack();await main.page.waitForTimeout(900);await main.page.bringToFront();await main.shot('9-two');await main.rack()
    ok('two: no errors',!other.errors.length,other.errors.slice(0,3));await other.page.close()
  }
  if(main){ok('no errors on the page',!main.errors.length,main.errors.slice(0,3));await main.page.close()}
  if(has('phone')){
    const ph=await player('phone',[390,844]);await ph.shot('0-room')
    for(const n of [1,2,3,4]){
      await ph.begin(n);await ph.lift({snap:'set-'+n});ok('phone: machine '+n,await ph.pick(),await ph.card());await ph.shot('choice-'+n)
      if(n===2){ok('phone: one more by the button',await ph.more());await ph.lift();await ph.pick()}
      ok('phone: racked by the yellow button',await ph.rack());await ph.page.waitForTimeout(600);if(n===2)await ph.shot('card')
    }
    ok('phone: no errors',!ph.errors.length,ph.errors.slice(0,3))
  }
}finally{await browser.close()}
console.log((failed?failed+' FAILED':'all ok')+' · '+Math.round((Date.now()-t0)/1000)+' s · '+out)
process.exit(failed?1:0)
