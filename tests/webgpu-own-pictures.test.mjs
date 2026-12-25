import test from 'node:test'
import assert from 'node:assert/strict'
import {ownPictures} from '../public/webgpu-commons.js'

test('a thing drawn for the first time takes its own pictures to the card, not those its program was made with',()=>{
  const old={version:1},own={version:3},same={version:2},sent=[],known=new Map(),textures={get:t=>known.get(t)??known.set(t,{}).get(t)}
  const bindings={_init(g){for(const b of g.bindings)if(b.texture){sent.push(b.texture);textures.get(b.texture).generation=b.texture.version}}}
  const kept={textureNode:{value:same},texture:same,version:2,generation:null},numbers={isUniformBuffer:true}
  const drawn={textureNode:{value:own},texture:old,version:1,generation:null}
  ownPictures(bindings,textures);bindings._init({bindings:[numbers,drawn,kept]})
  assert.deepEqual(sent,[own,same],'the old one is left alone')
  assert.equal(drawn.texture,own);assert.deepEqual([drawn.version,drawn.generation],[3,3],'so it is not bound a second time')
  assert.deepEqual([kept.version,kept.generation],[2,null],"what was right is three.js's business")
})
