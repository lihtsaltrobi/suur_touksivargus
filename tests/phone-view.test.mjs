// B1799: the phone in 3D in the hand (public/phone-view-rules.js, phone-hand.js, phone-view.js, phone-hold.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {layout,aside,cornerMatrix,through,css,finer,step,below,rise,sink,fresh,sway,fits,allowed,walkKeys,wide} from '../public/phone-view-rules.js'
import * as hand from '../public/phone-hand.js'
import {presence} from '../server/msg/position.mjs'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
const hud={left:234,right:1102},foot={room:'city',ride:'',weapon:0,aim:false},now=1e6

test('the matrix takes the four corners of the page to the four corners of the glass',()=>{
  const quads=[[[723,11],[1090,28],[1070,650],[700,655]],[[0,0],[372,0],[372,630],[0,630]],[[10,20],[300,5],[340,600],[-20,500]]]
  for(const q of quads){
    const m=cornerMatrix(372,630,q)
    for(const [i,[x,y]] of [[0,0],[372,0],[372,630],[0,630]].entries()){const [a,b]=through(m,x,y);near(a,q[i][0]);near(b,q[i][1])}
  }
  assert.deepEqual(cornerMatrix(372,630,quads[1]).map(v=>+v.toFixed(9)+0),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],'an untilted page stays as it is')
  assert.equal(cornerMatrix(372,630,[[0,0],[1,1],[2,2],[3,3]]),null,'corners in one line have none')
})
test('in between the middle of the page is where the diagonals of the glass cross',()=>{
  const m=cornerMatrix(100,100,[[0,0],[100,10],[90,120],[5,90]]),[x,y]=through(m,50,50)
  const on=(a,b)=>near((b[0]-a[0])*(y-a[1]),(b[1]-a[1])*(x-a[0]),1e-6)
  on([0,0],[90,120]);on([100,10],[5,90])
})
test('the glass of the turned model is projected as the page is laid',()=>{
  hand.rig.position.set(260,20,0);hand.rig.rotation.set(-.05,.13,.03);hand.rig.scale.setScalar(1)
  const q=hand.corners(1280,720,600),x=q.map(c=>c[0]),y=q.map(c=>c[1])
  assert.ok(x[0]<x[1]&&x[3]<x[2]&&y[0]<y[3]&&y[1]<y[2]);assert.ok(Math.abs((x[1]-x[0])-wide)<30&&Math.abs((y[3]-y[0])-600)<40,'close to its true size, so the text stays sharp')
  near(q.reduce((s,c)=>s+c[0],0)/4,900,8)
})
test('a finer page is laid down smaller by as much, none on a dense screen',()=>{
  const m=cornerMatrix(10,10,[[0,0],[10,0],[10,10],[0,10]])
  assert.match(css(m,1.5),/^scale\(0\.666667\) matrix3d\(/);assert.match(css(m),/^matrix3d\(/);assert.equal(finer(1),1.5);assert.equal(finer(2),1)
})
test('3D on a large enough window; the plain view on a small one, with touch buttons and where it cannot be drawn',()=>{
  const at=(width,height,o={})=>layout({width,height,hud:{left:234,right:width-178},...o})
  for(const [w,h] of [[1280,720],[1366,768],[1920,1080],[2560,1440]])assert.ok(at(w,h),w+'x'+h)
  for(const [w,h] of [[1000,700],[700,800],[390,844],[844,390],[1280,560]])assert.equal(at(w,h),null,w+'x'+h)
  assert.equal(at(1920,1080,{touch:true}),null);assert.equal(at(1920,1080,{able:false}),null)
})
test('it covers neither the money and health, the map, nor the menu under it; driving it is smaller and lower',()=>{
  for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1440]]){
    const h={left:234,right:width-178},a=layout({width,height,hud:h}),b=layout({width,height,hud:h,driving:true}),t=q=>q.y-q.h*q.k/2
    for(const q of [a,b]){assert.ok(q.x+wide*q.k/2<=h.right);assert.ok(q.left-h.left>=250);assert.ok(t(q)>=8);assert.ok(q.y+q.h*q.k/2<=height-80)}
    assert.ok(b.k<a.k&&t(b)>t(a))
    const {mid,room}=aside(a,h);assert.ok(mid-room/2>=h.left&&mid+room/2<=a.left)
  }
})
test('up in under a quarter of a second and down again; at once with reduced motion',()=>{
  assert.ok(rise<=.25&&sink<=.25);let t=0,s=0;while(t<1){t=step(t,true,1/60);s+=1/60}
  near(s,rise,.02);while(t>0)t=step(t,false,1/60);assert.equal(t,0);assert.equal(below(1),0);assert.equal(below(0),1)
  assert.equal(step(0,true,.001,true),1);assert.equal(step(1,false,.001,true),0)
})
test('it sways with the steps and the turning view, a little; it is still while one types or presses and at rest',()=>{
  const s=fresh();let most=0;for(let i=0;i<120;i++){sway(s,{pace:4,turn:[3,1]},1/60);most=Math.max(most,Math.abs(s.x),Math.abs(s.y))}
  assert.ok(most>4&&most<20,String(most))
  for(let i=0;i<40;i++)sway(s,{pace:4,turn:[3,1],busy:true},1/60)
  assert.ok(Math.abs(s.x)<.1&&Math.abs(s.y)<.1)
  for(let i=0;i<200;i++)sway(s,{},1/60);assert.deepEqual([s.x,s.y,s.z],[0,0,0])
  sway(s,{pace:5,turn:[9,9],still:true},1/60);assert.deepEqual([s.x,s.y,s.z],[0,0,0])
})
test('walking goes on with W A S D and the arrows to the sides only',()=>assert.deepEqual([...walkKeys].sort(),['ArrowLeft','ArrowRight','KeyA','KeyD','KeyS','KeyW']))
test('others see it only on foot in the city with the right hand free',()=>{
  assert.ok(fits(foot,now))
  for(const o of [{room:'home'},{ride:'Car'},{ride:'Bolt'},{seat:{}},{bus:{}},{heli:{}},{boat:{}},{glide:0},{swimming:true},{climb:true},{hang:true},{hide:{}},{dead:5},{aim:true},{weapon:2},{act:{}},{carry:true},{food:{}},{drone:{}},
    {umbrella:3},{bench:1},{fall:now-300},{mantle:now-300}])assert.ok(!fits({...foot,...o},now),JSON.stringify(o))
  for(const bad of [1,'true',{},null,undefined,false])assert.equal(allowed(bad,foot,now),undefined)
})
test('the server passes it on, and drops it for an umbrella, a gun or a ride',()=>{
  const w={venues:new Map(),plugins:[],awayAfter:1e9,leaps:{step:()=>'ok'},contest:{holds:()=>false},room:()=>({values:{}}),leave(){},sendTags(){},send(){},all(){},broken:{}}
  const p={id:1,uid:'a',name:'Mari',room:'city',x:0,y:0,z:0,a:0,ride:'',active:0},c={trail:{x:0,z:0}}
  const send=o=>{presence.pos({pos:{room:'city',x:0,y:0,z:0,a:0,look:0,name:'Mari',...o}},{s:{},p,now,c,w});return p.phone}
  assert.equal(send({phone:true}),true);assert.equal(send({}),undefined);assert.equal(send({phone:'yes'}),undefined)
  assert.equal(send({phone:true,umbrella:2}),undefined);assert.equal(send({phone:true,weapon:2}),undefined);assert.equal(send({phone:true,ride:'Car'}),undefined);assert.equal(send({phone:true}),true)
})
test('the hand is one small file; hand and phone are one mesh, nothing of it before the glass where the page lies',async()=>{
  assert.ok(statSync(new URL('../public/models/phone-hand.glb',import.meta.url)).size<40e3)
  const list=await hand.pieces();assert.deepEqual(list.map(q=>q.area).sort(),['cuff','nail','skin','sleeve'])
  for(const bare of [false,true]){
    const g=hand.shape(600,bare,list),p=g.attributes.position,{area}=g.userData
    assert.ok(g.index.count/3<3200,'triangles '+g.index.count/3);assert.equal(area.length,p.count);assert.equal(area.includes('sleeve'),!bare)
    for(let i=0;i<p.count;i++)if(area[i]==='skin'&&Math.abs(p.getX(i))<wide/2-12&&Math.abs(p.getY(i))<290)assert.ok(p.getZ(i)<0,'skin before the glass')
    for(const now of [{day:1,room:false},{day:0,room:false},{day:0,room:true}])hand.light(g,hand.lookOf(0,{}),now)
    assert.ok(g.attributes.color.array.some(v=>v>0))
  }
})
test('a model that did not come is asked for again, not given up for the whole visit',async()=>{
  const warn=console.warn;console.warn=()=>{};let asked=0
  try{
    assert.equal(await hand.load(async()=>{asked++;throw Error('signal timed out')}),null);assert.equal(hand.ready(),false)
    const list=await hand.load(async()=>{asked++;return hand.pieces()});assert.equal(asked,2);assert.ok(list.length);assert.equal(hand.ready(),true)
    await hand.load(async()=>{asked++});assert.equal(asked,2,'once here it is kept')
  }finally{console.warn=warn}
})
test('skin and sleeve are the player’s own',()=>{
  const {skin,sleeve}=hand.lookOf(0,{skin:1,fit:[0,3,0,1,0,6]});assert.equal(skin,0x9c5e40);assert.equal(sleeve,0x31375a)
  assert.equal(hand.lookOf(0,{fit:[1,3,0,1,0,6]}).sleeve,null,'a T-shirt leaves the arm bare');assert.equal(hand.lookOf(0,{coat:0x123456,fit:[0,0,0,1,0,6]}).sleeve,0x123456)
})
test('phone.js opens and closes as before and only tells the 3D view',()=>{
  const s=readFileSync(new URL('../public/phone.js',import.meta.url),'utf8');assert.match(s,/api\.onShown\?\.\(\)/);assert.match(s,/api\.onHidden\?\.\(\)/)
})
