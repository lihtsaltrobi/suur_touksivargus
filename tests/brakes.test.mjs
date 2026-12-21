// B1700: S stops a car clearly, by the ground: asphalt best, then wet asphalt and grass, then snow, then ice.
// Through the real physics (motion.js controls()) with the keyboard's progressive pedal (pedal-rules.js press).
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,controls,offRoad,aid} from '../public/motion.js'
import {press,pedals} from '../public/pedal-rules.js'
import {hold as wetHold,underfoot} from '../public/grip-rules.js'
import {grip} from '../public/road-surface.js'
import {drive} from '../public/gamepad-rules.js'

// Metres and seconds from kmh to a stop, S held from the first frame.
function stop(kmh,{type='Car',surface=1,hold=1,fps=60}={}){
  const p={ride:type,speed:kmh/3.6,a:0},dt=1/fps
  let d=0,t=0,pedal=0
  while(p.speed>.01&&t<20){pedal=press(pedal,-1,dt);controls(p,pedal,0,false,dt,0,surface,hold);d+=p.move?p.move[0]:p.speed*dt;t+=dt}
  return {d,t}
}
const grounds={
  asphalt:{},
  wet:{hold:wetHold(1)},
  cobbles:{hold:grip('sett')},
  grass:{surface:offRoad},
  snow:{surface:offRoad,hold:underfoot('snow')},
  slush:{hold:wetHold(.3)*underfoot('slush')},
  ice:{hold:underfoot('ice')},
}
test('stopping distances by the ground, from 30 and 60 km/h',()=>{
  const at={}
  for(const [name,o] of Object.entries(grounds))at[name]={30:stop(30,o),60:stop(60,o)}
  const m=(g,v)=>at[g][v].d
  // Dry asphalt: about a car's real ABS stop (some 4–9 m from 30, 13–30 m from 60), under 2.5 s.
  assert.ok(m('asphalt',30)>3&&m('asphalt',30)<9,'asphalt 30: '+m('asphalt',30))
  assert.ok(m('asphalt',60)>12&&m('asphalt',60)<30,'asphalt 60: '+m('asphalt',60))
  assert.ok(at.asphalt[60].t<2.5)
  // Every other ground is longer, in the order the row asks for.
  for(const v of [30,60]){
    assert.ok(m('wet',v)>m('asphalt',v)*1.15&&m('wet',v)<m('asphalt',v)*1.8,'wet '+v)
    assert.ok(m('grass',v)>m('asphalt',v)*1.1&&m('grass',v)<m('asphalt',v)*2,'grass '+v)
    assert.ok(m('slush',v)>m('wet',v)*.9,'slush '+v)
    assert.ok(m('snow',v)>m('grass',v)*1.5,'snow '+v)
    assert.ok(m('ice',v)>m('asphalt',v)*3.5&&m('ice',v)>m('snow',v),'ice '+v)
  }
  // Ice is still a stop, not a slide for ever: from 60 within about 100 m.
  assert.ok(m('ice',60)<100,'ice 60: '+m('ice',60))
})
test('a slow car stops within a car length',()=>{
  for(const kmh of [5,10,15])assert.ok(stop(kmh).d<2.5,kmh+' km/h: '+stop(kmh).d)
})
test('the same stop at any frame rate, with any aid setting, in every car',()=>{
  const a=stop(60).d
  for(const fps of [20,144])assert.ok(Math.abs(stop(60,{fps}).d-a)<1.5,fps+' fps')
  for(const level of ['off','strong']){aid.level=level;assert.ok(Math.abs(stop(60).d-a)<2,level)}
  aid.level='normal'
  for(const [type,spec] of Object.entries(vehicles))if(spec.mass&&spec.speed*3.6>=60)assert.ok(stop(60,{type}).d<30,type+' '+stop(60,{type}).d)
})
test('with both pedals down the brake wins, on the keyboard and the gamepad',()=>{
  assert.equal(pedals(1,1),-1)
  assert.equal(pedals(1,0),1)
  assert.equal(pedals(.8,.4),-.4)
  assert.equal(drive(1,.6,0).forward,-.6)
  assert.equal(drive(.7,0,0).forward,.7)
})
