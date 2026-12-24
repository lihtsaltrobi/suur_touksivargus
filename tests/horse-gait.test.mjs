import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,pose,hoofOf,stride,onward,gaitName,speeds,legs} from '../public/horse-gait.js'

test('B1800: a hoof on the ground stays where it is in every gait',()=>{
  const out=blank()
  for(const v of [.8,1.7,2.6,4.2,5.5,7,9,11.5,13]){
    const dt=1/240,held=[null,null,null,null];let phase=0,way=0,slid=0,stood=0
    for(let k=0;k<480;k++){
      pose(out,v,phase)
      for(let i=0;i<4;i++){
        const [f,y]=hoofOf(out,i),at=f+way
        assert.ok(y>-.012&&y<.75,`${v} m/s: hoof ${i} at ${y}`)
        if(out.legs[i].down){stood++;if(held[i]!=null)slid=Math.max(slid,Math.abs(at-held[i]));held[i]??=at}else held[i]=null
      }
      way+=v*dt;phase=onward(phase,v,v*dt)
    }
    assert.ok(stood>100&&slid<.03,`${v} m/s: slid ${slid.toFixed(3)} m`)
  }
})
test('B1800: the gaits by speed, and strides of a real horse',()=>{
  assert.equal(gaitName(0),'stand');for(const k of ['walk','trot','gallop'])assert.equal(gaitName(speeds[k]),k)
  const rate=v=>v/stride(v)
  assert.ok(rate(speeds.walk)>.8&&rate(speeds.walk)<1.3);assert.ok(rate(speeds.trot)>1.2&&rate(speeds.trot)<1.8);assert.ok(rate(speeds.gallop)>1.6&&rate(speeds.gallop)<2.4)
  // In the gallop all four hooves are off the ground once a stride, at the walk never fewer than two on it.
  const out=blank(),down=v=>Array.from({length:50},(_,k)=>pose(out,v,k/50).legs.filter(l=>l.down).length)
  assert.equal(Math.min(...down(speeds.gallop)),0);assert.ok(Math.min(...down(speeds.walk))>=2)
})
test('B1800: standing, grazing, lying and jumping keep the hooves above the ground',()=>{
  const out=blank()
  for(const o of [{},{graze:1},{lie:1},{air:0},{air:.3},{air:.5},{air:.8},{air:1}]){
    pose(out,0,0,o)
    for(let i=0;i<4;i++){const [f,y]=hoofOf(out,i);assert.ok(y>-.02,JSON.stringify(o)+' '+i+' '+y);assert.ok(Number.isFinite(f+y))}
  }
  pose(out,0,0);for(let i=0;i<4;i++){assert.ok(Math.abs(hoofOf(out,i)[0]-legs[i].rest)<.02);assert.ok(Math.abs(out.legs[i].upper)<.12)}
  assert.ok(pose(blank(),0,0,{lie:1}).y<-.6)
})
