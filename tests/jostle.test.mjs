// B1528: a player on foot stops against people or slides past them; free walkers step aside and call out now and then.
import test from 'node:test'
import assert from 'node:assert/strict'
import {RADIUS,REACH,SCAN,TILE_REACH,SHOUT,STAGGER,QUIET,shouts,near,gather,shoulder,closing,reaction,line,away} from '../public/jostle-rules.js'

const close=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,a+' ≈ '+b)

test('people are circles of 0.3 m: one walked into is never stood inside',()=>{
  assert.equal(RADIUS,.3);assert.equal(REACH,.6)
  const me={x:.2,y:0,z:0},q={x:0,y:0,z:0}
  const hits=shoulder(me,[q])
  close(Math.hypot(me.x-q.x,me.z-q.z),REACH)
  assert.equal(hits.length,1);close(hits[0].nx,1);close(hits[0].depth,.4)
  assert.deepEqual(q,{x:0,y:0,z:0},'the one bumped into is not moved by the rule')
  // Clear of them: untouched.
  const far={x:.61,y:0,z:0};assert.equal(shoulder(far,[q]).length,0);assert.equal(far.x,.61)
})

test('walking past someone slides along them: the step towards them goes, the step along them stays',()=>{
  const q={x:0,y:0,z:0},me={x:-.5,y:0,z:-.1}
  // Walking +x past them a little off their middle, .1 m a step: round them in about 16 steps.
  for(let i=0;i<30;i++){me.x+=.1;shoulder(me,[q])}
  assert.ok(me.x>.7,'got past them, x '+me.x)
  assert.ok(me.z<-.1,'pushed out to the side they passed on, z '+me.z)
  assert.ok(me.z>-.61,'only out to the edge, not flung away')
  // Head on and dead centre: stopped, not passed through.
  const head={x:-.5,y:0,z:0}
  for(let i=0;i<30;i++){head.x+=.1;shoulder(head,[q])}
  assert.ok(head.x<0,'stays on their own side, x '+head.x)
})

test('someone exactly on the same spot is left sideways of the heading',()=>{
  const me={x:5,y:0,z:5}
  shoulder(me,[{x:5,y:0,z:5}],undefined,0)
  close(me.x,5+REACH);close(me.z,5)
})

test('a long step on a slow frame does not tunnel through someone',()=>{
  const q={x:0,y:0,z:0}
  // Straight through in one 1.6 m step: stopped on the near side where it touched.
  const me={x:.8,y:0,z:0}
  const [hit]=shoulder(me,[q],undefined,0,{x:-.8,z:0})
  close(me.x,-REACH);close(me.z,0);close(hit.nx,-1)
  // A glancing long step keeps the part along them and ends clear of them, past where it touched.
  const by={x:1,y:0,z:-.3}
  shoulder(by,[q],undefined,0,{x:-1,z:-.3})
  assert.ok(Math.hypot(by.x,by.z)>=REACH-1e-9,'clear of them')
  assert.ok(by.x>-Math.sqrt(REACH**2-.09)&&by.z<-.3,'slid along them: '+by.x+','+by.z)
  // A step away from them, or one that misses them, is left alone.
  const off={x:-2,y:0,z:0};assert.equal(shoulder(off,[q],undefined,0,{x:-.7,z:0}).length,0);assert.equal(off.x,-2)
  const miss={x:1,y:0,z:.7};assert.equal(shoulder(miss,[q],undefined,0,{x:-1,z:.7}).length,0);assert.equal(miss.x,1)
})

test('one a storey above or below is passed under or over',()=>{
  const me={x:.1,y:3,z:0}
  assert.equal(shoulder(me,[{x:0,y:0,z:0}]).length,0);assert.equal(me.x,.1)
})

test('a wall behind keeps the player where the free axis allows, or where they are',()=>{
  const q={x:0,y:0,z:0}
  // Wall everywhere x>.3: only z may move.
  const me={x:.2,y:0,z:.2}
  shoulder(me,[q],(x)=>x>.3)
  assert.equal(me.x,.2);assert.ok(me.z>.2)
  // Boxed in: nothing moves and it is no contact.
  const stuck={x:.2,y:0,z:.2}
  assert.equal(shoulder(stuck,[q],()=>true).length,0);assert.deepEqual(stuck,{x:.2,y:0,z:.2})
})

