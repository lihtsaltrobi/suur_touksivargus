// B2273: the railings of bridges and viaducts stop who walks or drives into them (public/bridge-strip.js rails(),
// props-rules.js railingsNear(), props.js), and nobody else has to go round them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {prepare} from '../public/grades.js'
import {datum,overWater} from '../public/streets.js'
import {ribbonOf,stations,railed} from '../public/deck-ribbon.js'
import {roadDecks} from '../public/road-deck.js'
import {waterBridges} from '../public/water-bridges.js'
import {railBridges} from '../public/rail-bridge.js'
import {finish} from '../public/build-steps.js'
import {solid,inside} from '../public/shapes.js'
import {railing,railingsNear,stops,grid,near} from '../public/props-rules.js'
import {drive,slide,vehicles} from '../public/physics.js'
import {lift} from '../public/jump-rules.js'
import {ahead,decide} from '../public/vault-rules.js'

const flat=(ways,grades=[],h=8)=>({x:600,z:0,grid:Array(289).fill(h),ways,g:new T.Group(),solids:[],props:[],rails:[],grades:prepare(grades,datum)})
// A viaduct along x at z 0, 7 m over the ground, and one that comes down to it.
const straight=(h0,h1)=>{const line=Array.from({length:21},(_,i)=>[540+i*6,0,h0+(h1-h0)*i/20]);return flat([{line:line.map(p=>p.slice(0,2)),width:8,bridge:true}],[{kind:'deck',width:10,blend:[0,0],line}])}
const built=(...a)=>{const t=straight(...a);finish(roadDecks(t));return t}
const up=15-datum,ground=8-datum,edge=t=>Math.abs(t.railings[0].z),at=(t,x,z,y)=>railingsNear(t,x,z,y,28)
// How far a walker gets from z 0 across the deck towards the edge, in steps of a frame's length.
const walk=(list,x,y,to)=>{let z=0;const s=Math.sign(to);while(z*s<to*s){const n=z+.05*s;if(stops(list,inside,x,z,x,n,y))return z;z=n}return z}

