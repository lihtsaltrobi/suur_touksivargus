import test from 'node:test'
import assert from 'node:assert/strict'
import {most,darkest,looks,kindOf,braking,sliding,marks,alphaOf,fromTrack,slowed,traffic,wash,fade,spent,slot,drop} from '../public/skid-rules.js'

test('a hard stop marks all four wheels, darker the harder and faster it is',()=>{
  const stop=(decel,speed,grip)=>marks({decel,speed,grip})
  const [front,rear]=stop(9,17)
  assert.ok(front>.6&&rear===front,'an ABS stop from 60 km/h marks four wheels')
  assert.ok(stop(9,8.3)[0]<front&&stop(9,8.3)[0]>0,'from 30 km/h only faintly')
  assert.ok(stop(9,17)[0]>stop(7.5,17)[0],'harder is darker')
  assert.deepEqual(stop(4,17),[0,0],'an ordinary stop leaves nothing');assert.deepEqual(stop(9,2.5),[0,0],'nor a stop at walking pace')
  assert.ok(stop(6.3,17,.7)[0]>.6,'on a wet road a stop as hard as the grip allows marks too')
  assert.equal(braking(-3,17),0,'speeding up is no braking');assert.ok(braking(15,30)<=1)
})
test('a slide marks the rear wheels only, and both at once the rear ones as the stronger says',()=>{
  assert.deepEqual(marks({skid:.2,speed:12}),[0,0])
  const [front,rear]=marks({skid:.8,speed:12});assert.equal(front,0);assert.equal(rear,1)
  assert.ok(sliding(.35)<sliding(.6)&&sliding(.6)<sliding(.8))
  const both=marks({skid:.5,decel:9,speed:17});assert.ok(both[0]>0&&both[1]===Math.max(both[0],sliding(.5)))
  assert.deepEqual(marks({skid:1,decel:9,speed:2}),[0,0],'standing still')
})
test('a mark that has started keeps going a little under where it began, so the edge is one streak',()=>{
  assert.equal(marks({skid:.32,speed:12})[1],0);assert.ok(marks({skid:.32,speed:12},[false,true])[1]>0)
  assert.equal(marks({skid:.25,speed:12},[false,true])[1],0)
  assert.equal(marks({decel:7.5,speed:10})[0],0);assert.ok(marks({decel:7.5,speed:10},[true,true])[0]>0)
  assert.ok(marks({skid:.38,speed:12})[1]>0);assert.equal(marks({skid:.38,speed:12},[false,false],looks.wet.min)[1],0,'a wet road needs a harder slide')
  assert.equal(marks({skid:.5,speed:12},[false,false],looks.wet.min)[1],sliding(.5))
  assert.ok(marks({decel:7.5,speed:17})[0]>0)
  assert.equal(marks({decel:7.5,speed:17},[false,false],looks.wet.min)[0],0,'and a harder stop')
})
test('each surface takes the mark its own way',()=>{
  assert.equal(kindOf('asphalt'),'asphalt');assert.equal(kindOf('asphalt',.6),'wet','a road still wet after the rain')
  assert.equal(kindOf('floor',.6),'wet');assert.equal(kindOf('grass',.9),'grass');assert.equal(kindOf('nonsense'),'asphalt')
  for(const k of ['wet','slush','snow','ice','grass','gravel','dirt','cobbles','floor','asphalt'])assert.equal(kindOf(k),k)
  const lum=c=>((c>>16&255)+(c>>8&255)+(c&255))/3
  assert.ok(looks.wet.alpha<looks.asphalt.alpha&&looks.wet.life<looks.asphalt.life&&lum(looks.wet.color)>lum(looks.asphalt.color),'wet: lighter and shorter')
  assert.ok(looks.snow.width>looks.asphalt.width&&looks.slush.width>looks.asphalt.width,'a rut is wider')
  assert.ok(lum(looks.snow.color)<200&&lum(looks.slush.color)<80,'pressed snow shows darker than the fresh')
  for(const k of ['gravel','dirt','grass']){const c=looks[k].color;assert.ok((c>>16&255)>(c&255),k+' is brown')}
  for(const [k,l] of Object.entries(looks)){assert.ok(l.alpha<=darkest&&l.life>=60&&l.width>.1,k);assert.ok(alphaOf(k,1)<=darkest)}
  assert.ok(alphaOf('asphalt',1)>alphaOf('asphalt',.2));assert.ok(alphaOf('asphalt',1)>alphaOf('wet',1))
  assert.ok(1-(1-darkest)**2<.85,'two crossing marks do not go black')
  const a=alphaOf('asphalt',.9),a4=alphaOf('asphalt',.9,true);assert.ok(Math.abs(1-(1-a4)**2-a)<1e-9,'front and rear in one line make one mark')
  for(const l of Object.values(looks))assert.ok(l.grip>0&&l.grip<=1)
  assert.ok(marks({decel:6,speed:17,grip:looks.grass.grip})[0]>.5,'a stop as hard as grass allows is a hard one')
})
test('marks fade over minutes, faster in the rain, and the oldest or farthest are reused first',()=>{
  assert.ok(looks.asphalt.life>=180&&looks.asphalt.life<=240,'3–4 minutes on dry asphalt')
  assert.equal(fade(0,210),1);assert.equal(fade(60,210),1);assert.ok(fade(120,210)>.3&&fade(120,210)<.9);assert.equal(fade(210,210),0)
  assert.ok(fade(100,210)>fade(150,210))
  assert.equal(wash(0),1);assert.ok(wash(.8)>wash(.3)&&wash(.3)>1);assert.ok(wash(.8,true)<wash(.8),'snow covers slower than rain washes')
  // The mark clock runs wash() times faster: a strip laid in steady rain is gone in well under a minute.
  assert.ok(looks.asphalt.life/wash(.8)<60)
  assert.equal(slot(10,most,()=>9),10,'the next unused slot while there is one')
  const strips=[{age:50,life:210,d:5},{age:200,life:210,d:5},{age:20,life:210,d:150},{age:400,life:210,d:5}]
  const score=i=>spent(strips[i].age,strips[i].life,strips[i].d)
  assert.equal(slot(4,4,score),3,'a faded one first');strips[3].age=0
  assert.equal(slot(4,4,score),1,'then the oldest');strips[1].age=10
  assert.equal(slot(4,4,score),2,'a far one goes before a near one of the same age');assert.ok(spent(0,210,drop)>=1)
})
test('another player\'s or a traffic car\'s marks come from how it is seen to move',()=>{
  assert.equal(fromTrack({along:15,side:.5}).skid,0);assert.ok(fromTrack({along:10,side:5}).skid>=.9)
  assert.ok(marks(fromTrack({along:12,side:4}))[1]>0,'a drifting car marks its rear wheels')
  assert.ok(marks(fromTrack({along:17,slowing:9}))[0]>.6,'a braking one all four')
  // One stalled frame of a drawn car is not a stop; a stop held for half a second is.
  let s=slowed(0,400,1/60);assert.ok(s<2)
  s=0;for(let i=0;i<30;i++)s=slowed(s,9,1/60);assert.ok(s>8)
  let a=0,b=0;for(let i=0;i<144;i++)a=slowed(a,9,1/144);for(let i=0;i<30;i++)b=slowed(b,9,1/30);assert.ok(Math.abs(a-b)<.01,'any frame rate')
  assert.deepEqual(traffic(5,15),[0,0],'traffic stopping for a light leaves nothing')
  const [f,r]=traffic(9.5,16);assert.ok(f>0&&f===r,'an emergency stop marks four wheels')
})
