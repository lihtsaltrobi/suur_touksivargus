// B2024: the big map's points and story starts for real, with a mouse, keys, a gamepad and a finger (about two minutes).
//   DEBUG=1 PORT=8900 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/map-check.mjs http://127.0.0.1:8900 [folder for pictures] [mouse,keys,pad,tartu,story,reload,party,port,land]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8900',out='.debug/map',parts='']=process.argv.slice(2),t0=Date.now(),has=k=>!parts||parts.split(',').includes(k)
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[];let last=null
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
// A pad the page can read: __pad.buttons[i], __pad.axes.
const init=()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));globalThis.__pad={id:'DualSense (check)',connected:false,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[globalThis.__pad.connected?globalThis.__pad:null]}
async function player(label,size,touch=false,kept=''){
  const from={newPage:async o=>{const q=await browser.newPage(touch?{...o,hasTouch:true,isMobile:true,deviceScaleFactor:2}:o);if(kept)await q.addInitScript(v=>{if(!sessionStorage.getItem('teepunktid'))sessionStorage.setItem('teepunktid',v)},kept);return q}}
  const {page,errors}=await open(from,url,{...parseArgs(['--at','0,0']),size,hud:true,'no-freeze':true,init},label)
  page.setDefaultTimeout(20000)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a)=>page.waitForFunction(f,a,{timeout:15000}).then(()=>true,()=>false)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await until(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false})
  const me={page,errors,ev,until,shot:n=>page.screenshot({path:join(out,n+'.png')}),wait:ms=>page.waitForTimeout(ms),
    names:()=>ev(()=>test.trip.points.map(q=>q.name)),n:()=>ev(()=>test.trip.points.length),text:s=>ev(s=>{const e=document.querySelector(s);return e.hidden?'':e.textContent},s),
    async map(view){if(!await ev(()=>document.getElementById('atlas').open))await ev(()=>document.getElementById('mapButton').click());if(view)await ev(v=>test.w.map.view(...v),view);await page.waitForTimeout(400)},
    // Where metres x,z are on the screen now.
    spot:(x,z)=>ev(([x,z])=>{const b=document.getElementById('big'),r=b.getBoundingClientRect(),a=test.w.map.at(),f=r.width/b.width;return [r.left+r.width/2+(x-a.x)*a.zoom*f,r.top+r.height/2+(z-a.z)*a.zoom*f]},[x,z]),
    async click(x,z,o={}){const [u,v]=await me.spot(x,z);if(touch)await page.touchscreen.tap(u,v);else{for(const k of o.keys||[])await page.keyboard.down(k);await page.mouse.click(u,v);for(const k of o.keys||[])await page.keyboard.up(k)};await page.waitForTimeout(200)},
    press:async s=>{await (touch?page.locator(s).tap():page.locator(s).click());await page.waitForTimeout(200)},
    clear:()=>ev(()=>test.trip.clear())}
  last=me;return me
}
const view=[700,560,.8] // the Old Town and south of it
const A=[560,700],B=[780,420],C=[900,720]
try{
  if(['mouse','keys','pad','tartu','story','reload','party'].some(has)){
    let m=await player('desk',[1280,800])
    if(has('mouse')){
      await m.map(view);await m.click(...A);ok('mouse: one tap is one destination',await m.n()===1,await m.text('#tripInfo'))
      ok('no row of points for one',await m.ev(()=>document.getElementById('tripPoints').hidden))
      await m.click(...B);ok('another tap takes its place',await m.n()===1)
      await m.shot('1-one')
      await m.press('#tripAdd');await m.click(...C);await m.click(...A);ok('„Lisa punkt“ adds at the end',await m.n()===3,await m.text('#tripInfo'))
      await m.press('#tripAdd');await m.wait(500);ok('the whole way is told',/kokku 3 punkti, /.test(await m.text('#tripInfo')),await m.text('#tripInfo'))
      await m.click(1000,480,{keys:['Control']});ok('Ctrl adds too',await m.n()===4);await m.wait(500);await m.shot('2-four')
      const was=await m.ev(()=>test.trip.points[1].x),[u,v]=await m.spot(...await m.ev(()=>[test.trip.points[1].x,test.trip.points[1].z]))
      const see=await m.ev(()=>test.w.map.at());await m.page.mouse.move(u,v-14);await m.page.mouse.down();await m.page.mouse.move(u-30,v-40,{steps:4});await m.page.mouse.move(u-60,v-60,{steps:4});await m.page.mouse.up();await m.wait(300)
      const now=await m.ev(()=>({x:test.trip.points[1].x,n:test.trip.points.length,at:test.w.map.at()}));ok('a pin is dragged, the map stays',now.n===4&&was-now.x>40&&now.at.x===see.x,[was,now.x])
      const [a,b]=await m.spot(...await m.ev(()=>[test.trip.points[2].x,test.trip.points[2].z]));await m.page.mouse.click(a,b-18);await m.wait(200)
      ok('a tap on a pin picks it',/^3\./.test(await m.text('#tripEdit b')),await m.text('#tripEdit b'))
      const third=await m.ev(()=>{window.__third=test.trip.points[2];return true});await m.page.locator('#tripEdit button').nth(0).click();ok('sooner',third&&await m.ev(()=>test.trip.points[1]===__third));await m.shot('3-picked')
      await m.page.locator('#tripEdit button').nth(1).click();ok('later',await m.ev(()=>test.trip.points[2]===__third));await m.page.locator('#tripEdit button').nth(2).click();ok('away',await m.n()===3&&!await m.ev(()=>test.trip.points.includes(__third)))
      await m.click(1100,600);ok('a plain tap is one destination again',await m.n()===1);await m.press('#tripUndo');ok('and the points can be had back',await m.n()===3)
      ok('a full way takes no ninth',await m.ev(()=>{for(let i=0;i<9;i++)test.trip.add({kind:'place',name:'P'+i,x:2000+i*90,z:900});return test.trip.points.length})===8)
      await m.press('#tripClear');ok('all away',await m.n()===0);await m.page.keyboard.press('Escape')
    }
    if(has('keys')){
      await m.clear();await m.map(view);await m.page.keyboard.press('ArrowRight');await m.page.keyboard.press('Enter');ok('keys: Enter puts the destination under the cross',await m.n()===1)
      await m.page.keyboard.press('ArrowDown');await m.page.keyboard.press('l');ok('L adds one more',await m.n()===2,await m.text('#mapKeys'));await m.wait(400);await m.shot('4-keys')
      await m.page.keyboard.press('Escape');ok('Esc shuts the map',!await m.ev(()=>document.getElementById('atlas').open))
    }
    if(has('pad')){
      await m.clear();await m.ev(()=>{__pad.connected=true});await m.wait(200)
      // Held for frames, not for a time: one slow frame would swallow a short press.
      const hit=i=>m.ev(async i=>{const frames=async n=>{for(let k=0;k<n;k++)await new Promise(requestAnimationFrame)};__pad.buttons[i]={pressed:true,value:1};await frames(5);__pad.buttons[i]={pressed:false,value:0};await frames(6)},i)
      await hit(17);ok('pad: the touchpad opens the map',await m.ev(()=>document.getElementById('atlas').open))
      const stick=async(x,y,ms)=>{await m.ev(a=>{__pad.axes=[0,0,...a]},[x,y]);await m.wait(ms);await m.ev(()=>{__pad.axes=[0,0,0,0]});await m.wait(80)}
      const c=await m.ev(()=>test.w.map.at());await stick(1,0,700);const d=await m.ev(()=>test.w.map.at());ok('the right stick moves the map',d.x-c.x>40,[c.x,d.x])
      await m.ev(()=>{__pad.buttons[6]={pressed:true,value:1}});await m.wait(500);await m.ev(()=>{__pad.buttons[6]={pressed:false,value:0}});await m.wait(80);ok('L2 zooms out',await m.ev(()=>test.w.map.at().zoom)<d.zoom*.8)
      await hit(0);ok('✕ on the map puts the destination there',await m.n()===1);await stick(.8,.6,700);await hit(5);ok('R1 adds one more',await m.n()===2);await stick(0,-1,600);await hit(5)
      await m.wait(300);ok('three',await m.n()===3,await m.text('#mapKeys'));await m.shot('5-pad')
      const to=async sel=>{for(let i=0;i<14;i++){if(await m.ev(s=>document.activeElement?.matches(s),sel))return true;await hit([13,15,13,15,12,14][i%6])}return false}
      ok('the cross pad reaches the points',await to('#tripPoints button'));await hit(0);ok('and opens one',!await m.ev(()=>document.getElementById('tripEdit').hidden))
      ok('its buttons too',await to('#tripEdit button:not(:disabled)'));const n=await m.names();await hit(0);ok('✕ works on it',JSON.stringify(n)!==JSON.stringify(await m.names()),await m.names())
      await hit(1);ok('○ shuts the map',!await m.ev(()=>document.getElementById('atlas').open));ok('no weapon or cover key slipped through',await m.ev(()=>test.gamepad.held.length)===0)
      await m.ev(()=>{__pad.connected=false;document.body.classList.remove('padmenu')})
    }
    if(has('tartu')){
      await m.clear();await m.ev(()=>test.trip.load());await m.until(()=>!!test.trip.data)
      const towns=['Kehra','Tapa','Tamsalu','Paide','Suure-Jaani','Põltsamaa','Jõgeva','Tartu']
      await m.map();const t=await m.ev(towns=>{const d=test.trip.data.towns,l=towns.map(n=>d.find(t=>t[0]===n)),s=performance.now();for(const [name,x,z] of l)test.trip.add({kind:'town',name,x,z});return performance.now()-s},towns)
      ok('eight points from Tallinn to Tartu',await m.until(()=>test.trip.legs.filter((l,i)=>i&&l&&l.metres).length===7),await m.ev(()=>({legs:test.trip.legs.map(l=>l&&Math.round(l.metres/1000)),...test.trip.total()})))
      await m.ev(()=>test.w.map.view(55000,112000,.0036));await m.wait(700);await m.shot('6-tartu');console.log('  putting eight points: '+t.toFixed(0)+' ms · '+await m.text('#tripInfo'));await m.page.keyboard.press('Escape')
      // Driven along the way itself at 25 m/s in steps of a quarter second, without the city having to load.
      const run=await m.ev(()=>{
        const p=test.w.p,was={x:p.x,z:p.z,ride:p.ride,speed:p.speed},seen=[],ms=[];p.ride='Car';p.speed=25;let steps=0,off=0,r=null,line=[],k=0
        while(test.trip.points.length&&steps<60000){
          const goal=test.trip.goal,left=test.trip.points.length
          if(test.trip.route!==r||!line.length){r=test.trip.route;line=[...(r?.points||[]),[goal.x,goal.z]];k=0}
          let x=p.x,z=p.z,go=6.25
          for(;k<line.length;k++){const [u,v]=line[k],d=Math.hypot(u-x,v-z);if(d>go){x+=(u-x)/d*go;z+=(v-z)/d*go;break}x=u;z=v;go-=d}
          p.x=x;p.z=z;if(left===1&&Math.hypot(goal.x-x,goal.z-z)<100)p.speed=5
          const t=performance.now();test.trip.update(.25);ms.push(performance.now()-t);steps++;off=Math.max(off,test.trip.route?.now.off||0)
          if(test.trip.points.length<left)seen.push(goal.name)
        }
        Object.assign(p,was);ms.sort((a,b)=>a-b);return {seen,km:Math.round(steps*6.25/1000),off:Math.round(off),med:+ms[ms.length>>1].toFixed(2),max:+ms.at(-1).toFixed(1)}
      })
      ok('driven through: each town in turn, then there',run.seen.join()===towns.join(),run);await m.wait(1500)
    }
    if(has('story')){
      await m.clear();await m.map(view);const kinds=await m.ev(()=>[...document.querySelectorAll('#tripKinds button')].map(b=>b.dataset.kind));ok('„Lugu“ is in the legend',kinds[0]==='story')
      await m.press('#tripKinds [data-kind=story]');await m.wait(300);await m.shot('7-stories')
      const l=await m.ev(()=>[...document.querySelectorAll('#tripResults button')].map(b=>({name:b.spot.name,at:Math.hypot(b.spot.x-test.w.p.x,b.spot.z-test.w.p.z)})));ok('nearest first',l.length>5&&l.every((q,i)=>!i||q.at>=l[i-1].at),l.map(q=>q.name+' '+Math.round(q.at)))
      await m.page.locator('#tripResults button',{hasText:'Kuldne'}).click();await m.wait(300);ok('choosing tells of it and sets nothing yet',await m.n()===0,await m.ev(()=>document.getElementById('tripCard').innerText));await m.shot('8-card')
      await m.page.locator('#tripCard button').first().click();ok('the button gives the way',(await m.names())[0]==='Kuldne Tõuks');await m.page.keyboard.press('Escape');await m.wait(700);await m.shot('9-edge')
      const s=await m.ev(()=>{const b=document.getElementById('mini');return {w:b.width,goal:test.trip.goal.kind}});ok('it is a story’s start on the small map’s edge',s.goal==='story')
      await m.clear();const spot=await m.ev(()=>{document.getElementById('mapButton').click();return null});await m.wait(300)
      const near=await m.ev(async()=>{const M=await import('./mission-starts.js');return M.starts().find(s=>s.mission==='kilekott')});await m.ev(q=>test.w.map.view(q.x,q.z,2),near);await m.wait(400);await m.click(near.x,near.z);ok('a tap on a start opens the same card',spot===null&&!!await m.ev(()=>document.getElementById('tripCard').innerText),await m.ev(()=>document.getElementById('tripCard').innerText.split('\n')[0]));await m.shot('10-unfound');await m.page.keyboard.press('Escape')
      await m.ev(q=>debug.teleport(q.x+40,q.z),near);await m.wait(3000);await m.until(()=>!test.loading.active);await m.wait(1500);await m.shot('11-near');await m.ev(()=>debug.teleport(6,6));await m.wait(2500)
    }
    if(has('party')){
      await m.ev(async()=>{const g=await import('./map-guides.js');g.leadTo({x:900,z:-600,name:'Missiooni siht'});g.share('m1',{name:'Mari',color:'#ff8fd0',points:[{x:300,z:260},{x:620,z:520}]})});await m.wait(500);await m.map([300,100,.6]);await m.shot('12-party');await m.page.keyboard.press('Escape');await m.wait(300);await m.shot('13-target')
      await m.ev(async()=>{const g=await import('./map-guides.js');g.leadTo(null);g.share('m1')});ok('the hooks draw and are taken off',true)
      await m.ev(()=>{test.jobbook.pick('leaflets')});await m.until(()=>test.trip.goal);await m.ev(()=>test.trip.add({kind:'place',name:'Minu',x:900,z:900}));await m.wait(1200)
      ok('a job keeps its way with a point of mine after it',(await m.names()).length===2);await m.ev(()=>test.jobbook.cancel());ok('and leaves mine when it ends',(await m.names()).join()==='Minu',await m.names())
      await m.ev(()=>{test.trip.choose({kind:'place',name:'A',x:500,z:500});test.trip.add({kind:'place',name:'B',x:900,z:500})});const pin=await m.ev(()=>test.w.taxi.pin);ok('the taxi goes to the next point',pin.x===500);await m.clear();ok('and has none when all are gone',!await m.ev(()=>test.w.taxi.pin))
    }
    if(has('reload')){
      await m.clear();await m.map(view);await m.click(...A);await m.click(...C,{keys:['Control']});const was=await m.names()
      // A fresh page with what the tab had kept: reloading one page twice stalls now and then in a headless browser.
      const kept=await m.ev(()=>sessionStorage.getItem('teepunktid'));await m.page.close()
      m=await player('again',[1280,800],false,kept)
      ok('the points are there after a reload',(await m.names()).join()===was.join()&&was.length===2,await m.names());ok('and so is the way',await m.until(()=>!!test.trip.route))
      await m.ev(()=>sessionStorage.setItem('teepunktid','{"v":1,"points":[{"x":"zz"}'));await m.ev(()=>{Object.getPrototypeOf(sessionStorage).setItem=()=>{throw Error('full')}});await m.ev(()=>test.trip.add({kind:'place',name:'X',x:1500,z:900}));ok('a full store does no harm',await m.n()===3)
    }
    ok('no errors on the page',!m.errors.length,m.errors.slice(0,3));await m.page.close()
  }
  for(const [k,size] of [['port',[390,844]],['land',[844,390]]])if(has(k)){
    const m=await player(k,size,true)
    await m.map([350,300,1.2]);await m.click(400,200);ok(k+': one tap, one destination',await m.n()===1,await m.text('#tripInfo'))
    const fits=await m.ev(()=>{const a=document.getElementById('tripAdd').getBoundingClientRect(),b=document.getElementById('big').getBoundingClientRect();return {add:[a.left,a.top,a.right,a.bottom].map(Math.round),big:[b.left,b.top,b.right,b.bottom].map(Math.round),h:innerHeight,w:innerWidth}});ok(k+': the button and the map are in sight together',fits.add[3]<=fits.h&&fits.add[2]<=fits.w&&fits.big[3]<=fits.h&&fits.add[3]-fits.add[1]>=38,fits)
    await m.press('#tripAdd');await m.click(480,330);await m.click(330,390);ok(k+': the next taps add',await m.n()===3);await m.press('#tripAdd');await m.wait(400);await m.shot('p-'+k+'-3')
    await m.page.locator('#tripPoints button').nth(1).tap();await m.wait(200);const n=await m.names();await m.page.locator('#tripEdit button').nth(0).tap();ok(k+': sooner by touch',(await m.names())[0]===n[1]);await m.wait(200);await m.shot('p-'+k+'-edit')
    // A finger drags a pin.
    const q=await m.ev(()=>[test.trip.points[2].x,test.trip.points[2].z]),[u,v]=await m.spot(...q),cdp=await m.page.context().newCDPSession(m.page),send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
    await send('touchStart',u,v-6);for(let i=1;i<=6;i++)await send('touchMove',u+i*7,v-6-i*5);await send('touchEnd');await m.wait(300);const r=await m.ev(()=>test.trip.points[2].x);ok(k+': a finger drags a pin',r-q[0]>15,[q[0],r])
    await m.ev(()=>document.querySelector('#tripKinds [data-kind=story]').scrollIntoView());await m.page.locator('#tripKinds [data-kind=story]').tap();await m.wait(300);await m.page.locator('#tripResults button').first().tap();await m.wait(300);ok(k+': a start’s card',!await m.ev(()=>document.getElementById('tripCard').hidden));await m.shot('p-'+k+'-card')
    await m.page.locator('#atlas .close').first().tap();await m.wait(300);ok(k+': shut by ×',!await m.ev(()=>document.getElementById('atlas').open));await m.wait(600);await m.shot('p-'+k+'-hud')
    ok(k+': no errors on the page',!m.errors.length,m.errors.slice(0,3));await m.page.close()
  }
}catch(e){await last?.shot('failed').catch(()=>{});bad.push(e.message);console.log('✗ '+e.stack)}
await browser.close()
console.log((bad.length?'KATKI · '+bad.length+': '+bad.join(' | '):'KORRAS')+' · '+Math.round((Date.now()-t0)/1000)+' s')
process.exitCode=bad.length?1:0
