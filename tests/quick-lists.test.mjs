// B1982: the points of a tile's job go to its worker in one buffer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {posted} from './posted.mjs'
import {readFileSync} from 'node:fs'
import {thin,thick} from '../public/quick-lists.js'

test("a job's streets go to the worker with their points in one buffer, and the page's own are whole at once",()=>{
  const way={line:[[1.5,2],[3,-4.25]],name:'A',width:7},job=()=>({ways:[way,{line:[[.1,.2],[.3,.4],[5,6]]},{line:[]},{line:[[1,2,3]]},{name:'without'}],joined:[way],forks:[{way,at:[1,2]}],lines:[[[1,2]]],x:3,none:null})
  const d=job(),{lines,over,put}=thin(d),m=structuredClone({job:d,lines},{transfer:over});put()
  assert.deepEqual(d,job());assert.equal(lines.numbers.length,0,'handed over')
  thick(m.lines);assert.deepEqual(m.job,job());assert.equal(m.job.forks[0].way,m.job.ways[0]);assert.equal(m.job.joined[0],m.job.ways[0])
  // A line that something else in the job knows, as a key too, is that one there still.
  const line=[[1,2],[3,4]],known={blocks:[{line},{line}],over:{gaps:new Map([[line,['gap']]])},ends:[{houses:[{line}]}]},got=posted(known)
  assert.deepEqual(got,known);assert.deepEqual(got.over.gaps.get(got.blocks[0].line),['gap']);assert.equal(got.blocks[1].line,got.blocks[0].line);assert.equal(got.ends[0].houses[0].line,got.blocks[0].line);assert.equal(known.blocks[0].line,line)
})
test('what is frozen or an accident on the way leaves the page its streets',()=>{
  const row={line:Object.freeze([[1,2],[3,4]])},{lines,put}=thin({a:[row]});assert.equal(lines.rows.length,0);put();assert.equal(row.line.length,2)
  assert.match(readFileSync(new URL('../public/tile-pool.js',import.meta.url),'utf8'),/finally\{put\(\)\}/)
})
