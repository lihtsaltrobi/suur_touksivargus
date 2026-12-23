// B1267: falling leaves and the litter on the ground (leaves-rules.js, leaves.js, litter.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {share,palette,palettes,birchPalette,sheds,shapeOf,windy,perTree,cap,caps,reach,high,rate,sink,spawn,fly,land,lie,shown,rest,fade,
  kick,kickReach,throwRate,hash,underTrees,alongKerbs,litterShare,wetDark,cellOf,LITTER} from '../public/leaves-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
let r=0;const rand=()=>(r=(r*9301+49297)%233280)/233280

test('autumn sheds, summer a few green ones, winter and spring none', () => {
  assert.equal(share('autumn'),1);assert.ok(share('summer')>0&&share('summer')<.2)
  assert.equal(share('winter'),0);assert.equal(share('spring'),0)
  assert.deepEqual(palette('winter'),[]);assert.deepEqual(palette('spring'),[])
  assert.equal(palette('autumn','birch'),birchPalette)
  const hue=c=>{const R=c>>16,G=c>>8&255,B=c&255;return {R,G,B}}
  assert.ok(palette('summer').every(c=>{const {R,G}=hue(c);return G>=R*.9}),'summer leaves are green')
  assert.ok(palettes.autumn.some(c=>{const {R,G}=hue(c);return R>2*G}),'a red one in autumn')
  assert.ok(palettes.autumn.some(c=>{const {R,G,B}=hue(c);return R>200&&G>150&&B<80}),'a yellow one in autumn')
  assert.equal(rate({season:'winter',trees:40}),0);assert.equal(rate({season:'spring',trees:40,wind:2}),0)
  assert.ok(rate({season:'summer',trees:40})<rate({season:'autumn',trees:40})/5)
})

test('more in the wind and a little more in rain, never more than the cap renews', () => {
  assert.equal(windy(.45),0);assert.equal(windy(2),1)
  const calm=perTree({season:'autumn',wind:.45}),storm=perTree({season:'autumn',wind:1.8}),wet=perTree({season:'autumn',wind:.45,rain:.8})
  assert.ok(storm>3*calm,'windy weather brings more');assert.ok(wet>calm)
  assert.ok(rate({season:'autumn',wind:2,trees:500})<=cap(0)/12)
  assert.ok(rate({season:'autumn',wind:1,trees:10})<rate({season:'autumn',wind:1,trees:20}))
})

test('fewer on a low graphics setting, and none high over the streets', () => {
  assert.equal(cap(0),600);assert.ok(caps.every((c,i)=>!i||c<caps[i-1]));assert.ok(cap(2)<cap(0)&&cap(9)===caps[4])
  assert.ok(reach(2)<reach(0))
  assert.equal(high(2),1);assert.equal(high(30),1);assert.equal(high(60),0);assert.ok(high(45)>0&&high(45)<1)
  assert.equal(rate({season:'autumn',trees:30,height:70}),0)
})

test('conifers and bushes keep theirs; a tree drops leaves of one shape', () => {
  assert.ok(sheds('broadleaf')&&sheds('birch'));assert.ok(!sheds('spruce')&&!sheds('bush'))
  assert.equal(shapeOf('birch',3,4),0)
  const s=shapeOf('broadleaf',10,20);assert.ok(s>=1&&s<=3);assert.equal(shapeOf('broadleaf',10,20),s)
})

