// B2383: a boat goes under a bridge as far as it has room there: its height from its model, the underside and the piers from what the bridge drew.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/prims-art.js'
import {prepare} from '../public/grades.js'
import {datum} from '../public/streets.js'
import {roadDecks} from '../public/road-deck.js'
import {waterBridges} from '../public/water-bridges.js'
import {finish} from '../public/build-steps.js'
import {strips} from '../public/bridge-strip.js'
import {kaarsild} from '../public/kaarsild-art.js'
import * as K from '../public/kaarsild-rules.js'
import {load,put} from '../public/vessel-model.js'
import {boats,afloat,stepBoat,craft} from '../public/boat-rules.js'
import {shapes,parts,over,height,underside,lowest,stopped,lens,told,span} from '../public/boat-clear-rules.js'
import {openUnder,waterUnder,swims} from '../public/sea.js'

await load('ships')
const flat=(ways,grades,h=8)=>({x:600,z:0,built:1,grid:Array(289).fill(h),ways,g:new T.Group(),solids:[],rails:[],railings:[],spans:[],grades:prepare(grades,datum)})
const near=t=>({spans:t.spans,n:t.spans.length,piers:t.railings,m:t.railings.length})
// Every drawn height over x,z.
function drawn(t){
  const tris=[];for(const m of t.g.children){const p=m.geometry.attributes.position,i=m.geometry.index;for(let n=0;n<i.count;n+=3)tris.push([0,1,2].map(e=>{const k=i.getX(n+e);return [p.getX(k),p.getY(k),p.getZ(k)]}))}
  return (x,z)=>tris.flatMap(([a,b,c])=>{
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-7)return []
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d
    return u>-1e-6&&w>-1e-6&&u+w<1+1e-6?[u*a[1]+w*b[1]+(1-u-w)*c[1]]:[]
  })
}

test('the heights of the boats are those of their models: a beam coming from ahead or from behind meets both at one place',()=>{
  for(const type of ['kala','purje','jaht']){
    const g=new T.Group();put(g,type,new Proxy({},{get:()=>0xffffff}))
    const pts=[];for(const m of g.children){const p=m.geometry.attributes.position.array;for(let i=0;i<p.length;i+=9)for(const [a,b] of [[0,3],[3,6],[6,0]])for(let f=0;f<=1;f+=.05)pts.push([0,1,2].map(k=>p[i+a+k]+(p[i+b+k]-p[i+a+k])*f))}
    assert.ok(Math.abs(Math.max(...pts.map(q=>q[1]))-Math.max(...parts(type).map(q=>q.y)))<.06,type+' top')
    for(let h=1.4;h<Math.max(...pts.map(q=>q[1]))-.1;h+=.35){
      const z=pts.filter(q=>q[1]>h).map(q=>q[2]),mine=parts(type).filter(q=>q.y>h&&q.part!=='crew').map(q=>q.z)
      assert.ok(mine.length,type+' '+h)
      assert.ok(Math.abs(Math.min(...z)-Math.min(...mine))<.35,`${type} from ahead at ${h.toFixed(2)}: ${Math.min(...z).toFixed(2)}, not ${Math.min(...mine).toFixed(2)}`)
      assert.ok(Math.abs(Math.max(...z)-Math.max(...mine))<.35,`${type} from behind at ${h.toFixed(2)}: ${Math.max(...z).toFixed(2)}, not ${Math.max(...mine).toFixed(2)}`)
    }
  }
  for(const type in boats)assert.equal(!!shapes[type],!boats[type].sub,type)
  assert.ok(height('rib')<2.1&&height('kaater')<2.1&&height('kala')>4.8&&height('kala')<5)
})

