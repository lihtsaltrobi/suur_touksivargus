// B1972: every conversation of docs/choices.md played: the player is put beside each speaker, E is pressed, a picture is taken,
// the answers are given by key until it ends. Checked each time: it opened in the world and not as a card, the bubble stands
// over the one who speaks and is whole, nothing of it or of the answers lies over the rest of the screen, and nothing is left
// open afterwards. In groups of about a minute each.
//   node dev/talks-check.mjs --url http://127.0.0.1:8700 --only town,east,... [--shots dir] [--size 390x844] [--time 23:00] [--first] [--scene enn,tv]
// --branches: each answer of each conversation once, with what it changed (money, things, the scene's state).
// The server: DEBUG=1 OFFLINE=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},only:{type:'string',default:''},scene:{type:'string',default:''},size:{type:'string',default:'1100x700'},time:{type:'string',default:'13:00'},season:{type:'string',default:'summer'},first:{type:'boolean'},branches:{type:'boolean'},tag:{type:'string',default:''}}})
const size=o.size.split('x').map(Number),phone=size[0]<900,sleep=ms=>new Promise(r=>setTimeout(r,ms)),T0=Date.now()
if(o.shots)mkdirSync(o.shots,{recursive:true})

// at: page code giving where the speaker is ({x,z}, or null while it is not there); area: where to jump first; e: what E says;
// before: page code run when there; who: false when nobody's bubble is expected; path: the answers (numbers, 'x');
// card: it is a card on purpose, shuts: which the path closes; state: page code of what else to compare (--branches), then: page
// code run after each answer, free: answers whose price is only told, pays:false: what is paid is not in the answers;
// after: page code that must be true at the end; room: page code that enters a room first; season, time: the scene's own.
const S={
  town:{
    care:{area:[488,1300],at:"test.care.list.find(q=>q.asks&&!q.by&&!q.down)",e:/vajab abi/,path:['last'],runs:1,end:"test.care.quit()"},
care2:{area:[688,1300],areas:[[688,1300],[488,1500],[888,1300],[688,1500],[488,1100],[888,1500],[288,1300]],runs:7,at:"test.care.list.find(q=>q.asks&&!q.by&&!q.down)",e:/vajab abi/,path:[1],after:"!!test.care.task",end:"test.care.quit()",state:"({task:!!test.care.task})"},
    favour:{area:[488,1500],at:"test.favours.list.find(q=>q.asks&&!q.by&&!q.down&&q.kind!==test.favours.last)",e:/^Räägi · .* · /,path:[1],after:"!!test.favours.own",end:"test.favours.quit()",areas:[[488,1500],[688,1300],[888,1300],[688,1500]],runs:4,state:"({own:!!test.favours.own})"},
    enn:{area:"test.enn.where()",at:"test.enn.shown",e:/taarat on/,path:[1],after:"true"},
    tv:{area:"test.tv.spots.reporter",at:"test.tv.state",before:"test.tv.reset()",e:/Mirjam/,path:[1,1,1,1,1,1]},
    colleague:{area:"test.cider.desk",at:"test.cider.desk",up:true,e:/Kadri/,path:[2]},
    kilekott:{area:"test.kilekott.places.leili",at:"test.kilekott.places.leili",e:/Leiliga/,path:[1],after:"test.kilekott.state()?.step===1",fresh:true,runs:2,state:"test.kilekott.state()"},
    kilekott2:{area:"test.kilekott.places.tempel",at:"test.kilekott.places.tempel",e:/Küsi pingi/,before:"for(const [k,at] of [['leili','leili']]){const q=test.kilekott.places[at];Object.assign(g.p,{x:q.x+1,z:q.z+1});await new Promise(r=>setTimeout(r,1500));test.kilekott.send(k);await new Promise(r=>setTimeout(r,900))}",path:[1,2],fresh:true,runs:2,state:"test.kilekott.state()"},
    // The end of the story is one's own for good: a new player for each answer.
    kilekott3:{area:"test.kilekott.places.pidulint",at:"test.kilekott.places.pidulint",e:/kilekotist/,before:"for(const [k,at] of [['leili','leili'],['bag','tempel']]){const q=test.kilekott.places[at];Object.assign(g.p,{x:q.x+1,z:q.z+1});await new Promise(r=>setTimeout(r,1500));test.kilekott.send(k);await new Promise(r=>setTimeout(r,900))}",path:[4],fresh:true,runs:4,settle:1200,state:"test.kilekott.state()"}
  },
  west:{
    kaarealune:{area:"test.kaarealune.talkSpot",at:"test.kaarealune.geiro",e:/Geiro/,path:[1,1]},
    piro:{area:"test.piro.bust",before:"test.piro.force(3,14*60,true)",at:"test.piro.crew?.[0]||test.piro.bust",e:/^Räägi: /,path:[1,1]},
    maestro:{area:"test.maestro.ruupor",at:"test.maestro.rider",e:/räägi/,path:[1]},
    thief:{area:"test.thief.rules.spot",at:"test.thief.actor",e:/poevaras/,path:[2],before:"test.thief.back();await new Promise(r=>setTimeout(r,1500))",state:"({phase:test.thief.view?.phase})"},
    codriver:{area:"test.codriver.posts[0]",at:"test.codriver.posts[0]",e:/Räägi · /,path:[2,2],end:"test.codriver.dismiss();await new Promise(r=>setTimeout(r,2500))",state:"({with:!!test.codriver.joined})"},
    market:{season:'winter',time:'15:00',stand:"(await import('./market-rules.js')).shops[0].front",area:"(await import('./market-rules.js')).shops[0]",at:"(await import('./market-rules.js')).shops[0]",e:/^Jõuluturg · /,path:[1],state:"({wanted:g.w.wanted})"}
  },
  sudden:{
    shady:{pays:false,area:[488,1300],before:"test.shady.rest(0);test.shady.spawn([7,6,8][(window.__n=(window.__n??-1)+1)%3])",at:"test.shady.guy",e:/./,areas:[[488,1300],[688,1300],[488,1500],[688,1500],[888,1300],[288,1300],[488,1100],[688,1100],[888,1100],[888,1500],[288,1500],[288,1100]],runs:12,path:[2],sudden:true},
    gangs:{pays:false,area:[488,1300],before:"test.gangs.spawn(5,'shout')",at:"test.gangs.clash",e:/sekku/,areas:[[488,1300],[688,1300],[488,1500],[688,1500],[888,1300]],fresh:true,runs:4,path:[4]},
    // One line a day in one square: the server remembers it, so this needs a server that was just started.
    motorcade:{area:[488,1300],back:true,runs:2,before:"if(test.motorcade.line?.stopped)return;for(let i=0;i<12&&!test.motorcade.line;i++){test.motorcade.host('Soome');test.motorcade.spawn();await new Promise(r=>setTimeout(r,1000))}for(let i=0;i<60&&!(test.motorcade.line?.cars[1].visible&&test.motorcade.line.head>40);i++)await new Promise(r=>setTimeout(r,250));for(let i=0;i<40&&!test.motorcade.line?.stopped;i++){const c=test.motorcade.line?.cars[1];if(c&&Math.hypot(c.x-g.p.x,c.z-g.p.z)>16)Object.assign(g.p,{x:c.x+4.5,z:c.z-14});await new Promise(r=>setTimeout(r,250))}",at:"test.motorcade.line?.stopped&&test.motorcade.line.guards[0]&&{...test.motorcade.line.cars[1]}",e:/murra/,path:[2]}
  },
  beach:{
    laulasmaa:{area:"test.laulasmaa.talkSpot",at:"test.laulasmaa.seat",e:/Räägi/,path:[1,1]},
    vosu:{area:"test.vosu.talkSpot",before:"test.vosu.reset()",at:"test.vosu.people().liis",stand:"test.vosu.talkSpot",e:/viis miinust/,path:[2],end:"test.vosu.stop();await new Promise(r=>setTimeout(r,2500))",state:"({game:!!test.vosu.game})"},
    anne:{area:"test.anne.origin",at:"(()=>{const c=test.anne.on?.of?.('uudo')||test.anne.on?.people?.[0];return c&&(c.at||c)})()",e:/Räägi · /,path:[1,1,'x']}
  },
  country:{
    vello:{area:"(await import('./horse-thief-rules.js')).client",before:"test.horseThief.reset()",at:"(await import('./horse-thief-rules.js')).client",e:/Velloga/,free:/^Teen ära|teen ära/,state:"({step:test.horseThief.state.step})",path:[2,2]},
    varbola:{area:"test.varbola.talkSpot",before:"test.varbola.reset()",at:"test.varbola.people().kaarel",e:/Kaarel/,path:['x']},
    vargamae:{area:"(await import('./vargamae-place.js')).quarrel.andres",at:"(await import('./vargamae-place.js')).quarrel.andres",e:/Räägi (Andresega|Pearuga)/,free:/^Aitan/,before:"test.vargamae.put({})",state:"({step:test.vargamae.state.step})",end:"test.vargamae.quit();await new Promise(r=>setTimeout(r,1500))",path:['last','last','last','last']},
    canvass:{area:"test.canvass.spots[0]",at:"test.canvass.crew[0]",e:/kuula juttu/,path:['last','last']},
    smuggle:{area:"test.smuggle.dealers.Tapa||Object.values(test.smuggle.dealers)[0]",at:"test.smuggle.dealers.Tapa||Object.values(test.smuggle.dealers)[0]",e:/./,path:[1]}
  },
  names:{
    villem:{area:"(await import('./secret-rules.js')).villem.front",at:"({x:34.26,z:-250.28})",stand:"(await import('./secret-rules.js')).villem.front",e:/Räägi · Vana Villem/,path:['last']},
    jasper:{area:"(await import('./jasper-rules.js')).spot",at:"(await import('./jasper-rules.js')).spot",e:/Jasper/,path:['last']},
    kapajev:{area:"(await import('./kapajev-rules.js')).spot",at:"(await import('./kapajev-rules.js')).spot",e:/Kapajev/,path:['last']},
    powers:{area:[117050,116225],at:"({x:117050,z:116225,a:2.4})",e:/Tähetolm/,path:['x']},
    mayor:{area:"(await import('./mayors.js')).halls[1]",at:"g.G.leader",e:/Linnapea/,path:['last']},
    flight:{area:"(await import('./flight-rules.js')).desk",at:"(await import('./flight-rules.js')).desk",e:/Lennupiletid/,fresh:true,back:true,runs:3,path:['x']}
  },
  // Inside: the rooms are entered as their doors do it, and E is asked from the room's own tick.
  rooms:{
    club:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit({id:-777,name:'Klubi Test',kind:'ooklubi',type:'ööklubi'}))",at:"test.clubGirls.room",slow:true,e:/tüdruk|Räägi|juttu|neiu/i,path:[1,1],leave:true},
    staff:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit({id:-778,name:'Apteek Test',kind:'pood',shop:'apteek',type:'Apteek'}))",at:"test.staff.shown?.staff",slow:true,mean:'chat0',e:/Räägi/,path:[1,'x'],leave:true},
    tookassa:{area:[488,1300],room:"(await import('./rooms.js')).enter((await import('./places.js')).visit(test.tookassa.offices[0]))",at:"test.staff.shown?.staff||{x:0,z:-4}",slow:true,e:/nõustaja/,free:/€/,path:['last','last'],leave:true},
    school:{area:"(await import('./vabaohu-place.js')).schoolDoor",at:"(await import('./vabaohu-place.js')).schoolDoor",e:/tundi/,school:true,path:[1,1,1,1,1,1,1,1],leave:true}
  },
  // B1983: the ones that need something first: a riddle solved, a load on the way, a horse under one, a match lost.
  secret:{
    health:{area:"test.healthPoint.site",at:"test.healthPoint.site",e:/^Räägi · /,before:"window.__hurt=true;g.stats.health=g.p.health=40",path:[1],after:"g.stats.health>40",end:"window.__hurt=false",state:"({health:Math.round(g.stats.health)})"},
    villem3:{area:"test.secret.villem.front",at:"test.secret.villem",stand:"test.secret.villem.front",before:"test.secret.reset();Object.assign(test.secret.state,{talks:2});test.secret.save()",e:/Vana Villem/,path:[2,1,3,1],after:"test.secret.state.solved",state:"({solved:test.secret.state.solved})"},
    cellar:{area:"test.secret.cellar.door",at:"test.secret.cellar.door",before:"test.secret.state.solved=true;test.secret.save()",e:/Koputa/,card:true,shuts:true,path:[1,2,1,3,1],after:"test.secret.state.have===1&&test.smuggle.state.known",state:"({have:test.secret.state.have,known:test.smuggle.state.known})"},
    garage:{area:"test.smuggle.market.door",at:"test.smuggle.market.door",before:"test.smuggle.reset();Object.assign(test.smuggle.state,{known:true});test.smuggle.save()",e:/garaaž 7/,card:true,shuts:true,path:[1,1],after:"test.smuggle.state.run&&g.stats.money===900-test.smuggle.state.run.cost",state:"({run:test.smuggle.state.run&&test.smuggle.state.run.good+' '+test.smuggle.state.run.town})",free:/· kast €/,runs:24},
    dealer:{area:"test.smuggle.dealers.Tartu",at:"test.smuggle.dealers.Tartu",before:"test.smuggle.reset();Object.assign(test.smuggle.state,{known:true,run:{good:'kanad',town:'Tartu',qty:10,cost:40,sale:60,profit:20,limit:50,start:g.net.now()}});test.smuggle.save()",e:/Porgandi-Paul/,path:[1],after:"!test.smuggle.state.run&&g.stats.money===960",pays:false,state:"({trips:test.smuggle.state.trips})"},
    dealerLate:{area:"test.smuggle.dealers.Tartu",at:"test.smuggle.dealers.Tartu",before:"window.__hot=true;g.w.wanted=2;test.smuggle.reset();Object.assign(test.smuggle.state,{known:true,run:{good:'kanad',town:'Tartu',qty:10,cost:40,sale:60,profit:20,limit:50,start:g.net.now()-36e5}});test.smuggle.save()",e:/Porgandi-Paul/,path:[1],after:"!test.smuggle.state.run&&g.stats.money===918",end:"window.__hot=false;g.w.wanted=0",pays:false},
    dealerNone:{area:"test.smuggle.dealers.Tartu",at:"test.smuggle.dealers.Tartu",before:"test.smuggle.reset()",e:/Porgandi-Paul/,path:[1],after:"g.stats.money===900"}
  },
  jobs:{
    court:{area:"test.vargamae.set?.men.andres.g.position||(await import('./vargamae-place.js')).quarrel.andres",at:"test.vargamae.set?.men.andres.g.position",before:"test.vargamae.put({a:2,p:1,since:3})",e:/Räägi Andresega/,path:[1],free:/Lähme/,after:"test.vargamae.state.step==='kohus'"},
    trial:{area:"(await import('./vargamae-place.js')).court",at:"test.vargamae.state.step==='kohus'&&test.vargamae.set?.court&&['andres','pearu'].every(k=>Math.hypot(test.vargamae.set.men[k].g.position.x-VV.court.x,test.vargamae.set.men[k].g.position.z-VV.court.z)<4)&&VV.court",before:"window.VV=await import('./vargamae-place.js');test.vargamae.put({a:2,p:1,since:3,step:'kohus'})",long:120,e:/Astu kohtu ette/,path:[1,1,1,1],after:"test.vargamae.state.step==='idle'&&test.vargamae.state.court>0&&g.stats.money===905",state:"({court:test.vargamae.state.court})"},
    rematch:{area:"test.vosu.talkSpot",before:"test.vosu.stop();test.vosu.reset();Object.assign(g.p,{x:test.vosu.talkSpot.x,z:test.vosu.talkSpot.z});test.vosu.start();await new Promise(r=>setTimeout(r,2500));test.vosu.stop();test.vosu.end('bot')",at:"test.vosu.people().liis",sudden:true,comes:true,path:[1],after:"!!test.vosu.game",end:"test.vosu.stop()",state:"({game:!!test.vosu.game})"},
    gate:{area:"(await import('./herd-rules.js')).gateOf((await import('./horse-thief-rules.js')).paddock)",at:"(await import('./herd-rules.js')).gateOf((await import('./horse-thief-rules.js')).paddock)",before:"test.horseThief.reset();test.horseThief.state.step='go';test.horseThief.save()",e:/Ava värav/,path:[1],end:"test.horseThief.quit();await new Promise(r=>setTimeout(r,4200))"},
    patrol:{area:"(await import('./horse-thief-rules.js')).paddock",before:"const R=await import('./horse-thief-rules.js'),H=test.horseThief,S=ms=>new Promise(r=>setTimeout(r,ms));window.HR=R;if(H.state.step!=='idle'){H.quit();await S(1500)}H.reset();await S(600);H.state.step='go';H.run.open=true;H.save();const f=[g.p.x,g.p.z];for(let k=0;k<60&&!test.riding.me;k++){Object.assign(g.p,{x:R.stall.x-1.5,z:R.stall.z,ride:null});if(/Kuldar/.test(test.riding.offer?.label))test.riding.mount();await S(300)};Object.assign(g.p,{x:R.officer.x+9,z:R.officer.z-7})",at:"HR.officer",sudden:true,comes:true,path:[1,1],after:"test.horseThief.run.stopped==='hambad'&&test.horseThief.state.step==='ride'",state:"({stopped:test.horseThief.run.stopped,towed:!!test.horseThief.run.towed})",pays:false,settle:200,runs:6},
    caught:{area:"(await import('./horse-thief-rules.js')).paddock",before:"const R=await import('./horse-thief-rules.js'),H=test.horseThief,S=ms=>new Promise(r=>setTimeout(r,ms));window.HR=R;if(H.state.step!=='idle'){H.quit();await S(1500)}H.reset();await S(600);H.state.step='go';H.run.open=true;H.save();const f=[g.p.x,g.p.z];for(let k=0;k<60&&!test.riding.me;k++){Object.assign(g.p,{x:R.stall.x-1.5,z:R.stall.z,ride:null});if(/Kuldar/.test(test.riding.offer?.label))test.riding.mount();await S(300)}",at:"HR.stall",sudden:true,comes:true,path:[1],after:"test.horseThief.state.step==='go'&&!test.riding.me&&!test.horseThief.set.heino.visible",state:"({step:test.horseThief.state.step})",runs:4},
    horseBack:{area:"(await import('./horse-thief-rules.js')).paddock",before:"const R=await import('./horse-thief-rules.js'),H=test.horseThief,S=ms=>new Promise(r=>setTimeout(r,ms));window.HR=R;if(H.state.step!=='idle'){H.quit();await S(1500)}H.reset();await S(600);H.state.step='go';H.run.open=true;H.save();const f=[g.p.x,g.p.z];for(let k=0;k<60&&!test.riding.me;k++){Object.assign(g.p,{x:R.stall.x-1.5,z:R.stall.z,ride:null});if(/Kuldar/.test(test.riding.offer?.label))test.riding.mount();await S(300)};Object.assign(g.p,{x:R.client.x+3,z:R.client.z+3});await S(1200)",at:"HR.client",stand:"({x:test.riding.me.x,z:test.riding.me.z})",e:/Anna Kuldar Vellole/,path:[1,1,1],after:"test.horseThief.state.runs===1&&g.stats.money===930&&!test.riding.me",state:"({runs:test.horseThief.state.runs})",runs:3}
  },
  errand:{
    cashier:{area:"(await import('./errand-rules.js')).shop",at:"test.errandPlaces.till",stand:"test.errandPlaces.counter",e:/Kassa · €/,path:[1],
      before:"const R=test.errandPlaces,U=await import('./office-rules.js'),{G,p}=g,E=()=>{G.action=null;G.promptAt=0;g.runPrompt();const l=G.action?.label;G.action?.fn();return l};const was=[p.x,p.y,p.z];Object.assign(p,{x:R.home.x,z:R.home.z,y:U.level+.05});test.errand.prompt();G.action.fn();await new Promise(r=>setTimeout(r,500));test.question.key('Digit1');[p.x,p.y,p.z]=was;for(const q of R.points)for(let i=0;i<9;i++){Object.assign(p,{x:q.x,z:q.z});if(!/^Võta/.test(E()||''))break}"}
  },
  museum:{
    till:{area:"(await import('./vabaohu-place.js')).till",at:"(await import('./vabaohu-place.js')).till",e:/Osta pilet/,back:true,runs:2,path:[1],card:true,after:"test.vabaohu.valid()"},
    kusti:{area:"(await import('./vabaohu-people.js')).placeOf('kusti')",at:"(await import('./vabaohu-people.js')).placeOf('kusti')",e:/Räägi · Kolga/,free:/^Toon/,path:['last','last']},
    miina:{area:"(await import('./vabaohu-people.js')).placeOf('miina')",at:"(await import('./vabaohu-people.js')).placeOf('miina')",e:/Räägi · Sassi/,path:['last']}
  },
  // B1781: the first talk of each part of „Udune foto“; dev/zurr-check.mjs plays the whole of it.
  zurr:{
    uloPhoto:{area:"(await import('./zurr-place.js')).ulo",before:"test.zurr.set({part:0,have:[],choice:'',runs:0})",at:"test.zurr.cast.get('ulo')?.g.position",e:/Räägi · Ülo/,path:[1,1,1,1,1],state:"test.zurr.state"},
    hilveRing:{area:"(await import('./zurr-place.js')).hilve",before:"test.zurr.set({part:1,have:[],choice:'',runs:0})",at:"test.zurr.cast.get('hilve')?.g.position",e:/Räägi · Hilve/,path:[1,2,1],state:"test.zurr.state"},
    hilveHat:{area:"(await import('./zurr-place.js')).yard",before:"test.zurr.set({part:3,have:[],choice:'',runs:0})",at:"test.zurr.cast.get('hilve')?.g.position",e:/Räägi · Hilve/,path:[1,1,2,1],state:"test.zurr.state"},
    zurrCellar:{area:"(await import('./zurr-place.js')).cellar",before:"test.zurr.set({part:4,have:[],choice:'',runs:0})",at:"test.zurr.zurr?.g.position",e:/Räägi · Zurr/,path:[1,1,2,1,1],state:"test.zurr.state"},
    zurrShip:{area:"(await import('./zurr-place.js')).ship",before:"test.zurr.set({part:5,have:[],choice:'',runs:0})",at:"test.zurr.zurr?.g.position",e:/Räägi · Zurr/,path:[1,1,1],state:"test.zurr.state"},
    uloAfter:{area:"(await import('./zurr-place.js')).ulo",before:"test.zurr.set({part:7,have:[],choice:'stays',runs:1})",at:"test.zurr.cast.get('ulo')?.g.position",e:/Räägi · Ülo/,path:[1],state:"test.zurr.state"}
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
    window.g=await import('./game.js');window.__cut=await import('./cutscene.js');setInterval(()=>{if(__cut.active())__cut.stop('shots');if(!window.__hurt)g.stats.health=g.p.health=100;if(!window.__hot)g.w.wanted=0;g.p.input=g.net.now()},300)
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
const run_=(page,code)=>page.evaluate(code=>new Function('return (async()=>{'+code+'})()')(),code)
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
// What stands open: a question in the world, or a card with answers (the cellar, the garage).
const node=page=>page.evaluate(()=>{
  const q=test.question.open;if(q)return {title:q.title,text:q.text,answers:q.answers,off:q.off}
  const d=document.querySelector('dialog[open]');if(!d)return null
  const b=[...d.querySelectorAll('#choose button')],o=d.querySelector('#choose');if(!o)return null;return {card:true,title:d.querySelector('h2')?.textContent||'',text:[...d.querySelectorAll('p,td')].map(e=>e.textContent).join(' '),answers:b.map(e=>e.lastChild.textContent),off:b.map(e=>e.disabled)}
})
// One answer the way a player gives it: a card by a click, a question by its number, on a phone by a tap.
async function answer(page,now,i){
  if(now.card)await page.locator('dialog[open] #choose button').nth(i).click({timeout:3000});else if(phone)await page.locator('#choose button').nth(i).tap({timeout:3000});else await page.keyboard.press(String(i+1),{delay:50})
  const was=JSON.stringify([now.title,now.text,now.answers]);for(let k=0;k<14;k++){await sleep(120);if(JSON.stringify((q=>q&&[q.title,q.text,q.answers])(await node(page)))!==was)return true}
  return false
}
// To the speaker, and E pressed. Returns what is open, or null after saying why.
async function bring(page,id,s,round=0){
  // An E a moment too late, with the speaker gone by, opens the spray can: put it away.
  await page.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))if(!d.querySelector('#choose'))d.close()})
  const again=round>0&&!s.fresh,where=s.areas?.[round%s.areas.length]||s.area,area=typeof where==='string'?await ev(page,where):{x:where[0],z:where[1]}
  if(!area){say(false,id+': no place');return null}
  if(!(again&&s.room&&await page.evaluate(()=>g.p.room!=='city'))){
    await page.evaluate(()=>{if(g.p.room!=='city')test.exit()});await sleep(300)
    const from_=[(area.x??area[0])+3,(area.z??area[1])+3]
    if(!again||await page.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z)>25,from_)){await page.evaluate(([x,z])=>debug.teleport(x,z),from_);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000,polling:200});await sleep(600)}
    await clear(page)
    if(s.room)await ev(page,s.room)
  }
  await page.evaluate(()=>{g.stats.snack=null;g.stats.money=900})
  if(s.up)await page.evaluate(()=>{g.p.y=12.05})
  if(s.before)await page.evaluate(code=>new Function('return (async()=>{'+code+'})()')(),s.before)
  if(s.room&&!again)await sleep(2500)
  let q=null,label='';for(let i=0;i<(s.long||30)&&!q;i++){q=await ev(page,s.at).catch(()=>null);if(!q)await sleep(400)}
  if(!q){say(false,id+': the speaker did not come');return null}
  const it=()=>ev(page,s.at).catch(()=>null)
  for(let i=0;i<(s.comes?60:8);i++){q=await it()||q;if(await asked(page))break;if(s.comes){await sleep(500);continue}if(s.stand){const c=await ev(page,s.stand);label=await page.evaluate(([c,q])=>{const {p,G}=g;Object.assign(p,{x:c.x,z:c.z,a:Math.atan2(c.x-q.x,c.z-q.z)});G.action=null;G.promptAt=0;g.runPrompt();return G.action?.label||'!'},[c,q]);if(s.e.test(label))break;await sleep(300);continue}label=s.slow?await page.evaluate(([q,re,mean])=>standIn(q,re,mean),[{x:q.x,z:q.z},s.e.source,s.mean]):await page.evaluate(([q,re])=>standBy(q,re),[{x:q.x,z:q.z,a:q.a},s.e.source]);if(label[0]!=='!')break;await sleep(700)}
  if(!await asked(page)){
    if(s.comes){say(false,id+': it did not come by itself');return null}
    if(label[0]==='!'){if(s.areas&&again){console.log('     '+id+': nobody free there');return null}say(false,id+': E never offers it, only: '+label.slice(1,120));if(o.shots)await page.screenshot({path:o.shots+'/x-'+id+'.png'});return null}
    await sleep(500);await clear(page);await page.keyboard.press('e',{delay:60});await page.waitForFunction(()=>test.question.open||document.querySelector('dialog[open]'),null,{timeout:4000}).catch(()=>{})
    // The first key after joining may go to a story's scene.
    if(!await node(page)){await clear(page);await page.keyboard.press('e',{delay:60});await sleep(900)}
    // Some walk about: a step after them.
    for(let k=0;k<3&&!s.school&&!s.slow&&!s.stand&&!await node(page);k++){q=await it()||q;if((await page.evaluate(([q,re])=>standBy(q,re),[{x:q.x,z:q.z,a:q.a},s.e.source]))[0]!=='!')await page.keyboard.press('e',{delay:60});await sleep(900)}
  }
  if(s.school){await page.waitForFunction(()=>g.p.room!=='city',null,{timeout:9000}).catch(()=>{});for(let i=0;i<40&&!await asked(page);i++){await page.evaluate(()=>{const {p,G}=g;if(p.room==='city')return;if(!G.action){p.x=0;p.z=0}else if(!g.ui.modal)G.action.fn()});await sleep(700)}}
  const now=await node(page);if(!now)say(false,id+': nothing opened after '+label)
  return now
}
const whatIsOpen=page=>page.evaluate(()=>[test.question.open?.title,document.querySelector('dialog[open]')?.innerText.slice(0,60),g.ui.modal,document.body.classList.contains('asking')])
// The money and all else a player has, and the scene's own state (s.state).
const having=async(page,s)=>({...await page.evaluate(()=>Object.fromEntries(Object.entries(g.stats).filter(([k,v])=>['number','string','boolean'].includes(typeof v)&&!/health|time|seconds|walk|dist|step/i.test(k)))),...s.state&&await ev(page,s.state).catch(()=>({}))})
const prices=l=>{const m=/(\+\s*)?€\s?(\d+)|(\d+)\s?€/.exec(l);return !m?0:m[1]||/saa[dn]?\s|teeni|tasu|aitäh|mängu/i.test(l)?+(m[2]||m[3]):-(m[2]||m[3])}
// B1983: --branches: each answer of a conversation once: it is opened again and again, each time one not given yet is
// taken, or one that leads to such, until two rounds brought nothing new. What was paid must be what the answers said, and nothing stays open.
async function branches(page,id,s,anew){
  const tried=new Map(),leads=new Map(),off=new Set(),more=(key,deep=0)=>deep<8&&!!tried.get(key)?.some((c,k)=>!c&&!off.has(key+k)||leads.get(key+k)&&more(leads.get(key+k),deep+1));let stale=0,given=0
  for(let r=0;r<(s.runs||18)&&stale<2;r++){
    if(r&&s.fresh)page=await anew(r)
    let now=await bring(page,id,s,r);if(!now){if(s.areas)continue;return page}
    if(s.sudden||s.school)await sleep(1000) // no key answers at once what came by itself
    const was=await having(page,s),way=[];let news=false,due=0,stuck=false,came=''
    for(let n=0;n<(s.deep||10)&&now;n++){
      const key=now.title.replace(/\d+/g,'#')+'|'+now.answers.join('/').replace(/\d+/g,'#');if(!tried.has(key))tried.set(key,now.answers.map(()=>0))
      if(came)leads.set(came,key);const t=tried.get(key);now.off.forEach((f,k)=>f?off.add(key+k):off.delete(key+k))
      // Not given yet before one that leads on to such, that before the rest; of alike ones the one given least.
      let i=-1;const rank=k=>(!t[k]?0:more(leads.get(key+k))?1e3:2e3)+t[k];t.forEach((c,k)=>{if(!now.off[k]&&(i<0||rank(k)<rank(i)||s.back&&rank(k)===rank(i)))i=k});if(i<0)break;came=key+i
      if(!t[i]){news=true;given++;if(n){const bad=now.card?[]:await look(page);if(bad.length)say(false,id+' "'+now.text.slice(0,30)+'": '+bad.join('; '))}if(o.shots&&n)await page.screenshot({path:o.shots+'/haru-'+id+'-'+given+(o.tag&&'-'+o.tag)+'.png'})}
      t[i]++;due+=s.free?.test(now.answers[i])?0:prices(now.answers[i]);way.push(now.answers[i].slice(0,34));await sleep(s.school?1000:230)
      if(!await answer(page,now,i)){say(false,id+': "'+now.answers[i]+'" did nothing');stuck=true;break}
      if(s.then)await ev(page,s.then).catch(()=>{})
      now=await node(page)
    }
    if(now&&!stuck){await page.keyboard.press('x');await sleep(400)}
    await sleep(s.settle||500);const left=await whatIsOpen(page),is=await having(page,s),diff=[]
    for(const k of new Set([...Object.keys(was),...Object.keys(is)]))if(JSON.stringify(was[k])!==JSON.stringify(is[k]))diff.push(k+' '+JSON.stringify(was[k])+'→'+JSON.stringify(is[k]))
    const paid=is.money-was.money,ok=!left.some(Boolean)&&(s.pays===false||paid===due)
    say(ok,id+': '+way.join(' → ')+' | '+(diff.join(', ')||'nothing changed').slice(0,260)+(left.some(Boolean)?' | LEFT OPEN '+JSON.stringify(left):'')+(paid!==due?' | the answers said '+due:''))
    if(left.some(Boolean)){await page.keyboard.press('Escape');await sleep(300)}
    if(s.end)await run_(page,s.end).catch(()=>{});await sleep(200);stale=news?0:stale+1
  }
  const not=[...tried].flatMap(([k,t])=>t.flatMap((c,i)=>c?[]:[k.split('|')[1].split('/')[i]]));console.log('     '+id+': '+given+' answers given'+(not.length?', not given: '+not.join(' / '):'')+(off.size?' ('+off.size+' greyed out)':''))
  return page
}
for(const group of run){
  const from=Date.now(),scenes=Object.entries(S[group]).filter(([k,s])=>!s.skip&&(!o.scene||o.scene.split(',').includes(k)));if(!scenes.length)continue
  console.log('--',group);let page=null,had=''
  for(const [id,s] of scenes){
    const season=s.season||o.season,time=s.time||o.time
    try{
      if(had!==season+time){await page?.context().close();page=await join('M'+group,season,time);had=season+time}
      if(o.branches){page=await branches(page,id,s,async r=>{await page.context().close();return join('M'+group+r,season,time)});if(s.leave)await page.evaluate(()=>{if(g.p.room!=='city')test.exit()});continue}
      if(!await bring(page,id,s))continue
      const c=await asked(page),card=!c&&await page.evaluate(()=>document.querySelector('dialog[open]')?.innerText.slice(0,80));if(s.comes)await clear(page);await sleep(s.wait??(s.sudden?1300:900))
      if(card&&!s.card){say(false,id+': a card: '+card);if(o.shots)await page.screenshot({path:o.shots+'/x-'+id+'.png'});await page.keyboard.press('Escape');continue}
      const first=c||await node(page),seen=c?await look(page):[];if(o.shots)await page.screenshot({path:o.shots+'/'+id+(o.tag&&'-'+o.tag)+'.png'})
      say(!seen.length,id+': '+first.title+' | '+first.answers.length+' answers'+(card?' on a card':'')+(seen.length?' | '+seen.join('; '):''))
      if(s.sudden){const early=await asked(page);if(early&&early.on!==-1)say(false,id+': an answer is marked though it came by itself')}
      let n=0
      for(const step of s.path){
        const now=await node(page);if(!now||!now.answers.length)break
        if(n++&&o.shots&&n<4)await page.screenshot({path:o.shots+'/'+id+'-'+n+(o.tag&&'-'+o.tag)+'.png'})
        const more=n>1&&!now.card?await look(page):[];if(more.length)say(false,id+' '+n+': '+more.join('; '))
        await sleep(300);if(step==='x'){await page.keyboard.press('x',{delay:50});await sleep(500)}
        else{const k=step==='last'?now.answers.length-1:step-1;if(!await answer(page,now,k))say(false,id+': "'+now.answers[k]+'" did nothing');await sleep(250)}
      }
      const open_=await whatIsOpen(page)
      if(s.card&&!s.shuts?open_[0]||open_[3]:open_.some(Boolean))say(false,id+': left open: '+JSON.stringify(open_))
      if(s.after&&!await ev(page,s.after).catch(e=>false))say(false,id+': not true afterwards: '+s.after)
      await page.keyboard.press('Escape');if(s.leave)await page.evaluate(()=>{if(g.p.room!=='city')test.exit()});if(s.end)await run_(page,s.end).catch(()=>{})
    }catch(e){say(false,id+': '+e.message.slice(0,160))}
  }
  await page?.context().close();console.log('   '+group+' took '+Math.round((Date.now()-from)/1000)+' s')
}
console.log(errors.length?'page errors:\n'+[...new Set(errors)].slice(0,12).join('\n'):'no page errors');console.log(bad.length?bad.length+' BAD':'all ok');await browser.close();process.exit(bad.length||errors.length?1:0)
