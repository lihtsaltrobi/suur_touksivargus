// B1283: the town's small stories (public/story-props-rules.js, story-props.js): how much each kind of house and
// district gets, which stories each season brings, the doors' things keeping clear of the windows and utilities, the
// yards', racks' and windows' plans, the shapes' budgets and LOD, and that it is all the same in every game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STORY,PAINTS,AMOUNTS,LEAN,BALCONY,STREET,amountsOf,storyKind,leanOf,pick,doorPlan,besideDoor,boardSpot,balconyPlan,
  windowsOf,windowPlan,lightsOf,yardPlan,laundryPieces,rackPlan,rackAt,rackRoom,keepsClear,lostThing,farAt,matDepth} from '../public/story-props-rules.js'
import {keepClear,fits} from '../public/utility-rules.js'
import {RANGES} from '../public/facade-kits-rules.js'
import {look,plan,seedOf} from '../public/housing-rules.js'
import {facades} from '../public/facades.js'
import {houseStories,bike,rack,cart,sofa,cupboard,wasteBin,bottleBag,washingLine,sandpit,snowman,leafPile,lost,frame} from '../public/story-props.js'
import {frameOf} from '../public/street-bins-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const rect=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
// A kits collector that keeps every part with its corners (the box from its middle and axes, facade-kits.js solid).
function recorder(tags=['tallinn']){
  const boxes=[]
  const corners=(o,X,Y,Z,w,h,d)=>{const out=[];for(const a of [-.5,.5])for(const b of [-.5,.5])for(const c of [0,1])out.push([0,1,2].map(i=>o[i]+X[i]*a*w+Y[i]*b*h+Z[i]*c*d));return out}
  return {boxes,places:[],wall:[],entrances:[],tags:()=>tags,house(){},get count(){return boxes.length},
    frame(){return true},
    slab(x,y,z,n,w,h,d,colour,opts={}){
      const out=opts.out||.006,o=[x+n[0]*out,y-h/2,z+n[1]*out]
      boxes.push({x,y,z,n,w,h,d,colour,opts,corners:corners([o[0],y,o[2]],[n[1],0,-n[0]],[0,1,0],[n[0],0,n[1]],w,h,d)});return true
    },
    solid(c,X,Y,Z,w,h,d,colour,opts={}){
      const o=[c[0]-Z[0]*d/2,c[1]-Z[1]*d/2,c[2]-Z[2]*d/2]
      boxes.push({x:c[0],y:c[1],z:c[2],X,Y,Z,w,h,d,colour,opts,solid:true,corners:corners(o,X,Y,Z,w,h,d)});return true
    }}
}
const typed=(type,line,more={})=>({...look(type,seedOf(line[0])),...plan(line),front:s=>s.nz<0?0:10,...more})
function draw(type,line,h,tags){
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const k=recorder(tags)
  facades(k).add(line,0,h,undefined,[],undefined,undefined,typed(type,line))
  return k
}
const mats=new Set(PAINTS.mats),mail=new Set(PAINTS.mail)

test('B1283 how much each kind of house and district gets: blocks of flats the most, offices little, the Old Town no junk',()=>{
  assert.equal(storyKind({type:'panel9'}),'panel');assert.equal(storyKind({type:'woodhouse'}),'wood');assert.equal(storyKind({style:4}),'office')
  assert.ok(amountsOf({type:'panel9'}).balcony>0&&amountsOf({type:'khrushchovka'}).yard===1)
  assert.ok(!amountsOf({style:4}).balcony&&!amountsOf({style:4}).lights,'an office: a mat at most')
  assert.deepEqual(amountsOf({style:12}),{},'a works: none')
  for(const k of Object.keys(AMOUNTS))for(const v of Object.values(AMOUNTS[k].door||{}))assert.ok(v>=0&&v<=1)
  const lasna=leanOf(['tallinn','lasnamae'],'junk'),kopli=leanOf(['tallinn','pohja','kopli'],'junk'),old=leanOf(['tallinn','kesklinn','vanalinn'],'junk')
  assert.ok(lasna>1.4&&kopli>1.4,'Kopli and Lasnamäe the most');assert.equal(old,0,'no junk in the Old Town')
  assert.ok(leanOf(['tallinn','kesklinn'],'yard')<leanOf(['tallinn','mustamae'],'yard'))
  assert.equal(leanOf([],'yard'),1);assert.ok(Object.values(LEAN).every(l=>Object.values(l).every(v=>v>=0&&v<2)))
  assert.equal(pick({a:0,b:1},.3),'b');assert.equal(pick({},.5),null);assert.equal(pick({a:1,b:1},.99),'b')
})

