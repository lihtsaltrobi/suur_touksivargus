// B2138: the last step of a favour (public/favours.js, favours-play.js) with the game's own phone in the hand, and with an answer
// of the server lost on the way. The page's modules and the server's desk are the real ones; the city is four streets.
import './helpers/page.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fakeCanvas} from './helpers/canvas.mjs'
const canvases=fakeCanvas(),element=document.createElement
document.createElement=kind=>kind==='canvas'?canvases.createElement():element()
const body=document.body,byId=document.getElementById,toast={textContent:'',hidden:true}
body.classList={contains:()=>false,add(){},remove(){},toggle(){}};document.body=body
document.getElementById=id=>id==='toast'?toast:byId(id);document.querySelector=q=>q==='#toast'?toast:byId(q)
const {T}=await import('../public/art.js'),game=await import('../public/game.js'),share=await import('../public/picture-share.js')
const R=await import('../public/favours-rules.js'),{book,seedOf}=await import('../public/shared-people-rules.js'),{favourDesk}=await import('../server/favours.mjs')
const {places}=await import('../public/helper-rules.js'),{keysNear}=await import('../public/shared-people-rules.js')
const {G}=game
const faults=[];console.warn=()=>{};console.error=(...a)=>{if(/favours/.test(String(a[0])))faults.push(a.map(e=>e?.stack||e).join(' '))}
test.afterEach(()=>assert.deepEqual(faults.splice(0),[]))
const scene=new T.Scene(),outside=new T.Group();scene.add(outside)
let clock=Date.UTC(2026,5,10,12),lose=0
const from=clock,real=performance.now;performance.now=()=>clock-from // how long a toast stays
test.after(()=>{performance.now=()=>1e9+real.call(performance)})
const p={x:0,y:1,z:0,a:0,room:'city',ride:'',speed:0,dead:0,id:1,uid:'u'},notes=book(),desk=favourDesk({folk:notes,climate:()=>({season:'summer'}),free:true}),paid=[]
const net={now:()=>clock,epoch:0,online:true,id:1,uid:'u',players:[],send(m){
  if(m.people?.o==='near')net.onPeople({list:notes.near(p)})
  else if(m.people){const r=notes.do(m.people,p,clock);if(r!==undefined)net.onPeople(r||{k:m.people.k,none:true})}
  if(!m.favour||m.favour.test)return
  const r=desk.ask(m.favour,p,clock,n=>{paid.push(n);return {}})
  if(m.favour.o==='step'&&lose){lose--;return}
  net.onFavour(r)
}}
const tile=(x,z)=>({x,z,built:1,dirty:false,layers:[],arrived:new Set(),solids:[],props:[],reach:[],lots:[],crossings:[],stories:{doors:[]},g:new T.Group(),
  labels:[],ways:[-90,-30,30,90].map(d=>({name:'Test tänav',width:6,line:[[x-150,z+d],[x+150,z+d]]}))})
const tiles=new Map(),town={tiles,movers:[],ground:0,height:()=>1,water:()=>false,current:(x,z)=>tiles.get(Math.round(x/300)+','+Math.round(z/300))}
// B2258: round a place where somebody asks; the clock goes on to when the next one is there.
const HERE=places[0],[TI,TJ]=[Math.round(HERE.x/300),Math.round(HERE.z/300)]
for(let i=TI-2;i<=TI+2;i++)for(let j=TJ-2;j<=TJ+2;j++)tiles.set(i+','+j,tile(i*300,j*300))
let asked=null
const ui={modal:false,choose:(title,text,answers)=>{asked=answers}},w={others:[],drawn:()=>null,name:()=>'',events:new EventTarget(),keys:new Set(),prompt(key,label,fn){G.action={key,label,fn}}}
const phoneApp={open:false,close(){this.open=false;ui.modal=false}}
const hand=()=>{phoneApp.open=true;ui.modal=true}
game.share({cab:{},copter:{},fares:{},jobs:{action:undefined},help:{},down:()=>false,p,net,town,scene,outside,ui,w,phoneApp,pad:{on:false},stats:{money:0}})
const pictures=n=>{for(let i=0;i<n;i++){clock+=50;G.elapsed+=.05;share.begin(2.4);game.runFrame(.05);G.action=null;game.runPrompt(1,true)}}
const answer=i=>{const a=asked;asked=null;a[i][1]()}
await import('../public/actions.js');await import('../public/favours.js');game.runSetup()
const F=game.testObject().favours,{entryOf}=await import('../public/folk.js')
const stand=q=>{Object.assign(p,{x:q.x+.8,z:q.z});pictures(1)}
async function begin(kind){
  if(F.own)F.quit()
  F.last='';F.force((k,o)=>{const seed=seedOf(k),q=R.planOf(kind,seed,o);return q&&{k,seed,...q}})
  Object.assign(p,{x:HERE.x+3000,z:HERE.z});pictures(20)
  do clock+=60e3;while([0,240e3].some(t=>!keysNear('c',HERE.x,HERE.z,1,clock+t).length)||desk.job('u')||notes.has(keysNear('c',HERE.x,HERE.z,1,clock)[0]||''))
  Object.assign(p,{x:HERE.x,z:HERE.z})
  let c;for(let i=0;i<600&&!(c=[...F.cast.values()].find(c=>c?.kind===kind));i++){pictures(1);if(i%20===0)await new Promise(go=>setTimeout(go,2))}
  assert.ok(c,'somebody asks for '+kind);stand(c.at)
  // B2258: by the name and the title of what they ask; and known by that name, so the question stands beside them (question.js).
  assert.equal(G.action.label,'Räägi · '+c.q.who+' · '+R.kinds[kind].title);assert.equal(entryOf.get(c.fig).name,c.q.who);G.action.fn();answer(0);pictures(3);assert.ok(F.own===c,'begun '+toast.textContent);return c
}
// E as the open phone passes it on (phone.js inside), □ as gamepad.js does; without the phone the hint's own.
const press=()=>{if(!phoneApp.open){G.action.fn();return true}const code=phoneApp.handy(true);if(code){assert.equal(code,'KeyE');G.action.fn()}return !!code}

