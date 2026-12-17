import test from 'node:test'
import assert from 'node:assert/strict'
import {browser} from './helpers/browser.mjs'

// B985: onKey and onPrompt are chains where the first handler to answer stops the
// rest, and equal orders run in import order (features.js), so a tie is an order
// nobody chose. Every registration gets its own number.
// B1379: the chains come from game.js after loading features.js in node, not from the
// source text. A file with several hooks of a kind names the one a test points at.
browser()
const {share,testObject}=await import('../public/game.js')
await import('../public/features.js')
const hooks=['key','prompt'].flatMap(kind=>testObject().hooks.chain(kind).map(h=>
  ({kind,order:h.order,file:h.at.split(':')[0],name:h.fn.name,fn:h.fn})))
// Orders shared on purpose: none yet. Add 'key 50' etc. with a why-comment only
// when the handlers can never answer the same key or show a prompt at the same time.
const independent=new Set([])
// The one hook of kind in file (named name, if the file has several).
const find=(kind,file,name)=>{
  const h=hooks.filter(h=>h.kind===kind&&h.file===file&&(!name||h.name===name))
  assert.equal(h.length,1,file+' '+(name||''));return h[0]
}
const where=(kind,file,name)=>find(kind,file,name).order

test('every onKey and onPrompt has a literal order of its own',()=>{
  assert.ok(hooks.length>90,'registrations found: '+hooks.length)
  for(const h of hooks)assert.ok(Number.isFinite(h.order),h.file+' has a computed order')
  const seen=new Map()
  for(const h of hooks){
    const k=h.kind+' '+h.order
    if(seen.has(k)&&!independent.has(k))assert.fail(`${h.kind} ${h.order} in both ${seen.get(k)} and ${h.file}`)
    seen.set(k,h.file)
  }
})
test('X keeps today\'s order: drone, skis or courier, chores, city run, work, office errand, then leave the cab or the car',()=>{
  const x=[['weapons-play.js','droneKeys'],['keys.js','errands'],['chores.js'],['city-run.js'],['work.js'],['office-errand.js'],['keys.js','leaveRide']]
  const orders=x.map(([file,name])=>where('key',file,name))
  assert.deepEqual(orders,[...orders].sort((a,b)=>a-b),x.map(f=>f.join(' ')).join(', '))
  // The named ones really act on X (the single hooks wait for their own run state).
  const did=[],X={code:'KeyX'}
  share({w:{},p:{},copter:{flying:true,stop:()=>did.push('drone')},jobs:{cancel:()=>did.push('courier')},cab:{riding:true,leave:()=>did.push('cab')}})
  find('key','weapons-play.js','droneKeys').fn(X);find('key','keys.js','errands').fn({code:'KeyQ'})
  assert.deepEqual(did,['drone'])
  share({cab:{riding:false,leave:()=>did.push('cab')}});find('key','keys.js','errands').fn(X)
  share({cab:{riding:true,leave:()=>did.push('cab')}});find('key','keys.js','leaveRide').fn(X)
  assert.deepEqual(did,['drone','courier','cab'])
})
test('a helicopter still eats Enter before the chat opens',()=>{
  assert.ok(where('key','heli.js')<where('key','chat.js'))
  assert.ok(where('key','stats.js')<where('key','coach.js'))
})
test('E prompts that were tied keep the one shown first',()=>{
  // [shown, hidden] where both can answer at the same spot.
  for(const [a,b] of [[['hitch.js','offerRide'],'slush.js'],[['prompts.js','gunShop'],'estate.js'],['office-desk.js','pantry.js'],
    ['secret.js','canvass.js'],['smuggle.js','election.js'],['cemetery.js','cotton.js'],['garden.js','build.js']]){
    const pa=where('prompt',...[a].flat()),pb=where('prompt',b)
    assert.ok(pa<pb,`${a} (${pa}) before ${b} (${pb})`)
  }
})
