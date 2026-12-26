// B1837: jams.js looks at the junctions ten times a second; the stop lines stand in every frame between.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('B1837 the stop lines and the sirens\' boxes of the last look go to every frame until the next',()=>{
  const src=readFileSync(new URL('../public/jams.js',import.meta.url),'utf8').replace(/\r\n/g,'\n')
  const body=src.slice(src.indexOf('  if(time<litAt'),src.indexOf('  if(time<next&&time>next-2)return'))
  assert.ok(body.length>100)
  let looks=0
  const run=new Function('S','time','obstacles','boxes','lights','signal','jam',`const {lines,claims}=S,LIT=.1,tiles=null,about=null,minutesAt=null,weekend=false,from=obstacles.length;let litAt=S.litAt
${body}
S.litAt=litAt`)
  const S={litAt:-1,lines:[],claims:[]},signal={lights:1},jam={}
  const lights=(t,time,obstacles,boxes)=>{looks++;obstacles.push({id:looks,stop:1});boxes?.push({id:-looks})}
  const frame=time=>{const o=['car'],b=['bus'];run(S,time,o,b,lights,signal,jam);return [o,b]}
  assert.deepEqual(frame(10),[['car',{id:1,stop:1}],['bus',{id:-1}]])
  assert.deepEqual(frame(10.05),[['car',{id:1,stop:1}],['bus',{id:-1}]]);assert.equal(looks,1)
  assert.equal(frame(10.11)[0].length,2);assert.equal(looks,2)
  frame(3);assert.equal(looks,3,'a clock set back looks at once')
  assert.equal(jam.stops,1)
})
