// B2050: the windows and views dev/ui-shots.mjs goes through. open runs in the page (g: game.js, hudm: hud.js, test, debug),
// before in the test (the welcome screen); needs: what must be on the screen, else the picture does not count.
const click=id=>`()=>document.getElementById('${id}').click()`,sleep='const sleep=ms=>new Promise(r=>setTimeout(r,ms));'
const tab=i=>async page=>{await page.locator('#join [role=tab]').nth(i).click()}
const app=(name,title)=>({id:'app-'+name,name:'Telefon · '+title,open:`async()=>{${sleep}if(!g.phoneApp.open)g.phoneApp.toggle();await sleep(500);g.phoneApp.use('${name}')}`,wait:1500,needs:'#phone[open]'})
const game=(id,title)=>({id:'mang-'+id,name:'Mäng · '+title,open:`async()=>{test.enter(test.plugins.find(q=>q.id==='${id}'))}`,wait:2600,pad:false})
const row=(id,name,open,needs,more)=>({id,name,open,needs,...more})
// B2361: an instrument of a game as it looks in the middle of it, without playing so far: a copy of its element with these words
// in it takes its place. what: its name in screen-rules.js, '' for what stands over a head.
const posed=(id,name,el,what,fill,more)=>({id,name,needs:'#'+el,open:`()=>{const was=document.getElementById('${el}'),c=was?was.cloneNode(true):document.createElement('div');if(was)was.id='';c.id='${el}';c.hidden=false;(${fill})(c);if(${!!what})test.screen.show(c,'${what}');else test.screen.over(c);window.__posed=()=>{c.remove();if(was)was.id='${el}'}}`,close:`()=>window.__posed?.()`,...more})
const walk=(x,then)=>`async()=>{${sleep}const at=${x};debug.teleport(at.x,at.z);await sleep(700);for(let i=0;i<200&&!(debug.ready()&&!debug.landing&&!test.loading.active);i++)await sleep(100);await sleep(1200);for(let i=0;i<40&&!g.G.action;i++)await sleep(100);g.runKey(new KeyboardEvent('keydown',{code:'KeyE'}));await sleep(500);${then||''}}`
const song=`async()=>{test.enter(test.plugins.find(q=>q.id==='rahvamaja'));${sleep}for(let i=0;i<60&&!document.querySelector('#singBook button');i++)await sleep(100);await sleep(1200);document.querySelectorAll('#singBook button')[1].click();await sleep(1500)}`
const over3=`(say,far)=>({visible:true,parent:{},position:{x:g.p.x-Math.sin(g.p.a+say)*far,y:g.p.y,z:g.p.z-Math.cos(g.p.a+say)*far},userData:{}})`
export const views=[
  {id:'login',name:'Sisselogimine · nägu',before:async()=>{},open:null},
  {id:'login-2',name:'Sisselogimine · teine vaheleht',before:tab(1),open:null},
  {id:'login-3',name:'Sisselogimine · kolmas vaheleht',before:tab(2),open:null},
  {id:'login-koht',name:'Sisselogimine · alguskoht kaardil',before:async page=>{await page.locator('#join select[name=start]').selectOption('map')},open:null},
  row('hud-jalgsi','Linnas jalgsi',`()=>{}`),
  row('hud-auto','Autoroolis',`async()=>{${sleep}g.p.ride='Car';g.p.speed=0;await sleep(2500)}`,'#speed',{close:`()=>{g.p.ride=null;g.p.speed=0}`}),
  row('hud-jaht','Tagaajamine ja teade',`()=>{window.__chase=true;g.w.wanted=35;hudm.toast('Politsei nägi sind! Kao silmist, muidu tuleb neid juurde.')}`,'#toast'),
  row('busted','Kinni peetud',`()=>hudm.busted(120)`,'#busted',{close:`()=>{document.getElementById('busted').hidden=true}`}),
  row('ko','Nokaut',`()=>{hudm.knockout('Juku');hudm.ko()}`,'#ko',{wait:500,close:`()=>{document.getElementById('ko').hidden=document.getElementById('knockout').hidden=true}`}),
  row('menu','Menüü',`async()=>test.menu.open()`,'#menu[open]'),
  ...[['','graafika'],['-heli','heli'],['-kaamera','kaamera'],['-juhtimine','juhtimine'],['-pult','pult'],['-klahvid','klahvid'],['-mang','mang']].map(([n,tab])=>row('seaded'+n,'Seaded: '+tab,`()=>test.settings.open('${tab}')`,'#settings[open]',{wait:900})),
  row('kaart','Suur kaart',click('openMap'),'#atlas[open]',{wait:3500}),
  row('kaart-siht','Suur kaart, sihtkoht valitud',`async()=>{${sleep}document.getElementById('openMap').click();await sleep(1500);g.w.map.view(g.p.x+500,g.p.z-300,.5);await sleep(500);g.w.map.mark(false)}`,'#atlas[open]',{wait:3000,close:`()=>document.getElementById('tripClear').click()`}),
  row('kaart-poed','Suur kaart, poed',`async()=>{test.mapPanel.show('shop')}`,'#mapSideBody',{wait:3500}),
  row('kaart-missioonid','Suur kaart, missioonid',`async()=>{test.mapPanel.show('missions')}`,'#mapSideBody',{wait:3500}),
  row('kaart-alguskaart','Suur kaart, missiooni kaart',`async()=>{${sleep}test.mapPanel.show('missions');await sleep(600);test.trip.start('missiooneksam')}`,'#tripCard',{wait:3500}),
  row('statistika','Mina',`()=>test.mina.show()`,'#phone[open]'),
  // A player who has done things: made-up figures in the page's own book.
  row('mina-taidetud','Mina, mängija teel',`async()=>{const b=(await import('./stats.js')).book(),{purse}=await import('./purse.js'),d=Math.floor(g.net.now()/864e5);
    Object.assign(b.all,{jobs:214,careful:88,taara:640,kevadtuled:3,npc:31,taken:17,crashes:64,wrecks:9,arrests:4});Object.assign(b.far,{jala:84200,auto:1926000,ratas:31000,uhis:126000,paat:18400,ohk:412000,ujudes:900});
    Object.assign(b.now,{jala:1200,auto:8400});Object.assign(b.beat,{Juku:[1,4],Kati:[1,2]});Object.assign(b.lost,{Juku:[1,2],Peeter:[1,1]});
    const was=purse.account;purse.account=()=>({...was?.(),balance:18250,week:[120,0,840,310,0,1260,95].map((n,i)=>({d:d-6+i,n}))});
    g.net.maine={...g.net.maine,s:{law:-20,folk:60,under:35,trade:55,fame:40}};
    g.net.onScores?.({all:{skate:{mine:{rank:1}},race:{mine:{rank:2}},park:{mine:{rank:1}},golf:{mine:{rank:3}}}});test.mina.show()}`,'#phone[open]'),
  ...['tee','raha','kogud','teod','aeg'].map(k=>row('mina-'+k,'Mina: '+k,`()=>{if(!g.phoneApp.open||g.phoneApp.app!=='mina')test.mina.show();test.mina.go('${k}')}`,'#phone[open]')),
  row('riietus','Riietus',`async()=>{g.w.__fit=g.w.fitting;g.w.fitting=()=>true;g.ui.key('KeyC')}`,'#outfit',{wait:1800,close:`()=>{g.w.fitting=g.w.__fit}`}),
  row('viga','Vea teatamine',`()=>{test.bugs.show(test.bugs.pick(innerWidth/2,innerHeight/2))}`,'#bugForm[open]'),
  row('seade','Teise seadme sidumine',`()=>test.settings.open('mang')`,'#settings[open]',{wait:1800}),
  row('lahku','Mängust lahkumine',`()=>test.leave.ask()`,'#panel[open]'),
  row('kusimus','Küsimus linnas',`()=>{const f={x:g.p.x-Math.sin(g.p.a)*3,y:g.p.y,z:g.p.z-Math.cos(g.p.a)*3};g.ui.choose('Pudeli-Enn · pudelikuningas','Kuule, vennas, kas sul mõni tühi pudel on? Ma maksan ausalt.',[['Müü 6 pudelit · +€3',()=>{}],['Mis sa nendega teed?',()=>{}],['Head aega',()=>{}]],{who:f})}`,'#askMenu'),
  posed('jutt','Möödujaga jutt','talkMenu','window',`c=>{c.innerHTML='<ol><li><button><kbd>1</kbd>Kus siin süüa saab?</button></li><li><button class=on><kbd>2</kbd>Milline ilm homme tuleb?</button></li><li><button><kbd>3</kbd>Head aega</button></li></ol><small>1–3 vastab · mine eemale, kui aitab</small>';const b=document.getElementById('talkBubble').cloneNode(true);b.id='talkBubble';b.hidden=false;b.innerHTML='<b>Aino</b>Tere! Sa pole vist siit kandist.<br>Kas otsid midagi?';b.style.transform='translate('+innerWidth/2+'px,'+innerHeight*.45+'px) translate(-50%,-100%)';test.screen.over(b);c.talk=b;setTimeout(()=>{const off=()=>c.isConnected?setTimeout(off,100):b.remove();off()})}`),
  row('mullid','Möödujate jutt',`async()=>{const {bubble,placeBubbles}=await import('./chats-bubble.js'),f=${over3};bubble(f(-.35,7),'Kas sa nägid, mis hinnaga nad seda kohvi müüvad?',60,'a',false,true);bubble(f(.05,10),'Ma ei joo enam kohvi.',60,'b',false,true);bubble(f(.4,8),'Kaks rida on lühikesed,\\nkolmas ei mahu siia üldse.',60,'c',false,true);window.__place=setInterval(()=>placeBubbles(40),30)}`,'.chatsBubble:not([hidden])',{close:`async()=>{clearInterval(window.__place);const m=await import('./chats-bubble.js');for(const k of 'abc')m.clearBubbles(k)}`}),
  posed('ong-viska','Õngega sihtimine','fishing','panel',`c=>{c.className='cast good';c.innerHTML='<b>14 m</b><div><i style=left:62%></i></div><span>Mullid · lase!</span>'}`),
  posed('ong','Kala otsas','fishing','panel',`c=>{c.className='line red';c.innerHTML='<b>LASE E LAHTI!</b><div><i style=left:91%></i></div><span>12 m · vasakul pilliroog (A ja D)</span>'}`),
  posed('ong-naks','Kala näkkab','fishing','panel',`c=>{c.className='bite';c.innerHTML='<b>Kork läks põhja!</b><div><i></i></div><span></span>'}`),
  posed('kala','Kala käes','fishCard','card',`c=>{c.innerHTML='<b>Haug</b><strong>4,2 kg · 78 cm</strong><span>Sinu rekord! · +€12</span>'}`),
  posed('teene-pilt','Teene · pildi raam','favourView','panel',`c=>{c.innerHTML='<div class="frame good"><b>2/3 · Nüüd!</b></div>'}`),
  posed('teene-redel','Teene · redel','favourView','panel',`c=>{c.innerHTML='<div class=level><b>Hoia otse · A / D · 62%</b><i style=left:58%></i></div>'}`),
  posed('punktilend','Punktilennu riba','gliderStrip','panel',`c=>{c.innerHTML='<i style=transform:rotate(-60deg)>➤</i><span>Rõngas 4/9 · 86 m</span><b>130 p</b>'}`),
  row('punktilend-kaart','Punktilennu tulemus',`()=>g.net.onGlider({done:{kind:'mark',score:312,rings:8,ringPoints:180,clean:0,d:2.4,near:92,feel:'pehme',soft:40,best:280,record:true,rank:3,paid:24,top:[{name:'Juku',value:402},{name:'Mari',value:312,you:true},{name:'Kalle Kaugelthüüdja',value:251}]}})`,'#gliderCard',{close:`()=>{document.getElementById('gliderCard').hidden=true}`}),
  row('linnajooks-kaart','Linnajooksu tulemus',`()=>g.net.onCityRun({done:{time:183400,round:1,best:190200,record:{time:176100,name:'Juku'},of:3,place:2,rank:4,first:false}})`,'#runCard',{close:`()=>{document.getElementById('runCard').hidden=true}`}),
  row('hadaohuteade','Hädaohuteade',`()=>g.net.onAlert({id:Date.now(),at:Date.now(),kind:'rob',secs:5,text:'Linnas tegutseb suurröövel Juku: Kalle jäi just ilma summast 620 €. Ärge kandke sularaha. Kandke kartuleid, neid ta ei taha. Jääge rahulikuks ja peitke oma tõuksid.'})`,'#alert',{close:`()=>document.querySelector('#alert .ok').click()`}),
  row('heldur','Kaardilugeja hinne',`async()=>{${sleep}const {p}=await import('./game.js');if(!p.ride)p.ride='car';await sleep(300);test.codriver.invite();for(let i=0;i<60&&!test.codriver.H;i++)await sleep(100);test.codriver.begin(test.codriver.runs[0].id);await sleep(600);test.codriver.finish()}`,'#codriverResult'),
  row('salavedu','Salakauba pakkumine',walk('test.smuggle.market.door',`document.querySelector('#askMenu li button,#choose>button').click()`),'#smuggle',{wait:900}),
  row('varjupaik','Lemmiku varjupaik',walk(`(await import('./service-places.js')).shelters[0]`),'dialog[open]',{wait:900}),
  {id:'mang-laul',name:'Mäng · lauluõhtu laul',open:song,wait:7000,pad:false},
  {id:'mang-trenn',name:'Mäng · trenni sari',open:`async()=>{${sleep}test.enter(test.plugins.find(q=>q.id==='gym'));await sleep(1500);const t=await import('./plugins/gym/train.js'),m=t.machines[3];test.w.warp(m.at[0],m.at[1],m.a);await sleep(500);g.runKey(new KeyboardEvent('keydown',{code:'KeyE'}));await sleep(3500)}`,wait:600,pad:false},
  row('kaart-valik','Küsimus aknas',`()=>{g.ui.choose('Tallinna bussijaam','Pilet maksab bussi uksel. Vali reis ja mine otse perroonile.',[['14:10 · Tartu · perroon 3',()=>{}],['14:30 · Pärnu · perroon 5',()=>{}],['14:45 · Rapla · perroon 1',()=>{}],['Sulge',()=>{}]],{card:true})}`,'#choose'),
  row('pood','Poelett',`async()=>{${sleep}test.shops.visit('kribu');await sleep(2500);Object.assign(g.p,{x:-1.2,z:-2,a:0})}`,'#laid',{wait:1600}),
  row('relvapood','Relvapood',`()=>g.ui.arms(()=>false)`,'#arms'),
  row('juuksur','Juuksur',`()=>g.ui.barber(()=>false)`,'#salon',{wait:1800}),
  row('jaam','Rongijaam',`async()=>{const {stops}=await import('./rail.js');test.station.open(stops[0])}`,'#jaam'),
  row('kool','Kool',`()=>g.ui.school(()=>{})`,'#school'),
  row('korter','Korteri ost',`()=>g.ui.purchase(900,()=>{})`,'#buyFlat'),
  row('maakler','Kinnisvara',`()=>test.estate.open()`,'#portal[open]',{wait:1800}),
  row('graffiti','Graffiti',`()=>g.ui.graffiti(()=>{})`,'#paint'),
  row('huvipunkt','Huvipunkt',`()=>g.ui.place([{name:'Raekoda',type:'Muuseum',address:'Raekoja plats 1',site:'https://example.org',url:'https://example.org'}])`,'#venue'),
  row('pank','Pangaautomaat',`()=>test.bank.show(null)`,'#panel[open]',{wait:1800}),
  ...[['','esikaas','front'],['-koik','kõik','all'],['-sina','sina','me']].map(([n,name,tab])=>row('rikkad'+n,'Rikaste edetabel · '+name,`()=>{${n==='-sina'?"g.net.send({rikkad:{test:'round'}});":''}test.rich.open('${tab}')}`,'#rich[open]',{wait:2600})),
  row('ilmajaam','Ilmajaam',`()=>test.climate.show({name:'Tallinn-Harku'})`,'#ilmajaam'),
  row('peatus','Peatuse sõiduplaan',`()=>{const all=test.town.transit.network.stops;test.stopTimes.show({...(all.find(s=>test.stopTimes.lines(s).length>3)||all[0]),name:'Toompuiestee'})}`,'#peatus'),
  row('sahver','Köögi sahver',`()=>test.pantry.open('kitchen')`,'#panel[open]'),
  row('vihmavari','Vihmavarjud',`()=>test.umbrella.choose()`,'#umbrellas[open]'),
  row('toolaud','Tööpiletid arvutis',`async()=>{${sleep}const {chairs}=await import('./desk-rules.js'),{spot}=await import('./venues.js'),{upstairs}=await import('./office-rules.js'),{p,w}=g,at={x:p.x,y:p.y,z:p.z},say=w.prompt;let run=null;w.prompt=(k,t,f)=>{run=f}
    for(const c of [...chairs||[],...(await import('./desk-rules.js')).desks]){for(let y=4;y<14&&!run;y+=.5)if(upstairs(y)){for(const q of [c,spot(c)]){Object.assign(p,{x:q.x,z:q.z,y});test.work.prompt();if(run)break}}if(run)break}
    Object.assign(p,at);w.prompt=say;run();await sleep(300);document.querySelector('#choose button,#askMenu button')?.click()}`,'#panel[open]',{wait:2500}),
  row('skoorike','Skoorike',`()=>test.skoorike.open()`,'#panel[open]'),
  row('raudkoridor','Raudkoridor',`()=>test.retro.open()`,'#retro',{wait:1500,close:`()=>test.retro.close?.()`,pad:false}),
  row('missioon','Missioon käib',`async()=>{${sleep}const d=(await import('./mission-list.js'));const l=Object.values(d).flat().filter(m=>m?.id);test.mission.start(l[0]?.id||'proov')}`,null,{wait:4500,close:`()=>test.mission.leave()`}),
  row('stseen','Loo stseen',`async()=>{window.__calm=false;const id=Object.keys((await import('./story-rules.js')).cutscenes)[0];test.story.play(id)}`,'#cutscene',{wait:3500,close:`async()=>{(await import('./cutscene.js')).stop('shots');window.__calm=true}`,pad:false}),
  {...app('home','avaleht')},
  {...app('proovi','Mida proovida')}, // B2457
  {id:'app-proovi-ryhm',name:'Telefon · Mida proovida: rühm',open:`async()=>{${sleep}if(!g.phoneApp.open)g.phoneApp.toggle();await sleep(500);g.phoneApp.use('proovi');await sleep(900);document.querySelector('#prooviApp [data-key="pick:meri"]').click()}`,wait:1500,needs:'#phone[open]'},
  {id:'app-proovi-asi',name:'Telefon · Mida proovida: üks asi',open:`async()=>{${sleep}if(!g.phoneApp.open)g.phoneApp.toggle();await sleep(500);g.phoneApp.use('proovi');await sleep(900);document.querySelector('#prooviApp [data-key="pick:meri"]').click()await sleep(900);document.querySelector('#prooviApp [data-key="thing:praam"]').click()}`,wait:1500,needs:'#phone[open]'},
  ...[['messages','Sõnumid'],['taxi','Takso'],['bankapp','Pank'],['bourse','Börs'],['jobs','Tööotsad'],['work','Tööd'],['news','Uudised'],['alerts','Hoiatused'],['camera','Kaamera'],['wall','Pildisein'],['scores','Edetabelid'],
    ['brigaad','Brigaad'],['jouk','Jõuk'],['firma','Äri'],['events','Sündmused'],['election','Valimised'],['insure','Kindlustus'],['math','Peastarvutus'],['towns','Linnad'],['fish','Kalaraamat'],['codriver','Kaardilugeja'],['jasper','Jasper'],['post','Post'],['vilks','Vilks']].map(a=>app(...a)),
  {id:'app-majandus',name:'Telefon · Majandusleht',open:`async()=>{${sleep}if(!g.phoneApp.open)g.phoneApp.toggle();await sleep(500);g.phoneApp.use('news');await sleep(900);[...document.querySelectorAll('#newsApp .ph-seg button')].at(-1).click()}`,wait:1500,needs:'#newsApp .ledger'},
  {id:'app-toit',name:'Telefon · Toit',open:`async()=>{${sleep}if(!g.phoneApp.open)g.phoneApp.toggle();await sleep(500);g.phoneApp.use(document.querySelector('#phoneApps [data-app^=food-]').dataset.app)}`,wait:1500,needs:'#phone[open]'},
  {id:'mang-pokker',name:'Kasiino · pokker',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);const q=test.casino.places.find(q=>q.id==='pokker-1');test.w.warp(q.x,q.z+2.6,0);await sleep(400);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,wait:2600,pad:false},
  {id:'piljard',name:'Kodu · piljardi algus',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const {wire,fresh}=await import('./plugins/home/layout.js'),m=test.plugins.find(q=>q.id==='maakler'),h=await import('./plugins/home/index.js');m.pickGuest({id:'annelinn',host:'Proov',layout:wire({...fresh(),items:[{t:'billiard',r:0,x:0,z:0}]})});test.enter(m);for(let i=0;i<60&&!h.using()?.pool.felts.size;i++)await sleep(100);h.using().pool.offer(h.furnishing().layout.items[0])[1]()}`,wait:1200},
  {id:'kodupokker',name:'Kodu · pokkeri algus',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const {wire,fresh}=await import('./plugins/home/layout.js'),m=test.plugins.find(q=>q.id==='maakler'),h=await import('./plugins/home/index.js');m.pickGuest({id:'annelinn',host:'Proov',layout:wire({...fresh(),items:[{t:'pokerlaud',r:0,x:0,z:0}]})});test.enter(m);for(let i=0;i<60&&!h.using()?.poker.felts.size;i++)await sleep(100);h.using().poker.offer(h.furnishing().layout.items[0])[1]()}`,wait:1200},
  {id:'mang-rulett',name:'Kasiino · rulett',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);const q=test.casino.places.find(q=>q.id==='rulett-1');test.w.warp(q.x,q.z+2.6,0);await sleep(400);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,wait:2600,pad:false},
  {id:'mang-blackjack',name:'Kasiino · blackjack',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);const q=test.casino.places.find(q=>q.id==='blackjack-1');test.w.warp(q.x,q.z+2,0);await sleep(400);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,wait:2600,pad:false},
  {id:'mang-automaat',name:'Kasiino · mänguautomaat',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);const q=test.casino.places.find(q=>q.id==='automaat-1').seats[0];test.w.warp(q.x,q.z,q.a);await sleep(400);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,wait:2600,pad:false},
  {id:'mang-onneratas',name:'Kasiino · õnneratas',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);const q=test.casino.places.find(q=>q.id==='onneratas-1').seats[0];test.w.warp(q.x,q.z+.6,q.a);await sleep(400);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,wait:2600,pad:false},
  {id:'salong',name:'Autosalong · vali auto',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));(await import('./salon-street.js')).goIn((await import('./salon-rules.js')).sites[0]);for(let i=0;i<80&&!test.salon?.keeper;i++)await sleep(100);await sleep(600);test.salon.open('autod')}`,wait:1500},
  {id:'salong-auto',name:'Autosalong · sinu auto',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));(await import('./salon-street.js')).goIn((await import('./salon-rules.js')).sites[0]);for(let i=0;i<80&&!test.salon?.keeper;i++)await sleep(100);await sleep(600);test.salon.open('sinu')}`,wait:1500},
  {id:'vurr',name:'Kopteriõu · vali kopter',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));debug.teleport(3823,2253,Math.PI);for(let i=0;i<200&&!(test.heliYard.built&&!debug.landing);i++)await sleep(100);await sleep(900);test.heliYard.open('koik')}`,wait:1500},
  {id:'vurr-kopter',name:'Kopteriõu · sinu kopter',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));debug.teleport(3823,2253,Math.PI);for(let i=0;i<200&&!(test.heliYard.built&&!debug.landing);i++)await sleep(100);await sleep(900);test.heliYard.open('sinu')}`,wait:1500},
  {id:'varvas',name:'Paadikai · vali paat',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));debug.teleport(85,-1652.5,0);for(let i=0;i<200&&!(test.boatQuay.built&&!debug.landing);i++)await sleep(100);await sleep(900);test.boatQuay.open('koik')}`,wait:1500},
  {id:'varvas-paat',name:'Paadikai · sinu paat',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));debug.teleport(85,-1652.5,0);for(let i=0;i<200&&!(test.boatQuay.built&&!debug.landing);i++)await sleep(100);await sleep(900);test.boatQuay.pick('kaater');test.boatQuay.open('sinu')}`,wait:1500},
  {id:'varvas-jaht',name:'Paadikai · jaht',open:`async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));debug.teleport(85,-1652.5,0);for(let i=0;i<200&&!(test.boatQuay.built&&!debug.landing);i++)await sleep(100);await sleep(900);test.boatQuay.pick('merineitsi');test.boatQuay.open('sinu')}`,wait:1500},
  {id:'kassa',name:'Kasiino · kassa',open:`async()=>{test.enter(test.plugins.find(q=>q.id==='kasiino'));const sleep=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<80&&!test.casino?.till.known;i++)await sleep(100);test.w.warp(7,18.47,-1.57);await sleep(500);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))}`,'needs':'#kassa[open]',wait:900},
  ...['arena','band','bar','blocks','boutique','ctf','diamond','duel','gym','hiphop','home','horse','jaakeegel','kaevandus','laulupidu','lembitu','maakler','prangli','race','rahvamaja','skate','tehvandi','touksiliit','tunnel','varvitehas'].map(id=>game(id,id)),
]