// A bridge over a canal: the deck `high` over the ground at 8, whose water stands at 8.
const WATER=8-datum
function bridge(high,more={}){
  const line=[[560,0,8+high],[640,0,8+high]],way={line:line.map(p=>p.slice(0,2)),width:8,bridge:true},t=flat([way],[{kind:'deck',width:10,blend:[0,0],line,water:true,...more}])
  finish(roadDecks(t));return t
}
test('the underside a boat is held against is the one that is drawn, along a road deck, a footbridge and Kaarsild',()=>{
  const line=Array.from({length:22},(_,i)=>{const a=i*5.7/90;return [540+90*Math.sin(a),-40+90*(1-Math.cos(a)),15]}),bend=flat([{line:line.map(p=>p.slice(0,2)),width:8,bridge:true}],[{kind:'deck',width:10,blend:[0,0],line,water:true}]);finish(roadDecks(bend))
  const foot=flat([{line:[[570,0],[630,0]],width:3,bridge:true}],[]);foot.grades=[];foot.ponds=[[[580,-40,620,-40,620,40,580,40]]];waterBridges(foot)
  const arch=K.world(K.long/2,0),k={x:Math.round(arch.x/300)*300,z:Math.round(arch.z/300)*300,g:new T.Group(),solids:[],railings:[],spans:[]},m=strips(k,()=>31.6-datum);kaarsild(k,m,()=>31.6-datum);m.finish()
  for(const [name,t,at] of [['bend',bend,f=>[540+90*Math.sin(f*1.2+.05),-40+90*(1-Math.cos(f*1.2+.05))]],['foot',foot,f=>[572+f*56,0]],['Kaarsild',k,f=>{const q=K.world(3+f*(K.long-6),0);return [q.x,q.z]}]]){
    assert.ok(t.spans.length>3,name);const all=drawn(t);let seen=0
    for(let f=.02;f<1;f+=.049)for(const [dx,dz] of [[0,0],[.9,.5],[-1,.4]]){
      const [x,z]=at(f),u=lowest(t.spans,x+dx,z+dz);if(u===Infinity||u===-Infinity)continue
      const list=all(x+dx,z+dz).filter(y=>name==='foot'||y>WATER+1);if(!list.length)continue
      assert.ok(Math.abs(Math.min(...list)-u)<.06,`${name} at ${f.toFixed(2)}: drawn ${Math.min(...list).toFixed(2)}, held ${u.toFixed(2)}`);seen++
    }
    assert.ok(seen>20,name+' '+seen)
  }
})
const level=WATER
test('a low boat goes through from bank to bank, a mast is stopped where it meets the beam and not before',()=>{
  const t=bridge(5.4),at=near(t),under=lowest(t.spans,600,0)-level
  assert.ok(under>3.9&&under<4.8,String(under))
  for(const type of ['rib','kaater'])for(let z=-12;z<=12;z+=.25)for(const x of [586,594,601.5])assert.equal(stopped(type,x,z,0,level,{...at,m:0}),null,type+' '+x+' '+z)
  for(const type of ['kala','purje','jaht'])for(const [a,sign] of [[0,1],[Math.PI,-1]]){
    // Ahead by centimetres until something meets it.
    let z=20*sign,met=null;while(!met&&Math.abs(z)<21){z-=.01*sign;met=stopped(type,594,z,a,level,{...at,m:0})}
    assert.ok(met&&met.y-level<height(type),type);const edge=Math.min(...t.spans.map(q=>Math.min(...q.e)))
    // The first part that is too tall stands at the edge of the deck.
    const first=Math.min(...parts(type).filter(q=>over(q.y)>under+.5).map(q=>q.z));assert.ok(Math.abs(Math.abs(z)+first-edge)<.9,`${type}: ${z.toFixed(2)} ${first} ${edge}`)
  }
})
test('only the piers stand in the way, where they are drawn, and a wall down to the ground',()=>{
  const t=bridge(6.5,{line:[[540,0,14.5],[660,0,14.5]]}),at=near(t),piers=t.railings.filter(b=>b.base<level+.3&&b.h>level+.1)
  assert.ok(piers.length,'piers in the water')
  for(let x=560;x<640;x+=.5){const on=piers.some(b=>Math.abs(b.x-x)<(Math.max(b.w,b.d))/2+1.05),met=stopped('rib',x,0,0,level,at);if(met){assert.equal(met.part,'pier');assert.ok(on,'stopped off a pier at '+x)}else assert.ok(!piers.some(b=>Math.abs(b.x-x)<.5),'through a pier at '+x)}
  const a={x:0,z:0,nx:0,nz:1},b={x:10,z:0,nx:0,nz:1},wall=span(a,b,{e:[3,3,3,3],y:[5,5,5,5],wall:true})
  assert.equal(underside(wall,5,0),-Infinity);assert.ok(Number.isNaN(underside(wall,11,0))&&Number.isNaN(underside(wall,5,3.1)))
  assert.equal(stopped('rib',5,5,0,0,{spans:[wall],n:1,piers:[],m:0}).part,'pier')
})
test('stepBoat: with room() of its own a boat sails on or knocks, without it nothing changes',()=>{
  const t=bridge(5.4),at={...near(t),m:0},sea=()=>true;sea.fits=(type,x,z,a)=>!stopped(type,x,z,a,level,at)
  const go=(type,water)=>{const b=craft(type,{x:594,z:25,a:0});let bumps=0;for(let i=0;i<1200&&b.z>-25;i++)if(stepBoat(b,{throttle:1},1/60,water)==='bump')bumps++;return {b,bumps}}
  const low=go('kaater',sea),tall=go('jaht',sea)
  assert.ok(low.b.z<-25&&!low.bumps);assert.ok(tall.bumps&&tall.b.z>4&&tall.b.z<11,String(tall.b.z));assert.ok(go('jaht',()=>true).b.z<-25)
  assert.ok(afloat('jaht',594,0,0,()=>true)&&!afloat('jaht',594,0,0,sea))
})
test('the camera comes down under the beam and never stands in it, and goes there without a jump',()=>{
  const t=bridge(5.4),at={...near(t),m:0},d=15,want=6.4
  for(const look of [0,Math.PI,.6]){
    let last=null
    for(let z=45;z>-45;z-=.1){
      const dx=Math.sin(look),dz=Math.cos(look),h=lens(at,594,level+.12,z,dx,dz,d,want),y=level+.12+h,u=lowest(t.spans,594+dx*d,z+dz*d)
      assert.ok(h<=want);if(u<Infinity&&lowest(t.spans,594,z)<Infinity)assert.ok(y<u-.2,'under the deck')
      if(u<Infinity)assert.ok(y<u-.2||y>u+1.5,`in the concrete at ${z.toFixed(1)}: ${y.toFixed(2)} ${u.toFixed(2)}`)
      if(last!=null)assert.ok(Math.abs(h-last)<.45,`a jump of ${(h-last).toFixed(2)} at ${z.toFixed(1)}, look ${look}`)
      last=h
    }
  }
  assert.equal(lens({n:0,spans:[]},0,0,0,1,0,15,6.4),6.4)
})
test('the water under a bridge is open, a road on a dam is not, and town.water stays as it was',()=>{
  const pond=[[[560,-60,640,-60,640,60,560,60]]],tile=bridge=>({...flat([{line:[[540,0],[660,0]],width:6,...bridge&&{bridge:true}}],[]),grades:[],ponds:pond})
  const over=tile(true),dam=tile(false)
  for(const z of [0,3.3,-3.5]){assert.equal(swims(over,600,z),false);assert.ok(openUnder(over,600,z),'open at '+z);assert.equal(openUnder(dam,600,z),false);assert.equal(waterUnder(dam,600,z),null);assert.ok(waterUnder(over,600,z),'water at '+z)}
  assert.ok(openUnder(over,600,20)&&openUnder(dam,600,20));assert.equal(openUnder(over,500,20),false)
  assert.equal(openUnder({...over,built:0},600,0),false) // its deck is not there yet
})
test('what one is told has the room there is, in metres',()=>{
  assert.equal(told('mast',3.62),'Mast ei mahu silla alt läbi · ruumi on 3,6 m');assert.equal(told('pier',0),'Vastu silla tuge');assert.match(told('crew',1.2),/^Pea läheks vastu silda · ruumi on 1,2 m$/)
})