test('one falls from the crown, swirls, drifts with the wind and lies down; faster in rain', () => {
  const fall=(rain,wind=.45,breeze=[0,0])=>{
    r=7;const l=spawn(rand,{x:0,z:0,width:1,top:7},{season:'autumn',y:10,breeze})
    assert.ok(l.y>=13.4&&l.y<=16.4,'in the crown');assert.ok(Math.hypot(l.x,l.z)<=2.3)
    const y0=l.y;let t=0,swing=0
    while(!l.down&&t<40){fly(l,1/30,t,breeze,{rain,wind});swing=Math.max(swing,Math.abs(l.rx));land(l,10);t+=1/30}
    assert.ok(l.down,'it lands');assert.ok(Math.abs(l.y-10.02)<1e-9);assert.equal(l.vy,0)
    return {t,x:l.x,z:l.z,swing,y0}
  }
  const dry=fall(0),wet=fall(.8)
  assert.ok(wet.t<dry.t*.6,`rain brings them down faster (${wet.t.toFixed(1)} s vs ${dry.t.toFixed(1)} s)`)
  assert.ok(dry.swing>.3,'it rocks as it glides')
  assert.ok(sink(.8)>sink(0)*1.8)
  const calm=fall(0,.45,[.4,.15]),gale=fall(0,1.8,[2.2,.8])
  assert.ok(gale.x>calm.x+4,'a strong wind carries them further');assert.ok(gale.x>0&&gale.z>0)
  // The same path at any frame rate, near enough.
  const at=(dt)=>{r=3;const l=spawn(rand,{x:0,z:0,width:1,top:7},{y:0});for(let t=0;t<2;t+=dt)fly(l,dt,t,[1,0]);return l}
  const a=at(1/30),b=at(1/144);assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.15)
})

test('it lies a while, shrinks away and goes', () => {
  r=1;const l=spawn(rand,{x:0,z:0,width:1,top:6},{y:0});l.y=0;land(l,0)
  assert.equal(shown(l),l.size);let t=0
  while(lie(l,.1))t+=.1
  assert.ok(Math.abs(t-rest)<.2);l.left=fade/2;assert.ok(Math.abs(shown(l)-l.size/2)<1e-9)
})

test('a passing car or a running player kicks leaves up and along', () => {
  const leaf=()=>{r=5;const l=spawn(rand,{x:0,z:0,width:1,top:6},{y:0});l.x=1;l.z=0;l.y=.02;l.down=true;return l}
  const car={x:0,z:0,vx:0,vz:12},slow={x:0,z:0,vx:0,vz:2}
  let l=leaf();assert.ok(!kick(l,slow),'not a car crawling by');assert.ok(l.down)
  l=leaf();assert.ok(kick(l,car));assert.ok(!l.down&&l.vy>1&&l.vz>3&&l.vx>0,'up, along and out of the way')
  l=leaf();l.x=6;assert.ok(!kick(l,car),'too far')
  const near=leaf(),edge=leaf();edge.x=kickReach({speed:12})*.8;kick(near,car);kick(edge,car)
  assert.ok(near.vy>edge.vy,'the closer the harder')
  const run={x:0,z:0,vx:0,vz:5,foot:true},foot=leaf();foot.x=.5
  assert.ok(kick(foot,run));assert.ok(foot.vy<l.vy+3&&foot.vy>.2)
  assert.ok(kickReach({foot:true})<kickReach({speed:5}))
  // A kicked leaf rides the wake up before it flutters down.
  l=leaf();kick(l,car);let top=l.y;for(let t=0;t<2;t+=1/30){fly(l,1/30,t,[0,0]);top=Math.max(top,l.y)}
  assert.ok(top>.7,'up to '+top.toFixed(2)+' m')
  assert.equal(throwRate({speed:12,lying:0}),0);assert.equal(throwRate({speed:2,lying:30}),0)
  assert.ok(throwRate({speed:14,lying:30})>throwRate({speed:6,lying:30}));assert.ok(throwRate({speed:14,lying:30})>throwRate({speed:14,lying:4}))
  assert.ok(throwRate({speed:6,lying:30,foot:true})>0)
})

