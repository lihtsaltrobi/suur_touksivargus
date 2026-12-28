// B1982: residents, the people and the car of a favour and the Finns with their trolleys are made in steps, out of the scene
// (care-art.js residentSteps, finns.js, care.js, favours.js), and hung up whole. The prompts are asked in parts (game.js runPrompt).
import './helpers/page.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fakeCanvas} from './helpers/canvas.mjs'
const canvases=fakeCanvas(),element=document.createElement
document.createElement=kind=>kind==='canvas'?canvases.createElement():element()
const {T}=await import('../public/art.js'),game=await import('../public/game.js'),share=await import('../public/picture-share.js')
const {resident,residentSteps}=await import('../public/care-art.js'),{begin,finish}=await import('../public/build-steps.js')
const {bystanders}=await import('../public/bystanders.js'),{all}=await import('../public/folk.js')
const {keyOf,seedOf,present,CARE,middle}=await import('../public/shared-people-rules.js')
const {G}=game
// The page has only what these modules need: the hooks of others that miss something are not the business of this test.
const faults=[];console.warn=()=>{};console.error=(...a)=>{if(/(care|favours|finns|care-art|favours-play)\.js/.test(String(a[0])))faults.push(a.map(e=>e?.stack||e).join(' '))}
test.afterEach(()=>assert.deepEqual(faults.splice(0),[]))
const scene=new T.Scene(),outside=new T.Group();scene.add(outside)
let clock=Date.UTC(2026,5,10,12)
const p={x:0,y:0,z:0,a:0,room:'city',ride:'',speed:0,dead:0},net={now:()=>clock,epoch:0,online:true,id:1,uid:'u',send(){}}
const tile=(x,z)=>({x,z,built:1,dirty:false,layers:[],arrived:new Set(),solids:[],props:[],reach:[],lots:[],crossings:[],labels:[],stories:{doors:[]},g:new T.Group(),
  ways:[-90,-30,30,90].map(d=>({name:'Test tänav',width:6,line:[[x-150,z+d],[x+150,z+d]]}))})
const tiles=new Map(),town={tiles,movers:[],ground:0,height:()=>1,water:()=>false,current:(x,z)=>tiles.get(Math.round(x/300)+','+Math.round(z/300))}
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)tiles.set(i+','+j,tile(i*300,j*300))
const ui={modal:false},w={others:[],drawn:()=>null,name:()=>'',events:new EventTarget()}
game.share({p,net,town,scene,outside,ui,w,stats:{money:0}})
const shape=o=>{const l=[];o.traverse(q=>l.push([q.type,q.name,q.position.toArray().map(v=>+v.toFixed(5)),q.scale.toArray().map(v=>+v.toFixed(5)),q.geometry?.attributes.position.count,q.children.length]));return l}
// Pictures with this much room for the rare jobs.
const picture=(coming=2.4)=>{clock+=16;G.elapsed+=.016;share.begin(coming);game.runFrame(.016)}

test('a resident made in steps, apart, is the one made at once',()=>{
  for(const kind of ['coffee','cross','home','cat','man1']){
    const a=new T.Group(),b=new T.Group();resident(a,{kind,who:'Mari'})
    const steps=residentSteps(new T.Group(),kind);let q,n=0;do{begin();q=steps.next();n++}while(!q.done)
    assert.equal(q.value.name,'');resident(b,{kind,who:'Mari'},q.value)
    assert.equal(b.children.length,1);assert.deepEqual(shape(b),shape(a),kind)
  }
})

