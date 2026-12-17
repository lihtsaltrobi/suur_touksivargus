import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pluginIds} from '../server/plugins.mjs'
import {loadPlugins} from '../public/plugins.js'

test('only game directories with an entry file become network rooms',async t=>{
  const root=await mkdtemp(join(tmpdir(),'touks-plugins-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  for(const name of ['demo-2','unfinished','city','bad.name','nested']){
    await mkdir(join(root,name))
    if(name==='nested')await mkdir(join(root,name,'index.js'))
    else if(name!=='unfinished')await writeFile(join(root,name,'index.js'),'throw Error()')
  }
  assert.deepEqual(await pluginIds(root),['demo-2'])
})

test('one failed import or invalid game cannot block other rooms',async()=>{
  const game={id:'wrong',manifest:{name:'Demo',at:[0,1],color:0},enter(){},exit(){}}
  const bad={noExit:{...game,exit:null},badAt:{...game,manifest:{...game.manifest,at:[0,NaN]}},empty:{}}
  const skipped=[]
  const games=await loadPlugins(()=>['a','broken',...Object.keys(bad),'b'],async id=>{
    if(id==='broken')throw new SyntaxError()
    return bad[id]||game
  },(_,id)=>skipped.push(id))
  assert.deepEqual(games.map(g=>g.id),['a','b'])
  assert.deepEqual(skipped.sort(),['badAt','broken','empty','noExit'])
  assert.deepEqual(await loadPlugins(()=>{throw Error()},undefined,()=>{}),[])
})

test('all bundled games satisfy the browser entry contract',async()=>{
  const ids=await pluginIds('public/plugins')
  const games=await loadPlugins(()=>ids)
  assert.ok(ids.includes('horse'))
  assert.deepEqual(games.map(g=>g.id),ids)
})

test('the README lists each bundled game by folder, map name and entrance',async()=>{
  const doc=await readFile('README.md','utf8')
  const section=doc.split('## Minigames and rooms')[1].split('### How to play')[0]
  const rows=[...section.matchAll(/^\| `([\w-]+)` \| ([^|\r\n]+) \| (.+) \|\r?$/gm)]
  const games=await loadPlugins(()=>pluginIds('public/plugins'))
  assert.deepEqual(rows.map(r=>r[1]).sort(),games.map(g=>g.id).sort())
  for(const [,id,name,entrance] of rows){
    assert.equal(name,games.find(g=>g.id===id).manifest.name,id)
    assert.ok(entrance.trim(),id)
  }
})