test('B2138: the lost phone is given back with the phone open in the hand, and the money comes',async()=>{
  const c=await begin('phone');stand(c.spots[0]);pictures(100);assert.equal(G.action.label,'Võta telefon');G.action.fn();pictures(5)
  assert.equal(F.own.m,1);answer(0);stand(c.at);pictures(100);hand();pictures(2)
  assert.equal(G.action.label,'Anna telefon '+c.q.g+'le','the hint is on the screen')
  assert.equal(press(),true,'so its key does it');assert.equal(phoneApp.open,false,'and the phone goes away');pictures(5)
  assert.ok(!F.own);assert.equal(paid.length,1)
  hand();assert.equal(press(),false,'with nothing offered the key is the phone\'s');assert.ok(phoneApp.open);phoneApp.close()
})

test('B2138: so are the coffee, the hat and the ladder',async()=>{
  for(const kind of ['coffee','hat','ladder']){
    const c=await begin(kind),n=paid.length
    if(kind==='coffee')stand(c.spots[0])
    if(kind==='ladder')stand({x:c.at.x-c.n.x*.62-.8,z:c.at.z-c.n.z*.62})
    if(kind==='hat'){for(let i=0;i<400&&!/kübar/.test(G.action?.label);i++)stand({x:F.hatAt().x-.8,z:F.hatAt().z});G.action.fn();pictures(200);assert.equal(F.own.m,1);stand(c.at)}
    pictures(130);hand();pictures(1);assert.ok(G.action,kind);assert.equal(press(),true,kind);assert.equal(phoneApp.open,false);pictures(20)
    if(kind!=='ladder'){assert.ok(!F.own,kind);assert.equal(paid.length,n+1,kind)}
  }
})

test('B2138: an answer lost on the way is said, and the step can be done again; the pay comes once',async()=>{
  const c=await begin('phone'),n=paid.length;stand(c.spots[0]);pictures(100)
  lose=1;G.action.fn();pictures(20);assert.equal(F.own.m,0);pictures(100)
  assert.match(toast.textContent,/Vastust ei tulnud/)
  G.action.fn();pictures(20);assert.equal(F.own.m,1,'the server had it already');answer(0)
  stand(c.at);pictures(100);lose=1;G.action.fn();pictures(120);assert.equal(paid.length,n+1);assert.ok(F.own)
  G.action.fn();pictures(5);assert.ok(!F.own);assert.equal(paid.length,n+1,'not paid twice')
})

test('B2138: a step that is asked for by itself is asked for again too',async()=>{
  const c=await begin('gulls'),n=paid.length;lose=1;pictures(20*41);assert.ok(F.own===c)
  pictures(20*12);assert.ok(!F.own);assert.equal(paid.length,n+1)
})

test('B2138: the open phone and the controller hand the key on',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.ok(read('phone.js').includes("e.code==='KeyE'&&!e.repeat&&api.handy?.(true)"))
  const pad=read('gamepad.js'),i=pad.indexOf('phoneApp.handy?.(false)');assert.ok(i>0&&i<pad.indexOf('}else menu(g,dt,walks)'))
})
