// B1585: „Kuldne Tõuks“, the story that ties four existing jobs together (rob #21031). Rämpsu-Raivo (made up), a
// small-time legend of the city's scooter thieves, says he once stole the most famous scooter in town, the golden one,
// and lost it at cards in 1998. Who had it since: Jasper on Laki (jasper-rules.js) knows, but tells only a customer;
// Kapajev in Tartu (kapajev-rules.js) took it apart and sold the golden handlebar to a lady in white; Valge daam in the
// Haapsalu castle yard (daam-rules.js) gave it to an office in Tallinn; at Industry62 (desk-rules.js) it hangs as a coat
// rack, and it turns out Raivo painted it gold himself. All names and people are made up.
//
// A chapter is done when its job is: a sale to Jasper, a car taken apart with Kapajev, a catch of Valge daam, a ticket
// solved at an Industry62 desk. The server judges the jobs it already judges (server/msg/jasper.mjs, daam.mjs,
// desk.mjs); Kapajev's work happens in the browser, so its chapter is claimed by the client and checked only for where
// the player stands. Each chapter has a start scene (played the first time the player comes near its contact on foot)
// and an end scene (right after the job). The intro plays once per identity, at the first join.
// Pure rules: the cutscene scripts (cutscene-rules.js), the anchors, the state machine. The server keeps the state per
// identity (server/story.mjs); story.js plays it and shows it in the phone (📖 Lugu).
import {heading,toLocal,validate} from './cutscene-rules.js'
import {spot as jasperSpot,apron} from './jasper-rules.js'
import {world as kapajevWorld,kapajev,box,door as kapajevDoor,middle as kapajevMiddle} from './kapajev-rules.js'
import {yard,castle} from './daam-rules.js'
import {front} from './office-rules.js'
import {spot as officeSpot} from './venues.js'

// ---- Who speaks. look: a figure for the scenes that put the character there (index and profile as art.js figure()).
// voice: the Chatterbox voice for tools/voice-lines.mjs (m, w, m2, w2).
export const characters={
  raivo:{name:'Rämpsu-Raivo',voice:'m2',look:{index:2,profile:{model:0,skin:0,hair:1,hairColor:6,gear:3,bag:3,jewel:0}}},
  raivoPhone:{name:'Raivo (telefonis)',voice:'m2'},
  jasper:{name:'Jasper',voice:'m'},
  kapajev:{name:'Kapajev',voice:'m'},
  daam:{name:'Valge daam',voice:'w'},
  koodiabi:{name:'Koodiabi 3000',voice:'w2'},
}

const officeFront=officeSpot([front.u,front.v])
// ---- The places the scenes stand in: {x, z, a}, forward along a. 'player' is where the player stands, facing ahead.
const kapajevAxis=kapajevWorld(kapajev.u,box.v)
export const anchors={
  // Jasper by his bay, facing out towards the apron in front of the workshop.
  jasper:{...jasperSpot,a:heading(jasperSpot,apron)},
  // The middle line of Kapajev's box by him, facing the open door; he stands a little to one side of it.
  kapajev:{...kapajevAxis,a:heading(kapajevAxis,kapajevDoor)},
  // The castle yard in Haapsalu, facing the cathedral and the main castle.
  daam:{x:yard.x,z:yard.z,a:heading(yard,castle)},
  // The street in front of Industry62 on Toompuiestee, facing the house.
  office:{...officeFront,a:heading(officeFront,officeSpot([3.6,front.v]))},
}
// Kapajev's side of the box's middle line: the scenes look at him there.
const ks=+toLocal(anchors.kapajev,{x:kapajevWorld(kapajev.u,kapajev.v).x,z:kapajevWorld(kapajev.u,kapajev.v).z})[0].toFixed(2)

