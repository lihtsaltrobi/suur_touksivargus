import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {KINDS,evergreen,form,fromTags,placeOf,settingOf,choose,rowKind,limit,most,grove as groveField,parkShare,CLEARING,
  understory,sapling,CAP,isFill,CLEAR,ROW,streetSpot,rowSeed,look,crownColour,autumn,leafColour,browned,bushColours,SNOW} from '../public/tree-rules.js'
import {tagsOf} from '../public/ads-rules.js'
import {plantings,SIDE,FOREST,PARK} from '../public/landcover-rules.js'
import {fill} from '../tools/greenery.mjs'
import {grove,quarter} from '../public/grove.js'
import {vergeDetails} from '../public/verges.js'
import {tints} from '../public/repeat-rules.js'
import {palette,sheds,shapeOf,spawn,underTrees} from '../public/leaves-rules.js'
import {walkWidth} from '../public/kerb-rules.js'

const rgb=c=>[c>>16&255,c>>8&255,c&255]
const count=list=>list.reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{})
const spots=(n,f)=>Array.from({length:n},(_,i)=>f(i*7.3%211-100,Math.floor(i/29)*6.1-90,i))

test('B1277: a mapped genus, species or leaf type chooses the species',()=>{
  assert.equal(fromTags({genus:'Tilia'}),'linden')
  assert.equal(fromTags({species:'Pinus sylvestris'}),'pine')
  assert.equal(fromTags({species:'Quercus robur'}),'oak')
  assert.equal(fromTags({'species:et':'Harilik pärn'}),'linden')
  assert.equal(fromTags({'species:et':'arukask'}),'birch')
  assert.equal(fromTags({genus:'Sorbus',leaf_type:'broadleaved'}),'rowan')
  assert.equal(fromTags({leaf_type:'needleleaved'}),'needle')
  assert.equal(fromTags({leaf_type:'broadleaved'}),'broad')
  assert.equal(fromTags({}),null)
  assert.equal(choose('broadleaf',{osm:'oak',setting:'street',place:'pinewood'}),'oak','the map wins over the place')
  for(const [x,z] of [[1,2],[30,40],[-70,9]]){
    assert.ok(evergreen(choose('broadleaf',{osm:'needle',x,z})))
    assert.ok(!evergreen(choose('spruce',{osm:'broad',setting:'park',x,z})))
  }
  assert.equal(choose('bush',{setting:'shore'}),'bush')
})

test('B1277: pine woods in Nõmme and Pirita, oaks and lindens in Kadriorg, willows on a shore, street rows of one kind',()=>{
  assert.equal(placeOf(tagsOf(['Harju maakond','Tallinn','Nõmme linnaosa'])),'pinewood')
  assert.equal(placeOf(tagsOf(['Harju maakond','Tallinn','Pirita linnaosa'])),'pinewood')
  assert.equal(placeOf(tagsOf(['Harju maakond','Tallinn','Kesklinna linnaosa','Kadrioru asum'])),'kadriorg')
  assert.equal(placeOf(tagsOf(['Harju maakond','Tallinn','Kesklinna linnaosa','Südalinna asum'])),'city')
  assert.equal(placeOf(tagsOf(['Harju maakond'])),'country')
  const bases=['spruce','broadleaf','birch','broadleaf','spruce']
  const mixOf=(setting,place)=>count(spots(400,(x,z,i)=>choose(bases[i%5],{setting,place,x,z})))
  const nomme=mixOf('forest','pinewood'),park=mixOf('park','pinewood')
  // A pine wood stays a forest: about 55 % pine, 30 % spruce, 15 % birch.
  const near=(n,share)=>Math.abs(n/400-share)<.08
  assert.ok(near(nomme.pine,.55)&&near(nomme.spruce,.3)&&near(nomme.birch,.15)&&Object.keys(nomme).length===3,'Nõmme woods: '+JSON.stringify(nomme))
  assert.ok(park.pine>150)
  const kadriorg=mixOf('park','kadriorg')
  assert.ok(kadriorg.oak+kadriorg.linden>220&&kadriorg.oak>60&&kadriorg.linden>60,JSON.stringify(kadriorg))
  const shore=mixOf('shore','city')
  assert.ok(shore.willow>150&&shore.willow>shore.birch,JSON.stringify(shore))
  const city=mixOf('park','city')
  assert.ok(['linden','maple','oak','spruce','birch'].every(k=>city[k]>10),'a city park mixes: '+JSON.stringify(city))
  assert.equal(settingOf({cover:FOREST,street:true}),'forest');assert.equal(settingOf({cover:PARK,street:true}),'street')
  assert.equal(settingOf({cover:PARK,shore:true}),'shore');assert.equal(settingOf({cover:PARK}),'park')
  // A street: every tree along it the street's one kind, whatever its base; the kind is a linden or a maple.
  const line=[[-80,0],[80,0]],seed=rowSeed(line)
  const row=new Set(spots(60,(x,z,i)=>choose(bases[i%5],{setting:'street',place:'city',x,z,row:seed})))
  assert.equal(row.size,1);assert.ok(['linden','maple'].includes([...row][0]))
  assert.equal(seed,rowSeed(line.map(p=>p.slice())),'every tile gets the same seed')
  assert.deepEqual(new Set(Array.from({length:40},(_,i)=>rowKind('city',i/40))),new Set(['linden','maple']))
  assert.deepEqual(new Set(Array.from({length:40},(_,i)=>rowKind('kadriorg',i/40))),new Set(['linden','oak']))
  // Deterministic: the same place, the same tree.
  assert.deepEqual(spots(50,(x,z)=>choose('broadleaf',{setting:'park',place:'city',x,z})),spots(50,(x,z)=>choose('broadleaf',{setting:'park',place:'city',x,z})))
})

