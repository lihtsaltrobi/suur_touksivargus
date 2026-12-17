import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// B985: onKey and onPrompt are chains where the first handler to answer stops the
// rest, and equal orders run in import order (features.js), so a tie is an order
// nobody chose. Every registration gets its own number; read from the source,
// since the modules need a browser to load.
const root=fileURLToPath(new URL('../public/',import.meta.url))
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>
  d.isDirectory()?d.name==='vendor'?[]:files(path.join(dir,d.name)):d.name.endsWith('.js')?[path.join(dir,d.name)]:[])
const hooks=files(root).filter(f=>path.basename(f)!=='game.js').flatMap(f=>{
  // Windows reads CRLF files and back slashes; the checks below use neither.
  const src=fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'),file=path.relative(root,f).replaceAll('\\','/')
  return [...src.matchAll(/\bon(Key|Prompt)\(([^,]*),/g)].map(m=>{
    // The handler runs to the next line that starts a new statement.
    const rest=src.slice(m.index),end=rest.slice(1).search(/\n[^\s})\]]/)
    return {kind:m[1],order:Number(m[2]),file,body:end<0?rest:rest.slice(0,end+1)}
  })
})
// Orders shared on purpose: none yet. Add 'Key 50' etc. with a why-comment only
// when the handlers can never answer the same key or show a prompt at the same time.
const independent=new Set([])
const chain=kind=>hooks.filter(h=>h.kind===kind).sort((a,b)=>a.order-b.order)
// The order of the one handler in file (whose body has text, if the file has several).
const where=(kind,file,text='')=>{
  const h=hooks.filter(h=>h.kind===kind&&h.file===file&&h.body.includes(text))
  assert.equal(h.length,1,file+' '+text);return h[0].order
}

test('every onKey and onPrompt has a literal order of its own',()=>{
  assert.ok(hooks.length>90,'registrations found: '+hooks.length)
  for(const h of hooks)assert.ok(Number.isFinite(h.order),h.file+' has a computed order')
  const seen=new Map()
  for(const h of hooks){
    const k=h.kind+' '+h.order
    if(seen.has(k)&&!independent.has(k))assert.fail(`on${h.kind}(${h.order}) in both ${seen.get(k)} and ${h.file}`)
    seen.set(k,h.file)
  }
})
test('X keeps today\'s order: drone, skis or courier, chores, city run, work, office errand, then leave the cab or the car',()=>{
  const x=chain('Key').filter(h=>h.body.includes("'KeyX'")).map(h=>h.file)
  assert.deepEqual(x,['weapons-play.js','keys.js','chores.js','city-run.js','work.js','office-errand.js','keys.js'])
})
test('a helicopter still eats Enter before the chat opens',()=>{
  assert.ok(where('Key','heli.js')<where('Key','chat.js'))
  assert.ok(where('Key','stats.js')<where('Key','coach.js'))
})
test('E prompts that were tied keep the one shown first',()=>{
  // [shown, hidden] where both can answer at the same spot.
  for(const [a,b] of [[['hitch.js','Võta hääletaja'],'slush.js'],[['prompts.js','Relvapood'],'estate.js'],['office-desk.js','pantry.js'],
    ['secret.js','canvass.js'],['smuggle.js','election.js'],['cemetery.js','cotton.js'],['garden.js','build.js']]){
    const pa=where('Prompt',...[a].flat()),pb=where('Prompt',b)
    assert.ok(pa<pb,`${a} (${pa}) before ${b} (${pb})`)
  }
})