test('B1283 the seasons: skis and a sled in winter, flowers in summer, lights only in winter, open windows never then',()=>{
  const cols=Array.from({length:8},(_,k)=>({u:3+k*6.6,w:1.25}))
  const by=season=>balconyPlan(cols,9,{season,share:1,seed:7}).map(b=>b.what)
  const winter=by('winter'),summer=by('summer')
  assert.ok(winter.length===64&&summer.length===64,'share 1: every balcony')
  assert.ok(!winter.includes('flowers')&&winter.includes('skis')&&winter.includes('sled'))
  assert.ok(!summer.includes('skis')&&!summer.includes('sled')&&summer.includes('flowers')&&summer.includes('wash')&&summer.includes('bike'))
  assert.equal(balconyPlan(cols,9,{season:'summer',share:0}).length,0)
  const some=balconyPlan(cols,9,{season:'summer',share:.3,seed:3}).length
  assert.ok(some>8&&some<35,`about a third of them (${some})`)
  for(const b of balconyPlan(cols,9,{season:'summer',share:1}))assert.ok(b.j>=1&&b.j<9,'from the first floor up')
  const windows=Array.from({length:40},(_,k)=>({u:1+k*.9,y:1+(k%5)*2.8,w:1.2,h:1.4,j:k%5}))
  const w=windowPlan(windows,{season:'winter',lights:.6,open:.6,most:40}),s=windowPlan(windows,{season:'summer',lights:.6,open:.6,most:40})
  assert.ok(w.length>0&&w.every(o=>o.what==='candles'||o.what==='string'))
  assert.ok(s.length>0&&s.every(o=>(o.what==='tilt'||o.what==='open')&&o.j>0),'open windows in summer, none on the ground floor')
  assert.ok(windowPlan(windows,{season:'winter',lights:.6,most:3}).length<=3)
  const yards=season=>Array.from({length:60},(_,k)=>yardPlan({type:'panel9',season,len:60,lean:1.4,junk:1.4,seed:k})).flat()
  const ws=yards('winter'),ss=yards('summer'),as=yards('autumn')
  assert.ok(ws.some(i=>i.what==='snowman')&&!ss.some(i=>i.what==='snowman')&&!as.some(i=>i.what==='snowman'))
  assert.ok(as.some(i=>i.what==='pile')&&!ws.some(i=>i.what==='pile')&&!ss.some(i=>i.what==='pile'))
  assert.ok(!ws.some(i=>i.what==='sandpit'&&i.toys),'no toys out in winter')
  assert.ok(ss.filter(i=>i.what==='laundry'&&i.washing).length>ws.filter(i=>i.what==='laundry'&&i.washing).length,'washing out more in summer')
  for(const k of Object.keys(BALCONY))assert.ok(['winter','spring','summer','autumn'].includes(k))
  assert.ok(lostThing(1,2,'winter').share>lostThing(1,2,'summer').share,'gloves lost in the cold')
})

