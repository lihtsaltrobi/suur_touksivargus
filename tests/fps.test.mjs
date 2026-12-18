import test from 'node:test'
import assert from 'node:assert/strict'
import {title,levels,parse,wall,start,cast,clear,aimed,step,next,weapons,kinds,readBest,better,EXIT,maxHp} from '../public/fps-rules.js'

// B1492: Raudkoridor, the made-up shooter on the office computers.
const idle={forward:0,side:0,turn:0,fire:false,gun:null}
const run=(s,input,seconds,rnd=()=>0)=>{for(let t=0;t<seconds;t+=.05)step(s,{...idle,...input},.05,rnd);return s}
const arena=(...map)=>start(0,null,{name:'Test',map})

test('both levels have their own name, closed walls, one exit, and every foe and item can be reached',()=>{
  assert.equal(title,'Raudkoridor')
  assert.deepEqual(levels.map(l=>l.name),['Industry62 kontor','Tallinna tunnelid'])
  for(const l of levels){
    const s=parse(l),w=l.map[0].length
    assert.ok(l.map.every(r=>r.length===w),l.name)
    for(let x=0;x<s.w;x++)assert.ok(wall(s,x,0)&&wall(s,x,s.h-1),l.name+' border')
    for(let y=0;y<s.h;y++)assert.ok(wall(s,0,y)&&wall(s,s.w-1,y),l.name+' border')
    assert.equal([...s.grid].filter(c=>c===EXIT).length,1)
    assert.ok(s.foes.length>=6&&s.items.length>=3&&s.start)
    const seen=new Set(),queue=[[s.start.x|0,s.start.y|0]];let exit=false
    while(queue.length){
      const [x,y]=queue.pop(),k=x+','+y
      if(seen.has(k))continue;seen.add(k)
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const c=wall(s,x+dx,y+dy);if(c===EXIT)exit=true;if(!c)queue.push([x+dx,y+dy])}
    }
    assert.ok(exit,l.name+' exit')
    for(const o of [...s.foes,...s.items])assert.ok(seen.has((o.x|0)+','+(o.y|0)),l.name+' '+o.kind)
    assert.ok(Object.values(l.foes).every(n=>typeof n==='string'&&n))
  }
})
test('a ray stops at the first wall and says which face it hit',()=>{
  const s=arena('#####','#P..#','#...#','#####')
  const east=cast(s,1.5,1.5,0)
  assert.ok(Math.abs(east.dist-2.5)<1e-9);assert.equal(east.side,0);assert.equal(east.cell,1);assert.ok(Math.abs(east.u-.5)<1e-9)
  const south=cast(s,1.5,1.5,Math.PI/2)
  assert.ok(Math.abs(south.dist-1.5)<1e-9);assert.equal(south.side,1)
  assert.ok(clear(s,{x:1.5,y:1.5},{x:3.5,y:2.5}));assert.ok(!clear(s,{x:1.5,y:1.5},{x:1.5,y:4.5}))
})
test('walking moves along the view and slides along walls instead of through them',()=>{
  const s=arena('#######','#P....#','#.....#','#######')
  run(s,{forward:1},.5)
  assert.ok(s.p.x>2.9&&Math.abs(s.p.y-1.5)<1e-9)
  run(s,{forward:1},5)
  assert.ok(s.p.x<=6-.25+1e-9,'stops at the wall')
  run(s,{side:1},2) // right of east is south
  assert.ok(s.p.y>1.5&&s.p.y<=3-.25+1e-9)
  run(s,{turn:Math.PI/2},.05);assert.ok(Math.abs(s.p.a-Math.PI/2)<1e-9)
})
test('shots hit the foe ahead, not one behind a wall, and a kill scores',()=>{
  const s=arena('#########','#P....g.#','#########')
  const foe=s.foes[0];foe.cool=99 // keep it from biting
  assert.equal(aimed(s),foe)
  step(s,{...idle,fire:true},.05)
  assert.equal(foe.hp,kinds.g.hp-weapons[0].damage)
  run(s,{fire:true},2)
  assert.ok(foe.dead);assert.equal(s.kills,1);assert.equal(s.score,kinds.g.score)
  const hid=arena('#########','#P..#.g.#','#########')
  assert.equal(aimed(hid),null)
  const aside=arena('#########','#P......#','#.....g.#','#########')
  assert.equal(aimed(aside),null,'not under the crosshair')
})
test('the nail gun is quicker but runs out, then the stapler comes back',()=>{
  const s=arena('#########','#P......#','#########')
  step(s,{...idle,gun:1},.05);assert.equal(s.p.gun,1)
  s.p.ammo=3
  run(s,{fire:true},2)
  assert.equal(s.p.ammo,0);assert.equal(s.p.gun,0);assert.equal(s.msg,'Naelad otsas')
})
test('a biter chases and bites, a shooter shoots from afar, and health running out ends the run',()=>{
  const s=arena('##########','#P......g#','##########')
  run(s,{},3)
  assert.ok(s.foes[0].x<3,'came over');assert.ok(s.p.hp<maxHp,'bit')
  const far=arena('##########','#P.....s.#','##########')
  run(far,{},2,()=>.99);assert.equal(far.p.hp,maxHp,'missed')
  run(far,{},2,()=>0);assert.ok(far.p.hp<maxHp,'hit')
  run(far,{},60,()=>0)
  assert.equal(far.phase,'dead');assert.equal(far.p.hp,0)
  const hp=far.p.hp;run(far,{forward:1},1);assert.equal(far.p.hp,hp,'nothing moves after the end')
  const again=next(far);assert.equal(again.phase,'play');assert.equal(again.p.hp,maxHp);assert.equal(again.score,0)
})
test('coffee heals only a hurt player, nails fill the nail gun',()=>{
  const s=arena('#######','#Phha.#','#######')
  run(s,{forward:.2},.6)
  assert.ok(!s.items[0].taken,'full health leaves the coffee')
  s.p.hp=60;run(s,{forward:1},1)
  assert.ok(s.items.filter(i=>i.kind==='h').every(i=>i.taken));assert.equal(s.p.hp,maxHp)
  assert.ok(s.items[2].taken);assert.equal(s.p.ammo,35)
})
test('the exit door clears a level and the next one keeps health, nails and score',()=>{
  const s=arena('#####','#P.X#','#####')
  s.score=300;s.p.hp=70
  run(s,{forward:1},1)
  assert.equal(s.phase,'clear');assert.equal(s.score,300+500+70)
  const two=next(s)
  assert.equal(two.n,1);assert.equal(two.name,'Tallinna tunnelid');assert.equal(two.p.hp,70);assert.equal(two.score,870)
  two.p.x=22.5;two.p.y=13.5;two.p.a=0;two.foes.length=0
  run(two,{forward:1},1)
  assert.equal(two.phase,'won')
  assert.equal(next(two).n,0)
})
test('the browser keeps the best score, ignoring junk',()=>{
  assert.equal(readBest(null),0);assert.equal(readBest('abc'),0);assert.equal(readBest('-5'),0);assert.equal(readBest('1200'),1200)
  assert.equal(better('1200',900),1200);assert.equal(better('1200',1500.4),1500);assert.equal(better('x',NaN),0)
})
