// B2272: the situations and devices of docs/ui/hud.md, for dev/hud-check.mjs. set runs in the page (g: game.js, hudm: hud.js,
// sleep); it is asked again before each picture (keep), so what fades is still there.
const car=`g.w.game&&test.exit();g.p.ride='Car';g.p.wear=0;g.p.speed=17`
export const scenes=[
  {id:'jalgsi',must:['map'],name:'Jalgsi, midagi ei toimu',set:`()=>{}`},
  {id:'uus',name:'Jalgsi, kõik korraga: raha, teade, vihje, tervis',set:`async()=>{g.stats.money+=50;g.stats.health=62;g.stats.armour=79;g.w.prompt('E','Võta üles · Püstol',()=>{});hudm.toast('Pakk käes · vii see Kopli tänavale')}`,keep:`()=>{g.stats.health=61.5;g.G.action={key:'E',label:'Võta üles · Püstol',fn(){}}}`},
  {id:'soit',must:['map','speed'],name:'Autoroolis',set:`async()=>{${car};await later(4500)}`,keep:`()=>{g.p.speed=17}`},
  {id:'romu',must:['map','wanted'],name:'Robi pilt: romu, täht, kiri, vest, relv',set:`async()=>{${car};g.p.speed=0;g.p.wear=3;g.stats.armour=79;g.w.fists=false;g.w.wanted=9;g.w.crime=(await import('./chase.js')).crimes.speeding;try{test.kutse.state.letter=true;test.kutse.save()}catch{};await later(2500)}`,keep:`()=>{Object.assign(g.p,{ride:'Car',wear:3,speed:0});g.w.wanted=9}`},
  {id:'soitja',must:['map','ride'],name:'Sõitja bussis',set:`async()=>{const q=test.busride.waiting(20)||test.busride.waiting(4);if(!q)throw Error('no bus');g.w.warp(q.x+2,q.z+2,0);await later(5000);const at=test.busride.waiting(4)||q;test.busride.board(g.town.transit.ride(at.id));document.querySelector('#busstops[open]')?.close();await later(5000);if(!g.G.passenger)throw Error('not aboard')}`,keep:`()=>{document.querySelector('#busstops[open]')?.close();g.ui.hush()}`,end:`()=>{g.G.passenger=null}`},
  {id:'voitlus',must:['map','vital'],name:'Relv käes, sihib, sai pihta',set:`async()=>{g.w.fists=false;g.stats.owned=[0,1];g.G.selected=1;g.G.aimHeld=true;g.stats.health=80;await later(300);g.stats.health=48;g.stats.armour=20;hudm.hurt(.8);await later(100)}`,keep:`()=>{g.G.aimHeld=true;g.stats.health=g.stats.health>45?41:47;hudm.hurt(.8)}`},
  {id:'jalitus',must:['map','wanted'],name:'Politsei ajab taga, auto, relv',set:`async()=>{${car};g.w.fists=false;g.w.wanted=35;g.w.crime=(await import('./chase.js')).crimes.theft;g.stats.health=55;await later(700);hudm.toast('Politsei nägi sind! Kao silmist, muidu tuleb neid juurde.')}`,keep:`()=>{g.w.wanted=35;g.p.speed=22;g.stats.health=54}`},
  {id:'missioon',must:['map','mission'],name:'Missioon',set:`async()=>{const l=Object.values(await import('./mission-list.js')).flat().filter(m=>m?.id);test.mission.start(l[0]?.id||'proov');await later(6500)}`,end:`()=>test.mission.leave?.()`},
  {id:'ulesanne',must:['map','mission'],name:'Tööots: mitu rida korraga',set:`()=>{}`,keep:`()=>{g.G.objective='Kuller · Kopli tänav 12 · 1,2 km';for(const [id,t] of [['care','Vii vanaema koju · 340 m'],['pet','Miisu jalutab · 2 min'],['jobStep','Vii pakk kohale']]){const e=document.getElementById(id);if(e){e.hidden=false;(e.querySelector('span')||e).textContent=t}}}`},
  {id:'mang',name:'Minimäng',set:`async()=>{test.enter(test.plugins.find(q=>q.id==='arena'));await later(3500)}`,end:`()=>g.w.game&&test.exit()`},
  {id:'sees',name:'Siseruumis',set:`async()=>{test.enter(test.plugins.find(q=>q.id==='home'));await later(3500)}`,end:`()=>g.w.game&&test.exit()`},
  {id:'kusimus',must:['window'],name:'Keegi küsib',set:`()=>{const f={x:g.p.x-Math.sin(g.p.a)*3,y:g.p.y,z:g.p.z-Math.cos(g.p.a)*3};g.ui.choose('Pudeli-Enn · pudelikuningas','Kuule, vennas, kas sul mõni tühi pudel on?',[['Jah, kolm tükki',()=>{}],['Ei ole',()=>{}],['Head aega',()=>{}]],{who:f})}`,end:`()=>g.ui.hush()`},
  {id:'telefon',must:['window'],name:'Telefon käes',set:`async()=>{if(!g.phoneApp.open)g.phoneApp.toggle();await later(1200)}`,end:`()=>g.phoneApp.close?.()`},
  {id:'aken',must:['window'],name:'Menüü lahti',set:`()=>test.menu.open()`,end:`()=>test.menu.close()`},
]
export const devices=[
  {id:'360x740',size:[360,740],touch:true},{id:'390x844',size:[390,844],touch:true},{id:'740x360',size:[740,360],touch:true},{id:'844x390',size:[844,390],touch:true},
  {id:'1280x720',size:[1280,720]},{id:'1280x720-pult',size:[1280,720],pad:true},{id:'1920x1080-teler',size:[1920,1080],pad:true,tv:true},
]
