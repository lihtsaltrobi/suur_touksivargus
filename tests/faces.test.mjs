// B1293: the moods of a face (face-rules.js) and the joints they move (face-art.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {pedestrian,person} from '../public/person-art.js'
import {load,use} from '../public/person-model.js'
import {moods,ease,opening,syllable,sayFor,MOST,walkerMood,playerMood,weak,keys} from '../public/face-rules.js'
import * as F from '../public/face-art.js'

const made=await load(),here={x:0,z:0}
const people=(build,list)=>{const old=use(made),g=new T.Group();try{return list.map(p=>build(g,p))}finally{use(old)}}
const him={model:0,skin:2,hair:0,hairColor:2,gear:0,bag:3,fit:[0,0,0,1,0,6]},her={...him,model:1,fit:[1,3,3,0,0,6]}
const walker=(g,p)=>pedestrian(g,0,p,true),player=(g,p)=>{const o=person(g,0,p);o.userData.outline();return o}
const joints=o=>{o.updateMatrixWorld(true);const {skeleton}=o.children.find(m=>m.isSkinnedMesh);skeleton.update();return [...skeleton.boneMatrices]}
const steps=(n,dt=.05,at=here)=>{for(let i=0;i<n;i++)F.stepFaces(dt,at)}

test('a mood is there in a fifth of a second, gone in half of one, alike at any frame rate',()=>{
  for(const [name,to] of Object.entries(moods))if(name!=='calm')for(const fps of [30,60,144]){
    const now=[...moods.calm];for(let i=0;i<Math.round(.2*fps);i++)assert.equal(ease(now,to,1/fps),false)
    to.forEach((v,i)=>assert.ok(Math.abs(now[i]-v)<=.06*Math.abs(v-moods.calm[i])+1e-9,name+' '+keys[i]))
    let t=0;while(!ease(now,moods.calm,1/fps)&&t<3)t+=1/fps
    assert.ok(t>.3&&t<1.3,name+' '+t);assert.deepEqual(now,moods.calm)
  }
})
test('the mouth of one who speaks opens and shuts and never gapes',()=>{
  let shut=0,wide=0,turns=0,was=0,up=true
  for(let i=0;i<600;i++){const v=syllable(i/60,3);assert.ok(v>=0&&v<=1);if(v<.05)shut++;if(v>.6)wide++;if(up!==(v>was)){turns++;up=v>was}was=v}
  assert.ok(shut>60&&wide>60&&turns>40,[shut,wide,turns].join())
  for(const m of Object.values(moods))for(const s of [0,.5,1]){const o=opening(m[keys.indexOf('open')],s);assert.ok(o>=0&&o<=MOST)}
  assert.ok(sayFor('Tere!')<1&&sayFor('x'.repeat(400))===6&&sayFor(null)>0)
})
test('who feels what',()=>{
  assert.equal(walkerMood({}),null);assert.equal(walkerMood({down:true,feel:'joy'}),'hurt')
  assert.equal(walkerMood({fright:{x:0,z:0}}),'fear');assert.equal(walkerMood({fright:{look:2}}),null);assert.equal(walkerMood({fright:{look:2,held:true}}),'fear')
  assert.deepEqual(['fear','anger','joy'].map(feel=>walkerMood({feel})),['fear','angry','happy'])
  assert.equal(walkerMood({officer:true}),null);assert.equal(walkerMood({officer:true,chase:true}),'stern');assert.equal(walkerMood({wary:true}),'stern')
  assert.equal(playerMood({health:100}),null);assert.equal(playerMood({}),null);assert.equal(playerMood({health:weak}),'hurt');assert.equal(playerMood({health:0}),null)
  assert.equal(playerMood({act:'punch',health:20}),'angry');assert.equal(playerMood({act:'stagger'}),'hurt');assert.equal(playerMood({aim:true}),'stern')
})
test('a mood moves the joints of the face alone, in the same one mesh, and leaves the calm face exactly as it was',()=>{
  for(const [o,meshes] of [...people(walker,[him,her]).map(o=>[o,1]),...people(player,[him,her]).map(o=>[o,2])]){
    const f=o.userData.face,skins=o.children.filter(m=>m.isSkinnedMesh),bones=skins[0].skeleton.bones,calm=joints(o);assert.equal(skins.length,meshes)
    for(let i=0;i<f.marks.length;i++)assert.equal(bones[f.first+i],o.userData.joints.head,'calm, it hangs on the head')
    for(const mood of ['happy','fear','angry','hurt','stern']){
      F.feel(o,mood,1);F.say(o,.5);steps(10);assert.ok(F.moving())
      const now=joints(o);let moved=0
      now.forEach((v,i)=>{assert.ok(Number.isFinite(v));if(Math.abs(v-calm[i])>1e-6){const b=i>>4;moved++;assert.ok(b>=f.first&&(b<f.first+f.marks.length||f.pupils&&b<f.first+f.marks.length+4),'joint '+b)}})
      assert.ok(moved>10,mood);steps(60);assert.equal(F.moving(),0,'it ends');assert.deepEqual(joints(o),calm)
    }
    // Asked for frame by frame, it lasts as long as it is asked for.
    F.express(o,'angry');steps(1);assert.ok(f.on);steps(40);assert.ok(!f.on&&!F.moving())
    // Far from the camera the calm face, whatever they feel.
    F.feel(o,'fear',2);steps(4,.05,{x:60,z:0});assert.ok(!f.on);assert.deepEqual(joints(o),calm);steps(60)
  }
})
test('every face has two brows and a mouth of five places; the ends stay corners of the mouth',()=>{
  const old=use(made)
  try{
    for(const [model,n] of [[0,7],[1,3]])for(let face=0;face<n;face++){
      const o=person(new T.Group(),0,{...him,model},false,face),{rest}=o.userData.face
      assert.equal(rest.brows.length,2);assert.ok(rest.brows[0].x<-.04&&rest.brows[1].x>.04)
      const x=rest.mouth.map(q=>q.x);for(let i=1;i<5;i++)assert.ok(x[i]<x[i-1]-.008,model+' '+face+': '+x)
    }
  }finally{use(old)}
  F.feel(null,'happy',1);F.say(undefined,'x');F.express(new T.Group(),'fear');assert.equal(F.moving(),0,'nobody without a face')
})