test('a stationary person only blocks; a free walker steps aside, staggers at a sprint',()=>{
  // A busker, a stall keeper, a seated or talking one: no step, whatever the speed.
  for(const v of [1,5,9])assert.equal(reaction(v,false,undefined,0).step,0)
  assert.equal(reaction(.2,true,undefined,0).step,0,'a mere touch moves nobody')
  assert.equal(reaction(2,true,undefined,0).step,.3)
  const sprint=reaction(STAGGER,true,undefined,0)
  assert.ok(sprint.step>.3&&sprint.duration>reaction(2,true,undefined,0).duration)
  // Away from the bumper: slide() moves along (-sin a,-cos a), so -n.
  const a=away(1,0);close(-Math.sin(a),-1);close(-Math.cos(a),0)
})

test('only a bump above walking-ish speed draws a call, once in ten seconds per person',()=>{
  assert.equal(QUIET,10)
  assert.equal(reaction(SHOUT-.1,true,undefined,0).shout,false)
  assert.equal(reaction(SHOUT,true,undefined,0).shout,true)
  assert.equal(reaction(SHOUT,false,undefined,0).shout,true,'a busker may call out too')
  assert.equal(reaction(6,true,100,105).shout,false)
  assert.equal(reaction(6,true,100,109.9).shout,false)
  assert.equal(reaction(6,true,100,110).shout,true)
  // Closing speed: only the part of the velocity into them.
  close(closing(-4.7,0,1,0),4.7);assert.equal(closing(4.7,0,1,0),0);close(closing(0,-4,0,1),4)
  close(closing(-4.7*Math.cos(1),4.7*Math.sin(1),1,0),4.7*Math.cos(1))
  // The line is Estonian, the same for a person within a quiet spell.
  assert.ok(shouts.includes('Ettevaatust!')&&shouts.includes('Vaata ette!')&&shouts.includes('Hei!'))
  assert.ok(shouts.includes(line('a',3)));assert.equal(line('a',3),line('a',7))
})

test('only the near neighbours are looked at: far tiles are not opened, far walkers not taken',()=>{
  const walker=(x,z,visible=true)=>({actor:{visible,position:{x,z}}})
  const a=walker(1,1),b=walker(SCAN+1,0),c=walker(2,-2,false),d=walker(155,0)
  const tiles=[
    {x:0,z:0,walkers:[a,b,c]},
    {x:300,z:0,walkers:[d]},
    {x:TILE_REACH+SCAN+301,z:0,get walkers(){throw new Error('a far tile was looked into')}},
    {x:0,z:-(TILE_REACH+SCAN+1),get walkers(){throw new Error('a far tile was looked into')}}
  ]
  const out=[]
  assert.equal(gather(tiles,0,0,SCAN,out),out)
  assert.deepEqual(out,[a])
  assert.deepEqual(gather(tiles,152,0,SCAN,out),[d],'a walker over the tile edge is found from the next tile')
  assert.ok(near({x:5,z:-5},0,0,SCAN)&&!near({x:6,z:0},0,0,SCAN))
  // The push-out itself only ever touches the people handed to it.
  const me={x:0,y:0,z:0},list=[{x:.3,y:0,z:0}]
  shoulder(me,list);close(me.x,-.3)
})
test('B1688: a push leaves the player no closer to a wall than walking allows, or no step would be free again',async()=>{
  const {readFile}=await import('node:fs/promises'),read=f=>readFile(new URL('../public/'+f,import.meta.url),'utf8')
  const {WALL}=await import('../public/jostle-rules.js'),walk=await read('movement.js'),push=await read('jostle.js')
  assert.ok(walk.includes(`inside(b,x1,z1,${String(WALL).replace('0.','.')})`),'the margin walking keeps')
  assert.ok(walk.includes('free(p,WALL)'));assert.ok(!/inside\(b,x,z,\.3\)/.test(push))
})
test('B1982: people of streets passed in a car are forgotten too, those of a street in the making are not',async()=>{
  const {sweep,stand}=await import('../public/bystanders.js'),all=new Set(),here=new Set(['seller']),there=o=>here.has(o)
  for(const actor of ['seller','to come'])all.add({actor})
  sweep(there,all);assert.equal(all.size,2);here.add('to come');here.delete('seller')
  sweep(there,all);assert.deepEqual([...all].map(b=>b.actor),['to come']);here.clear();sweep(there,all);assert.equal(all.size,0)
})