test('a puller of a trolley comes whole and is known to the crowd once he is there; one left behind is not finished',async()=>{
  const {routes,pullers}=await import('../public/finns-rules.js');await import('../public/finns.js')
  const r=routes[0];let q;while(!(q=pullers(0,clock/1000,0).find(q=>q.s>40&&q.s<r.length-60&&q.mate)))clock+=20e3
  Object.assign(p,{x:q.x+5,z:q.z+5})
  const people=()=>[...bystanders].filter(b=>{let o=b.actor;while(o.parent)o=o.parent;return o===scene})
  let first=0
  for(let k=1;k<=400;k++){
    picture()
    for(const g of outside.children){
      const figures=[];g.traverse(o=>{if(o.userData.joints)figures.push(o)})
      if(!figures.length)continue
      first||=k;assert.ok(g.children.some(c=>c.visible===false||c.isGroup));assert.ok(figures.every(f=>f.position.x!==0||f.parent!==g),'nobody at the middle of the map')
      for(const f of figures)assert.ok(people().some(b=>b.actor===f)&&[...all].some(e=>e.body===f),'jostled, shot and spoken to like the others')
    }
  }
  assert.ok(first>1,'not in the picture he was asked for in');const near=outside.children.length;assert.ok(near>=1)
  // Away from them all, and then for two pictures back: nobody is begun, dropped and left lying in the scene.
  Object.assign(p,{x:-5000,z:-5000});for(let k=0;k<30;k++)picture()
  assert.equal(outside.children.length,0)
  Object.assign(p,{x:q.x+5,z:q.z+5});game.runKey({code:'F13'});picture();Object.assign(p,{x:-5000,z:-5000});for(let k=0;k<30;k++)picture()
  assert.equal(outside.children.length,0)
})

test('residents who need help and those who ask for a favour come one after another, whole, with little room in each picture',async()=>{
  await import('../public/care.js');await import('../public/favours.js');game.runSetup()
  Object.assign(p,{x:0,z:0});clock+=600e3
  net.onPeople?.({list:[]})
  const care=game.testObject().care,favours=game.testObject().favours,seen=new Set()
  for(let k=0;k<1500;k++){
    picture()
    if(k%50===0)await new Promise(go=>setTimeout(go,1)) // favours-play.js is on its way
    for(const c of care.list){seen.add(c.k)}
    for(const c of favours.cast.values())if(c){
      seen.add(c.k);assert.equal(c.fig.parent,outside);assert.ok(c.fig.body.userData.joints)
      if(c.auto)assert.equal(c.auto.parent,outside)
    }
  }
  // Everybody the rules put there is there, each once, and none in both lists.
  const {favourOf}=await import('../public/favours.js')
  let wanted=0
  for(const k of seen)assert.ok(!(care.list.some(c=>c.k===k)&&favours.cast.get(k)),k)
  assert.ok(care.list.length>=1,'care '+care.list.length);assert.ok([...favours.cast.values()].filter(Boolean).length>=1,'favours')
  for(const [k,c] of favours.cast)if(favours.found.get(k)){wanted++;if(wanted<=6)assert.ok(c,k+' stands there')}
  p.room='maja';for(let k=0;k<20;k++)picture()
  assert.equal(care.list.length,0);assert.equal([...favours.cast.values()].filter(Boolean).length,0);assert.equal(outside.children.filter(o=>o.visible).length,0)
})

test('a round of prompts in parts answers as the whole one; a new round begins from the first',()=>{
  const asked=[];let yes=-1
  for(let i=0;i<10;i++)game.onPrompt(1000+i,()=>{asked.push(i);return i===yes})
  const before=game.testObject().hooks.chain('prompt').length-10
  p.dead=1;while(!game.runPrompt(3,!game.asking()&&!asked.length)&&asked.length<10);asked.length=0;game.runPrompt(1,true)
  assert.deepEqual(asked,[0,1,2,3,4,5,6,7,8,9]);assert.equal(game.asking(),false)
  asked.length=0;let n=1;game.runPrompt(3,true);while(game.asking()){game.runPrompt(3);n++}
  assert.equal(n,3);assert.deepEqual(asked,[0,1,2,3,4,5,6,7,8,9],'each once, in their order')
  yes=4;asked.length=0;for(let k=0;k<3&&(k===0||game.asking());k++)game.runPrompt(3,k===0)
  assert.equal(asked.at(-1),4,'the first that answers ends it');assert.equal(game.asking(),false)
  asked.length=0;game.runPrompt(before+10>3?before+10:4,true);assert.ok(game.asking());asked.length=0;game.runPrompt(1,true)
  assert.deepEqual(asked,[0,1,2,3,4],'a key pressed meanwhile: all of them at once')
})
