// B2079: the big yacht's pure rules: the ship's frame, floors and stairs, where one may sit, sailing and where it may lie.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as Y from '../public/yacht-rules.js'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' '+b)
test('a place on the ship and back',()=>{
  for(const s of [{x:0,y:0,z:0,a:0},{x:-150,y:-14.5,z:-2280,a:2.7}])for(const q of [{x:4,y:3.2,z:-20,a:1},{x:-3,y:6.1,z:7,a:-2}]){
    const w=Y.toWorld(s,q),l=Y.toShip(s,w.x,w.y,w.z,w.a);for(const k of ['x','y','z','a'])near(l[k],q[k],1e-9)
  }
})
test('every deck can be walked from the platform where one comes aboard, by steps and stairs',()=>{
  const key=(x,z,y)=>Math.round(x*4)+','+Math.round(z*4)+','+Math.round(y*2),seen=new Set(),open=[[Y.gangway.x,Y.gangway.z,Y.level.platform]]
  const shut=(x,z,y)=>Y.parts.some(b=>!b.ramp&&b.top>y+.4&&b.base<y+1.7&&Math.abs(x-b.x)<b.w/2+.27&&Math.abs(z-b.z)<b.d/2+.27)
  const got={main:0,upper:0,lower:0,saloon:0,bridge:0,helm:0,bow:0}
  while(open.length){
    const [x,z,y]=open.pop(),k=key(x,z,y);if(seen.has(k))continue
    seen.add(k)
    if(Math.abs(y-3.2)<.05){got.main++;if(Math.abs(x)<3&&z>0&&z<6)got.saloon++;if(z< -17)got.bow++}
    if(Math.abs(y-6.1)<.05){got.upper++;if(Math.abs(x)<2.5&&z< -3.5)got.bridge++;if(Math.hypot(x-Y.helm.x,z-Y.helm.z)<.4)got.helm++}
    if(Math.abs(y-.5)<.05&&z<2)got.lower++
    for(const [u,v] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){const f=Y.floorAt(x+u,z+v,y);if(f==null||y-f>.6||shut(x+u,z+v,f))continue;open.push([x+u,z+v,f])}
  }
  for(const [k,n] of Object.entries(got))assert.ok(n>0,k+' cannot be reached '+JSON.stringify(got))
})
test('no floor has a hole one falls through, but the stairs',()=>{
  for(let z=-20;z<20;z+=.5)for(let x=-4;x<=4;x+=.5){
    if(Math.abs(x)>Y.half(z)-.4)continue
    const f=Y.floorAt(x,z,Y.level.main+.1);assert.ok(f!=null&&(f>=Y.level.main-.01||x>1.8&&x<3.6&&z>-6&&z< -1.1),x+' '+z+' '+f)
  }
})
test('every seat is over a floor, and one can stand up beside it',()=>{
  for(const s of Y.seats){
    const f=Y.floorAt(s.x,s.z,s.y);assert.ok(f!=null&&s.y-f<.9,s.kind+' '+s.x+' '+s.z+' '+f)
    const q=s.out||{x:s.x-Math.sin(s.a)*.7,z:s.z-Math.cos(s.a)*.7},g=Y.floorAt(q.x,q.z,s.y+.2)
    assert.ok(g!=null&&s.y-g<1,s.kind+' out '+q.x+' '+q.z+' '+g)
    assert.ok(!Y.parts.some(b=>!b.ramp&&b.top>g+.6&&b.base<g+1.6&&Math.abs(q.x-b.x)<b.w/2+.05&&Math.abs(q.z-b.z)<b.d/2+.05),s.kind+' stands up into something '+q.x+' '+q.z)
    assert.ok(Y.seatWords[s.kind])
  }
})
test('sailing: the lever stays, it turns only while it goes, and it stops before land',()=>{
  const open=()=>true,b={x:0,z:0,a:0,speed:0,rate:0,lever:0}
  for(let t=0;t<30;t+=.05)Y.steer(b,{lever:t<2?1:0},.05,open)
  assert.equal(b.lever,1);near(b.speed,Y.sail.speed,.01);assert.ok(b.z<-150);near(b.a,0)
  for(let t=0;t<5;t+=.05)Y.steer(b,{turn:1},.05,open);assert.ok(b.a>.3)
  const c={x:0,z:0,a:0,speed:0,rate:0,lever:1},wall=(x,z)=>z>-90;let hit=''
  for(let t=0;t<40&&!hit;t+=.05)hit=Y.steer(c,{},.05,wall)
  assert.equal(hit,'bump');assert.equal(c.speed,0);assert.ok(Y.fits(c.x,c.z,c.a,wall));assert.ok(c.z<-50)
  for(let t=0;t<9;t+=.05)Y.steer(c,{lever:-1},.05,wall);assert.ok(c.speed<0,'and it can go astern from there')
  const s={x:0,z:0,a:0,speed:0,rate:0,lever:0};for(let t=0;t<5;t+=.05)Y.steer(s,{turn:1},.05,open);near(s.a,0)
  // The same way whatever the length of a frame.
  const run=dt=>{const q={x:0,z:0,a:0,speed:0,rate:0,lever:1};for(let i=0;i<Math.round(20/dt);i++)Y.steer(q,{turn:.5},dt,open);return q}
  const [u,v]=[run(.05),run(.01)];assert.ok(Math.hypot(u.x-v.x,u.z-v.z)<1.5)
})
test('it lies on the sea with room round it, never by land, a bridge or another ship',()=>{
  const env={known:()=>true,sea:(x,z)=>z<-100,ways:()=>false,busy:[]}
  const q=Y.anchorage({x:0,z:0},env);assert.ok(q&&q.z<=-100-Y.berth.room+7&&q.d<170,JSON.stringify(q));assert.ok(Y.fits(q.x,q.z,q.a,env.sea));assert.ok(Math.cos(q.a)>.3,'the bow to the open sea')
  const r=Y.anchorage({x:0,z:0},{...env,busy:[{x:q.x,z:q.z,r:32}]});assert.ok(Math.hypot(r.x-q.x,r.z-q.z)>=66)
  assert.equal(Y.anchorage({x:0,z:0},{...env,sea:()=>false}),null)
  assert.equal(Y.anchorage({x:0,z:0},{...env,ways:()=>true}),null)
  assert.equal(Y.anchorage({x:0,z:0},{...env,sea:(x,z)=>Math.hypot(x,z+100)<60}),null,'a pond is not enough')
})
test('what a page sends: a place on a ship and the ship\'s own way, nothing else',()=>{
  const now=1e6,ok={id:'own-abc',x:1,y:3.2,z:-4,a:.5}
  assert.deepEqual(Y.validDeck(ok),ok)
  for(const bad of [null,'x',{...ok,id:'car'},{...ok,x:9},{...ok,z:40},{...ok,y:NaN},{...ok,y:90},{...ok,id:'own-'+'a'.repeat(80)}])assert.equal(Y.validDeck(bad),undefined)
  const ship={id:'own-abc',x:1,z:2,a:.1,v:3,t:now}
  assert.deepEqual(Y.validShip(ship,now),ship)
  for(const bad of [null,{...ship,t:now-99999},{...ship,x:1e9},{...ship,id:7},{...ship,a:'1'}])assert.equal(Y.validShip(bad,now),undefined)
})
