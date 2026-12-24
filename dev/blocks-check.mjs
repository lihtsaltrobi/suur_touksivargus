// B1941: plays Klotsisõda with real keys: node dev/blocks-check.mjs URL [outdir] [win,lose,two,phone]
// (the server with DEBUG=1 and GRAFFITI_DB=:memory:). The script looks round as the mouse does; walking, jumping and the
// blocks are the keys W, Shift, Space, F and E.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8080',out='.debug/blocks',which='win,lose,two,phone']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const has=k=>which.split(',').includes(k),t0=Date.now();let failed=0
const ok=(what,yes,more='')=>{if(!yes)failed++;console.log((yes?'✓ ':'✗ ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const {browser}=await launch()
async function player(label,size=[1280,800]){
  const phone=label==='phone',{page,errors}=await open(phone?{newPage:o=>browser.newPage({...o,hasTouch:true,isMobile:true})}:browser,url,{...parseArgs(['--at','0,0','--weather','clear']),size,hud:true,'no-freeze':true},label)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=15000)=>page.waitForFunction(f,a,{timeout}).then(()=>true,()=>false),wait=ms=>page.waitForTimeout(ms)
  await wait(2500);await until(()=>!test.loading.active,null,90000)
  await ev(async()=>{
    __cut.stop();window.__B=await import('./plugins/blocks/index.js');const R=window.__R=await import('./plugins/blocks/rules.js')
    window.__toasts=[];new MutationObserver(()=>{const t=document.querySelector('#toast').textContent;if(t&&__toasts.at(-1)!==t)__toasts.push(t)}).observe(document.querySelector('#toast'),{childList:true,subtree:true,characterData:true})
    // What to do next, as a player sees it: {go:[x,z], look:[x,z], key} or a jump. most: the widest gap to jump.
    window.__plan=(most,lane)=>{
      const s=__B.look();if(!s||s.phase!=='play'||s.out||s.fallen)return {phase:s?.phase,out:s?.out||s?.fallen}
      const p=test.w.p,t=s.team,step=t?1:-1,free=(c,r)=>R.floorAt(s.blocks,c,r,s.dry)&&!R.at(s.blocks,c,r,0),from=new Map(),c0=R.colOf(p.x),r0=R.rowOf(p.z),list=[[c0,r0]],k=(c,r)=>r*9+c;from.set(k(c0,r0),null)
      for(let i=0;i<list.length;i++)for(const [dc,dr] of [[0,step],[1,0],[-1,0],[0,-step]]){const q=[list[i][0]+dc,list[i][1]+dr];if(!from.has(k(...q))&&free(...q)){from.set(k(...q),list[i]);list.push(q)}}
      const way=q=>{const o=[];for(;q;q=from.get(k(...q)))o.unshift(q);return o.slice(1).map(([c,r])=>[R.cellX(c),R.cellZ(r)])},base={phase:'play',carry:s.carry,score:s.score}
      const f=R.flag(1-t),end=list.find(([c,r])=>c===4&&r===R.rowOf(f.z));if(end)return {...base,do:'run',way:[...way(end),[f.x,f.z]]}
      const reach=c=>list.filter(q=>q[0]===c&&!R.floorAt(s.blocks,c,q[1]+step,s.dry)&&R.within(c,q[1]+step)).sort((a,b)=>step*(b[1]-a[1]))[0]
      const ends=[...Array(9).keys()].filter(c=>lane==null||c===lane).map(c=>{const q=reach(c);if(!q)return null;let n=0;while(R.within(c,q[1]+step*(n+1))&&!R.floorAt(s.blocks,c,q[1]+step*(n+1),s.dry))n++;return {c,q,n,clear:free(c,q[1]+step*(n+1))}}).filter(Boolean).sort((a,b)=>a.n-b.n||Math.abs(a.c-c0)-Math.abs(b.c-c0))
      const e=ends[0];if(!e)return base
      if(s.carry!=null)return {...base,do:'put',way:way(e.q),look:[R.cellX(e.c),R.cellZ(e.q[1]+step)],n:e.n}
      if(e.n<=most&&e.clear)return {...base,do:'jump',way:way(e.q),look:[R.cellX(e.c),R.cellZ(e.q[1]+step*9)],edge:R.cellZ(e.q[1])+step*.62,step,n:e.n}
      for(const [c,r] of list)for(const [dc,dr] of [[0,step],[1,0],[-1,0],[0,-step]]){const b=R.topOf(s.blocks,c+dc,r+dr);if(b&&!b.s&&b.h>=0)return {...base,do:'take',way:way([c,r]),look:[R.cellX(b.c),R.cellZ(b.r)]}}
      return base
    }
    // The eyes: along the way, or at the thing to work on.
    setInterval(()=>{const p=test.w.p,g=window.__go;if(!g)return;while(g.way.length&&Math.hypot(g.way[0][0]-p.x,g.way[0][1]-p.z)<.3)g.way.shift();const q=g.way[0]||g.look;if(q)p.a=Math.atan2(p.x-q[0],p.z-q[1])},8)
    test.enter(test.plugins.find(g=>g.id==='blocks'))
  })
  await until(()=>__B.look()?.phase,null,10000)
  const shot=n=>page.screenshot({path:join(out,label+'-'+n+'.png')}),look=()=>ev(()=>{const s=__B.look();return s&&{phase:s.phase,score:s.score,level:s.level,team:s.team,out:s.out,done:s.done,streak:s.streak,best:s.best,carry:s.carry,wet:s.blocks.filter(b=>b.h===-1).length,dry:s.dry,who:s.who.length,bot:!!s.bot}}),hud=()=>ev(()=>document.querySelector('#blocks').innerText.replace(/\s*\n+\s*/g,' | '))
  const cdp=phone?await page.context().newCDPSession(page):null,at=sel=>ev(sel=>{const e=[...document.querySelectorAll('#pad button')].find(b=>b.offsetParent&&b.textContent.trim()===sel)||document.querySelector(sel.startsWith('#')?sel:'#none'),r=e?.getBoundingClientRect();return r?.width?[r.x+r.width/2,r.y+r.height/2]:null},sel)
  let down={}
  const points=()=>Object.entries(down).map(([k,[x,y]],id)=>({x,y,id:k==='stick'?1:2}))
  // touchEnd lifts every finger; one of two is lifted by a move without it.
  const touch=async(type)=>cdp.send('Input.dispatchTouchEvent',{type:type==='touchEnd'&&points().length?'touchMove':type,touchPoints:type==='touchEnd'&&!points().length?[]:points()})
  // On a phone: the stick pushed up walks, the chips and the round button are the keys.
  const hold=async(k,on)=>{
    if(!phone)return on?page.keyboard.down(k):page.keyboard.up(k)
    if(k==='ShiftLeft')return
    if(k==='KeyW'){const r=await ev(()=>{const r=document.querySelector('#pad .stick').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});if(on){down.stick=r;await touch('touchStart');down.stick=[r[0],r[1]-70];return touch('touchMove')}delete down.stick;return touch('touchEnd')}
    const r=await at({KeyF:'F',KeyE:'E',Space:'Hüppa'}[k]);if(on){if(!r)return;down[k]=r;return touch('touchStart')}delete down[k];return touch('touchEnd')
  }
  const tap=async(k,ms=50)=>{await hold(k,true);await wait(ms);await hold(k,false)}
  let walking=false
  const walk=async on=>{if(on!==walking){walking=on;if(!phone)await hold('ShiftLeft',on);await hold('KeyW',on)}}
  // Plays until stop(plan) says so; snap: {take,put,bridge,jump,run,out: name} pictures once.
  async function play({most=3,lane=null,stop=()=>false,snap={},secs=150}={}){
    const from=Date.now(),seen=new Set(),pic=async k=>{if(snap[k]&&!seen.has(k)){seen.add(k);await shot(snap[k])}}
    while(Date.now()-from<secs*1000){
      const g=await ev(([m,l])=>{const g=__plan(m,l);window.__go=g.do?g:null;return {...g,left:g.way?.length}},[most,lane])
      if(process.env.TRACE)console.log('   ',g.phase,g.do,g.n,g.carry,g.left,g.out||'')
      if(stop(g)){await walk(false);break}
      if(g.out)await pic('out')
      if(!g.do){await walk(false);if(g.phase==='over')break;await wait(60);continue}
      if(g.n<=5)await pic('bridge')
      if(g.do==='run'){await walk(true);await pic('run');await wait(60);continue}
      if(g.do==='jump'){
        await walk(true)
        const at=await until(([e,s])=>{const p=test.w.p;return s*(p.z-e)>=-.08&&!__go?.way.length||s*(p.z-e)>.1},[g.edge,g.step],3000)
        if(at){await tap('Space',60);await wait(150);await pic('jump');await wait(600)}
        continue
      }
      if(g.left){await walk(true);await until(n=>__go==null||__go.way.length<1,null,2500);await walk(false)}
      await wait(phone?110:70);await pic(g.do==='put'?'put':'take')
      await tap('KeyF');await until(c=>__B.look()?.carry!==c,g.carry,500)
    }
    await walk(false);return look()
  }
  return {page,ev,until,wait,shot,look,hud,tap,play,errors,toasts:()=>ev(()=>__toasts.slice()),line:()=>ev(()=>document.querySelector('#objective').textContent)}
}
const point=()=>g=>g.phase!=='play'&&g.phase!=='ready'
try{
  const main=await (has('win')||has('lose')||has('two')?player('main'):null)
  if(main){await main.wait(700);await main.shot('0-room');ok('the first line says what to do',/lipuni/.test(await main.line()),await main.line());await main.until(()=>__B.look()?.phase==='play',null,6000);await main.wait(300);await main.shot('1-start')}
  if(has('win')){
    const t=Date.now();let s=await main.play({snap:{take:'2-take',put:'3-put',bridge:'4-bridge',jump:'5-jump',run:'6-run',out:'6-out'}})
    ok('a bridge was built and the match won',s.done?.won&&s.score[s.team]===3,{...s,secs:Math.round((Date.now()-t)/1000)});await main.wait(400);await main.shot('7-won')
    ok('the server counted the win',s.done?.streak===1&&s.done.record,await main.hud());ok('and paid within the caps',s.done?.paid===70,s.done?.paid)
    await main.wait(1000);await main.tap('KeyE');ok('the next match at once, a stronger computer',await main.until(()=>{const s=__B.look();return s.phase==='ready'&&s.level===1},null,3000))
  }
  if(has('lose')){
    // First a shove with E, and a step into the water.
    await main.until(()=>__B.look().phase==='play',null,6000);await main.ev(()=>{const b=__B.look().blocks[1],R=__R;__go={way:[[R.cellX(b.c),R.cellZ(b.r+1)]],look:[R.cellX(b.c),R.cellZ(b.r-3)]}})
    await main.page.keyboard.down('KeyW');await main.until(()=>!__go.way.length,null,4000);await main.page.keyboard.up('KeyW');await main.wait(120);await main.tap('KeyE');await main.wait(130);await main.shot('8-shove')
    ok('E shoves the block over the yard into the water',await main.until(()=>{const b=__B.look().blocks[1];return b.h===-1&&!b.by},null,3000))
    await main.ev(()=>{__go={way:[[0,9]],look:[0,-20]}});await main.page.keyboard.down('KeyW');ok('a step into the water is a fall',await main.until(()=>__B.look().out>0,null,6000),await main.line());await main.page.keyboard.up('KeyW');await main.wait(500);await main.shot('8-fall')
    ok('and one is back by the flag a moment later',await main.until(()=>!__B.look().out&&test.w.p.z>9,null,5000))
    const t=Date.now();let snapped=false
    while(Date.now()-t<330000){const s=await main.look();if(s.phase==='over')break;if(!snapped&&s.wet>=4){snapped=true;await main.shot('8-computer')}await main.wait(250)}
    const s=await main.look();ok('who only stands there loses',s.done&&!s.done.won,{done:s.done,secs:Math.round((Date.now()-t)/1000)});await main.wait(300);await main.shot('9-lost')
    ok('the row of wins is over',s.done?.streak===0&&(!has('win')||s.best===1),await main.hud());await main.wait(1000);await main.tap('KeyE');await main.until(()=>__B.look().phase==='ready',null,3000)
  }
  if(has('two')){
    const other=await player('other'),both=async f=>Promise.all([f(main),f(other)])
    ok('two: nobody of the computer, one on each side',(await other.look()).level===null&&(await other.look()).team!==(await main.look()).team,[await main.look(),await other.look()])
    await other.until(()=>__B.look()?.phase==='play',null,8000)
    // Four blocks from each side into the same lane; then one end pushes the other's away.
    await Promise.all([main.play({most:-1,lane:4,stop:g=>g.do==='put'&&g.n<=2,secs:60}),other.play({most:-1,lane:4,stop:g=>g.do==='put'&&g.n<=1,secs:60})])
    const a=await main.look();ok('two: a bridge from both sides',a.wet>=6,a.wet);await main.shot('10-two-bridge');await other.shot('10-two-bridge')
    // The other one goes to the end of its half, looks at the next block and pushes.
    await other.ev(()=>{const s=__B.look(),R=__R,t=s.team,step=t?1:-1;const w=s.blocks.filter(b=>b.h===-1&&b.c===4).sort((a,b)=>step*(a.r-b.r));let last=w[0];window.__last=null;for(const b of w){if(R.bridged(s.blocks,4,b.r+step)){last=b;window.__last=[last.r,b.r+step];break}}window.__go={way:[[R.cellX(4),R.cellZ(R.WET[t?0:1]-step)],[R.cellX(4),R.cellZ(last.r)]],look:[R.cellX(4),R.cellZ(last.r+step*3)]}})
    if((await other.look()).carry!=null){await other.ev(()=>{__keep=__go;__go={way:[],look:[test.w.p.x,test.w.p.z+(__B.look().team?-3:3)]}});await other.wait(80);await other.tap('KeyF');await other.wait(150);await other.ev(()=>{__go=__keep})}
    await other.page.keyboard.down('KeyW');await other.until(()=>!__go.way.length,null,6000);await other.page.keyboard.up('KeyW');await other.wait(120);const before=(await other.look()).wet
    await other.tap('KeyE');ok('two: the bridge pushed away, seen by both',await main.until(n=>__B.look().blocks.filter(b=>b.h===-1).length<n,before,3000)&&(await main.toasts()).some(t=>/lükati sillast/.test(t)),[before,(await main.look()).wet]);await other.shot('11-pushed');await main.shot('11-pushed')
    const was=(await main.look()).score,s=await main.play({stop:point(),secs:100});ok('two: a point against a player',s.score[s.team]===was[s.team]+1&&s.phase==='point',[was,s.score]);await other.wait(200);ok('two: both see the same score',JSON.stringify((await other.look()).score)===JSON.stringify(s.score))
    ok('two: no errors',!other.errors.length,other.errors.slice(0,3));await other.tap('KeyX');await main.wait(700);const l=await main.look();ok('two: one leaves, the computer goes on',l.level!==null&&l.score.join()===s.score.join(),l);await main.shot('12-left');await other.page.close()
  }
  if(main){await main.tap('KeyX');ok('X leaves and takes the score away',await main.until(()=>!test.w.game&&!document.querySelector('#blocks'),null,3000));ok('no errors on the page',!main.errors.length,main.errors.slice(0,3));await main.page.close()}
  if(has('phone')){
    const ph=await player('phone',[390,844]);await ph.wait(600);await ph.shot('0-room');await ph.until(()=>__B.look()?.phase==='play',null,6000)
    const s=await ph.play({stop:point(),snap:{take:'1-take',put:'2-put',bridge:'3-bridge',jump:'4-jump'},secs:120});ok('phone: a point by touch',s.score[s.team]===1,s);await ph.shot('5-point');ok('phone: no errors',!ph.errors.length,ph.errors.slice(0,3))
  }
}finally{await browser.close()}
console.log((failed?failed+' FAILED':'all ok')+' · '+Math.round((Date.now()-t0)/1000)+' s · '+out)
process.exit(failed?1:0)
