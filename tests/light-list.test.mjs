// B1982: light-list.js knows the city's lights without a walk through the scene: the same ones scene.traverseVisible() finds, and
// every light made for the city is told to it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {known,lightsIn} from '../public/light-list.js'

test('the lights are those a walk through what is shown finds',()=>{
  const scene=new T.Scene(),groups=[],lights=[];let seed=5
  const r=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0,(seed>>>0)/4294967296)
  for(let i=0;i<60;i++){const g=new T.Group();(i<12||r()<.3?scene:groups[Math.floor(r()*i)]).add(g);groups.push(g)}
  for(let i=0;i<20;i++){const l=known(new [T.PointLight,T.SpotLight,T.DirectionalLight,T.HemisphereLight,T.LightProbe][i%5]());lights.push(l);if(i%6)(r()<.3?scene:groups[Math.floor(r()*60)]).add(l)}
  const to=[];let most=0
  for(let n=0;n<400;n++){
    const q=r()<.4?lights[Math.floor(r()*20)]:groups[Math.floor(r()*60)]
    if(r()<.6)q.visible=!q.visible
    else if(q.isLight||r()<.1)q.parent?q.removeFromParent():scene.add(q)
    scene.visible=n%50!==49
    const walked=[];scene.traverseVisible(o=>{if(o.isLight)walked.push(o)})
    assert.deepEqual(lightsIn(scene,to).map(l=>l.id).sort((a,b)=>a-b),walked.map(l=>l.id).sort((a,b)=>a-b),'change '+n);most=Math.max(most,walked.length)
  }
  assert.ok(most>5,'some are shown '+most)
})
test('every light made for the city is told to the list; those of rooms and pictures with a scene of their own are not in it',()=>{
  const own=['hair.js','vilks-art.js'],told=[]
  for(const f of readdirSync(new URL('../public/',import.meta.url)))if(f.endsWith('.js')){
    readFileSync(new URL('../public/'+f,import.meta.url),'utf8').split('\n').forEach((l,i)=>{
      const code=l.replace(/(^|\s)\/\/.*/,'')
      for(const m of code.matchAll(/(known\()?new (?:T\.)?(?:Point|Spot|Directional|Hemisphere|Ambient|RectArea)Light\(|(known\()?new (?:T\.)?LightProbe\(/g)){
        if(own.includes(f))continue
        assert.ok(m[1]||m[2],f+':'+(i+1)+' makes a light that light-list.js is not told of');told.push(f)
      }
    })
  }
  assert.ok(told.length>=7,String(told))
})
