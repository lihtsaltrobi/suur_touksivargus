// B1920: every human figure of the street reacts like a passer-by, through folk.js: a module that builds a person hands
// it to folk() (or keeps its own entry in local-npcs.js), or stands in the list below with the reason.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {T,group,pedestrian} from '../public/art.js'
import {G,share,net,runFrame} from '../public/game.js'
import {folk,isDown,knockDown} from '../public/folk.js'
import '../public/folk-play.js'
import {locals,standing,grown} from '../public/local-npcs.js'
import {lineOf,lines,cross,stageOf,rising} from '../public/folk-rules.js'

const room='inside a room (w.game): shots and blows look for no local people there'
// file: [figures built that are not handed over, why]
const exceptions={
  'accident.js':[1,'one driver, an officer or a civilian: two builders, one folk()'],
  'bus-take.js':[1,'whoever comes out of a bus: walkOff() of carjack.js hands them to folk() on the pavement (B2443)'],
  'acts.js':[1,'the act itself draws them: it is the player'],
  'busstation-hall.js':[4,room],
  'care-art.js':[1,'builds the resident that care.js hands over'],
  'club-girls.js':[2,room],
  'concerts-play.js':[1,'the club stage, '+room],
  'conductor.js':[1,'inside the train the player rides in, where no weapon works'],
  'cutscene.js':[2,'only in a cut scene, while nobody plays; the party there are copies'],
  'diners.js':[1,room],
  'fish-room.js':[1,room],
  'fishing-art.js':[1,'builds the old angler that city-fishing.js hands over'],
  'hair.js':[1,'the picture in the hairdresser\'s mirror'],
  'codriver-art.js':[1,'the co-driver, handed to folk() by codriver.js where he stands in the street'],
  'hitch.js':[1,'the hitchhiker in the seat of the moving car'],
  'horse-rider.js':[1,'the players on horseback, as in sync.js'],
  'mission-cast.js':[3,'the opponents, whom mission-art.js enters in local-npcs.js itself, and the companions, whom nobody can hurt (B2012)'],
  'mission-isle-art.js':[1,'the three in the back of a mission\'s truck, who ride with it (B2394)'],
  'mission-mask-art.js':[1,'the baron of a story, a light in a lantern, whom nobody can touch (B2394)'],
  'mission-tram.js':[1,'the passengers of a mission\'s tram, inside it, where no weapon works (B2014)'],
  'horse-thief.js':[1,'the neighbour sits on his moving tractor'],
  'join.js':[1,'the figure on the start screen'],
  'run.js':[1,'the ghost of the city run\'s record: seen by one runner only, nobody can touch it'],
  'kaarealune.js':[1,'Geiro is a boy: nobody hits a minor'],
  'mall.js':[1,room],
  'market.js':[1,'the stall crowd is one mesh; market-live.js hands each of them over near the player'],
  'mob.js':[1,'the boss and his men go through one enlist()'],
  'nature-kiosk.js':[1,'the seller of the animal book stands closed in behind the counter and glass of his kiosk (B2103)'],
  'nature-room.js':[1,room],
  'vargamae-people.js':[1,'Kihnu Manni in the boat of a moving sidecar, a seat like the hitchhiker\'s (B2276)'],
  'parnu.js':[1,'the ice cream seller stands closed in behind the dark window of the kiosk and is never seen'],
  'police-play.js':[1,'officers have their own hits (hitOfficer)'],
  'police-blocks.js':[1,'the officer at a road block is hit as the others are (police-play.js hitOfficer)'],
  'rap-art.js':[1,'the crowd of the rap battle, which rap.js hands over once it is sewn together'],
  'road-art.js':[1,'the passers-by themselves (weapons-play.js, melee.js, rides.js)'],
  'staff.js':[1,room],
  'sync.js':[1,'the players'],
  'vilks-art.js':[1,'the cast of a short clip on the phone\'s glass, in a scene of its own'],
  'vabaohu-school.js':[2,room],
  'venue-people.js':[1,room],
  'train-crowd.js':[2,'inside the train the player rides in, where no weapon works'],
  'zoo-people.js':[2,'the cashier stands closed in behind the glass of the till, and nobody hits a minor: the children of the visitors (B2104)'],
  'wounds.js':[1,'a body that lies already'],
}
const makers={art:['figure','pedestrian','person','personSteps','walkerSteps','figureSteps'],'person-art':['figure','pedestrian','person','personSteps','walkerSteps','figureSteps'],'care-art':['resident'],'police-ram':['officer']}
const count=(s,names)=>names.length?(s.match(new RegExp('(?<![.\\w])(?:'+names.join('|')+')\\(','g'))||[]).length:0
function read(f){
  const src=readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const names=[],given=[]
  for(const [,list,from] of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'[^']*\/([\w-]+)\.js'/g))for(const part of list.split(',')){
    const [name,as]=part.trim().split(/\s+as\s+/)
    if(makers[from]?.includes(name))names.push(as||name)
    if(from==='folk'&&name==='folk')given.push(as||name)
  }
  const code=src.replace(/^\s*\/\/.*$/gm,'')
  return {built:count(code,names),handed:count(code,given)+(code.match(/locals\.add\(/g)||[]).length}
}
test('a module that builds a person hands it to folk() or is an exception with a reason',()=>{
  const bad=[]
  for(const f of readdirSync(new URL('../public/',import.meta.url)).filter(f=>f.endsWith('.js')&&f!=='person-art.js')){
    const {built,handed}=read(f),[free=0,why='']=exceptions[f]||[]
    if(built>handed+free)bad.push(f+': '+built+' built, '+handed+' handed to folk(), '+free+' excepted')
    if(free&&!(why&&built>=free))bad.push(f+': an exception without a figure or a reason')
    if(free&&built<handed+free&&f!=='accident.js')bad.push(f+': the exception is no longer needed')
  }
  assert.deepEqual(bad,[],'one line where the figure is made: folk(actor,{name}) (folk.js)')
})
test('children are left out: the schoolchildren among the passers-by, on the sledge and at the street events',()=>{
  assert.equal(grown({shown:'kid'}),false);assert.equal(grown({shown:'dogwalker'}),true);assert.equal(grown({}),true)
  for(const [f,n] of [['weapons-play.js',4],['melee.js',2],['rides.js',1]]){
    const s=readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
    assert.equal((s.match(/grown\(/g)||[]).length,n,f)
  }
  assert.match(readFileSync(new URL('../public/street-events.js',import.meta.url),'utf8'),/minor:!!role\.small/)
  assert.match(readFileSync(new URL('../public/weather-npc.js',import.meta.url),'utf8'),/kind==='sledge'\)folk\(actor,\{[^}]*minor:true/)
})

let clock=1e6
const scene=new T.Scene(),outside=group(scene)
share({p:{x:900,y:0,z:900,a:0,room:'city'},scene,outside,net:{now:()=>clock,id:'me',on(){},state:{}},w:{game:null,others:[],events:new EventTarget()},town:{height:()=>0,tiles:new Map()}})
G.walls=[]
const frames=n=>{for(let i=0;i<n;i++){scene.updateMatrixWorld();clock+=50;hook()}}
// Only folk.js is loaded with a frame of its own, falls.js besides.
const hook=()=>runFrame(.05)
const head=m=>{m.updateWorldMatrix(true,true);return m.userData.joints.body.localToWorld(new T.Vector3(0,1.7,0))}
function make(options,parent=outside){
  const g=group(parent,3,0,4,.6),model=pedestrian(g,1,{},true)
  folk(g,{name:'Mari',model,...options});return {g,model}
}
test('whoever is hit falls, is no target meanwhile and is up again where the module has them',()=>{
  const heard=[],{g,model}=make({back:5,onDown:k=>heard.push(k),onUp:()=>heard.push('up')})
  const o=standing().find(o=>o.name==='Mari');assert.ok(o);assert.ok(Math.abs(o.actor.position.x-3)<1e-6)
  assert.equal(o.actor.position,o.actor.position,'the target keeps one position object')
  o.hit('shot',{x:3,z:0});assert.ok(isDown(g));assert.equal(standing().includes(o),false)
  frames(40);assert.ok(head(model).y<.6,'lies: '+head(model).y)
  knockDown(g);frames(80);assert.deepEqual(heard,['shot','up'])
  assert.equal(isDown(g),false);assert.ok(head(model).y>1.4);assert.deepEqual(g.position.toArray(),[3,0,4]);assert.ok(Math.abs(g.rotation.y-.6)<1e-9)
  g.removeFromParent()
})
test('a module that places and turns its figure every frame does not lift it off the ground, and finds it where it put it',()=>{
  const {g,model}=make({back:3});standing().find(o=>o.name==='Mari').hit('blow',{x:0,z:4})
  for(let i=0;i<30;i++){g.position.set(3+i*.01,0,4);g.rotation.y=1;model.userData.joints.legs[0].rotation.x=.4;frames(1)}
  assert.ok(head(model).y<.6)
  for(let i=0;i<60;i++){g.position.set(3.3,0,4);g.rotation.y=1;frames(1)}
  assert.equal(isDown(g),false);assert.ok(head(model).y>1.4);assert.ok(Math.abs(g.position.x-3.3)<1e-9)
  g.removeFromParent()
})
test('inside a turned and raised group the fall is still down to the ground, and what they hold goes along',()=>{
  const stage=group(outside,10,0,10,1.2),{g,model}=make({back:5},stage),cap=group(g,0,1.8,0)
  frames(1);const o=standing().find(o=>o.name==='Mari'),at=g.getWorldPosition(new T.Vector3());assert.ok(o.actor.position.distanceTo(at)<1e-6)
  o.hit('car',{x:at.x-3,z:at.z});frames(40)
  assert.ok(head(model).y<.6);assert.ok(cap.getWorldPosition(new T.Vector3()).y<.7);assert.ok(g.getWorldPosition(new T.Vector3()).x>at.x+1.5,'a car throws')
  frames(80);assert.equal(cap.parent,g);assert.deepEqual(cap.position.toArray(),[0,1.8,0])
  stage.removeFromParent()
})
test('one high up in a tree comes down to the ground, a minor is never hit',()=>{
  const {g,model}=make({drop:true,back:9});g.position.y=3;frames(1)
  standing().find(o=>o.name==='Mari').hit('shot',{x:0,z:0});frames(40);assert.ok(head(model).y<.6);g.removeFromParent()
  const kid=make({name:'Laps',minor:true});frames(1)
  assert.equal(standing().some(o=>o.name==='Laps'),false);assert.equal(knockDown(kid.g),false);assert.equal(isDown(kid.g),false);kid.g.removeFromParent()
})
test('a figure thrown away with its module leaves the list',async()=>{
  const {g}=make({name:'Ära'});frames(1);assert.ok(standing().some(o=>o.name==='Ära'))
  g.removeFromParent();assert.equal(standing().some(o=>o.name==='Ära'),false)
  await new Promise(done=>setTimeout(done,2100));frames(16) // B1982: looked at at least every 15th picture
  assert.equal([...locals].some(o=>o.name==='Ära'),false)
})
test('lines: their own or the common ones, cross for a while after a hit; the times of a fall',()=>{
  assert.equal(lineOf(undefined,0,0),lines[0]);assert.equal(lineOf(['a','b'],0,3),'b');assert.ok(cross.includes(lineOf(['a'],7,1,10)))
  assert.equal(stageOf(3,5,false).stage,'down');assert.equal(stageOf(5+rising/2,5,false).stage,'up');assert.equal(stageOf(5.01+rising,5,false).stage,'done')
  assert.equal(stageOf(5.01,5,true).stage,'done');assert.equal(stageOf(1e6,Infinity,true).stage,'down')
})
test('nobody but weld.js marks userData.figure: dispose() takes it for a skinned mesh',()=>{
  const dir=new URL('../public/',import.meta.url)
  const bad=readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='weld.js'&&/userData\.figure\s*=[^=]/.test(readFileSync(new URL(f,dir),'utf8')))
  assert.deepEqual(bad,[])
})
