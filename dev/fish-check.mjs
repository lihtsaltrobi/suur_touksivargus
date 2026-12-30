// B1943: plays the fishing with real keys at the three waters: node dev/fish-check.mjs URL OUTDIR [part …]
// parts: small, big, slack, break, under, sea, river, look, ice, two, phone. Without one: all of them.
// B2105: spots (only when asked for; ONLY=ahja,narva: some of them): stands at every water, looks whether the ground is dry, one can fish there and there is water under the
// whole cast, and has the server bring up every kind that lives there: each must be counted in the book. PICS=1: a picture of each place.
import {launch,open} from './shots.mjs'
const [url='http://127.0.0.1:8080',dir='.',...parts]=process.argv.slice(2),want=p=>!parts.length||parts.includes(p)
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{browser}=await launch()
const boot=async(name,o={})=>{
  const wrap={newPage:async a=>(await browser.newContext(o.phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,url,{size:[1000,640],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...o},name)
  page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  await page.evaluate(async()=>{setInterval(()=>{if(window.__cut?.active())window.__cut.stop('people')},300);window.g=await import('./game.js');window.F=await import('./fish-rules.js')})
  return page
}
const go=async(page,id,u=0)=>{
  await page.evaluate(([id,u])=>{const q=F.world(F.spots[id],u,0);debug.teleport(q.x,q.z)},[id,u])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000,polling:300});await sleep(2500)
  await page.evaluate(([id,u])=>{const s=F.spots[id],q=F.world(s,u,0);g.p.x=q.x;g.p.z=q.z;g.p.y={meri:-12.6,tiik:1.6,jogi:17.6}[id]??g.town.height(q.x,q.z);g.p.swimming=false;g.p.a=Math.atan2(-s.out.x,-s.out.z)},[id,u])
  await page.waitForFunction(id=>test.fishing.place?.id===id&&Math.abs(test.fishing.place.man.position.y-g.town.height(test.fishing.place.man.position.x,test.fishing.place.man.position.z)-(F.spots[id].deck||0))<.05,id,{timeout:60000,polling:300});await sleep(1500)
}
const shot=(page,name)=>page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:88})
// Holds E until the mark is r out (0 near .. 1 far) and lets go; at: the sign to aim for instead. Returns what bit.
const cast=async(page,{r=.3,wish,kg,name,pic}={})=>{
  if(wish)await page.evaluate(([n,k])=>test.fishing.wish(n,k),[wish,kg]);await sleep(1600)
  await page.keyboard.down('KeyE');await page.waitForFunction(r=>{const s=test.fishing.state;return s?.stage==='aim'&&Math.abs(s.r-r)<.05},r,{timeout:15000,polling:15})
  if(pic)await shot(page,pic)
  await page.keyboard.up('KeyE');await page.waitForFunction(()=>test.fishing.state?.stage==='wait',null,{timeout:15000,polling:30})
}
const bite=async(page,pic,wait)=>{
  if(wait){await sleep(500);await shot(page,wait)}
  await page.waitForFunction(()=>test.fishing.bites,null,{timeout:20000,polling:20});if(pic)await shot(page,pic)
  await page.keyboard.press('KeyE',{delay:40})
}
const say=async(page,label)=>{await sleep(500);console.log(label,await page.evaluate(()=>JSON.stringify({card:test.fishing.card(),toast:document.querySelector('#toast')?.textContent,state:test.fishing.state?.stage||null,money:g.stats.money})))}
// Plays the fight as a good angler, or as one who only winds ('mash') or does nothing ('idle').
const fight=async(page,how='good',pics={})=>{
  await page.waitForFunction(()=>test.fishing.state?.stage==='fight',null,{timeout:8000,polling:20})
  const t0=Date.now(),down=new Set(),key=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);await page.keyboard[on?'down':'up'](k)};let ran=0
  for(;;){
    const f=await page.evaluate(()=>{const f=test.fishing.state?.f;return f&&{d:f.d,run:f.run,warn:f.warn,pull:f.pull,side:f.side,to:f.to,out:f.out,tired:f.tired}})
    if(!f||f.out)break
    await key('KeyE',how==='mash'||how==='good'&&(!f.run&&!f.warn||f.pull<.2))
    if(how!=='idle'){const s=f.side*f.to;await key('KeyA',s>.12&&f.to>0);await key('KeyD',s>.12&&f.to<0)}
    if(f.run&&ran++===3&&pics.run)await shot(page,pics.run)
    if(pics.reel&&!f.run&&f.pull>.4&&f.tired>.35){await shot(page,pics.reel);pics.reel=null}
    if(pics.tight&&f.pull>.88){await shot(page,pics.tight);pics.tight=null}
    await sleep(15)
  }
  for(const k of [...down])await page.keyboard.up(k)
  return ((Date.now()-t0)/1000).toFixed(1)+' s'
}
const run=async(name,f)=>{if(name==='spots'?parts.includes(name):want(name))try{await f()}catch(e){console.log('FAILED',name,e.message.split('\n')[0])}}
let page
await run('spots',async()=>{
  page=await boot('Mari',{time:'19:30'});const ids=await page.evaluate(()=>F.spotIds),bad=[];let caught=0,back=0
  await page.evaluate(()=>{window.said=[];const was=g.net.onFish,saw=g.net.onNature;g.net.onFish=m=>{said.push(m);was(m)};g.net.onNature=m=>{if(m.saw)said.push(m);saw(m)}})
  for(const id of ids){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(id))continue
    await go(page,id);await sleep(1500)
    const s=await page.evaluate(id=>{
      const s=F.spots[id],p=g.p,dry=q=>g.town.waterAt?.(q.x,q.z)??(g.town.water(q.x,q.z)?g.town.height(q.x,q.z)+1:null),off=[]
      for(const u of [-s.half,0,s.half])for(const a of [-F.aimMost*.6,0,F.aimMost*.6])for(const r of [0,.25,.5,.75,1]){const q=F.target(s,F.world(s,u,0),a,r);if(dry(q)===null)off.push([u,+a.toFixed(2),r])}
      const man=test.fishing.place.man.position
      return {offer:g.G.action?.label,swims:!!p.swimming,y:+p.y.toFixed(2),ground:+g.town.height(p.x,p.z).toFixed(2),wet:dry(p)!==null&&dry(p)>g.town.height(p.x,p.z)+.05,man:dry(man)!==null&&dry(man)>g.town.height(man.x,man.z)+.05,level:dry(F.target(s,s,0,.5)),off,kinds:F.names.filter(n=>F.kinds[n].in[id])}
    },id)
    const wrong=[!/õng|Viska|Püüa/i.test(s.offer||'')&&'ei saa püüda: '+s.offer,s.swims&&'ujub',!['tiik','meri'].includes(id)&&s.wet&&'seisab vees',!['tiik','meri'].includes(id)&&s.man&&'vana kalamees seisab vees',s.off.length&&'vett pole: '+JSON.stringify(s.off)].filter(Boolean)
    if(process.env.PICS){await page.evaluate(()=>{g.G.pitch=.2});await sleep(600);await shot(page,'koht-'+id)}
    const got=[]
    for(const n of s.kinds){
      const r=await page.evaluate(async([id,n])=>{
        const s=F.spots[id],k=F.kinds[n],kg=k.kg[0]+(k.kg[1]-k.kg[0])*.6,wait=async(f,ms)=>{for(let t=0;t<ms;t+=50){const r=said.find(f);if(r)return r;await new Promise(r=>setTimeout(r,50))}return null}
        for(let go=0;go<3;go++){
          said.length=0;g.net.send({fish:{o:'wish',name:n,kg}});await new Promise(r=>setTimeout(r,700));const q=F.target(s,g.p,0,(k.r[0]+k.r[1])/2);g.net.send({fish:{o:'cast',at:[q.x,q.z]}})
          const c=await wait(m=>m.cast||m.error,4000);if(!c?.cast)continue
          await new Promise(r=>setTimeout(r,Math.max(0,c.cast.bite-g.net.now()+150)));g.net.send({fish:{o:'strike'}})
          let m=await wait(m=>m.fight||m.got||m.lost,4000);if(m?.fight){await new Promise(r=>setTimeout(r,F.soonest(m.fight.d)*1000+400));g.net.send({fish:{o:'land'}});m=await wait(m=>m.got||m.lost,4000)}
          if(!m?.got)continue
          const w=await wait(m=>m.saw,3000);return {got:m.got,saw:w?.saw||null}
        }
        return {none:said.slice(0,3)}
      },[id,n])
      if(r.got?.name===n&&r.saw?.kind===n){caught++;if(r.got.back)back++;got.push(n+(r.got.back?' ('+r.got.back+')':' €'+r.got.pay))}else wrong.push(n+' ei tulnud: '+JSON.stringify(r))
    }
    await page.mouse.move(500+Math.random()*40,300);if(await page.evaluate(()=>{const b=[...document.querySelectorAll('#choose button')].find(b=>/Hiljem/.test(b.textContent)&&b.offsetParent);b?.click();return !!b}))await sleep(600)
    if(wrong.length)bad.push(id);console.log((wrong.length?'VIGA ':'ok   ')+id,'y',s.y,'maa',s.ground,'vesi',s.level,'|',got.join(', '),wrong.length?'| '+wrong.join(' ; '):'','| raamatus '+await page.evaluate(()=>Object.keys(test.nature.view('fish')?.seen||{}).join(',')))
  }
  const book=await page.evaluate(()=>Object.keys(test.nature.view('fish')?.seen||{}).length);console.log((bad.length?'VEAD '+bad.join(','):'KORRAS')+' · '+caught+' kala, neist '+back+' läks tagasi · raamatus '+book+' liiki');await shot(page,'spots-end')
})
if(['small','big','slack','break','under'].some(want)){
  page=await boot('Mari');await go(page,'tiik');await shot(page,'ready')
  console.log('ready',await page.evaluate(()=>JSON.stringify({a:g.G.action?.label,y:g.p.y,schools:test.fishing.schools(),now:test.fishing.now()})))
  await run('small',async()=>{await cast(page,{r:.1,wish:'särg',kg:.14,pic:'aim-near'});const d1=await page.evaluate(()=>test.fishing.state.cast.d);await bite(page,'bite','wait');await sleep(650);await shot(page,'small');await say(page,'small')
    await cast(page,{r:.95,wish:'linask',kg:.5,pic:'aim-far'});console.log('near',d1,'far',await page.evaluate(()=>test.fishing.state.cast.d));await bite(page);await say(page,'second')})
  await run('under',async()=>{await cast(page,{r:.2,wish:'haug',kg:.55});await bite(page);await sleep(900);await shot(page,'under');await say(page,'under')})
  await run('big',async()=>{await cast(page,{r:.6,wish:'haug',kg:6.4});await bite(page);const t=await fight(page,'good',{run:'fight-run',reel:'fight-reel'});await sleep(900);await shot(page,'big');await say(page,'big '+t)})
  await run('slack',async()=>{await cast(page,{r:.6,wish:'linask',kg:.72});await bite(page);const t=await fight(page,'idle');await say(page,'idle '+t)})
  await run('break',async()=>{await cast(page,{r:.6,wish:'karpkala',kg:7});await bite(page);const t=await fight(page,'mash',{tight:'fight-tight'});await say(page,'mash '+t)})
}
const at=(id,wish,kg,r,pre,o)=>async()=>{
  page=await boot('Mari',o);await go(page,id);await shot(page,pre+'-ready');console.log(pre,await page.evaluate(()=>JSON.stringify({a:g.G.action?.label,y:g.p.y,sw:g.p.swimming,schools:test.fishing.schools()})))
  await cast(page,{r,wish,kg,pic:pre+'-aim'});await bite(page,pre+'-bite');const t=await fight(page,'good',{run:pre+'-run',reel:pre+'-reel'}).catch(()=>0);await sleep(800);await shot(page,pre+'-catch');await say(page,pre+' '+t)
}
await run('sea',at('meri','meriforell',4.2,.6,'sea',{time:'06:30'}))
await run('river',at('jogi','koha',3.6,.8,'river',{time:'20:30'}))
// The signs on the water, the old angler and his word, the book on the phone.
await run('look',async()=>{
  page=await boot('Mari');await go(page,'tiik');await page.evaluate(()=>{g.G.pitch=.25});await sleep(500);await shot(page,'signs')
  for(const id of ['tiik','meri','jogi']){
    if(id!=='tiik')await go(page,id)
    await page.evaluate(id=>{const s=F.spots[id],m=test.fishing.place.man.position,q=F.local(s,m),b=F.world(s,q.u+1.3*(q.u<0?1:-1),q.v+1.2);g.p.x=b.x;g.p.z=b.z;g.p.a=Math.atan2(b.x-m.x,b.z-m.z);g.G.pitch=.12},id);await sleep(1500)
    console.log(id,await page.evaluate(()=>JSON.stringify([g.G.action?.label,g.p.y,test.fishing.now()])));await page.keyboard.press('KeyE',{delay:40});await sleep(700);await shot(page,'angler-'+id)
  }
})
await run('ice',async()=>{
  page=await boot('Mari',{season:'winter'})
  await page.evaluate(()=>{const s=test.climate.stations.find(s=>s.name.includes('Tallinn'))||test.climate.stations[0];debug.teleport(s.x,s.z);window.st=s.id});await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:120000,polling:300});await sleep(1500)
  await page.evaluate(()=>test.climate.wish(st,{season:'winter'}));await sleep(1500);console.log('season',await page.evaluate(()=>test.fishing.now().season))
  await go(page,'tiik');await shot(page,'ice-ready');await cast(page,{r:.5,wish:"ahven",kg:.35,pic:'ice-aim'}).catch(e=>console.log('ice cast',e.message.slice(0,60)))
  await bite(page,'ice-bite');await sleep(900);await shot(page,'ice-small');await say(page,'ice small')
  await cast(page,{r:.6,wish:'haug',kg:4});await bite(page);const t=await fight(page,'good',{run:'ice-run'});await sleep(900);await shot(page,'ice-big');await say(page,'ice '+t)
  await page.evaluate(()=>test.climate.wish(st,{season:'spring'}))
})
// Two anglers side by side: each sees the other's rod, line, fight and fish, and both are paid.
await run('two',async()=>{
  const a=await boot('Mari',{time:'18:30'}),b=await boot('Jüri',{time:'18:30'});await go(a,'jogi',-1.6);await go(b,'jogi',1.6);await sleep(2500)
  await b.evaluate(()=>{g.p.a+=.35});await cast(a,{r:.5,wish:'haug',kg:5.5});await sleep(900);await b.bringToFront();await sleep(700)
  console.log('b sees the line',await b.evaluate(()=>JSON.stringify([...test.fishing.marks.values()].map(o=>o.at))));await shot(b,'two-cast')
  await a.bringToFront();await bite(a);let pic=false;const watch=(async()=>{await sleep(5000);pic=await b.evaluate(()=>[...test.fishing.marks.values()].map(o=>({fight:o.fight,strain:o.strain})));await shot(b,'two-fight')})()
  const t=await fight(a);await watch;console.log('a',t,'b saw',JSON.stringify(pic));await sleep(900);await shot(b,'two-catch');await say(a,'a');console.log('b toast',await b.evaluate(()=>document.querySelector('#toast')?.textContent))
  await b.bringToFront();await b.evaluate(()=>{g.p.a-=.35});await cast(a,{r:.2,wish:'ahven',kg:.3});await cast(b,{r:.4,wish:'särg',kg:.3});await sleep(300);await shot(b,'two-both');await bite(b);await say(b,'b')
})
// A phone: the yellow button is held with a real touch, the stick steers.
await run('phone',async()=>{
  page=await boot('Mari',{size:[844,390],phone:true});await go(page,'tiik');const cdp=await page.context().newCDPSession(page)
  const touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts}),at=sel=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},sel)
  await touch('touchStart',{x:400,y:150,id:9});await touch('touchEnd');await sleep(800);await shot(page,'phone-ready')
  const throwTo=async(r,wish,kg,pic)=>{
    await page.evaluate(([n,k])=>test.fishing.wish(n,k),[wish,kg]);await sleep(1600);const b=await at('#pad .act');await touch('touchStart',{...b,id:1})
    await page.waitForFunction(r=>{const s=test.fishing.state;return s?.stage==='aim'&&Math.abs(s.r-r)<.06},r,{timeout:15000,polling:15});if(pic)await shot(page,pic)
    await touch('touchEnd');await page.waitForFunction(()=>test.fishing.state?.stage==='wait',null,{timeout:15000,polling:30});await page.waitForFunction(()=>test.fishing.bites,null,{timeout:20000,polling:20})
    const c=await at('#pad .act');await touch('touchStart',{...c,id:1});await sleep(50);await touch('touchEnd')
  }
  await throwTo(.3,'ahven',.4,'phone-aim');await sleep(900);await shot(page,'phone-small');await say(page,'phone small')
  await throwTo(.5,'haug',4.5);await page.waitForFunction(()=>test.fishing.state?.stage==='fight',null,{timeout:8000,polling:20})
  const st={x:120,y:290},pts=new Map();let shown=false,n=0;const t0=Date.now()
  // CDP lets go of all fingers at once: the ones that stay down are put back.
  const put=async(id,q)=>{const had=pts.has(id);if(!q){if(had){pts.delete(id);await touch('touchEnd');const left=[...pts];pts.clear();for(const [i,p] of left){if(i===2)await put(2,st);await put(i,p)}}return}
    pts.set(id,{...q,id});await touch(had?'touchMove':'touchStart',...pts.values())}
  for(;;){
    const f=await page.evaluate(()=>{const f=test.fishing.state?.f;return f&&{run:f.run,warn:f.warn,pull:f.pull,side:f.side*f.to,to:f.to,out:f.out}});if(!f||f.out)break
    const want=!f.run&&!f.warn||f.pull<.2;if(want!==pts.has(1))await put(1,want?await at('#pad .act'):null)
    if(f.side>.12){if(!pts.has(2)){await put(2,st);await put(2,{x:st.x-f.to*22,y:st.y})}await put(2,{x:st.x-f.to*(44+(n++%2)),y:st.y});if(process.env.TRACE)console.log(f.side.toFixed(2),await page.evaluate(()=>JSON.stringify([g.pad.on,g.pad.side])))}else if(pts.has(2)&&f.side<0)await put(2,null)
    if(!shown&&pts.has(1)&&f.pull>.45){shown=true;await shot(page,'phone-fight')}
    await sleep(20)
  }
  await put(1,null);await put(2,null);await sleep(900);await shot(page,'phone-big');await say(page,'phone big '+((Date.now()-t0)/1000).toFixed(1)+' s')
  await page.evaluate(()=>{g.phoneApp.toggle();g.phoneApp.use('fish')});await sleep(1500);await shot(page,'phone-book')
})
await browser.close();process.exit(0)
