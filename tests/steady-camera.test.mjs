// B2430: "sõites jõnksutab kui keeran, nagu aeg läheks hetkeks aeglaselt": at 115 km/h the camera behind a car ran up and fell back at each turn of
// the wheel, by up to 2 m/s, and twice as much on a screen of 120 pictures a second as on one of 60.
import test from 'node:test'
import assert from 'node:assert/strict'
import {drive} from '../public/physics.js'
import {start,heading,surge} from '../public/ride-camera-rules.js'
import {fresh,feel} from '../public/lean-rules.js'
const turns=t=>t<1?0:t<1.5?1:t<2.2?0:t<2.7?-1:0
function run(ride,v0,rhythm,steer=turns){
  const p={x:0,y:0,z:0,a:0,ride,speed:v0,side:0},s=start(0),b=fresh(0,0,0),list=[];let t=0,k=0,X=0,Z=0
  while(t<4){
    const dt=rhythm[k++%rhythm.length];t+=dt;const x=p.x,z=p.z
    drive(p,1,dt,[],[],{steer:steer(t),brake:false,grade:0,surface:true,hold:1,loose:0,pace:1,walkers:[]})
    feel(b,p.x,p.z,p.a,dt);heading(s,p.a,dt);surge(s,b.long,dt,p.speed)
    const back=6+s.d,cx=p.x+Math.sin(s.yaw)*back,cz=p.z+Math.cos(s.yaw)*back
    if(t>1)list.push(Math.abs(Math.hypot(cx-X,cz-Z)/dt-Math.hypot(p.x-x,p.z-z)/dt));X=cx;Z=cz
  }
  return {far:Math.max(...list),back:s.d,long:b.long}
}
test('in a bend at speed the road goes by as fast as the car drives, whatever the screen',()=>{
  for(const ride of ['Fantoom','Hirv','Tammepakk'])for(const r of [[1/60],[1/120],[1/120,1/60,1/60,1/120,1/120]])assert.ok(run(ride,32,r).far<.5,ride+' '+run(ride,32,r).far)
})
test('the push is felt alike at 60 and at 120 pictures a second, and setting off still throws the camera back',()=>{
  const a=run('Hirv',3,[1/60],()=>0),b=run('Hirv',3,[1/120],()=>0)
  assert.ok(Math.abs(a.long-b.long)<Math.max(.5,a.long*.2),a.long+' '+b.long)
  const s=start(0);for(let i=0;i<60;i++)surge(s,12,1/60,4)
  assert.ok(s.d>.5)
})
