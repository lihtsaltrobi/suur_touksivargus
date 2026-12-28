// B1136 (M055): between a simulator and an arcade game. A street corner at town speed is easy on the keys, whoever comes
// in too fast is carried wide with sliding tyres, and easing off brings the car back by itself. The numbers are the
// table in README.md; a change to the tyres that moves them shows here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {drive} from '../public/physics.js'

const dt=1/60
// Into the corner at kmh with the key held over: on the throttle for a second, then with `then` for another, then the
// key is let go for a third. The radius driven, the speed left and the slide of each second.
function corner(type,kmh,then=1){
  const c={ride:type,x:0,y:0,z:0,a:0,speed:kmh/3.6}
  return [[1,1],[then,1],[then,0]].map(([throttle,steer])=>{
    let path=0,slid=0;const a=c.a
    for(let i=0;i<60;i++){const {x,z}=c;drive(c,throttle,dt,[],[],{steer});path+=Math.hypot(c.x-x,c.z-z);slid=Math.max(slid,c.skid||0)}
    return {r:path/Math.max(1e-3,Math.abs(c.a-a)),kmh:c.speed*3.6,slid,skid:c.skid||0,drift:Math.abs(c.drift||0)}
  })
}
const near=(a,b,share,what)=>assert.ok(Math.abs(a-b)<=b*share,what+': '+a.toFixed(1)+', was '+b)

test('B1136 the same corner in an ordinary and in a sports car: the radius grows with the speed, the sports car keeps tighter',()=>{
  const table={Car:{30:10.1,40:14.1,60:25.1,90:55.7},Sport:{30:9.1,40:13,60:23.3,90:44}} // B1997: the cornering force no longer grows with the speed; B2133: by the nose's turn, which no longer swings past the way
  for(const [type,row] of Object.entries(table))for(const [kmh,r] of Object.entries(row))near(corner(type,+kmh)[0].r,r,.12,type+' '+kmh+' km/h')
  for(const kmh of [30,40,60,90])assert.ok(corner('Sport',kmh)[0].r<corner('Car',kmh)[0].r)
})
test('B1136 town speed needs no skill, too fast slides',()=>{
  for(const type of ['Car','Sport']){
    const slow=corner(type,15)[0],fast=corner(type,60)[0]
    assert.ok(slow.r<6,type+' turns into a side street at 15 km/h: '+slow.r)
    assert.ok(fast.r>slow.r*3&&fast.slid>.2&&fast.drift>.1,type+' is carried wide with sliding tyres')
  }
})
test('B1136 easing off tightens the line, and with the wheel straight the car holds again within a second',()=>{
  for(const type of ['Car','Sport'])for(const kmh of [40,60,90]){
    const on=corner(type,kmh),off=corner(type,kmh,0)
    assert.ok(off[1].r<on[1].r*(kmh<90?.95:.98),type+' '+kmh+': '+off[1].r+' '+on[1].r);assert.ok(off[1].kmh<on[1].kmh)
    assert.ok(off[2].skid<.05&&off[2].drift<.02,type+' '+kmh+' holds again')
  }
})
