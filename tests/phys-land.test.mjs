// B2326: the ground, bridges and houses that the physics is given (public/phys-land.js) are those one walks on.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fromWasm,kinds} from '../public/phys.js'
import {landOf} from '../public/phys-land.js'
import {solid} from '../public/shapes.js'

const phys=await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url)))
const all=g=>{for(const _ of g);}
// Drops a ball of 5 cm there and says how high its foot comes to lie.
function drop(world,x,y,z){
  const id=world.body({shape:world.shape([kinds.ball,.05]),kg:1,at:[x,y,z],roll:.3,slow:2,rub:1,bounce:0,fast:true});let h=y
  for(let i=0;i<400;i++)world.step(1,(k,X,Y)=>{if(k===id)h=Y})
  world.drop(id)
  return h-.05
}
const hills=(x,z)=>Math.sin(x*.21)*.6+Math.cos(z*.17)*.5+12

test('it lies within three centimetres of the ground, in Tallinn, Tartu and Võru alike',()=>{
  for(const [X,Z] of [[0,0],[121000,118000],[160000,190000]]){
    const w=phys.world(),l=landOf(w,{height:(x,z)=>hills(x-X,z-Z)});let worst=0
    for(let i=0;i<14;i++){
      const x=X+i*1.31,z=Z-i*.77;all(l.round(x,z,1.5))
      // On a slope it rolls off, so only the first touch counts.
      let low=null;const id=w.body({shape:w.shape([kinds.ball,.05]),kg:1,at:[x,hills(x-X,z-Z)+.3,z],bounce:0,rub:1})
      for(let k=0;k<40&&low===null;k++)w.step(1,(b,x1,y,z1,a,c,d,e,vx,vy)=>{if(b===id&&vy>-.5&&k>5)low=y-.05-hills(x1-X,z1-Z)})
      w.drop(id);worst=Math.max(worst,Math.abs(low))
    }
    assert.ok(worst<.03,'off by '+worst+' at '+X);w.free()
  }
})
test('a bridge is a floor of its own: one lies on it and one under it, none falls through its edge or where it meets the street',()=>{
  // Along x: the street at 5 m up to -6, a deck 5 m wide over a dip of 5 m, the street again from 6 on.
  const ground=x=>x<-6||x>6?5:Math.max(0,5-(6-Math.abs(x))*1.5),height=(x,z,y)=>{const deck=Math.abs(x)<=6&&Math.abs(z)<2.5?5:-1e9;return deck<=(y??1e6)+.5&&deck>ground(x)?deck:ground(x)}
  const w=phys.world(),l=landOf(w,{height});for(let x=-9;x<=9;x+=1)for(let z=-4;z<=4;z+=2)all(l.round(x,z,1.5))
  for(let x=-8.05;x<8.1;x+=.23)assert.ok(Math.abs(drop(w,x,5.6,.3)-5)<.05,'through the deck at '+x)
  assert.ok(Math.abs(drop(w,0,3,.3))<.05,'under it');assert.ok(drop(w,0,5.6,3.6)<.1,'beside it')
  w.free()
})
test('a kerb of 12 cm is one within the width of a cell, stairs hold, and no piece lets anything through its rim',()=>{
  const height=(x,z)=>x<0?0:x<2?.12:.12+Math.min(12,Math.floor((x-2)/.34)+1)*.17
  const w=phys.world(),l=landOf(w,{height});for(let x=-2;x<9;x++)all(l.round(x,0,1.6))
  for(const x of [-1,-.4,.4,1.2])assert.ok(Math.abs(drop(w,x,.6,.1)-height(x))<.05,'at '+x)
  for(let x=2.4;x<6;x+=.31)assert.ok(drop(w,x,4,.4)>-.02)
  for(let i=-6;i<=6;i++)assert.ok(drop(w,-1.2,1,i*.2)>-.02)
  w.free()
})
test('a house of lines, its courtyard and its passage; a post; a fence that hangs overhead lets one under it',()=>{
  const ring=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d],[a,c]]
  const house={line:ring(-10,10,-10,0),holes:[ring(-6,6,-8,-3)],minX:-10,maxX:10,minZ:-10,maxZ:0,h:9,gaps:[{line:[[2,2],[2,-4]],half:1.5}]}
  const roll=(from,v)=>{const w=phys.world(),l=landOf(w,{height:()=>0,walls:[house,solid(14,-3,.24,.24,5),{...solid(20,-3,4,.3,5),base:2.5}]});for(let x=-12;x<24;x+=2)for(let z=-12;z<4;z+=2)all(l.round(x,z,1))
    let at=from;w.body({shape:w.shape([kinds.ball,.15]),kg:3,at:from,v,roll:0,slow:0,calm:0,fast:true});for(let i=0;i<150;i++)w.step(1,(_,x,y,z)=>{at=[x,y,z]});w.free();return at}
  assert.ok(roll([-4,.2,2],[0,0,-9])[2]>0,'through the front');assert.ok(roll([2,.2,2],[0,0,-6])[2]<-3.2,'not through the passage')
  const yard=roll([-3,.2,-5],[-7,0,1]);assert.ok(yard[0]>-6&&yard[0]<6&&yard[2]<-3&&yard[2]>-8,'out of the yard: '+yard)
  assert.ok(roll([14,.2,0],[0,0,-9])[2]>-3,'through the post');assert.ok(roll([20,.2,0],[0,0,-6])[2]<-6,'held by what hangs overhead')
})