// ---- The scenes. fixed: shots authored inside a small room (tested to stay in it), kept as they are; the others are
// kept out of houses by the player (cutscene-rules.js guardShot).
const raivoHere=(side,fwd)=>[{who:'raivo',at:[side,fwd],face:'anchor'}]
export const cutscenes={
  intro:{id:'intro',anchor:'player',actors:raivoHere(0,2.4),
    shots:[
      {orbit:{center:[0,1.2,1.2],r:9,y:4.5,from:200,to:160},dur:4},
      {cut:{pos:[.55,1.75,-1.3],look:[0,1.5,2.4]},dur:5},
      {move:{from:{pos:[1.8,1.55,1],look:[0,1.55,2.4]},to:{pos:[1.3,1.6,1.5],look:[0,1.6,2.4]}},dur:6},
      {orbit:{center:[0,1.45,2.4],r:2.4,y:.15,from:150,to:110},look:[0,1.55,2.4],dur:6},
      {move:{from:{pos:[2,1.8,-1],look:[0,1.4,1.2]},to:{pos:[5,5,-6],look:[0,1.2,1.2]}},ease:'inOut',dur:6},
    ],
    lines:[
      {who:'raivo',text:'Hei, sina seal! Sul on näost näha, et sa oskad asju leida.'},
      {who:'raivo',text:'Mina olen Rämpsu-Raivo. Kunagi varastasin selle linna kõige kuulsama tõuksi.'},
      {who:'raivo',text:'Kuldne Tõuks! Kakskümmend kaheksa aastat tagasi. Siis kaotasin selle kaardimängus ära.'},
      {who:'raivo',text:'Jasper Laki tänaval teab, kuhu see läks. Aga ta räägib ainult klientidega.'},
      {who:'raivo',text:'Müü talle üks auto tema nimekirjast. Siis laulab ta nagu lõoke.'},
      {who:'raivo',text:'Ja kui keegi küsib, siis mind sa ei näinud. Ma olen siin ainult tuvide pärast.'},
    ]},
  'jasper-start':{id:'jasper-start',fixed:true,anchor:'jasper',
    shots:[
      {orbit:{center:[0,1.5,0],r:2.8,y:.5,from:-50,to:-10},dur:5},
      {cut:{pos:[.4,1.6,2.2],look:[0,1.6,0]},dur:4},
      {orbit:{center:[0,1.6,0],r:2.4,y:.1,from:20,to:45},dur:4},
    ],
    lines:[
      {who:'jasper',text:'Raivo saatis sind? Raivo võlgneb mulle kolm rehvi ja ühe vabanduse.'},
      {who:'jasper',text:'Kuldne Tõuks, jah? Tasuta ma ei räägi. Too mulle auto minu nimekirjast.'},
    ]},
  'jasper-end':{id:'jasper-end',fixed:true,anchor:'jasper',
    shots:[
      {cut:{pos:[-.6,1.5,2],look:[0,1.6,0]},dur:4},
      {orbit:{center:[0,1.4,0],r:3,y:1.2,from:30,to:-30},dur:6},
      {move:{from:{pos:[0,1.7,2],look:[0,1.6,0]},to:{pos:[0,2.4,3.2],look:[0,1.3,0]}},ease:'out',dur:4},
    ],
    lines:[
      {who:'jasper',text:'Hea küll. Sa oled aus kurjategija ja ma austan seda.'},
      {who:'jasper',text:'Kuldne Tõuks läks Tartusse. Kapajev võttis selle juppideks.'},
      {who:'jasper',text:'Ära ütle talle, et mina rääkisin. Ta on tundlik mees.'},
    ]},
  'kapajev-start':{id:'kapajev-start',fixed:true,anchor:'kapajev',
    shots:[
      {move:{from:{pos:[0,2,9],look:[ks,1.2,0]},to:{pos:[0,1.8,5.5],look:[ks,1.4,0]}},ease:'out',dur:5},
      {cut:{pos:[ks*.2,1.6,2.4],look:[ks,1.55,0]},dur:4},
      {orbit:{center:[ks,1.5,0],r:2.2,y:.2,from:10,to:-10},dur:4},
    ],
    lines:[
      {who:'kapajev',text:'Kuldne Tõuks? Kes seda nii valjult ütleb? Pane uks kinni.'},
      {who:'kapajev',text:'Aita mul üks auto lahti võtta. Töö käigus mälu paraneb.'},
    ]},
  'kapajev-end':{id:'kapajev-end',fixed:true,anchor:'kapajev',
    shots:[
      {cut:{pos:[0,1.65,2.6],look:[ks,1.5,0]},dur:4},
      {move:{from:{pos:[ks*.3,1.2,1.6],look:[ks,1.6,0]},to:{pos:[ks*.3,1.4,2.2],look:[ks,1.5,0]}},dur:5},
      {move:{from:{pos:[0,1.9,4.5],look:[ks,1.2,0]},to:{pos:[0,2.1,9],look:[ks,1,0]}},ease:'inOut',dur:5},
    ],
    lines:[
      {who:'kapajev',text:'Nüüd ma mäletan. Raami viisin vanarauda, aga kuldse juhtraua ostis üks naine.'},
      {who:'kapajev',text:'Valges kleidis, Haapsalust. Maksis vanade kroonidega ja läks läbi seina minema.'},
      {who:'kapajev',text:'Rohkem ma ei tea. Ja ma ei tahagi teada.'},
    ]},
  'daam-start':{id:'daam-start',anchor:'daam',
    shots:[
      {orbit:{center:[0,0,0],r:38,y:16,from:150,to:200},look:[0,5,0],dur:6},
      {move:{from:{pos:[-10,3,-20],look:[0,6,30]},to:{pos:[10,3,-20],look:[0,9,40]}},dur:6},
    ],
    lines:[
      {who:'raivoPhone',text:'Haapsalu, jah? Valge daam lendab lossihoovis ringi. Püüa ta kinni.'},
      {who:'raivoPhone',text:'Ta sülitab. Ära võta seda isiklikult, ta sülitab kõigi peale.'},
    ]},
  // She is gone right after the catch: her voice over the yard, round the player.
  'daam-end':{id:'daam-end',anchor:'player',
    shots:[
      {orbit:{center:[0,1.2,0],r:4,y:1.5,from:0,to:90},look:[0,1.3,0],dur:6},
      {move:{from:{pos:[0,1,-3],look:[0,4,8]},to:{pos:[0,1,-3],look:[0,9,8]}},dur:5},
      {orbit:{center:[0,1.2,0],r:9,y:6,from:200,to:240},dur:6},
    ],
    lines:[
      {who:'daam',text:'Juhtraud? See kole kuldne asi? Ma kinkisin selle ära.'},
      {who:'daam',text:'Ühte Tallinna kontorisse, kus inimesed vahivad terve päeva ekraani. Nad on peaaegu sama kahvatud kui mina.'},
      {who:'daam',text:'Ütle Raivole, et ta on mulle siiani ühe tantsu võlgu.'},
    ]},
  'office-start':{id:'office-start',anchor:'office',
    shots:[
      {orbit:{center:[0,0,6],r:18,y:8,from:160,to:200},look:[0,5,13],dur:6},
      {move:{from:{pos:[2.5,1.1,-3],look:[0,4,13]},to:{pos:[2.5,1.1,-3],look:[0,11,13]}},dur:6},
    ],
    lines:[
      {who:'raivoPhone',text:'Industry62 kontor Toompuiesteel. Juhtraud peab seal kuskil olema.'},
      {who:'raivoPhone',text:'Mine kolmandale korrusele ja lahenda üks pilet. Programmeerijad usaldavad ainult neid, kes pileteid lahendavad.'},
    ]},
  // At the desk upstairs, where the ticket was solved: close shots only, the room is small.
  'office-end':{id:'office-end',anchor:'player',actors:raivoHere(.9,1.5),
    shots:[
      {cut:{pos:[-.5,1.7,-1.1],look:[.9,1.4,1.5]},dur:4},
      {orbit:{center:[.9,1.5,1.5],r:1.6,y:.1,from:200,to:240},dur:5},
      {cut:{pos:[.2,1.3,.4],look:[.9,1.5,1.5]},dur:4},
      {move:{from:{pos:[0,1.7,-1],look:[.9,1.4,1.5]},to:{pos:[-.4,2.6,-2.2],look:[.5,1.2,1]}},ease:'inOut',dur:5},
    ],
    lines:[
      {who:'koodiabi',text:'Pilet lahendatud. Boonusena üks kuldne juhtraud. Seda kasutati kontoris nagina.'},
      {who:'raivo',text:'See ongi tema! Kuldne Tõuks! Noh, vähemalt tema juhtraud.'},
      {who:'raivo',text:'Oot. All on kleeps: tehtud Hiinas, aasta üheksakümmend seitse. Ja värv tuleb käe peale.'},
      {who:'raivo',text:'Selge. Ma värvisin selle ise kuldseks. Ma olin selle täiesti ära unustanud.'},
      {who:'raivo',text:'Aga lugu oli hea, eks? Sina oled nüüd legend. Mina lähen magama.'},
    ]},
}
export const sceneIds=Object.keys(cutscenes)
export const problems=()=>sceneIds.flatMap(id=>validate(cutscenes[id],characters))
// Every line with its speaker's voice, for tools/voice-lines.mjs.
export const voiced=sceneIds.flatMap(id=>cutscenes[id].lines.map(l=>({who:l.who,voice:characters[l.who].voice,text:l.text})))

