// B1125 (M043): the camera glides between modes. B1118 (M036): look-ahead. B1119 (M037): the tilt settles back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mode,glides,smooth,time} from '../public/camera-blend-rules.js'
import {travel,lift,sidestep,level,rest,hold,ahead} from '../public/look-ahead-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1125 each way of looking is its own mode; a glide is half a second, eased at both ends', () => {
  const foot=mode({}),car=mode({ride:'Car'}),eyes=mode({first:true}),bus=mode({passenger:true}),room=mode({room:'Lipuvargus'})
  assert.equal(new Set([foot,car,eyes,bus,room,mode({boat:true}),mode({drone:true}),mode({ride:'Car',first:true})]).size,8)
  assert.equal(mode({}),foot)
  assert.equal(time,.5)
  assert.equal(smooth(0),0);assert.equal(smooth(1),1);assert.equal(smooth(.5),.5)
  assert.ok(smooth(.1)<.1&&smooth(.9)>.9);assert.equal(smooth(2),1)
})

test('B1125 no glide across a jump of the player or into a film', () => {
  assert.equal(glides(.3,false),true)
  assert.equal(glides(40,false),false,'a door into a room or a respawn cuts')
  assert.equal(glides(.3,true),false,'cutscenes cut')
})

test('B1118 a sliding vehicle looks part of the way to where it goes; the view lifts with speed', () => {
  assert.equal(travel(2,1),0,'slow: no lead')
  const slide=travel(20,6);assert.ok(slide>0&&slide<Math.atan2(6,20),'part of the way, the same side as the slide')
  assert.equal(travel(20,-6),-slide)
  assert.equal(travel(5,40),ahead.most,'capped')
  assert.equal(lift(3),0);assert.ok(lift(15)>0&&lift(15)<lift(30));assert.equal(lift(60),ahead.lift)
  assert.ok(ahead.lift<.05,'a couple of degrees, not a swing')
})

test('B1118 on foot a sidestep moves the camera that way, not while aiming or standing', () => {
  assert.ok(sidestep(1,true,false)>0&&sidestep(-1,true,false)<0)
  assert.equal(sidestep(1,false,false),0);assert.equal(sidestep(1,true,true),0)
})

test('B1119 the tilt comes back only after a rest and while moving, slowly at first, never past the usual', () => {
  assert.equal(level(.5,hold-.1,20,1/60),.5,'still resting from the mouse')
  assert.equal(level(.5,hold+5,1,1/60),.5,'standing still')
  let a=.5;for(let i=0;i<30;i++)a=level(a,hold+.1,20,1/60)
  let b=.5;for(let i=0;i<30;i++)b=level(b,hold+3,20,1/60)
  assert.ok(a>b&&b>rest,'slower right after the rest')
  for(let i=0;i<1200;i++)b=level(b,hold+3,20,1/60)
  assert.equal(b,rest)
  let c=-.2;for(let i=0;i<1200;i++)c=level(c,hold+3,20,1/60);assert.equal(c,rest,'from looking up too')
})

test('B1118 B1119 B1125 wired into the view and the features list', () => {
  const view=read('view.js')
  assert.ok(view.includes('(chase?G.lookAhead?.yaw||0:0)')&&view.includes('-G.pitch+(chase?G.lookAhead?.lift||0:0)')&&view.includes('(!kind&&full?G.lookAhead?.pan||0:0)'))
  assert.ok(read('movement.js').includes('G.walkSide=side'))
  assert.ok(read('camera-blend.js').includes('onFrame(595,'),'after every module that places the camera')
  const features=read('features.js')
  assert.match(features,/import '\.\/look-ahead\.js' \/\/ B1118, B1119\r?\n/);assert.match(features,/import '\.\/camera-blend\.js' \/\/ B1125\r?\n/)
})