test('on foot nobody passes the railing of a viaduct on either side, anywhere along it, nor squeezes by where pieces meet',()=>{
  const t=built(15,15)
  for(let x=545;x<655;x+=.7)for(const s of [1,-1]){const z=walk(at(t,x,0,up),x,up,9*s);assert.ok(Math.abs(z)>4&&Math.abs(z)<edge(t)-.3,'stopped at '+z.toFixed(2)+' of x '+x.toFixed(1))}
  const p=slide({x:600,y:up,z:0},Math.PI,9,at(t,600,0,up));assert.ok(p.z<edge(t)-.3,'nor thrown over it')
})
test('no car, lorry, motorbike or scooter goes through at 200 km/h and 13 pictures a second, whichever way it comes',()=>{
  const t=built(15,15)
  for(const ride of ['Car','Truck','Motorbike','Bolt'].filter(k=>vehicles[k]))for(const a of [Math.PI,2.4,3.6,1.8])for(let i=0;i<5;i++){
    const p={ride,x:590+i*1.7,y:up,z:0,a,speed:200/3.6}
    for(let n=0;n<40;n++){if(Math.abs(p.x-600)<50)drive(p,1,.075,at(t,p.x,p.z,p.y),[]);if(p.hurl)break}
    assert.ok(Math.abs(p.z)<edge(t),ride+' at '+a+' got to '+p.z.toFixed(2))
  }
})
test('under the bridge one passes, and beside its ramp the wall and the railing stop one',()=>{
  const t=built(15,15);assert.ok(at(t,600,0,8-datum).every(b=>b.base<ground),'only piers')
  // From 7 m down to the ground: under its high end one walks; where it is filled to the ground its side is a wall.
  const r=built(15,8.2),plan=ribbonOf(r,r.grades[0]).plan.pieces
  const wall=plan.find(p=>p.wall&&p.gap>1.6&&p.gap<4),low=plan.find(p=>p.gap>.5&&p.gap<1),high=plan.filter(p=>!p.wall&&!p.pier&&p.gap>4)[1]
  assert.ok(wall&&low&&high)
  const come=x=>{const list=at(r,x,9,ground);let z=9;while(z>0&&!stops(list,inside,x,z,x,z-.05,ground))z-=.05;return z}
  assert.ok(come(wall.x)>4);assert.ok(come(low.x)>4);assert.ok(come(high.x)<=0)
  // B2275: and from under the deck one does not walk into the filled part.
  const along=(()=>{const list=at(r,high.x,0,ground);let x=high.x;while(x<high.x+20&&!stops(list,inside,x,1,x+.05,1,ground))x+=.05;return x})();assert.ok(along<plan.find(p=>p.wall).x,'came to '+along.toFixed(1))
  // Where the ramp has come down there is no railing: onto it from the side.
  const foot=plan.filter(p=>p.gap<=.4).at(-1);if(foot)assert.ok(come(foot.x)<=0)
  assert.ok(come(659.5)<=0,'at the foot itself')
})
test('a car or a walker that already stands in a railing gets out of it',()=>{
  const t=built(15,15),x=602,list=at(t,x,0,up),b=list.find(b=>inside(b,x,b.z,0)),z=b.z,to=Math.sign(z)
  assert.ok(!stops(list,inside,x,z,x,z-.05*to,up)&&!stops(list,inside,x,z,x,z+.05*to,up))
  // The car across it, its nose to the road; lengthwise in it; and backwards off it.
  for(const [turn,gas] of [[0,1],[Math.PI/2-.3,1],[Math.PI,-1]]){
    const p={ride:'Car',x,y:up,z,a:(to>0?0:Math.PI)+turn,speed:0}
    for(let n=0;n<150&&Math.abs(p.z)>2;n++)drive(p,gas,1/60,at(t,p.x,p.z,p.y),[])
    assert.ok(Math.abs(p.z)<Math.abs(z)-1.5,'turned '+turn.toFixed(1)+' it got to '+p.z.toFixed(1))
  }
})
test('a jump takes one over it, and at a run the hand on top, where the far side is as high (vault-rules.js)',()=>{
  const t=built(15,15),list=at(t,602,0,up);let z=edge(t)-1,y=up,v=lift
  for(let n=0;n<120&&v>-12;n++){v-=19/120;y+=v/120;const to=z+4/120;if(!stops(list,inside,602,z,602,to,y))z=to;if(z>edge(t)+.6)break}
  assert.ok(z>edge(t)+.6&&y>up)
  const way={line:[[570,0],[630,0]],width:2,bridge:true},foot=flat([way]);waterBridges(foot)
  const x=602,edgeOf=Math.abs(foot.railings[0].z),hit=ahead(at(foot,x,0,ground),x,edgeOf-.9,ground,Math.PI)
  assert.ok(hit.height>.9&&hit.height<1.3);assert.equal(decide(hit,{speed:4,turn:0,slip:0},{sprint:true,landing:0}).kind,'run')
})
test('trees, posts, walkers and cars are not kept off: the tile has its solids and props as before',()=>{
  const t=built(15,15);assert.deepEqual([t.solids,t.props],[[],[]]);assert.ok(t.railings.length>40)
})
test('every piece of railing that is drawn stops, and nothing where none is: also where the city model draws it',()=>{
  const line=[[570,0],[590,4],[612,3],[630,-4]],way={line,width:4,bridge:true}
  const make=fitted=>{const t=flat([way]);t.ponds=[[[585,-60,615,-60,615,60,585,60]]];waterBridges(t,fitted);return t}
  const t=make(),st=stations(t,ribbonOf(t,way),overWater(t,way).lift?1.5:4);let n=0
  for(let i=1;i<st.length;i++)for(const k of [0,1])if(st[i-1]&&st[i]&&railed(st[i-1],st[i],k)){
    n++;const [a,b]=[st[i-1].sides[k],st[i].sides[k]];assert.ok(t.railings.some(q=>inside(q,(a.x+b.x)/2,(a.z+b.z)/2,.2)),i+' '+k)
  }
  assert.equal(t.railings.length,n)
  const own=o=>o.map(({x,z,h,base})=>[x,z,h,base]),model=make(new Set([way]))
  assert.deepEqual(own(model.railings),own(t.railings));assert.ok(model.g.children[0].geometry.index.count<t.g.children[0].geometry.index.count,'drawn by the model')
})
test('no railing stands across a path: not where a footbridge ends on one, nor where one goes over it on the ground; one passes under it',()=>{
  const bridge={line:[[580,0],[600,0]],width:2,bridge:true},ends={line:[[600,-20],[600,20]],width:2},over={line:[[588,-20],[588,20]],width:2}
  const cross=(t,x)=>{let z=-6;while(z<6&&!railingsNear(t,x,z,8-datum,28).some(b=>inside(b,x,z,.32)))z+=.05;return z>=6}
  const t=flat([bridge,ends,over]);waterBridges(t)
  assert.ok(cross(t,600)&&cross(t,588));assert.ok(!cross(t,594),'between them it has its railing')
  assert.ok(!cross((()=>{const t=flat([bridge]);waterBridges(t);return t})(),588),'without the path too')
  // A viaduct has its railing over the path that runs under it, and beside a pavement of its own.
  const v=straight(15,15);v.ways.push({line:[[600,-40],[600,40]],width:2});finish(roadDecks(v));assert.equal(v.railings.length,built(15,15).railings.length)
})
test('a parapet that a path goes through has its two ends closed',()=>{
  const way={line:[[560,0],[620,0]],width:6,bridge:true},t=flat([way,{line:[[590,-20],[590,20]],width:2}]);waterBridges(t)
  const {position:p,normal:n}=t.g.children[0].geometry.attributes,ends=new Set()
  for(let i=0;i<p.count;i++)if(Math.abs(n.getX(i))>.9&&p.getX(i)>570&&p.getX(i)<610&&Math.abs(p.getY(i)-(8-datum+.9))<.2)ends.add(p.getX(i).toFixed(1)+' '+Math.sign(n.getX(i)))
  const open=[...ends].map(e=>e.split(' ').map(Number)).sort((a,b)=>a[0]-b[0]);assert.ok(open.some(([x,s])=>x<590&&s>0)&&open.some(([x,s])=>x>590&&s<0),JSON.stringify(open))
})
test('a rail bridge has its edge walls, in pieces short enough to be found by their middles',()=>{
  const line=[[540,0,15],[660,0,15]],t=flat([],[{kind:'rail',id:'b',width:10,line,bridge:[[570,0],[630,0]]}]);railBridges(t,solid)
  const y=t.solids[0].h;assert.ok(t.railings.length>=14&&t.railings.every(b=>b.d<=8.01))
  for(let x=572;x<628;x+=1.3)for(const s of [1,-1])assert.ok(Math.abs(walk(at(t,x,0,y),x,y,8*s))<5.1)
  assert.equal(at(t,600,0,y-6).length,0)
})
test('the near ones only, and what was found before stays',()=>{
  const t={railings:[railing(0,0,4,0,.1,3,1),railing(200,0,204,0,.1,3,1),railing(8,0,12,0,.1,9,7)]},had=[{}]
  assert.deepEqual(railingsNear(t,0,0,1,28,had),[had[0],t.railings[0]]);assert.equal(near(grid(t.railings),0,0,28).length,2)
  assert.deepEqual(railingsNear({},0,0,1,28),[])
})
test('B2275: under a viaduct its piers stop a walker and a car, between them one passes, and up on the deck they are not there',()=>{
  const t=built(15,15),piers=t.railings.filter(b=>b.base<ground+.1);assert.ok(piers.length>1,'piers: '+piers.length)
  const b=piers[0],list=railingsNear(t,b.x,b.z,ground,28)
  const go=(x,z,dx,dz)=>{let d=0;while(d<12&&!stops(list,inside,x+dx*d,z+dz*d,x+dx*(d+.05),z+dz*(d+.05),ground))d+=.05;return d}
  assert.ok(go(b.x-6,b.z,1,0)<6);assert.ok(go(b.x,b.z-6,0,1)<6);assert.ok(go(b.x+8,b.z-6,0,1)>=12)
  const car={ride:'Car',x:b.x-14,y:ground,z:b.z,a:-Math.PI/2,speed:30};for(let n=0;n<60;n++)drive(car,1,.05,railingsNear(t,car.x,car.z,ground,28),[])
  assert.ok(car.x<b.x,'the car got to '+car.x.toFixed(1)+' of '+b.x)
  assert.ok(!stops(railingsNear(t,b.x,b.z,up,28),inside,b.x-3,b.z,b.x,b.z,up))
})