test('B1277: a quarter keeps at most five species and a tile seven, a rare one taking the nearest kind',()=>{
  const all=KINDS.filter(k=>k!=='bush')
  const trees=[]
  all.forEach((k,i)=>{for(let n=0;n<=i;n++)trees.push([-100+n*3,-100+i*8,k])})
  trees.push([-60,-60,'bush'],[-61,-62,'bush'])
  limit(trees,quarter)
  const kinds=new Set(trees.map(q=>q[2]))
  assert.ok(kinds.size<=most.quarter,'kinds '+[...kinds])
  assert.ok(kinds.has('bush'),'bushes stay')
  // The two most common stay as they were; pine (rare here) went to spruce, rowan to birch where they are kept.
  assert.ok(kinds.has('willow')&&kinds.has('rowan'))
  // A tile of four quarters with all kinds each: at most seven over it.
  const tile=[]
  for(const [qx,qz] of [[-100,-100],[100,-100],[-100,100],[100,100]])all.forEach((k,i)=>{for(let n=0;n<3+i%4;n++)tile.push([qx+n*2,qz+i*5,k])})
  limit(tile,quarter)
  assert.ok(new Set(tile.map(q=>q[2])).size<=most.tile)
  const byQuarter=new Map();for(const q of tile){const k=quarter(q[0],q[1]);if(!byQuarter.has(k))byQuarter.set(k,new Set());byQuarter.get(k).add(q[2])}
  for(const s of byQuarter.values())assert.ok(s.size<=most.quarter)
  // So the draws stay one a species a quarter: grove() makes no more meshes than that.
  const g=new T.Group();grove(g,tile,()=>0,()=>{})
  assert.ok(g.children.length<=most.quarter*4,'draws '+g.children.length)
  dispose(g)
})

