// B1982: a mover whose shadow nobody can see (public/shade-seen.js): never one whose shadow falls on anything in the picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {shade,open,close,lost} from '../public/shade-seen.js'
let seed=11;const rnd=(a=0,b=1)=>a+(b-a)*(seed=seed*16807%2147483647)/2147483647
test('no place darkened by one left out is in the picture, however camera and sun stand',()=>{
  const c=new T.PerspectiveCamera(59,16/9,.05,1100),f=new T.Frustum(),m=new T.Matrix4(),q=new T.Vector3(),along=new T.Vector3(),u=new T.Vector3()
  let out=0,asked=0
  for(let i=0;i<400;i++){
    const ground=rnd(-5,30),low=ground-rnd(0,8);c.position.set(rnd(-50,50),ground+rnd(1.5,12),rnd(-50,50));c.rotation.set(rnd(-.4,.2),rnd(-3.2,3.2),0,'YXZ');c.updateMatrixWorld()
    f.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    along.set(rnd(-1,1),-rnd(.1,1.5),rnd(-1,1)).normalize();shade.low=low;open(f.planes,c.position,along,160)
    for(let k=0;k<30;k++){
      const ball={center:new T.Vector3(c.position.x+rnd(-40,40),ground+rnd(0,4),c.position.z+rnd(-40,40)),radius:rnd(.4,6)};asked++
      if(!lost(ball))continue
      out++
      for(let j=0;j<60;j++){
        do u.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));while(u.lengthSq()>1)
        q.copy(u).multiplyScalar(ball.radius).add(ball.center);const most=Math.min(160,(q.y-low)/-along.y);if(most<0)continue
        q.addScaledVector(along,rnd(0,most));assert.ok(!f.containsPoint(q),'its shadow is seen')
      }
    }
  }
  assert.ok(out>asked*.25,out+' of '+asked);assert.equal(shade.asked>0,true)
})
test('what is not known is drawn: a sun on the horizon, a lowest place unknown, another picture',()=>{
  const c=new T.PerspectiveCamera(59,1,.05,1100),f=new T.Frustum();c.updateMatrixWorld();f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
  const behind={center:new T.Vector3(0,1,20),radius:2}
  shade.low=-3;open(f.planes,c.position,{x:0,y:-1,z:0},160);assert.ok(lost(behind))
  open(f.planes,c.position,{x:0,y:-.02,z:-1},160);assert.ok(!lost(behind))
  shade.low=-Infinity;open(f.planes,c.position,new T.Vector3(0,-.2,-1).normalize(),160);assert.ok(!lost(behind)) // as far as the map reaches
  shade.low=-3;open(f.planes,c.position,{x:0,y:-1,z:0},160);close();assert.ok(!lost(behind))
  shade.on=false;open(f.planes,c.position,{x:0,y:-1,z:0},160);assert.ok(!lost(behind));shade.on=true
})
