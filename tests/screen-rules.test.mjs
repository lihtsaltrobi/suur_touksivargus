// B2272: the rules of the game screen (docs/ui/hud.md): at most four things, whatever asks, and nobody gets onto it by another
// door. What is really seen is counted in a browser by dev/hud-check.mjs and at every stop of dev/tour.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {MOST,things,over,grant,fits,fresh,blow,big,must} from '../public/screen-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const want=(...names)=>names.map(name=>({name,rank:things[name][0],family:things[name][1]||name,want:true}))
const shown=(names,o)=>grant(want(...names),[],o).map(t=>t.name)
const all=Object.keys(things)

test('never more than four, the most important first, one of a family, whatever asks',()=>{
  assert.equal(MOST,4)
  let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<3000;i++){
    const ask=all.filter(()=>random()<.5).sort(()=>random()-.5),out=grant(want(...ask),[])
    assert.ok(out.length<=4);assert.equal(new Set(out.map(t=>t.family)).size,out.length)
    for(let k=1;k<out.length;k++)assert.ok(out[k-1].rank<=out[k].rank)
    // What is left out is less important than everything shown, or its family is there already.
    for(const n of ask)if(!out.some(t=>t.name===n))assert.ok(out.length===4&&things[n][0]>=out[3].rank||out.some(t=>t.family===(things[n][1]||n)&&t.rank<=things[n][0]),n+' of '+ask)
  }
  assert.deepEqual(shown(['purse','map','notice','vital','speed','wanted']),['map','wanted','vital','speed'],'a message waits, what one needs does not')
  assert.deepEqual(shown(['pet','care','mission','offer']),['mission'],'one line of what one does')
})
test('in every situation what one must see is among the four, beside a message',()=>{
  for(const [where,names] of Object.entries(must)){
    const out=shown([...names,'notice','menu','update','offer','purse'])
    for(const n of names)assert.ok(out.includes(n),where+': '+n+' of '+out)
  }
})
test('B2289: a weapon in the hand stays beside a chase, a task or a message; at the wheel it gives way to what drives',()=>{
  assert.deepEqual(shown(['map','wanted','shots','mission','purse','menu']),['map','wanted','shots','mission'])
  assert.deepEqual(shown(['map','notice','shots','mission','offer']),['map','notice','shots','mission'])
  assert.deepEqual(shown(['map','wanted','notice','hint','shots']),['map','wanted','notice','shots'],'the hint waits for the message, the weapon stays')
  assert.deepEqual(shown(['map','wanted','hint','shots','mission']),['map','wanted','shots','hint'])
  assert.deepEqual(shown(['map','wanted','low','notice','shots']),['map','wanted','low','notice'],'a message is never kept out by it')
  assert.deepEqual(shown(['map','speed','mission','kept','purse']),['map','speed','mission','kept'])
  assert.deepEqual(shown(['map','wanted','speed','mission','kept']),['map','wanted','speed','mission'])
  assert.deepEqual(shown(['map','wanted','speed','mission','shots']),['map','wanted','speed','shots'],'after a shot')
})
test('under a window that stops the game the rest is away',()=>{
  assert.deepEqual(shown(['window','map','speed','prompt','vital','purse'],{modal:true}),['window','vital','purse'])
  for(const n of over)assert.ok(things[n],n)
})
test('a message waits while the screen is full of what matters more, and never comes over an alert',()=>{
  const at=things.notice
  assert.equal(fits(want('map','wanted'),...at),true)
  assert.equal(fits(want('map','wanted','low','panel'),...at),false)
  assert.equal(fits(want('map','speed','purse','goal'),...at),true,'the less important give way')
  assert.equal(fits(want('alert'),...at),false);assert.equal(fits(want('notice'),...at),true)
})
test('a number is worth a look while it changes, a slow healing is not',()=>{
  const f=fresh(5);assert.equal(f(10,0),false);assert.equal(f(10,1),false);assert.equal(f(12,2),true);assert.equal(f(12,6.9),true);assert.equal(f(12,7.1),false)
  const h=fresh(5,blow);h(60,0)
  for(let i=1;i<40;i++)assert.equal(h(60+i*.1,i*.1),false,'heals')
  assert.equal(h(50,5),true);assert.equal(h(50,11),false);assert.equal(h(80,12),true,'a first aid kit')
})
test('large letters come by themselves with a controller or on an Xbox, never on a phone, and the player has the last word',()=>{
  assert.equal(big('auto',{pad:true}),true);assert.equal(big('auto',{xbox:true}),true);assert.equal(big('auto',{}),false)
  assert.equal(big('auto',{pad:true,touch:true}),false);assert.equal(big('small',{pad:true,xbox:true}),false);assert.equal(big('tv',{}),true)
})

// ---- The one door: show() and over() of screen.js. A dialog is a window and needs neither; the others are few and named here.
const allowed={
  'actions.js':1,'busride.js':1,'bugs.js':1,'link.js':1,'link-live.js':1,'pad-write.js':1,'portal.js':1,'umbrella.js':1,'window-ui.js':1, // dialogs
  'few-at-once.js':1,'main.js':1, // a script; the word that the graphics card gave up
  'home-poker/play.js':1,'plugins/home/panel.js':1,'plugins/home/wardrobe.js':1,'plugins/kasiino/pokker/panel.js':1 // their style sheets
}
test('nothing new is put on the page beside screen.js',()=>{
  const files=readdirSync(new URL('../public/',import.meta.url),{recursive:true}).map(f=>f.replace(/\\/g,'/')).filter(f=>f.endsWith('.js')&&!f.startsWith('vendor')&&f!=='screen.js')
  const door=/document\.body\.(?:append|appendChild|prepend|insertAdjacent\w+)\(|(?:\$|getElementById|querySelector)\(['"]#?(?:state|tasks|notes)['"]\)\??\.(?:append|prepend|insert)/g
  for(const f of files){
    const n=(src(f).match(door)||[]).length
    assert.ok(n<=(allowed[f]||0),f+' puts something on the page by itself: ask for a place with show(el,name) or, for what belongs to the world, over(el) of public/screen.js (docs/ui/hud.md)')
  }
})
test('every element of index.html over the game has a name or belongs to the world',()=>{
  const html=src('index.html'),state=src('screen-state.js')
  const game=html.slice(html.indexOf('<div id="state"'),html.indexOf('<dialog id="menu"'))
  for(const [,id,rest] of game.matchAll(/^<(?:div|button) id="(\w+)"([^>]*)/gm)){
    if(['state','tasks','notes'].includes(id)||/data-over/.test(rest))continue // the three places, and the world's own
    assert.ok(state.includes("$('"+id+"')")||new RegExp("\\[[^\\]]*'"+id+"'").test(state),id+' has no line in screen-state.js')
  }
  for(const id of ['objective','toast','area','tip','chatLine'])assert.ok(state.includes("'"+id+"'"),id)
})
test('each name that is asked for is on the list',()=>{
  const files=readdirSync(new URL('../public/',import.meta.url),{recursive:true}).map(f=>f.replace(/\\/g,'/')).filter(f=>f.endsWith('.js')&&!f.startsWith('vendor')&&/from '[./]*screen\.js'/.test(src(f)))
  assert.ok(files.length>25)
  for(const f of files){
    const own=/show as onScreen/.test(src(f))?/onScreen\([^\n]*?,'([a-z]+)'[,)]/g:/(?:(?<![.\w])show|\btask)\([^\n]*?,'([a-z]+)'[,)]/g
    for(const [,name] of src(f).matchAll(own))assert.ok(things[name],f+': '+name)
  }
})
