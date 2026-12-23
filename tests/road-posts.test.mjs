// B1808: the traffic lights, the walkers' lights, the zebras' signs and the trolley wires' posts are solid things.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,group,cyl} from '../public/art.js'
import {lightArt} from '../public/jams-art.js'
import {roadPosts} from '../public/road-posts.js'
import {without} from '../public/street-model.js'
import {things,thing,stand,same} from '../public/thing-rules.js'
import {masses,impact,weight} from '../public/mass-rules.js'
import {post,stops} from '../public/props-rules.js'
import {crashWear} from '../public/crash.js'
import {drive} from '../public/physics.js'
import {inside} from '../public/shapes.js'

const kmh=n=>n/3.6
function street(){
  const t={g:group(new T.Group()),props:[],things:[],signals:[{arms:[{pole:{x:5,z:0,a:0}},{pole:{x:9,z:0,a:0},off:true},{pole:null}],walks:[{x:5.8,z:0,a:1}]}]}
  without(()=>lightArt(t.g,t.signals,()=>0)) // B1825: the shapes without the models; with them: street-model.test.mjs
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2),pole=thing('sign',30,0,0)
  stand(t,pole,[],post(30,0,.08,3))
  const wire=group(t.g,50,0,0);cyl(wire,0,0,3,0,.16,6.1,.16);t.wirePosts=[{x:50,y:0,z:0,g:wire}]
  roadPosts(t,[{x:20,z:0,a:0},{x:30,z:0,a:0}],mesh,()=>0)
  return {t,mesh,pole}
}
test('every post drawn is a thing with one solid; a light that is not drawn is none, a shared post stays one',()=>{
  const {t,mesh,pole}=street()
  assert.deepEqual(t.things.map(q=>q.kind+' '+q.x),['sign 30','trafficLight 5','walkLight 5.8','sign 20','wirePost 50'])
  assert.equal(t.props.length,5);assert.ok(t.things.every(q=>q.solids.length===1&&q.solids[0].thing===q))
  assert.deepEqual(pole.parts,[{mesh,i:1,whole:true}]);assert.equal(t.wirePosts,undefined)
  assert.equal(t.signals[0].arms[0].thing,t.things[1]) // wet-reflect.js leaves a fallen one out
  assert.ok(!same(t.things[1],'walkLight',5,0)&&!same({kind:'sign',x:0,z:0},'sign',.8,0),'two posts .8 m apart are told apart')
})
test('a light knows its own corners and faces of the tile\'s mesh, and its lamps when they are off',()=>{
  const {t}=street(),[a,w]=[t.things[1],t.things[2]],{index,attributes:{position}}=a.plate.mesh.geometry
  assert.equal(a.plate.count+w.plate.count,position.count);assert.equal(a.plate.faces[1]+w.plate.faces[1],index.count)
  for(const {plate:{from,count,faces:[f,n]}} of [a,w])for(let i=f;i<f+n;i++)assert.ok(index.getX(i)>=from&&index.getX(i)<from+count)
  for(let i=w.plate.from;i<w.plate.from+w.plate.count;i++)assert.ok(Math.abs(position.getX(i)-5.8)<.3)
  assert.deepEqual([a.parts.map(p=>p.i),w.parts.map(p=>p.i)],[[0,1,2],[3,4]])
  assert.ok([...a.parts,...w.parts].every(p=>p.colour.r+p.colour.g+p.colour.b<.2),'dark')
})
test('the traffic light\'s post is stronger than a sign\'s and weaker than a lamp post',()=>{
  const s=k=>masses[k].strength
  assert.ok(s('sign')<s('walkLight')&&s('walkLight')<s('trafficLight')&&s('trafficLight')<s('lamp')&&s('lamp')<s('wirePost'))
  const car=weight('Car'),at=(v,k)=>({...impact(car,kmh(v),k)})
  for(const k of ['trafficLight','walkLight','sign','wirePost']){assert.equal(at(10,k).gives,'stops',k);assert.equal(crashWear(0,at(10,k).blow),0,k+' at a walking pace hurts nothing')}
  const hit=at(60,'trafficLight');assert.equal(hit.gives,'breaks');assert.ok(hit.after<kmh(40)&&crashWear(0,hit.blow)>.3)
  assert.equal(at(40,'trafficLight').gives,'stops');assert.equal(at(60,'wirePost').gives,'stops')
  assert.ok(things.trafficLight.name&&things.walkLight.name&&things.wirePost.name)
})
test('nobody drives or walks through one; whoever stands on one gets off it',()=>{
  const {t}=street()
  const p={x:5,z:6,y:0,a:0,speed:kmh(10),ride:'Bolt'}
  for(let k=0;k<200;k++)drive(p,1,1/60,t.props,[],{knock:q=>impact(weight('Bolt'),p.speed,q.kind)})
  assert.ok(p.z>.3,'the scooter stays before it: '+p.z)
  assert.ok(stops(t.props,inside,20,.6,20,.3,0)&&!stops(t.props,inside,20,.1,20,.3,0))
})