test('B1283 a yard: the blocks get it all, gardens a line and the seasons, the rest nothing; slots behind the wall',()=>{
  const all=Array.from({length:80},(_,k)=>yardPlan({type:'khrushchovka',season:'summer',len:50,seed:k})).flat()
  for(const what of ['waste','laundry','sandpit'])assert.ok(all.some(i=>i.what===what),what)
  assert.ok(all.filter(i=>i.what==='waste').some(i=>i.junk==='sofa')&&all.some(i=>i.junk==='cupboard')&&all.some(i=>i.junk==='bag'))
  for(const i of all)for(const [a,o] of i.slots)assert.ok(o>=4&&o<=15&&Math.abs(a)<=25+3,'behind the wall, along it')
  const gardens=Array.from({length:80},(_,k)=>yardPlan({type:'woodhouse',season:'winter',len:12,seed:k})).flat()
  assert.ok(gardens.length&&gardens.every(i=>i.what==='laundry'||i.what==='snowman'),'a garden: no bins or sandpit')
  assert.deepEqual(yardPlan({type:'newbuild',len:50}),[]);assert.deepEqual(yardPlan({type:'panel9',len:12}),[],'too short a wall')
  assert.deepEqual(yardPlan({type:'panel9',len:60,lean:0,junk:0}),[],'none where the district has none (the Old Town)')
  assert.deepEqual(yardPlan({type:'panel9',season:'winter',len:60,seed:5}),yardPlan({type:'panel9',season:'winter',len:60,seed:5}),'the same in every game')
  for(let seed=0;seed<20;seed++){
    const list=laundryPieces(4.7,seed)
    for(const p of list)assert.ok(p.at-p.w/2>=0&&p.at+p.w/2<=4.7&&p.line>=0&&p.line<3)
    for(const p of list)for(const q of list)if(p!==q&&p.line===q.line)assert.ok(Math.abs(p.at-q.at)>=(p.w+q.w)/2+.1,'no two pieces on one peg')
  }
})

test('B1283 the doors: mats, mailboxes and boards by kind; mailboxes clear of the windows and utilities, boards on the shaft',()=>{
  const A=AMOUNTS.panel.door
  assert.deepEqual(doorPlan('gate',A,1,1),{mat:false,mail:false,board:false},'no mat at a hall gate')
  assert.equal(doorPlan('porch',{board:1},1,1).board,false,'no notice board on a wooden house')
  let mats=0
  for(let s=0;s<200;s++)if(doorPlan('stair',A,1,s).mat)mats++
  assert.ok(mats>110&&mats<170,`about 70% (${mats})`)
  assert.deepEqual(doorPlan('stair',A,1,42),doorPlan('stair',A,1,42))
  const storeys=[0,1,2,3].map(j=>({low:j*2.8,high:(j+1)*2.8,strip:18,bays:6}))
  const door={u:10,w:2.8,top:12},rects=keepClear(20,{storeys,doors:[door]})
  const M=STORY.mail,u=besideDoor(rects,door,{w:M.cols*M.w,y0:M.y-.06,y1:M.y+M.rows*M.h+.06},1)
  if(u!=null){
    assert.ok(Math.abs(u-door.u)>=door.w/2+.12+M.cols*M.w/2-1e-9,'beside, not on, the stairwell')
    const hard=rects.filter(r=>r[4]!=='door')
    assert.ok(fits(hard,u-M.cols*M.w/2,u+M.cols*M.w/2,M.y,M.y+M.rows*M.h),'clear of the windows and the house number')
  }
  const blocked=[[0,20,0,3,'window']]
  assert.equal(besideDoor(blocked,door,{w:.9,y0:1,y1:1.7},1),null,'nowhere: none')
  assert.ok(Math.abs(boardSpot(2.5,1.2,1))+STORY.board.w/2<=2.5/2,'on the shaft\'s face');assert.equal(boardSpot(1.5,1.2,1),null)
  assert.ok(keepsClear(0,0,.5,{doors:[{x:10,z:0}]}));assert.ok(!keepsClear(0,0,.5,{doors:[{x:2,z:0}]}),'not before a door')
  assert.ok(!keepsClear(0,0,.5,{stops:[{x:5,z:0}]}),'not at a bus stop');assert.ok(!keepsClear(0,0,.5,{crossings:[{p:[3,0],way:{width:8}}]}),'nor a crossing')
})

test('B1283 drawn with the houses: a panel block\'s doors, balconies and windows, none in its windows\' way',()=>{
  const k=draw('panel9',rect(60,12),25,['tallinn','lasnamae'])
  assert.ok(k.entrances.length>=2,'its stairwells recorded for the yards to keep clear of')
  const found=k.boxes.filter(b=>mats.has(b.colour)&&!b.solid&&b.h<.05)
  assert.ok(found.length>=1,'a doormat or more')
  for(const m of found){
    assert.ok(m.y>0&&m.y<.3,'on the landing');assert.ok(k.entrances.some(e=>Math.hypot(e.x-m.x,e.z-m.z)<2.5),'at a door')
  }
  // Every season brings its own, and a house without one stays bare.
  const seasonal=season=>{
    const kk=recorder(['tallinn','lasnamae']),line=rect(60,12)
    globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
    const f=facades(kk);f.add(line,0,25,undefined,[],undefined,undefined,typed('panel9',line))
    return kk
  }
  assert.ok(seasonal().boxes.length>200)
  const office=draw('functionalist',rect(30,11),14,['tallinn','kesklinn','vanalinn'])
  assert.ok(office.boxes.length>0)
})

