import test from 'node:test'
import assert from 'node:assert/strict'
import {rhythmAudio} from '../public/rhythm-audio.js'
import {musicVolume,setVolume} from '../public/music.js'

function source(){
  const nodes=[]
  const ctx={currentTime:7,createGain(){
    const node={gain:{setTargetAtTime(...args){this.fade=args}},
      connect(master){this.master=master},disconnect(){this.closed=true}}
    nodes.push(node)
    return node
  }}
  return {ctx,master:{},nodes}
}

test('B992: the two venues share volume and keep separate gains, including on re-entry',async t=>{
  const before=musicVolume()
  t.after(()=>setVolume(before*100))
  let live=null
  const notes=[],create=()=>rhythmAudio(()=>live,(...args)=>notes.push(args))
  const band=create(),festival=create()
  band.ring('keys',60)
  assert.equal(notes.length,0)
  live=source()
  setVolume(50)
  band.ring('keys',61,.1,2,.75)
  const [first]=live.nodes
  assert.deepEqual(notes[0],[live,first,'keys',61,.1,2,.75])
  assert.equal(first.master,live.master)
  assert.equal(first.gain.value,.45)
  festival.ring('choir',64)
  setVolume(0)
  band.ring('keys',62)
  assert.equal(first.gain.value,0)
  const second=live.nodes[1]
  assert.notEqual(first,second)
  assert.equal(live.nodes.length,2)
  band.close()
  band.close()
  assert.deepEqual(first.gain.fade,[0,7,.05])
  assert.equal(second.gain.fade,undefined)
  band.ring('keys',63)
  const third=live.nodes[2]
  assert.ok(third)
  live=source()
  festival.ring('choir',65)
  assert.deepEqual(second.gain.fade,[0,7,.05])
  assert.equal(live.nodes[0].master,live.master)
  await new Promise(resolve=>setTimeout(resolve,620))
  assert.ok(first.closed&&second.closed)
  assert.ok(!third.closed&&!live.nodes[0].closed)
})