// ---- The chapters, in order. near: how close (m) to the start scene's anchor its scene begins.
export const title='Kuldne Tõuks'
export const chapters=[
  {id:'jasper',title:'Jasperi jutt',goal:'Müü Jasperile Laki tänava töökojas (Tallinn) üks auto tema nimekirjast.',start:'jasper-start',end:'jasper-end',near:14},
  {id:'kapajev',title:'Kapajevi mälu',goal:'Võta Kapajeviga Tartus Hiinalinna garaažis üks auto lõpuni lahti.',start:'kapajev-start',end:'kapajev-end',near:16},
  {id:'daam',title:'Valge daami saladus',goal:'Püüa Haapsalu lossihoovis kinni Valge daam (ta lendab öösiti).',start:'daam-start',end:'daam-end',near:70},
  {id:'office',title:'Kuldne Tõuks',goal:'Lahenda Industry62 kontoris (Toompuiestee) kolmandal korrusel üks pilet.',start:'office-start',end:'office-end',near:25},
]
export const chapter=id=>chapters.find(c=>c.id===id)||null
// The chapters the browser claims itself (its job is not judged on the server), and where the player must stand.
export const claims={kapajev:{x:kapajevMiddle.x,z:kapajevMiddle.z,r:40}}
export function claimOk(id,p){
  const c=claims[id]
  return !!c&&!!p&&p.room==='city'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-c.x,p.z-c.z)<=c.r
}

