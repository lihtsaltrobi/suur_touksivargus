import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {elevationCache,elevationPath} from '../server/elevation.mjs'

const grid=Array.from({length:289},(_,i)=>i/10)
test('WCS requests coalesce and a fresh cache can load the same tile offline',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-terrain-'))
  const file=join(dir,'height.sqlite')
  let cache=elevationCache(file),count=0
  t.after(()=>{cache.close();unlinkSync(file);rmdirSync(dir)})
  const sample=async()=>{count++;return grid}
  const tiles=await Promise.all(Array.from({length:12},()=>cache.get('0,1',sample)))
  assert.equal(count,1)
  assert.deepEqual(tiles[11],grid)
  cache.close()
  cache=elevationCache(file)
  assert.deepEqual(await cache.get('0,1',()=>assert.fail('disk miss')),grid)
  assert.deepEqual(await cache.get('1,0',sample),grid)
  assert.equal(count,2)
})
test('failures and incomplete grids do not poison a retry',async t=>{
  const cache=elevationCache()
  t.after(()=>cache.close())
  await assert.rejects(cache.get('2,3',async()=>{throw Error('offline')}))
  await assert.rejects(cache.get('2,3',async()=>[1]))
  assert.deepEqual(await cache.get('2,3',async()=>grid),grid)
  assert.equal(elevationPath({GRAFFITI_DB:join('data','tags.sqlite')}),join('data','elevation.sqlite'))
  assert.equal(elevationPath({OFFLINE:'1'}),':memory:')
})
test('the disk cache keeps the newest rows, as many as asked (B2284)',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-keep-')),grid=Array(289).fill(5)
  const left=async keep=>{
    const file=join(dir,keep+'.sqlite'),a=elevationCache(file,{keep});for(let k=0;k<128;k++)await a.get('t'+k,async()=>grid);a.close()
    const b=elevationCache(file,{keep});let fetched=0;for(let k=0;k<20;k++)await b.get('t'+k,async()=>{fetched++;return grid});b.close();return fetched
  }
  try{assert.equal(await left(500),0);assert.equal(await left(100),20)}finally{rmSync(dir,{recursive:true,force:true})}
})