test('the litter: the same for everybody, under the trees and along the kerbs, by season', () => {
  assert.equal(hash(1.5,2,3),hash(1.5,2,3));assert.notEqual(hash(1.5,2,3),hash(1.5,2,4))
  let lo=1,hi=0;for(let i=0;i<500;i++){const h=hash(i*1.7,-i*.3,1);lo=Math.min(lo,h);hi=Math.max(hi,h)}
  assert.ok(lo>=0&&lo<.02&&hi<1&&hi>.98)
  const trees=[[0,0,1,'broadleaf'],[30,0,1,'birch'],[60,0,1,'spruce']]
  const autumn=underTrees(trees,'autumn')
  assert.equal(autumn.length,2*LITTER.perTree,'none under the spruce')
  assert.deepEqual(autumn,underTrees(trees,'autumn'),'deterministic')
  assert.ok(autumn.every(s=>Math.hypot(s.x-Math.round(s.x/30)*30,s.z)<4.5),'under the crown')
  assert.ok(autumn.filter(s=>Math.abs(s.x-30)<5).filter(s=>s.cell===0).length>.7*LITTER.perTree,'birch leaves under the birch')
  assert.equal(underTrees(trees,'winter').length,0);assert.equal(underTrees(trees,'spring').length,0)
  assert.ok(underTrees(trees,'summer').length<autumn.length/5&&litterShare.summer>0)
  assert.equal(underTrees(trees,'autumn',x=>x<15).length,LITTER.perTree,'not on another tile')
  assert.ok(underTrees(trees,'autumn',()=>true,10).length===10,'capped')
  const woods=Array.from({length:400},(_,i)=>[i*7%300,Math.floor(i/43)*9,1,'broadleaf']),thin=underTrees(woods,'autumn',()=>true,4000)
  assert.ok(thin.length<=4000&&thin.length>=400*10*.9,'a wood spreads it thinner, every tree some')
  assert.ok(new Set(thin.map(s=>Math.round(s.z/9))).size>=9,'not only the first trees')
  const way={line:[[0,0],[200,0]],width:8}
  const leafy=alongKerbs([way],'autumn',{walk:()=>3,near:()=>3}),bare=alongKerbs([way],'autumn',{walk:()=>3,near:()=>0})
  assert.ok(leafy.length>3*bare.length&&bare.length>0,'gathers where trees are close: '+leafy.length+' vs '+bare.length)
  const gutter=leafy.filter(s=>Math.abs(s.z)<4),pave=leafy.filter(s=>Math.abs(s.z)>4)
  assert.ok(gutter.every(s=>Math.abs(s.z)>=4-.46&&Math.abs(s.z)<=4-.11),'in the gutter, inside the kerb')
  assert.ok(pave.length>0&&pave.every(s=>Math.abs(s.z)>=4.24&&Math.abs(s.z)<=5.01),'on the pavement edge')
  assert.ok(gutter.length>pave.length,'most in the gutter')
  assert.ok(leafy.some(s=>s.z>0)&&leafy.some(s=>s.z<0),'both sides')
  assert.ok(alongKerbs([way],'autumn',{walk:()=>0,near:()=>3}).every(s=>Math.abs(s.z)<4),'no pavement, only the gutter')
  assert.equal(alongKerbs([way],'winter',{near:()=>3}).length,0)
  assert.deepEqual(leafy,alongKerbs([way],'autumn',{walk:()=>3,near:()=>3}))
  assert.equal(cellOf(3.9,-.1),'0,-1')
})

test('wet leaves are darker', () => {
  assert.equal(wetDark(0),1);assert.ok(wetDark(1)<.65&&wetDark(1)>.5);assert.equal(wetDark(3),wetDark(1))
})

test('wired in: one instanced draw for the air, one mesh a tile for the litter, off indoors and in minigames', () => {
  const air=read('leaves.js'),ground=read('litter.js')
  assert.ok(air.includes('new T.InstancedMesh(')&&!/new T\.Mesh\(/.test(air))
  assert.ok(/w\.game\|\|p\.room!=='city'/.test(air),'not in a minigame or another room')
  assert.ok(air.includes('eyeHeight>60'),'none high above')
  assert.ok(ground.includes('t.leafCells=cells')&&ground.includes('LITTER.fade'))
  assert.ok(read('road-art.js').includes('yield* litter(t)'))
  assert.ok(read('features.js').includes("import './leaves.js'"))
  assert.ok(read('grove.js').includes('[x,z,width,kind,y,h+2,colour]'),'the trees tell their kind, ground, height and crown colour (B1277)')
  assert.ok(air.includes('colour:q[6]'),'a leaf takes its tree\'s crown colour')
})

test('no vertex attribute is made of bytes in threes (B1837): Direct3D and WebGPU have no such format',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('litter.js'),/new T\.BufferAttribute\(a,4,true\)/)
  assert.match(read('citymodel.js'),/new T\.BufferAttribute\(col,4,true\)/)
})