test('B1277: a park forest dense and layered, a city park sparse with clearings and groves',()=>{
  const forest=plantings('1'.repeat(SIDE*SIDE),-150,-150),park=plantings('8'.repeat(SIDE*SIDE),-150,-150)
  const tall=list=>list.filter(p=>p[2]!=='bush'&&!p[4])
  const under=forest.filter(p=>p[4]==='under')
  assert.ok(tall(forest).length>700)
  assert.ok(under.filter(p=>p[2]!=='bush').length>150&&under.filter(p=>p[2]==='bush').length>150,'young trees and bushes under the canopy')
  assert.ok(under.every(p=>p[2]==='bush'||p[3]<.7),'the young trees are small')
  assert.ok(under.every(([x,z])=>x>=-150&&x<150&&z>=-150&&z<150))
  assert.ok(forest.filter(p=>p[2]!=='bush').length>tall(park).length*8,'the forest far denser than the park')
  assert.ok(tall(park).length>15,'a park still has trees')
  // Clearings: a good share of the park has no trees at all; where there are, they stand in groves.
  let clear=0,cells=0
  for(let x=-145;x<150;x+=10)for(let z=-145;z<150;z+=10){cells++;if(!parkShare(x,z))clear++}
  assert.ok(clear>cells*.2&&clear<cells*.75,'clearings '+clear+'/'+cells)
  assert.ok(tall(park).every(([x,z])=>groveField(x,z)>=CLEARING-.02))
  const s=understory(3,4);assert.deepEqual(s,understory(3,4))
  // In winter no bare young sticks: half go, the rest are conifer saplings (pines in a pine wood).
  const young=spots(200,(x,z)=>sapling('birch','winter','pinewood',x,z))
  assert.ok(young.filter(k=>k===null).length>70&&young.filter(k=>k===null).length<130)
  assert.ok(young.every(k=>k===null||k==='pine'));assert.ok(spots(50,(x,z)=>sapling('oak','winter','city',x,z)).every(k=>k===null||k==='spruce'))
  assert.equal(sapling('birch','summer','city',1,2),'birch');assert.equal(sapling('spruce','winter','city',1,2),'spruce')
  // The canopy is capped as before B1277; the under-storey comes on top of it.
  assert.equal(CAP.canopy,1100);assert.ok(CAP.under>0)
})

test('B1277: the trees tools/greenery.mjs filled into a park are told from mapped ones',()=>{
  const park=[[[0,0],[200,0],[200,160],[0,160]]]
  for(const s of [11,13,15]){
    const filled=fill(park,s).map(([x,z])=>[Math.round(x),Math.round(z)])
    assert.ok(filled.length>50)
    assert.ok(filled.every(([x,z])=>isFill(x,z)),'spacing '+s)
  }
  const mapped=Array.from({length:300},(_,i)=>[i*3.37%200+.5,i*7.91%160+.5])
  assert.ok(mapped.filter(([x,z])=>isFill(x,z)).length<mapped.length*.2)
})

test('B1277: a street tree on the pavement moves out into the row; roads, pavements, paths and house fronts stay clear',()=>{
  const line=[[-150,0],[150,0]],half=4,walk=2
  assert.equal(streetSpot(10,1,line,half,walk),null,'on the carriageway')
  const moved=streetSpot(10,5,line,half,walk)
  assert.ok(moved.street);assert.equal(moved.x,10);assert.ok(Math.abs(moved.z-(half+walk+ROW))<1e-9)
  assert.deepEqual(streetSpot(10,-6.5,line,half,walk),{x:10,z:-(half+walk+ROW),street:true})
  assert.deepEqual(streetSpot(10,8,line,half,walk),{x:10,z:8,street:true})
  assert.deepEqual(streetSpot(10,40,line,half,walk),{x:10,z:40,street:false})
  // A tile: a street along z=0 (8 m wide), a path across at x=60, a house north of the street at z 12..30.
  const house={minX:-40,maxX:-10,minZ:12,maxZ:30,line:[[-40,12],[-10,12],[-10,30],[-40,30],[-40,12]]}
  const details=[['tree',-100,5],['tree',-91,-5.5],['tree',-82,7.2],['tree',-73,6],['tree',-64,-6],['tree',0,1],
    ['tree',-20,11.5],['tree',60.3,40],['tree',100,60],['tree',110,60]]
  const toLine=(l,x,z)=>{let best=Infinity;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],dx=l[i][0]-a,dz=l[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))}return best}
  const insideBox=(b,x,z,r)=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r
  const t={x:0,z:0,g:new T.Group(),ways:[{width:8,line},{width:2,line:[[60,10],[60,140]]}],rails:[],solids:[house],rides:[],sea:[],ponds:[],details,height:()=>0}
  vergeDetails(t,[],(b,x,z,r)=>insideBox(b,x,z,r),(l,x,z)=>toLine(l,x,z),()=>false)
  const trees=t.greens.at,edge=4+walkWidth(t.ways[0])+ROW
  const row=trees.filter(([x,z])=>Math.abs(z)<15)
  assert.equal(row.length,5,'the five by the street, not the one on the road nor the one at the house: '+JSON.stringify(trees))
  for(const [x,z] of row)assert.ok(x===-82?z===7.2:Math.abs(Math.abs(z)-edge)<1e-9,'in the row at '+x+','+z)
  assert.equal(new Set(row.map(q=>q[2])).size,1,'one kind along the street')
  for(const [x,z,k] of trees){
    assert.ok(toLine(line,x,z)>=edge-1e-9,'off the pavement')
    assert.ok(Math.abs(x-60)>1+CLEAR.mapped.path-.01||z<10,'off the path')
    assert.ok(!insideBox(house,x,z,CLEAR.mapped.house),'clear of the house front')
    assert.ok(KINDS.includes(k))
  }
  assert.ok(trees.some(([x,z])=>x>=99&&z>50),'a tree away from it all stays')
})

