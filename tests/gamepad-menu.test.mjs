// B1614: the gamepad in menus. The D-pad and the left stick go to the nearest choice that way, ✕ and □ take it,
// ○ goes back (the phone a level, any other window shuts), Options opens the ☰ menu. Checked in the browser with a
// made-up pad: the coach's list, the ☰ menu's grid, the phone's apps and the H panel; here the rules and the wiring.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {B,keyOf,menuMove,menuPress,stickDir,steps,hold,nearest} from '../public/gamepad-rules.js'

test('B1614 in a menu the D-pad, ✕, □ and ○ hold no key; Options is the ☰ menu everywhere',()=>{
  for(const i of [B.up,B.down,B.left,B.right,B.cross,B.square,B.circle])assert.equal(keyOf(i,{modal:true}),null)
  assert.equal(keyOf(B.down),'KeyR');assert.equal(keyOf(B.cross),'Space');assert.equal(keyOf(B.circle),'KeyX')
  assert.equal(keyOf(B.options),'Tab');assert.equal(keyOf(B.options,{modal:true}),'Tab');assert.equal(keyOf(B.triangle,{modal:true}),null);assert.equal(keyOf(B.triangle),'KeyF')
  assert.deepEqual([B.up,B.down,B.left,B.right].map(menuMove),['up','down','left','right']);assert.equal(menuMove(B.cross),null)
  assert.deepEqual([B.cross,B.square,B.circle,B.triangle].map(menuPress),['take','take','back',null])
})

test('B1614 the stick is a direction only pushed well over; holding repeats after 0.4 s, then quickly',()=>{
  assert.equal(stickDir(.3,-.4),null);assert.equal(stickDir(.1,-.9),'up');assert.equal(stickDir(-.8,.5),'left');assert.equal(stickDir(0,.7),'down')
  assert.equal(steps(0),1);assert.equal(steps(hold.first-.01),1);assert.equal(steps(hold.first),2);assert.equal(steps(hold.first+hold.every*3+.001),5)
})

test('B1614 a list goes line by line and round; a grid keeps to its row and column',()=>{
  // The coach's three answers: two short ones on the left, a wide one under them.
  const list=[{x:443,y:336,w:377,h:39},{x:443,y:385,w:311,h:39},{x:440,y:432,w:400,h:64}]
  assert.equal(nearest(list[0],list,'down'),1);assert.equal(nearest(list[1],list,'down'),2)
  assert.equal(nearest(list[0],list,'right'),-1,'nothing to the right in a list')
  assert.equal(nearest(list[0],list,'up'),2);assert.equal(nearest(list[2],list,'down'),0)
  // B2035: the rows of a phone tilted in the hand overlap a little.
  const tilted=[0,1,2].map(i=>({x:i*2,y:i*50,w:300,h:58}))
  assert.equal(nearest(tilted[0],tilted,'down'),1);assert.equal(nearest(tilted[2],tilted,'up'),1);assert.equal(nearest(tilted[2],tilted,'down'),0)
  // B2140: a far slider in the same row before a near button of the row above; another row when there is none.
  const rows=[{x:317,y:124,w:64,h:27},{x:391,y:93,w:79,h:27},{x:904,y:127,w:129,h:16}];assert.equal(nearest(rows[0],rows,'right'),2);assert.equal(nearest(rows[0],rows.slice(0,2),'right'),1)
  assert.equal(nearest(null,list,'down'),0);assert.equal(nearest(null,[],'down'),-1)
  const g=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)g.push({x:370+c*183,y:277+r*64,w:175,h:56})
  assert.equal(nearest(g[0],g,'right'),1);assert.equal(nearest(g[1],g,'down'),4);assert.equal(nearest(g[5],g,'left'),4)
  assert.equal(nearest(g[3],g,'left'),-1);assert.equal(nearest(g[1],g,'up'),7);assert.equal(nearest(g[7],g,'down'),1)
})

test('B1614 the game: the window on top, its choices without the ×, the menu only while a window is open',()=>{
  const src=readFileSync(new URL('../public/gamepad.js',import.meta.url),'utf8')
  for(const s of ["open.filter(d=>d.matches(':modal'))","const shut='.close,[aria-label^=\"Sulge\"],#phoneBack,#phoneHome'",
    "if(d.id==='phone'){send('Escape','keydown');send('Escape','keyup');return}","if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()",
    "const m=modal?walks?sticks('foot'","}):none:sticks(mode","}else if(armed&&!modal&&!asked){","for(const i of [B.cross,B.square,B.circle])if(edge(i))menuPress(i)==='take'?take():back()"])
    assert.ok(src.includes(s),s)
  assert.ok(readFileSync(new URL('../public/style.css',import.meta.url),'utf8').includes('body.padmenu :is(dialog[open],#join) :focus{outline:4px solid var(--gold)!important'))
})
