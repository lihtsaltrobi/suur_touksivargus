// B1588: the old gentleman on the wind-bent pine at Laulasmaa beach.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {within} from '../public/busstation-rules.js'
import {voiceId} from '../public/voice-rules.js'
import {spoken,collect} from '../tools/voice-lines.mjs'
import {beach,root,world,sea,trunk,perch,seat,face,talkSpot,fallSpot,reach,hail,mumbles,remarks,quizzes,fallen,voiced,
  lineAt,turn,reply,right,greet,back,downFor,away,name,look,lying} from '../public/laulasmaa-rules.js'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

test('the pine stands at Laulasmaa, on the inland edge of the beach, the sea to the west', () => {
  // Laulasmaa, west of Tallinn (OSM node of the village ~59.38, 24.23): about 28 km west of the centre.
  const village=project([24.232,59.378])
  assert.ok(Math.hypot(root.x-village[0],root.z-village[1])<700)
  assert.ok(root.x<-27000&&root.x>-30000)
  assert.ok(!within(beach,root.x,root.z),'the root is in the wood, not on the sand')
  assert.ok(sea.x<-.9,'out to sea is west')
  // He sits by the beach's edge; where you stand to talk and where he lands are on the sand.
  assert.ok(within(beach,talkSpot.x,talkSpot.z))
  assert.ok(within(beach,fallSpot.x,fallSpot.z))
  const head={x:fallSpot.x+Math.sin(lying)*1.7,z:fallSpot.z+Math.cos(lying)*1.7}
  assert.ok(within(beach,head.x,head.z)&&dist(head,talkSpot)>dist(fallSpot,talkSpot),'he lies on the sand, away from the talk spot')
  assert.ok(dist(seat,root)<2.5&&dist(seat,talkSpot)<reach)
  // He does not land under whoever stands at the talk spot, nor under his limb.
  assert.ok(dist(fallSpot,talkSpot)>1.2)
  for(const [u,y,v] of trunk)if(y<2)assert.ok(dist(fallSpot,world(u,v))>1,'clear of the low trunk')
})

test('the trunk bends flat at sitting height where he sits, and he faces the sea', () => {
  assert.deepEqual(world(0,0),root)
  const flat=trunk.filter(([u,y,v])=>v>=1&&v<=2)
  assert.ok(flat.length>=2&&flat.every(([,y])=>y>1&&y<1.4),'a low crooked limb')
  assert.ok(perch.h>1&&perch.h<1.6)
  // The crown leans inland, away from the wind off the sea.
  assert.ok(trunk.at(-1)[0]<-1)
  // A figure faces its -z: rotation.y = face turns -z out to sea.
  const fx=-Math.sin(face),fz=-Math.cos(face)
  assert.ok(fx*sea.x+fz*sea.z>.99)
  // Fallen, he lies along the beach: his +z across the way out to sea.
  assert.ok(Math.abs(Math.sin(lying)*sea.x+Math.cos(lying)*sea.z)<.01)
})

test('a made-up old man: grey hair, glasses, a long coat, no name of anyone real', () => {
  assert.equal(name,'Vanahärra')
  assert.equal(look.profile.hairColor,6)
  assert.equal(look.profile.gear,4)
})

test('his lines are short Estonian sentences full of hard words', () => {
  const hard=['dodekafoonia','kontrapunkt','polüfoonia','ostinato','enharmoonika','kromaatika','fuuga','epistemoloogia']
  const all=voiced.join(' ').toLowerCase()
  for(const w of hard)assert.ok(all.includes(w),w)
  for(const l of [...mumbles,...fallen])assert.ok(l.length<=70,l) // fits a bubble
  for(const l of voiced)assert.ok(spoken(l),l)
  assert.equal(new Set(voiced).size,voiced.length)
})

test('every question has one to three answers, at most one right, each with its own reply', () => {
  for(const q of quizzes){
    assert.ok(q.options.length>=1&&q.options.length<=3,q.ask)
    assert.ok(q.options.filter(o=>o[1]).length<=1,q.ask)
    if(q.options.length>1)assert.ok(q.options.some(o=>o[1]),q.ask)
    q.options.forEach((o,i)=>{assert.equal(reply(q,i),o[2]);assert.equal(right(q,i),o[1])})
  }
  assert.ok(quizzes.some(q=>q.options.length===1)&&quizzes.some(q=>q.options.length===3))
  const q=quizzes.find(q=>q.ask==='Mis on ostinato?')
  assert.equal(right(q,0),true);assert.equal(right(q,1),false)
  assert.match(reply(q,1),/Juust/)
  assert.equal(reply(q,9),'');assert.equal(right(q,9),false)
})

test('E: questions and remarks in turn, round and round', () => {
  assert.equal(turn(0).kind,'quiz');assert.equal(turn(0).quiz,quizzes[0])
  assert.equal(turn(1).kind,'remark');assert.equal(turn(1).text,remarks[0])
  assert.equal(turn(2).quiz,quizzes[1])
  assert.equal(turn(quizzes.length*2).quiz,quizzes[0])
  assert.equal(lineAt(mumbles,-1),mumbles.at(-1))
})

test('he speaks up when someone comes near, not again until they have gone', () => {
  let s=greet(false,hail+5);assert.deepEqual(s,{near:false,say:false})
  s=greet(false,hail-1);assert.deepEqual(s,{near:true,say:true})
  s=greet(true,hail+1);assert.deepEqual(s,{near:true,say:false})
  s=greet(true,hail+4);assert.equal(s.near,false)
})

test('after a fall he is back on the pine only after a while with no one close', () => {
  assert.equal(back(downFor-1,away+10),false)
  assert.equal(back(downFor+1,away-1),false)
  assert.equal(back(downFor+1,away+1),true)
})

test('every line is listed for a voice clip in the man\'s voice', () => {
  const rows=new Map(collect().map(r=>[r.id,r]))
  for(const l of voiced){
    const r=rows.get(voiceId(l))
    assert.ok(r,l);assert.equal(r.voice,'m')
  }
})