test('B1283 houseStories by season: lights lit after dark in winter, flowers in summer, the same twice',()=>{
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const line=rect(60,12),plain=line.slice(0,-1),house=typed('panel9',line)
  // The walls as utilities.js houseUtilities returns them: one long wall with two balcony columns.
  const sides=[{i:0,a:{x:0,y:0},b:{x:60,y:0},len:60,tx:1,tz:0,nx:0,nz:-1}]
  const storeys=Array.from({length:9},(_,j)=>({low:j*2.8,high:(j+1)*2.8,strip:18,bays:18}))
  const walls=()=>new Map([[sides[0],{columns:[{u:15,w:1.5,depth:1.15,rail:1.1},{u:40,w:1.5,depth:1.15,rail:1.1}],dishes:[],rects:keepClear(60,{storeys})}]])
  const h={look:{type:'panel9'},plain,y:0,floors:9,rise:2.8,doors:[{i:0,u:30,w:2.8,top:26,kind:'stair',out:.16,dw:1.2,sw:2.5,step:.1}],ground:18,upper:18}
  const run=season=>{const k=recorder(['tallinn','lasnamae']);houseStories(k,h,{sides,walls:walls()},season);return k}
  const winter=run('winter'),summer=run('summer')
  const lit=winter.boxes.filter(b=>b.opts.lit===2)
  assert.ok(lit.length>0,'Christmas lights in winter, LAMP-lit (night only)');assert.equal(summer.boxes.filter(b=>b.opts.lit===2).length,0)
  assert.ok(summer.boxes.some(b=>PAINTS.flowers.includes(b.colour))||summer.boxes.some(b=>PAINTS.wash.includes(b.colour))||summer.boxes.some(b=>PAINTS.frames.includes(b.colour)),'something on a balcony in summer')
  assert.ok(!winter.boxes.some(b=>PAINTS.flowers.includes(b.colour)&&b.h<.11),'no flowers in winter')
  assert.deepEqual(run('winter').boxes.map(b=>[b.x,b.y,b.z,b.colour]),winter.boxes.map(b=>[b.x,b.y,b.z,b.colour]),'the same in every game')
  assert.equal(houseStories(recorder(),{...h,look:{style:12}},{sides,walls:walls()},'winter'),0,'a works: none')
  // The lights stay in their window.
  for(const o of [{u:5,y:4,w:1.2,h:1.4,what:'string'},{u:5,y:4,w:1.2,h:1.4,what:'candles'}])for(const b of lightsOf(o)){
    assert.ok(Math.abs(b.u-o.u)<=o.w/2&&b.y>o.y&&b.y<o.y+o.h,o.what)
  }
  const list=windowsOf(60,storeys,keepClear(60,{storeys,doors:[{u:30,w:2.8,top:26}]}))
  assert.ok(list.length>50&&list.every(o=>Math.abs(o.u-30)>1.4+o.w/2-.05),'no window story in the stairwell')
})

