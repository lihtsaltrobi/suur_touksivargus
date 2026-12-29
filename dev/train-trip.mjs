// B2160: train rides played in the real game, on the server's own timetable moved on in the page that rides (busride.skew):
// a controller from the street by Rahumäe to Turba, the keyboard from Järve to Balti jaam and back, a finger at Nõmme, and two pages
// that see the same trains at the same places. The server: DEBUG=1 with databases of its own.
//   node dev/train-trip.mjs --url http://127.0.0.1:9060 [--only pad,keys,touch,two] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {join as path} from 'node:path'
import {launch} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9060'},only:{type:'string',default:'pad,keys,touch,two'},shots:{type:'string',default:'.debug/train-trip'}}})
mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),only=o.only.split(',');let bad=0
const ok=(what,good,more='')=>{if(!good)bad++;console.log((good?'ok   ':'BAD  ')+what+(more===''?'':' · '+(typeof more==='string'?more:JSON.stringify(more))))}
const {browser}=await launch()
async function player(name,{touch=false,pad=false}={}){
  const c=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch}),page=await c.newPage()
  page.setDefaultTimeout(120000);page.on('pageerror',e=>ok('no error in the page',false,e.message.slice(0,200)))
  const h=hand(page);if(pad)await page.addInitScript(plug)
  await page.goto(o.url+'/?test');await page.locator('#nickname').fill(name);await page.locator('#join button[type=submit]').click()
  await page.waitForFunction(async()=>{const g=window.g??=await import('./game.js');return g.net?.online&&!document.body.classList.contains('joining')&&g.G.elapsed>3},null,{polling:300})
  await page.evaluate(async()=>{window.test??=g.testObject();window.cut=await import('./cutscene.js');setInterval(()=>{g.p.input=g.net.now();g.stats.health=100;if(cut.active())cut.stop('trip')},300)})
  await page.evaluate(async()=>{
    g.stats.money=500;try{localStorage.setItem('tutorial','999')}catch{}
    const P=await import('./platform-rules.js'),R=await import('./rail-stops.js'),S=await import('./station-rules.js')
    window.trip={P,R,S,
      stop:name=>[...R.stops,...R.second].find(s=>s.name===name),
      deck:name=>[...g.town.tiles.values()].flatMap(t=>t.decks||[]).find(d=>d.id===name),
      // Where one stands: the platform, how high over its plane, what is asked, the vehicle one is in.
      see:()=>{const d=[...g.town.tiles.values()].flatMap(t=>t.decks||[]).find(d=>P.standAt(d,g.p.x,g.p.z)!==null),v=g.G.passenger
        return {x:g.p.x,z:g.p.z,on:d?.id||null,over:d?+(g.p.y-P.standAt(d,g.p.x,g.p.z)).toFixed(2):null,hint:document.querySelector('#prompt').textContent,ride:v&&{line:v.r.ref+' → '+v.r.to,at:v.wait>0?v.r.names[v.next-1]:'',next:v.r.names[v.next],dest:v.dest==null?null:v.r.names[v.dest]},window:document.querySelector('dialog[open]')?.id||null}},
      // The page's clock goes to `early` seconds before the next train of the line comes to the station.
      next(from,to,early=6){const now=g.town.transit.clock(),q=S.trainsFrom(g.town.transit.network.routes,from,now,30,3).find(q=>q.r.to===to&&q.at>now+1);test.busride.skew+=q.at-now-early;return {ref:q.r.ref,to,calls:q.calls.length}}}
  })
  const see=()=>page.evaluate(()=>trip.see()),shot=n=>page.screenshot({path:path(o.shots,n+'.png')})
  const ready=()=>page.waitForFunction(()=>!test.loading.active&&g.town.tiles.size===9&&g.town.transit.network.routes.length,null,{polling:200})
  const until=async(what,fn,ms=40000,arg)=>{const t0=Date.now();for(;;){const v=await page.evaluate(fn,arg).catch(()=>null);if(v)return v;if(Date.now()-t0>ms){ok(what,false,await see());return null}await sleep(150)}}
  const hint=(re,ms)=>until('asked: '+re,src=>new RegExp(src).test(document.querySelector('#prompt').textContent)&&document.querySelector('#prompt').textContent,ms,re.source)
  // From stop to stop by the page's clock, to where the ride ends.
  const rideTo=async name=>{const seen=[];for(let i=0;i<400;i++){const s=await see();if(!s.ride)break;if(s.ride.at&&seen.at(-1)!==s.ride.at)seen.push(s.ride.at);if(s.ride.at===name)break;await page.evaluate(()=>test.busride.hop());await sleep(220)}return seen}
  return {c,page,h,see,shot,ready,until,hint,rideTo}
}
try{
  if(only.includes('pad')){
    const {c,page,h,see,shot,ready,hint,rideTo}=await player('Mari',{pad:true})
    // The street end of the ramp of Rahumäe's first platform, some 25 m on; the way there is walked with the stick.
    await page.evaluate(()=>{const s=trip.stop('Rahumäe');g.w.warp(s.x+60,s.z+10,0)});await ready();await sleep(1500)
    const way=await page.evaluate(()=>{const d=trip.deck('Rahumäe'),r=d.ramps[0]||null,out=r.s<0?r.u0-22:r.u1+22,v=(r.v0+r.v1)/2,at=(u,v)=>trip.P.toWorld(d,u,v),foot=r.s<0?r.u0-2:r.u1+2,top=r.s<0?r.u1+3:r.u0-3;const [x,z]=at(out,v);g.w.warp(x,z,0);return [at(foot,v),at(top,v),at(0,0)]})
    await ready();await sleep(800);const from=await see();ok('on the ground by the end of the platform',from.on===null)
    const walk=async([x,z],near=1.2)=>{for(let i=0;i<220;i++){const d=await page.evaluate(([x,z])=>{const a=Math.atan2(-(x-g.p.x),-(z-g.p.z));g.p.a=a;return Math.hypot(x-g.p.x,z-g.p.z)},[x,z]);if(d<near)break;await h.axes([0,-1]);await sleep(90)}await h.axes([0,0])}
    for(const q of way)await walk(q)
    const up=await see();ok('walked up the ramp to the middle of Rahumäe',up.on==='Rahumäe'&&Math.abs(up.over)<.25,up);await sleep(400)
    ok('the station is offered',/Rahumäe/.test(await hint(/Rong · Rahumäe/)||''));await h.press('X',90,900);await sleep(500);await shot('pad-window')
    const top=await h.top();ok('its window names the trains',top?.id==='jaam'&&/T5 → Turba/.test(top.text)&&/T4 → Paldiski/.test(top.text)&&/Balti jaam/.test(top.text),top?.id)
    ok('no key of the keyboard is named',!(await h.letters()).some(l=>l.startsWith('jaam')),await h.letters())
    await h.press('RB');await h.press('RB');await sleep(300);const all=await h.top();ok('RB: all the stations, the nearest first',/Järve[\s\S]*Tondi/.test(all.text),all.choices.length);await h.pick(/^Turba$/);await sleep(300);const west=await h.top();ok('the line to Turba, the nearest first',/Nõmme[\s\S]*Saue[\s\S]*Keila[\s\S]*Vasalemma[\s\S]*Turba/.test(west.text),west.choices.length);await shot('pad-line')
    await h.press('LB');await h.press('LB');await h.pick(/T5 → Turba/);await sleep(900);const there=await see();ok('the train\'s line leads to its platform',/^Rahumäe/.test(there.on||''),there);await shot('pad-platform')
    ok('the train comes',!!await page.evaluate(()=>trip.next('Rahumäe','Turba',9)));await sleep(2500);await shot('pad-comes')
    const board=await hint(/T5 → Turba/);ok('the train asks one in',!!board,board);await shot('pad-train');await h.press('X',90,500);await h.answer(/2\. klass/);await sleep(700)
    ok('the stops of the line are asked for',(await h.top())?.id==='busstops');await h.pick(/Turba/);await sleep(500);const on=await see();ok('on the train, to Turba',on.ride?.dest==='Turba',on.ride);await shot('pad-ride')
    const seen=await rideTo('Turba');ok('every halt on the way',seen.includes('Nõmme')&&seen.includes('Keila')&&seen.includes('Riisipere'),seen.join(', '));await sleep(2500)
    const end=await see();ok('off at Turba, on its platform',!end.ride&&end.on==='Turba'&&Math.abs(end.over)<.25,end);await ready();await sleep(1500);await shot('pad-turba')
    await c.close()
  }
  if(only.includes('keys')){
    const {c,page,see,shot,ready,until,hint,rideTo}=await player('Juku')
    const answer=async re=>{for(let i=0;i<12;i++){const a=await page.evaluate(re=>{const q=test.question.open;return q&&{on:q.on,want:q.answers.findIndex(a=>new RegExp(re).test(a))}},re);if(!a||a.on===a.want)break;await page.keyboard.press('ArrowDown');await sleep(120)}await page.keyboard.press('e')}
    const leg=async(at,to,end,pick)=>{
      await hint(new RegExp('Rong · '+pick));await page.keyboard.press('e');await sleep(700);await shot('keys-'+pick.replace(/\W/g,''))
      // The rows by the arrows until the one of this line has the focus, then Enter.
      for(let i=0;i<14;i++){if(await page.evaluate(t=>document.activeElement.closest('.win-row')?.textContent.includes(t),'→ '+end))break;await page.keyboard.press('ArrowDown');await sleep(60)}
      await page.keyboard.press('Enter');await sleep(800);const s=await see();ok('by the arrows to the platform of '+end,!s.window&&(s.on||'').startsWith(at==='Balti jaam'?'Balti':at),s)
      await page.evaluate(([a,b])=>trip.next(a,b,5),[at,end]);const q=await hint(new RegExp('→ '+end));ok('the train to '+end+' asks one in',!!q,q)
      await shot('keys-ask-'+end.replace(/\W/g,''));await page.keyboard.press('e');await sleep(1500);await shot('keys-ask2-'+end.replace(/\W/g,''))
      // The question about the ticket: the arrows to the second class, then E.
      await answer('2\\. klass');await sleep(900)
      await shot('keys-stops-'+end.replace(/\W/g,''));const n=await page.evaluate(t=>[...document.querySelectorAll('#busstops div button')].findIndex(b=>b.textContent.includes(t)),to);ok(to+' is one of its stops',n>=0,n+1)
      if(n<0)return;await page.locator('#busstops div button').nth(n).click();const seen=await rideTo(to);if(to!==end){
        await page.waitForFunction(()=>!test.loading.active);await page.keyboard.press('e');await sleep(500);await shot('keys-off')
        for(let i=0;i<12&&!await page.evaluate(()=>/Välju/.test(document.activeElement.textContent)&&!!document.activeElement.closest('dialog'));i++){await page.keyboard.press('ArrowDown');await sleep(60)}
        await page.keyboard.press('Enter')
      } // before the end of the line one gets off oneself
      await until("off the train",()=>!g.G.passenger);await sleep(1500);const e=await see();ok('off at '+to,!e.ride&&(e.on||'').startsWith(to==='Balti jaam'?'Balti':to),[e.on,e.over,seen.join(', ')]);await ready()
    }
    const to=async name=>{await page.evaluate(n=>{const s=trip.stop(n);g.w.warp(s.x,s.z,s.a)},name);await ready();await sleep(1200)}
    await to('Järve');await leg('Järve','Balti jaam','Balti jaam','Järve');await shot('keys-balti')
    await to('Tallinn');await leg('Balti jaam','Järve','Paldiski','Balti jaam');await shot('keys-jarve');await c.close()
  }
  if(only.includes('touch')){
    const {c,page,see,shot,ready,until,hint,rideTo}=await player('Sorm',{touch:true})
    await page.evaluate(()=>{const s=trip.stop('Nõmme 2');g.w.warp(s.x,s.z,s.a)});await ready();await sleep(1200);await hint(/Nõmme/);await shot('touch-prompt')
    await page.locator('.act[data-key="KeyE"]').first().tap();await sleep(800);await shot('touch-window')
    ok('a finger opens the second platform\'s window',(await see()).window==='jaam')
    await page.locator('#jaam [data-tab=koik]').tap();await sleep(300);await page.locator('#jaam .win-words button',{hasText:'Tartu'}).tap();await sleep(300);const n=await page.locator('#jaam .win-row').count();ok('the line to Tartu by a finger',n===27,n);await shot('touch-line')
    await page.locator('#jaam .win-close').tap();await sleep(300);ok('and shut',(await see()).window===null)
    await page.evaluate(()=>trip.next('Nõmme','Balti jaam',5));ok('the train asks a finger in',!!await hint(/→ Balti jaam/));await shot('touch-train')
    await page.locator('.act[data-key="KeyE"]').first().tap();await sleep(1500);await page.locator('#askMenu button',{hasText:'2. klass'}).tap();await sleep(900)
    await page.locator('#busstops div button',{hasText:'Balti jaam'}).tap();ok('by touch to Balti jaam',(await see()).ride?.dest==='Balti jaam')
    const seen=await rideTo('Balti jaam');await until('off the train',()=>!g.G.passenger);await sleep(1500);const e=await see();ok('off at Balti jaam by touch',!e.ride&&(e.on||'').startsWith('Balti'),seen.join(', '));await c.close()
  }
  if(only.includes('two')){
    const a=await player('Esimene'),b=await player('Teine')
    for(const q of [a,b]){await q.page.evaluate(()=>{const s=trip.stop('Ülemiste');g.w.warp(s.x,s.z,s.a)});await q.ready()}
    // Both clocks on by the same: a train stands at Ülemiste and others run near.
    const by=await a.page.evaluate(()=>{trip.next('Ülemiste','Tartu',12);return test.busride.skew});await b.page.evaluate(v=>{test.busride.skew=v},by)
    let most=0,count=0
    for(let i=0;i<20;i++){
      const look=q=>q.page.evaluate(()=>{const t=g.town.transit.clock();return {t,list:g.town.transit.live.filter(v=>v.r.company==='Vikerrong').map(v=>[v.id,v.d,v.speed,v.x,v.z,v.r.ref+' → '+v.r.to])}})
      const [p,q]=await Promise.all([look(a),look(b)])
      for(const v of p.list){const u=q.list.find(u=>u[0]===v[0]);if(!u)continue;count++;most=Math.max(most,Math.abs(u[1]-v[1])-Math.max(u[2],v[2])*(Math.abs(p.t-q.t)+.12))}
      await sleep(700)
    }
    ok('two pages have the same trains at the same places',count>10&&most<1,[count+' compared','at most '+most.toFixed(2)+' m more than their speed explains']);ok('from the station\'s own spot one gets on, between two cars',!!await a.hint(/^E ?Rongile/,25000));await a.shot('two-a');await b.shot('two-b');await a.c.close();await b.c.close()
  }
}finally{await browser.close()}
console.log(bad?bad+' BAD':'KORRAS');process.exitCode=bad?1:0