test('B1277: autumn crowns in the species\' colours, bare broadleaf trees with snow in winter, lighter in spring',()=>{
  assert.ok(look('broadleaf','winter').bare&&look('oak','winter').bare&&look('birch','winter').bare)
  assert.ok(!look('spruce','winter').bare&&!look('pine','winter').bare&&look('pine','winter').snow>0)
  assert.ok(!look('pine','autumn').turned&&look('maple','autumn').turned)
  for(const kind of ['birch','linden'])for(const c of autumn[kind]){const [r,g,b]=rgb(c);assert.ok(r>180&&g>140&&b<80,kind+' yellow')}
  assert.ok(autumn.maple.filter(c=>{const [r,g]=rgb(c);return r>1.8*g}).length>=3,'maples red and orange')
  for(const kind of KINDS){
    assert.equal(tints[kind].length,5,kind+' tints');assert.ok(form[kind])
    if(!evergreen(kind))assert.equal(autumn[kind].length,5)
    // Neighbours (different variants) differ in autumn.
    if(!evergreen(kind))assert.notEqual(crownColour(kind,'autumn',0,0xffffff),crownColour(kind,'autumn',1,0xffffff))
    assert.equal(crownColour(kind,'summer',2,tints[kind][2]),tints[kind][2])
  }
  assert.equal(crownColour('oak','winter',1,0xd9f5ff),0xffffff);assert.equal(crownColour('spruce','winter',1,0xd9f5ff),0xd9f5ff)
  const shape=(kind,season)=>{const g=new T.Group();grove(g,[[0,0,kind]],()=>0,()=>{},season);const m=g.children[0],a=m.geometry.attributes;return {g,m,a}}
  const mean=(a,pick=()=>true)=>{let r=0,gr=0,b=0,n=0;for(let i=0;i<a.color.count;i++)if(pick(i)){r+=a.color.getX(i);gr+=a.color.getY(i);b+=a.color.getZ(i);n++}return [r/n,gr/n,b/n,n]}
  for(const kind of ['broadleaf','birch','linden','maple','oak','rowan','willow']){
    const summer=shape(kind,'summer'),fall=shape(kind,'autumn'),winter=shape(kind,'winter'),spring=shape(kind,'spring')
    const crown=a=>i=>a.treeCrown.getX(i)===1
    // Summer: green crowns that take the tint; autumn: grey crowns the instance colour paints, the wood keeps its bark.
    const [r,g,b]=mean(summer.a,crown(summer.a));assert.ok(g>r&&g>b,kind+' green in summer')
    const [ar,ag,ab,n]=mean(fall.a,crown(fall.a));assert.ok(n>0&&Math.abs(ar-ag)<1e-6&&Math.abs(ag-ab)<1e-6,kind+' neutral crown in autumn')
    assert.ok([...fall.a.treeCrown.array].some(v=>v===0),kind+' the wood keeps its bark')
    const c=new T.Color();fall.m.getColorAt(0,c);assert.ok(c.r>c.b*1.5,kind+' autumn colour')
    // Winter: no green left, the snow on the upper sides.
    let green=0,white=0
    for(let i=0;i<winter.a.color.count;i++){const R=winter.a.color.getX(i),G=winter.a.color.getY(i),B=winter.a.color.getZ(i);if(G>R*1.25&&G>B*1.25)green++;if(R>.6&&G>.6&&B>.6)white++}
    assert.equal(green,0,kind+' bare in winter');assert.ok(white>6,kind+' snow on the branches')
    // Spring: a lighter crown.
    const lit=([r,g,b])=>r+g+b;assert.ok(lit(mean(spring.a,crown(spring.a)))>lit(mean(summer.a,crown(summer.a))),kind+' lighter in spring')
    for(const s of [summer,fall,winter,spring]){
      assert.equal(s.a.treeCrown.count,s.a.position.count)
      // The distant shape of every season and species, with the same attributes for the B1346 blend.
      s.m.userData.treeRange({x:250,z:0},false)
      assert.ok(s.m.geometry.attributes.position.count<s.a.position.count)
      s.m.userData.treeRange({x:105,z:0},false)
      assert.equal(s.m.geometry.attributes.treeCrown.count,s.m.geometry.attributes.position.count)
      dispose(s.g)
    }
  }
  const pine=shape('pine','winter'),[pr,pg]=mean(pine.a,i=>pine.a.treeCrown.getX(i)===1);assert.ok(pg>pr,'a pine stays green')
  // A full pine crown: over the top two fifths of the tree, about 2 m across each way at full size, not a disc.
  {
    const box=new T.Box3(),top=new T.Box3(),p=pine.a.position
    for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);box.expandByPoint(v);if(pine.a.treeCrown.getX(i)===1)top.expandByPoint(v)}
    const h=box.max.y,crownShare=(top.max.y-top.min.y)/h,radius=(top.max.x-top.min.x)/2*form.pine.wide
    assert.ok(crownShare>.33&&crownShare<.45,'crown share '+crownShare);assert.ok(radius>1.6&&radius<2.6,'crown radius '+radius)
  }
  assert.ok([...pine.a.color.array].some((v,i)=>i%3===0&&v>.6),'with a little snow');dispose(pine.g)
  // A bare tree reads from a street away: a twig mass in the crown, and far off a dark crown silhouette, not a stick.
  for(const kind of ['broadleaf','linden','oak','birch']){
    const w=shape(kind,'winter'),p=w.a.position,box=new T.Box3()
    for(let i=0;i<p.count;i++)box.expandByPoint(new T.Vector3().fromBufferAttribute(p,i))
    assert.ok(box.max.x-box.min.x>2.5,kind+' bare crown spreads '+(box.max.x-box.min.x))
    w.m.userData.treeRange({x:250,z:0},false)
    const far=w.m.geometry.attributes,dark=[]
    for(let i=0;i<far.position.count;i++)if(far.position.getY(i)>3.2)dark.push(far.color.getX(i)+far.color.getY(i)+far.color.getZ(i))
    assert.ok(dark.length>=40,kind+' far silhouette '+dark.length);assert.ok(dark.filter(v=>v<.3).length>dark.length/2,kind+' dark twig mass far off')
    dispose(w.g)
  }
  assert.deepEqual(bushColours([1,2],'winter'),[0x5e4c40,SNOW]);assert.deepEqual(bushColours([1,2],'summer'),[1,2])
})