test('B1283 the shapes: within their budgets, on the ground, small parts going near and none after the walls',()=>{
  const k=recorder(),f=frame([0,0,0],1,0),count=fn=>{const n=k.boxes.length;fn();return k.boxes.length-n}
  const budget={bike:count(()=>bike(k,f,'#123456')),stripped:count(()=>bike(k,f,'#123456',{front:false})),cart:count(()=>cart(k,f)),tipped:count(()=>cart(k,f,true)),
    sofa:count(()=>sofa(k,f,'#6b4a37')),cupboard:count(()=>cupboard(k,f)),bin:count(()=>wasteBin(k,f,0)),bag:count(()=>bottleBag(k,f)),
    line:count(()=>washingLine(k,f,true,3)),sandpit:count(()=>sandpit(k,f,true,4)),snowman:count(()=>snowman(k,f,5)),pile:count(()=>leafPile(k,f,true,6)),
    glove:count(()=>lost(k,0,.9,0,lostThing(0,0))),rack:count(()=>rack(k,{x:0,z:0,tx:1,tz:0,nx:0,nz:1,len:3*STORY.rack.step},0,rackPlan(3,1)))}
  const most={rack:200,line:50,bike:30,stripped:30,cart:25,snowman:30}
  for(const [what,n] of Object.entries(budget))assert.ok(n>0&&n<=(most[what]||20),`${what}: ${n} parts`)
  for(const b of k.boxes){
    assert.ok(b.corners.flat().every(Number.isFinite))
    assert.ok(Math.min(...b.corners.map(c=>c[1]))>=-.06,'nothing sinks into the ground')
    assert.ok(b.opts.far>=1)
  }
  // A stripped bike rests on its fork: the front of it touches the ground.
  const s=recorder();bike(s,f,'#123456',{front:false})
  assert.ok(Math.min(...s.boxes.flatMap(b=>b.corners.filter(c=>c[0]>.3).map(c=>c[1])))<.06,'its fork down on the ground')
  // LOD: a part set to go at m metres goes there at the best tier and never later than the walls.
  assert.ok(Math.abs(farAt(35)*35-RANGES[0]*.93)<1e-9);assert.equal(farAt(500),1)
  assert.ok(farAt(35)>farAt(60)&&farAt(60)>farAt(85))
})

test('B1283 the street: racks need a wide pavement, are never empty, have stripped bikes and cut locks; all of it seeded',()=>{
  assert.ok(rackRoom(3.6));assert.ok(!rackRoom(2.5),'a narrow pavement keeps its walkers\' room')
  const states=Array.from({length:300},(_,k)=>rackPlan(3,k,1.5)).flat().map(s=>s.state)
  for(const s of ['bike','oneWheel','lock','empty'])assert.ok(states.includes(s),s)
  for(let k=0;k<100;k++)assert.ok(rackPlan(2,k).some(s=>s.state==='bike'),'a rack is never left bare')
  assert.ok(Array.from({length:300},(_,k)=>rackPlan(3,k,0)).flat().every(s=>s.state!=='oneWheel'),'no stripped bikes where no junk is')
  const way={width:10,line:[[0,0],[100,0]]},f=frameOf([way],30,-8),q=rackAt(f,0,3.6,3)
  assert.ok(Math.abs(q.z)>=5+STORY.rack.walk-1e-9&&Math.abs(q.z)<=5+3.6,'at the pavement\'s outer band, the walkers\' room by the kerb')
  assert.equal(q.len,3*STORY.rack.step)
  assert.deepEqual(rackPlan(3,9),rackPlan(3,9))
  for(const k of Object.keys(STREET.gloves))assert.ok(STREET.gloves[k]>=0)
})

test('B1283 wired in: houses after their utilities, the street after its utilities and before the pads; no brands',()=>{
  assert.match(read('facade-walls.js'),/houseStories\(kits,hu,(walled=)?houseUtilities\(kits,hu\)\)/)
  const road=read('street-side.js')
  assert.ok(road.indexOf('streetUtilities(t,inside,distance)')<road.indexOf('streetStories(t,inside,distance)')&&road.indexOf('streetStories(t,inside,distance)')<road.indexOf('contactPads(t)'))
  assert.match(read('street-stories.js'),/t\.props\.push\(propSlab/);assert.match(read('street-stories.js'),/utilityPads/)
  assert.doesNotMatch(read('story-props-rules.js')+read('story-props.js')+read('street-stories.js'),/Rimi|Selver|Maxima|Prisma|Coop|Lidl|Konsum/i)
})
test('B1964: a doormat fits on the step or is left out',()=>{
  assert.equal(matDepth(),STORY.mat.d);assert.equal(matDepth(0),0);assert.equal(matDepth(.3),0)
  for(let d=0;d<2;d+=.05){const k=matDepth(d);assert.ok(k===0||k>=.35&&STORY.mat.out-STORY.mat.d/2+k<=d,d+' '+k)}
})