// ---- The state of one identity: step = chapters done, seen = scenes played (or skipped).
export const fresh=()=>({step:0,seen:[]})
export function tidy(s){
  const step=Number.isSafeInteger(s?.step)?Math.max(0,Math.min(chapters.length,s.step)):0
  const seen=Array.isArray(s?.seen)?sceneIds.filter(id=>s.seen.includes(id)):[]
  return {step,seen}
}
export const started=s=>tidy(s).seen.includes('intro')
export const finished=s=>tidy(s).step>=chapters.length
export const current=s=>{const t=tidy(s);return started(t)&&t.step<chapters.length?chapters[t.step]:null}
// The job of a chapter done: the next chapter, if it was the current one. {state, advanced}
export function advance(s,id){
  const t=tidy(s),c=current(t)
  if(!c||c.id!==id)return {state:t,advanced:false}
  return {state:{...t,step:t.step+1},advanced:true}
}
// A scene played or skipped: never again.
export function see(s,id){
  const t=tidy(s)
  if(!sceneIds.includes(id)||t.seen.includes(id))return t
  return tidy({...t,seen:[...t.seen,id]})
}
// The scene to play now, or ''. near(chapter, 'start'|'end'): whether the player is close enough to it.
// The intro first; then the end of the chapter just done; then the start of the current one.
export function due(s,near=()=>false){
  const t=tidy(s)
  if(!t.seen.includes('intro'))return 'intro'
  const last=t.step>0?chapters[t.step-1]:null
  if(last&&!t.seen.includes(last.end)&&(cutscenes[last.end].anchor==='player'||near(last,'end')))return last.end
  const c=current(t)
  if(c&&!t.seen.includes(c.start)&&near(c,'start'))return c.start
  return ''
}
// Where a scene stands. player: {x, y, z, a}. y: the ground there (the caller's floor()).
export function anchorOf(id,player,ground=()=>0){
  const s=cutscenes[id]
  if(!s)return null
  if(s.anchor==='player')return {x:player.x,y:player.y,z:player.z,a:player.a}
  const q=anchors[s.anchor]
  return {...q,y:ground(q.x,q.z)}
}
// The phone's list: each chapter done, now or later.
export function summary(s){
  const t=tidy(s),on=started(t)
  return chapters.map((c,i)=>({id:c.id,title:c.title,goal:c.goal,state:i<t.step?'done':on&&i===t.step?'now':'later'}))
}