test('B1277: leaves and litter match the crowns: birch and linden yellow, maple red, pine sheds none',()=>{
  assert.ok(!sheds('pine')&&sheds('linden')&&sheds('willow'))
  assert.equal(shapeOf('linden',1,2),3);assert.equal(shapeOf('oak',1,2),2);assert.equal(shapeOf('maple',1,2),1)
  assert.equal(palette('autumn','maple'),autumn.maple)
  let k=0;const rand=()=>(k=(k*9301+49297)%233280)/233280
  const own=autumn.maple[2],leaves=Array.from({length:200},()=>spawn(rand,{x:0,z:0,width:1,top:6,colour:own},{season:'autumn',kind:'maple'}))
  const same=leaves.filter(l=>l.colour===own).length
  assert.ok(same>110&&leaves.every(l=>autumn.maple.includes(l.colour)),'mostly its own crown\'s colour: '+same)
  assert.equal(leafColour('birch',null,.1,.3),autumn.birch[1])
  const litter=underTrees([[0,0,1,'linden',0,6,autumn.linden[0]]],'autumn')
  assert.ok(litter.filter(l=>l.colour===browned(autumn.linden[0])).length>litter.length*.3,'half of the litter its tree\'s colour, browned')
  const [r,g,b]=rgb(browned(0xe8c020));assert.ok(r<0xe8&&g<0xc0&&b>0x20)
  assert.equal(underTrees([[0,0,1,'pine',0,6]],'autumn').length,0)
})
