// B1972: every conversation of docs/choices.md played: the player is put beside each speaker, E is pressed, a picture is taken,
// the answers are given by key until it ends. Checked each time: it opened in the world and not as a card, the bubble stands
// over the one who speaks and is whole, nothing of it or of the answers lies over the rest of the screen, and nothing is left
// open afterwards. In groups of about a minute each.
//   node dev/talks-check.mjs --url http://127.0.0.1:8700 --only town,east,... [--shots dir] [--size 390x844] [--time 23:00] [--first] [--scene enn,tv]
// The server: DEBUG=1 OFFLINE=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string',default:''},scene:{type:'string',default:''},size:{type:'string',default:'1100x700'},time:{type:'string',default:'13:00'},season:{type:'string',default:'summer'},first:{type:'boolean'},tag:{type:'string',default:''}}})
const size=o.size.split('x').map(Number),phone=size[0]<900,sleep=ms=>new Promise(r=>setTimeout(r,ms)),T0=Date.now()
if(o.shots)mkdirSync(o.shots,{recursive:true})

// at: page code giving where the speaker is ({x,z}, or null while it is not there); area: where to jump first; e: what E says;
// before: page code run when there; who: false when nobody's bubble is expected; path: the answers (numbers, 'x');
// after: page code that must be true at the end; room: page code that enters a room first; season, time: the scene's own.
const S={
  town:{
    care:{area:[488,1300],at:"test.care.list.find(q=>q.asks&&!q.by&&!q.down)",e:/vajab abi/,path:['last'],end:"test.care.quit()"},
    care2:{area:[688,1300],at:"test.care.list.find(q=>q.asks&&!q.by&&!q.down)",e:/vajab abi/,path:[1],after:"!!test.care.task",end:"test.care.quit()"},
    favour:{area:[488,1500],at:"test.favours.list.find(q=>q.asks&&!q.by&&!q.down&&q.kind!==test.favours.last)",e:/^Räägi · .* · /,path:[1],after:"!!test.favours.own",end:"test.favours.quit()"},
    enn:{area:"test.enn.where()",at:"test.enn.shown",e:/taarat on/,path:[1],after:"true"},
    tv:{area:"test.tv.spots.reporter",at:"test.tv.state",before:"test.tv.reset()",e:/Mirjam/,path:[1,1,1,1,1,1]},
    colleague:{area:"test.cider.desk",at:"test.cider.desk",up:true,e:/Kadri/,path:[2]},
    kilekott:{area:"test.kilekott.places.leili",at:"test.kilekott.places.leili",e:/./,path:[1],after:"test.kilekott.state()?.step===1"},
    kilekott2:{area:"test.kilekott.places.tempel",at:"test.kilekott.places.tempel",e:/./,path:[1,2]}
  },
  west:{
    kaarealune:{area:"test.kaarealune.talkSpot",at:"test.kaarealune.geiro",e:/Geiro/,path:[1,1]},
    piro:{area:"test.piro.bust",before:"test.piro.force(3,14*60,true)",at:"test.piro.crew?.[0]||test.piro.bust",e:/^Räägi: /,path:[1,1]},
    maestro:{area:"test.maestro.ruupor",at:"test.maestro.rider",e:/räägi/,path:[1]},
    thief:{area:"test.thief.rules.spot",at:"test.thief.actor",e:/poevaras/,path:[2],before:"test.thief.back()"},
    codriver:{area:"test.codriver.posts[0]",at:"test.codriver.posts[0]",e:/Räägi · /,path:[2,2]},
    market:{season:'winter',time:'15:00',stand:"(await import('./market-rules.js')).shops[0].front",area:"(await import('./market-rules.js')).shops[0]",at:"(await import('./market-rules.js')).shops[0]",e:/^Jõuluturg · /,path:[1]}
  },
  sudden:{
    shady:{area:[488,1300],before:"test.shady.rest(0);test.shady.spawn(7)",at:"test.shady.guy",e:/./,path:[2],sudden:true},
    gangs:{area:[488,1300],before:"test.gangs.spawn(5,'shout')",at:"test.gangs.clash",e:/sekku/,path:[4]},
    // One line a day in one square: the server remembers it, so this needs a server that was just started.
    motorcade:{area:[488,1300],before:"for(let i=0;i<12&&!test.motorcade.line;i++){test.motorcade.host('Soome');test.motorcade.spawn();await new Promise(r=>setTimeout(r,1000))}for(let i=0;i<60&&!(test.motorcade.line?.cars[1].visible&&test.motorcade.line.head>40);i++)await new Promise(r=>setTimeout(r,250));for(let i=0;i<40&&!test.motorcade.line?.stopped;i++){const c=test.motorcade.line?.cars[1];if(c&&Math.hypot(c.x-g.p.x,c.z-g.p.z)>16)Object.assign(g.p,{x:c.x+4.5,z:c.z-14});await new Promise(r=>setTimeout(r,250))}",at:"test.motorcade.line?.stopped&&test.motorcade.line.guards[0]&&{...test.motorcade.line.cars[1]}",e:/murra/,path:[2]}
  },
  beach:{
    laulasmaa:{area:"test.laulasmaa.talkSpot",at:"test.laulasmaa.seat",e:/Räägi/,path:[1,1]},
    vosu:{area:"test.vosu.talkSpot",before:"test.vosu.reset()",at:"test.vosu.people().liis",stand:"test.vosu.talkSpot",e:/viis miinust/,path:[2]},
    anne:{area:"test.anne.origin",at:"(()=>{const c=test.anne.on?.of?.('uudo')||test.anne.on?.people?.[0];return c&&(c.at||c)})()",e:/Räägi · /,path:[1,1,'x']}
  },
  country:{
    vello:{area:"(await import('./horse-thief-rules.js')).client",before:"test.horseThief.reset()",at:"(await import('./horse-thief-rules.js')).client",e:/Velloga/,path:[2,2]},
    varbola:{area:"test.varbola.talkSpot",before:"test.varbola.reset()",at:"test.varbola.people().kaarel",e:/Kaarel/,path:['x']},
    vargamae:{area:"(await import('./vargamae-place.js')).quarrel.andres",at:"(await import('./vargamae-place.js')).quarrel.andres",e:/Räägi (Andresega|Pearuga)/,path:['last','last','last','last']},
    canvass:{area:"test.canvass.spots[0]",at:"test.canvass.crew[0]",e:/kuula juttu/,path:['last','last']},
    smuggle:{area:"test.smuggle.dealers.Tapa||Object.values(test.smuggle.dealers)[0]",at:"test.smuggle.dealers.Tapa||Object.values(test.smuggle.dealers)[0]",e:/./,path:[1]}
  },
  names:{
    villem:{area:"(await import('./secret-rules.js')).villem.front",at:"({x:34.26,z:-250.28})",stand:"(await import('./secret-rules.js')).villem.front",e:/Räägi · Vana Villem/,path:['last']},
    jasper:{area:"(await import('./jasper-rules.js')).spot",at:"(await import('./jasper-rules.js')).spot",e:/Jasper/,path:['last']},
    kapajev:{area:"(await import('./kapajev-rules.js')).spot",at:"(await import('./kapajev-rules.js')).spot",e:/Kapajev/,path:['last']},
    powers:{area:[117050,116225],at:"({x:117050,z:116225,a:2.4})",e:/Tähetolm/,path:['x']},
    flight:{area:"(await import('./flight-rules.js')).desk",at:"(await import('./flight-rules.js')).desk",e:/Lennupiletid/,path:['x']},
    mayor:{area:"(await import('./mayors.js')).halls[1]",at:"g.G.leader",e:/Linnapea/,path:['last']}
  },
  // Inside: the rooms are entered as their doors do it, and E is asked from the room's own tick.
  rooms:{
    club:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit({id:-777,name:'Klubi Test',kind:'ooklubi',type:'ööklubi'}))",at:"test.clubGirls.room",slow:true,e:/tüdruk|Räägi|juttu|neiu/i,path:[1,1],leave:true},
    staff:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit({id:-778,name:'Apteek Test',kind:'pood',shop:'apteek',type:'Apteek'}))",at:"test.staff.shown?.staff",slow:true,mean:'chat0',e:/Räägi/,path:[1,'x'],leave:true},
    tookassa:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit(test.tookassa.offices[0]))",at:"test.staff.shown?.staff||{x:0,z:-4}",slow:true,e:/nõustaja/,path:['last','last'],leave:true},
    school:{area:"(await import('./vabaohu-place.js')).schoolDoor",at:"(await import('./vabaohu-place.js')).schoolDoor",e:/tundi/,school:true,path:[1,1,1,1,1,1,1,1],leave:true}
  },
  errand:{
    cashier:{area:"(await import('./errand-rules.js')).shop",at:"test.errandPlaces.till",stand:"test.errandPlaces.counter",e:/Kassa · €/,path:[1],
      before:"const R=test.errandPlaces,U=await import('./office-rules.js'),{G,p}=g,E=()=>{G.action=null;G.promptAt=0;g.runPrompt();const l=G.action?.label;G.action?.fn();return l};const was=[p.x,p.y,p.z];Object.assign(p,{x:R.home.x,z:R.home.z,y:U.level+.05});test.errand.prompt();G.action.fn();await new Promise(r=>setTimeout(r,500));test.question.key('Digit1');[p.x,p.y,p.z]=was;for(const q of R.points)for(let i=0;i<9;i++){Object.assign(p,{x:q.x,z:q.z});if(!/^Võta/.test(E()||''))break}"}
  },
  museum:{
    till:{area:"(await import('./vabaohu-place.js')).till",at:"(await import('./vabaohu-place.js')).till",e:/Osta pilet/,path:[1],card:true,after:"test.vabaohu.valid()"},
    kusti:{area:"(await import('./vabaohu-people.js')).placeOf('kusti')",at:"(await import('./vabaohu-people.js')).placeOf('kusti')",e:/Räägi · Kolga/,path:['last','last']},
    miina:{area:"(await import('./vabaohu-people.js')).placeOf('miina')",at:"(await import('./vabaohu-people.js')).placeOf('miina')",e:/Räägi · Sassi/,path:['last']}
  }
}
const names=o.only.split(',').filter(Boolean),run=names.length?names:Object.keys(S)
const {browser}=await launch(),bad=[],errors=[],notes=[]
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
async function join(name,season,time){
  const wrap={newPage:async a=>(await browser.newContext(phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size,season,time,weather:'clear','no-freeze':true,hud:true},name)
  page.on('pageerror',e=>errors.push(name+': '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(name+': '+m.text().slice(0,200))})
  await page.evaluate(async([name,first])=>{
    window.g=await import('./game.js');window.__cut=await import('./cutscene.js');setInterval(()=>{if(__cut.active())__cut.stop('shots');g.stats.health=g.p.health=100;g.w.wanted=0;g.p.input=g.net.now()},300)
    g.p.name=name;g.stats.money=900;if(first&&!test.firstPerson.on)test.firstPerson.toggle()
    // Where E says what is looked for, near q: tried round it without waiting; the first free place in front is taken.
    window.standBy=async(q,re)=>{
      const {inside}=await import('./city.js'),R=new RegExp(re),{p,G}=g,was=[p.x,p.z,p.a],all=[]
      const hit=(x,z)=>[...(G.walls||[]),...(G.solids||[])].some(b=>(b.h??99)>p.y+.4&&!(b.base>p.y+1.8)&&inside(b,x,z,.25))
      for(const d of [1.7,1.3,2.2,2.7,3.4])for(let i=0;i<16;i++){const a=(q.a??0)+Math.PI+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;all.push([q.x+Math.sin(a)*d,q.z+Math.cos(a)*d])}
      for(const strict of [true,false])for(const [x,z] of all){
        if(strict&&hit(x,z))continue
        p.x=x;p.z=z;p.a=Math.atan2(x-q.x,z-q.z);G.action=null;G.promptAt=0;try{g.runPrompt()}catch{}
        if(G.action&&R.test(G.action.label)){G.promptAt=0;return G.action.label}
      }
      const l=[];for(const [x,z] of all.slice(0,16)){p.x=x;p.z=z;G.action=null;g.runPrompt();if(G.action)l.push(G.action.label)}
      ;[p.x,p.z,p.a]=was;return '!'+[...new Set(l)].join(' / ')
    }
    // The same in a room, whose prompts come from its own tick.
    window.standIn=async(q,re,mean)=>{
      const R=new RegExp(re,'i'),{p,G}=g,seen=new Set()
      for(const d of [1.6,2.3,3,3.8])for(let i=0;i<8;i++){
        p.x=q.x+Math.sin(i*Math.PI/4)*d;p.z=q.z+Math.cos(i*Math.PI/4)*d;p.a=Math.atan2(p.x-q.x,p.z-q.z);await new Promise(r=>setTimeout(r,170))
        if(mean&&test.laid.open?.items.some(k=>k.id===mean)){test.laid.tap(mean);await new Promise(r=>setTimeout(r,500))}
        if(G.action&&R.test(G.action.label))return G.action.label
        if(G.action)seen.add(G.action.label)
      }
      return '!'+[...seen].join(' / ')
    }
  },[name,o.first])
  await page.bringToFront();return page
}
const ev=(page,code)=>page.evaluate(code=>new Function('return (async()=>('+code+'))()')(),code)
const asked=page=>page.evaluate(()=>test.question.open)
const clear=page=>page.evaluate(()=>new Promise(r=>{let n=0;const f=()=>{n=test.loading.active||__cut.active()?0:n+1;n>30?r():requestAnimationFrame(f)};f()}))
// The bubble and the answers against the rest of the screen.
const look=page=>page.evaluate(async()=>{
  const {T}=await import('./art.js'),q=test.question.open,B=document.getElementById('askSays'),M=document.getElementById('askMenu'),out=[],r=e=>e.getBoundingClientRect(),W=innerWidth,H=innerHeight
  const lap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3
  for(const [n,e] of [['bubble',B],['answers',M]]){
    if(e.hidden)continue;const b=r(e)
    if(b.left<-1||b.top<-1||b.right>W+1||b.bottom>H+1)out.push(n+' off the screen '+[b.left,b.top,b.right,b.bottom].map(Math.round))
    if(e.scrollHeight>e.clientHeight+(e===B?12:2)||e.scrollWidth>e.clientWidth+2)out.push(n+' cut or scrolls ('+e.scrollHeight+' in '+e.clientHeight+')')
    // Everything fixed on the screen that shows something and is not the picture itself.
    for(const f of document.querySelectorAll('body *')){
      if(e.contains(f)||f.contains(e)||f===B||f===M||B.contains(f)||M.contains(f)||f.tagName==='CANVAS'&&f.id==='game')continue
      const c=getComputedStyle(f);if(c.position!=='fixed'&&c.position!=='absolute'||c.visibility==='hidden'||c.display==='none'||+c.opacity<.1)continue
      const s=r(f);if(!s.width||!s.height||s.width*s.height>W*H*.5||!f.checkVisibility?.({opacityProperty:true,visibilityProperty:true}))continue
      if(!f.textContent.trim()&&f.tagName!=='CANVAS'&&c.backgroundColor==='rgba(0, 0, 0, 0)')continue
      if(lap(b,s)&&!out.some(t=>t.startsWith(n+' over')))out.push(n+' over '+(f.id?'#'+f.id:f.className||f.parentElement?.id||f.tagName)+' "'+f.textContent.trim().slice(0,30)+'"')
    }
  }
  if(!B.hidden){
    if(!q.who)out.push('nobody speaks');else{
      const v=new T.Vector3(q.who.x,q.who.y,q.who.z).project(g.camera),x=(v.x+1)/2*W,y=(1-v.y)/2*H,b=r(B),off=B.classList.contains('off'),ahead=v.z<1
      if(!ahead||x<0||x>W||y<0||y>H)out.push('the speaker is out of view');else if(!off&&(x<b.left||x>b.right||Math.abs(b.bottom+10-y)>60))out.push('bubble '+Math.round(b.bottom-y)+' px off the head');else if(off)out.push('bubble pushed aside')
    }
  }
  return out
})
for(const group of run){
  const from=Date.now(),scenes=Object.entries(S[group]).filter(([k,s])=>!s.skip&&(!o.scene||o.scene.split(',').includes(k)));if(!scenes.length)continue
  console.log('--',group);let page=null,had=''
  for(const [id,s] of scenes){
    const season=s.season||o.season,time=s.time||o.time
    try{
      if(had!==season+time){await page?.context().close();page=await join('M'+group,season,time);had=season+time}
      const area=typeof s.area==='string'?await ev(page,s.area):{x:s.area[0],z:s.area[1]}
      if(!area){say(false,id+': no place');continue}
      await page.evaluate(()=>{if(g.p.room!=='city')test.exit()});await sleep(300)
      const from_=[(area.x??area[0])+3,(area.z??area[1])+3]
      await page.evaluate(([x,z])=>debug.teleport(x,z),from_);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000,polling:200});await sleep(600);await clear(page)
      await page.evaluate(()=>{g.stats.snack=null;g.stats.money=900})
      if(s.room)await ev(page,s.room)
      if(s.up)await page.evaluate(()=>{g.p.x+=0;g.p.y=12.05})
      if(s.before)await page.evaluate(code=>new Function('return (async()=>{'+code+'})()')(),s.before)
      if(s.room)await sleep(2500)
      let q=null,label='';for(let i=0;i<(s.long||30)&&!q;i++){q=await ev(page,s.at).catch(()=>null);if(!q)await sleep(400)}
      if(!q){say(false,id+': the speaker did not come');continue}
      const it=()=>ev(page,s.at).catch(()=>null)
      for(let i=0;i<8;i++){q=await it()||q;if(s.sudden&&await asked(page))break;if(s.stand){const c=await ev(page,s.stand);label=await page.evaluate(([c,q])=>{const {p,G}=g;Object.assign(p,{x:c.x,z:c.z,a:Math.atan2(c.x-q.x,c.z-q.z)});G.action=null;G.promptAt=0;g.runPrompt();return G.action?.label||'!'},[c,q]);if(s.e.test(label))break;continue}label=s.slow?await page.evaluate(([q,re,mean])=>standIn(q,re,mean),[{x:q.x,z:q.z},s.e.source,s.mean]):await page.evaluate(([q,re])=>standBy(q,re),[{x:q.x,z:q.z,a:q.a},s.e.source]);if(label[0]!=='!')break;await sleep(700)}
      if(!await asked(page)){
        if(label[0]==='!'){say(false,id+': E never offers it, only: '+label.slice(1,120));if(o.shots)await page.screenshot({path:o.shots+'/x-'+id+'.png'});continue}
        await sleep(500);await page.keyboard.press('e',{delay:60});await page.waitForFunction(()=>test.question.open||document.querySelector('dialog[open]'),null,{timeout:4000}).catch(()=>{})
        // The first key after joining may go to a story's scene.
        if(!await page.evaluate(()=>test.question.open||document.querySelector('dialog[open]'))){await clear(page);await page.keyboard.press('e',{delay:60});await sleep(900)}
      }
      if(s.school){await page.waitForFunction(()=>g.p.room!=='city',null,{timeout:9000}).catch(()=>{});for(let i=0;i<40&&!await asked(page);i++){await page.evaluate(()=>{const {p,G}=g;if(p.room==='city')return;if(!G.action){p.x=0;p.z=0}else if(!g.ui.modal)G.action.fn()});await sleep(700)}}
      const c=await asked(page),card=await page.evaluate(()=>document.querySelector('dialog[open]')?.innerText.slice(0,80));await sleep(s.wait??900)
      if(!c||card){say(false,id+': '+(card?'a card: '+card:'nothing opened after '+label));if(o.shots)await page.screenshot({path:o.shots+'/x-'+id+'.png'});await page.keyboard.press('Escape');continue}
      const seen=await look(page);if(o.shots)await page.screenshot({path:o.shots+'/'+id+(o.tag&&'-'+o.tag)+'.png'})
      say(!seen.length,id+': '+c.title+' | '+c.answers.length+' answers'+(seen.length?' | '+seen.join('; '):''))
      if(s.sudden){const early=await asked(page);if(early&&early.on!==-1)say(false,id+': an answer is marked though it came by itself')}
      let last='',n=0
      for(const step of s.path){
        const now=await asked(page);if(!now)break
        last=now.text;const k=step==='x'?'x':String(step==='last'?now.answers.length:step);if(n++&&o.shots&&n<4)await page.screenshot({path:o.shots+'/'+id+'-'+n+(o.tag&&'-'+o.tag)+'.png'})
        const more=n>1?await look(page):[];if(more.length)say(false,id+' '+n+': '+more.join('; '))
        await sleep(300);await page.keyboard.press(k,{delay:50});await page.waitForFunction(t=>test.question.open?.text!==t,last,{timeout:2500}).catch(()=>{});await sleep(350)
        const then=await asked(page);if(then&&then.text===last&&step!=='x')say(false,id+': key '+k+' did nothing on "'+now.answers.join(' / ')+'"')
      }
      const open_=await page.evaluate(()=>[test.question.open?.title,document.querySelector('dialog[open]')?.innerText.slice(0,60),g.ui.modal,document.body.classList.contains('asking')])
      if(s.card?open_[0]||open_[3]:open_[0]||open_[1]||open_[2]||open_[3])say(false,id+': left open: '+JSON.stringify(open_))
      if(s.after&&!await ev(page,s.after).catch(e=>false))say(false,id+': not true afterwards: '+s.after)
      await page.keyboard.press('Escape');if(s.leave)await page.evaluate(()=>{if(g.p.room!=='city')test.exit()});if(s.end)await ev(page,s.end).catch(()=>{})
    }catch(e){say(false,id+': '+e.message.slice(0,160))}
  }
  await page?.context().close();console.log('   '+group+' took '+Math.round((Date.now()-from)/1000)+' s')
}
console.log(errors.length?'page errors:\n'+[...new Set(errors)].slice(0,12).join('\n'):'no page errors');console.log(bad.length?bad.length+' BAD':'all ok');await browser.close();process.exit(bad.length||errors.length?1:0)
