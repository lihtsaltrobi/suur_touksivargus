import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,surface,shape,bridges,carrier,decks,underDeck,nearest} from '../public/grades.js'
import {terrain,road,railHeight,datum,deck,footing} from '../public/streets.js'
import {gradeTiles,data} from '../server/geo.mjs'

// A flat tile far from the office at 8 m, a railway along x = 600 on a bed at 12.5 m with a
// bridge over z −20…20, and a road along z = 0 down at 6.3 m.
const grades=[
  {kind:'rail',width:20,blend:25,bridge:[[600,-20],[600,20]],line:[[600,-150,12.5],[600,150,12.5]]},
  {kind:'road',width:14,blend:20,line:[[450,0,6.3],[750,0,6.3]]}
]
const tile=(g=grades)=>({x:600,z:0,grid:Array(289).fill(8),grades:prepare(g,datum)})
const y=h=>h-datum,near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps

test('the road follows its measured surface under the rail bridge, the tracks stay on the bridge',()=>{
  const t=tile()
  assert.ok(near(road(t,600,0),y(6.3)),'road '+road(t,600,0))
  assert.ok(near(road(t,600,6),y(6.3)),'the road keeps its height across the corridor')
  assert.equal(road(t,600,20),null)
  assert.ok(near(road(t,600,11.49),terrain(t,600,11.49),.01),'the road meets the ground at the end of its shoulder')
  assert.ok(near(railHeight(t,600,0),y(12.5)),'the track bed spans the road')
  assert.ok(near(railHeight(t,600,-60),y(12.5)))
  assert.equal(railHeight(t,630,-60),null)
})

test('B2277: where a track runs out from a measured bridge its rails lie on top of the grass, not a hand under it',()=>{
  // A track's own bed that lies 15 cm lower than the bridge's bank, 9 to 11 m beside its middle.
  const t=tile([{kind:'rail',width:20,blend:25,line:[[600,-150,12.5],[600,150,12.5]]},{kind:'bed',width:5,line:[[609,-150,12.35],[611,150,12.35]]}])
  for(let z=-140;z<=140;z+=5){const x=610+z/150;assert.ok(railHeight(t,x,z)>=terrain(t,x,z)-1e-6,z+': '+(terrain(t,x,z)-railHeight(t,x,z)))}
})

test('the ground is cut down to the road and raised under the rail bed',()=>{
  const t=tile()
  assert.ok(near(terrain(t,600,0),y(6.3)-.15),'cut just under the road below the bridge '+terrain(t,600,0))
  assert.ok(near(terrain(t,520,0),y(6.3)-.15),'cut along the road')
  assert.ok(near(terrain(t,600,-60),y(12.5)),'embankment')
  assert.ok(near(terrain(t,612.5,-59.375),y(12.5)-2.5,1e-5),'1:1 side slope 2.5 m past the bed edge')
  assert.ok(near(terrain(t,640,-60),y(8)),'beyond the slope the elevation model decides')
  // The cut stays level 4.5 m past the road corridor, then climbs 1:1 into the embankment.
  // (at ground mesh vertices, 3.125 m apart; between them the ground is the mesh's own triangles)
  assert.ok(near(terrain(t,600,9.375),y(6.3)-.15,1e-5),'cut shoulder '+terrain(t,600,9.375))
  assert.ok(near(terrain(t,600,15.625),y(6.3)-.15+4.125,1e-5),'cut slope '+terrain(t,600,15.625))
})

test('between mesh vertices the ground is the mesh triangle, so nothing laid on it sinks in',()=>{
  const t=tile(),s=300/96,[x,z]=[600+s*.3,11.5+s*.2] // a cell over the kink where the cut shoulder meets its slope
  const corner=(i,j)=>terrain(t,600+i*s,9.375+j*s)
  const a=.3,b=(z-9.375)/s
  assert.ok(near(terrain(t,x,z),a+b<=1?corner(0,0)*(1-a-b)+corner(1,0)*a+corner(0,1)*b:corner(1,1)*(a+b-1)+corner(1,0)*(1-b)+corner(0,1)*(1-a),1e-5))
  assert.ok(terrain(t,x,z)>shape(t.grades,x,z,y(8)),'the exact shape dips below the mesh here')
})

test('a line eases into the elevation model at its ends',()=>{
  const t=tile()
  assert.ok(near(road(t,450,0),y(8)),'road end '+road(t,450,0))
  assert.ok(near(road(t,460,0),y(8)+(6.3-8)*.5),'half way through the blend')
  assert.ok(near(railHeight(t,600,150),y(8)))
})

test('tiles without measured crossings keep the elevation model',()=>{
  const plain={x:600,z:0,grid:Array(289).fill(8)}
  assert.ok(near(terrain(plain,600,0),y(8)))
  assert.equal(road(plain,600,0),null)
  assert.equal(railHeight(plain,600,0),null)
  const none=tile([])
  assert.ok(near(terrain(none,600,0),y(8)))
  // No grid yet: nothing to ease into, so the lines wait.
  assert.equal(road({...tile(),grid:undefined},600,0),null)
})

test('overlapping road corridors blend, rail beds take the higher',()=>{
  const g=prepare([{kind:'road',width:14,line:[[0,0,6],[100,0,6]]},{kind:'road',width:14,line:[[0,4,7],[100,4,7]]},
    {kind:'rail',width:10,line:[[50,-50,12],[50,50,12]]},{kind:'rail',width:10,line:[[52,-50,13],[52,50,13]]}],0)
  assert.equal(surface(g,'road',50,2,8),6.5)
  assert.ok(near(surface(g,'road',50,-8,8,5.85),5.85+.15*(11.5-8)/4.5),'the shoulder eases into the ground')
  assert.equal(surface(g,'road',50,-12,8),null)
  assert.equal(surface(g,'rail',51,30,8),13)
  assert.equal(shape(g,50,2,8),6-.15)
})

test('a bridge deck spans its measured ends at the track bed height',()=>{
  const [b]=bridges(tile().grades)
  assert.deepEqual([b.from,b.to],[[600,-20],[600,20]])
  assert.ok(near(b.y,y(12.5)))
  assert.equal(b.width,20)
})

test('the server hands each tile only the lines within reach, in game coordinates',async()=>{
  const {E,N}=await import('../public/projection.js')
  const fix={id:'x',lines:[{kind:'road',width:10,line:[[E+10,N-10,5],[E+100,N-10,5]]}]}
  const tiles=gradeTiles([fix])
  assert.deepEqual([...tiles.keys()].sort(),['0,0'])
  const [g]=tiles.get('0,0')
  assert.deepEqual(g.line[0],[10,10,5])
  assert.equal(g.id,'x')
  assert.equal(gradeTiles([{id:'y',lines:[{...fix.lines[0],line:[[E+140,N,5],[E+160,N,5]]}]}]).size,2,'a corridor at a seam goes to both tiles')
})

test('the Endla rail bridge reaches the tiles around it and nothing else',async()=>{
  const file=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url)))
  for(const fix of file.fixes){
    assert.ok(fix.source&&fix.retrieved&&fix.reality,'each fix names its source, date and finding')
    for(const g of fix.lines)assert.ok(['road','rail','deck','ground'].includes(g.kind)&&g.width>0&&g.line.every(p=>p.length===3))
  }
  const tiles=gradeTiles(file.fixes.filter(f=>f.id==='endla-rail-bridge'))
  assert.deepEqual([...tiles.keys()].sort(),['-1,4','-2,3','-2,4'])
  const t=await data('tile',-2,4)
  // Measured highways and track beds (B2263, B2277) lie on the same tiles; only the lines of this fix are counted.
  const endla=t=>t.grades.filter(g=>g.id==='endla-rail-bridge').map(g=>g.kind).sort()
  assert.deepEqual(endla(t),['rail','road','road'])
  assert.deepEqual(endla(await data('tile',0,0)),[],'none of it by the office')
})

// B1421: a viaduct along x from 450 to 750 over a flat tile at 8 m, ramps up from the ground at 8 m to a
// deck at 16 m between x 550 and 650, and a ring road across it along x = 600 on the ground.
const viaduct=[{kind:'deck',width:10,blend:[10,0],line:[[450,0,8],[550,0,16],[650,0,16],[750,0,8]]}]
const way=(line,bridge=false)=>({line,width:7,bridge})

test('a road along a measured deck takes its height, a road under it stays on the ground',()=>{
  const t={...tile(viaduct),ways:[]},top=y(16)
  const ramp=way([[460,0],[550,1]]),span=way([[550,1],[650,1]],true),under=way([[600,-80],[600,80]]),beside=way([[460,8],[740,8]])
  assert.equal(carrier(t.grades,ramp)?.kind,'deck')
  assert.equal(carrier(t.grades,under),null,'crossing under')
  assert.equal(carrier(t.grades,beside),null,'running beside at the ground')
  assert.equal(carrier(t.grades,way([[598,-3],[602,3]])),null,'a short piece across it')
  assert.ok(near(deck(t,600,0,span),top),'the bridge way follows the measured deck, not its ends on the ground')
  assert.ok(near(deck(t,500,0,ramp),y(12)),'the ramp climbs '+deck(t,500,0,ramp))
  assert.ok(near(deck(t,600,6,span),top),'its kerbs and pavements too')
  assert.equal(deck(t,600,0,under),null)
  assert.ok(near(terrain(t,600,0),y(8)),'the ground under it is left alone')
  assert.equal(road(t,600,0),null)
  // Whoever stands on it stays up, whoever passes under stays down.
  t.ways=[span]
  assert.ok(near(footing(t,600,0,top),top))
  assert.ok(near(footing(t,600,0,y(8)),y(8)))
  assert.ok(near(footing(t,520,0,y(13)),y(13.6)),'up the ramp in steps')
})

test('a deck line eases into the ground only at the ends its blend names',()=>{
  const g=prepare(viaduct,0)
  assert.deepEqual(decks(g,450,0,7),[7],'eased at its start')
  assert.deepEqual(decks(g,750,0,7),[8],'not at its end')
  assert.deepEqual(decks(g,600,6,7),[],'beyond half its width')
  assert.equal(shape(g,600,0,7),7)
  assert.equal(surface(g,'road',600,0,7),null)
})

test('a fixed spot under a measured deck keeps to the ground unless it is on the deck road',()=>{
  const span=way([[550,0],[650,0]],true),top=y(16)
  const t={...tile(viaduct),ways:[span,way([[600,-80],[600,80]])]}
  assert.ok(near(footing(t,600,0),top),'a scooter on the deck road')
  assert.ok(near(footing(t,600,4),top),'on its pavement')
  assert.ok(near(footing(t,620,4.9),top))
  const lone={...tile(viaduct),ways:[way([[600,-80],[600,80]])]}
  assert.ok(near(footing(lone,600,0),y(8)),'no road rides it here: the ground')
  assert.ok(near(footing(t,560,30),y(8)),'beside the deck')
  // A walker on a hill far from the deck never steps onto its height (the bridge way's own span is not used).
  assert.ok(near(footing(t,600,60,top-.5),y(8)))
  assert.ok(underDeck(t.grades,600,5.5)&&underDeck(t.grades,500,0),'trees and props keep off the deck and its ramp walls')
  assert.ok(!underDeck(t.grades,600,7))
})

// Heights of two lines where they cross, or undefined.
const cross=(a,b)=>{
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
    const [p,q]=[a[i-1],a[i]],[r,s]=[b[j-1],b[j]],d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0])
    if(!d)continue
    const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,u=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d
    if(t>=0&&t<=1&&u>=0&&u<=1)return [p[2]+(q[2]-p[2])*t,r[2]+(s[2]-r[2])*u]
  }
}
// Wherever a measured deck or track crosses a measured road line it stands at least 4.5 m over it; how many crossings.
function clears(fixes){
  const lines=fixes.flatMap(f=>f.lines)
  let checked=0
  for(const up of lines.filter(g=>g.kind!=='road'))for(const low of lines.filter(g=>g.kind==='road')){
    const h=cross(up.line,low.line)
    if(h){checked++;assert.ok(h[0]-h[1]>=4.5,(up.name||up.kind)+' over '+low.name+': '+(h[0]-h[1]).toFixed(2))}
  }
  return checked
}
// Each site's fix reaches the tile the site is in.
function reaches(sites){
  const file=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url)))
  const fixes=file.fixes.filter(f=>sites[f.id])
  assert.equal(fixes.length,Object.keys(sites).length)
  for(const f of fixes){const [x,z]=sites[f.id];assert.ok(gradeTiles([f]).has(Math.round(x/300)+','+Math.round(z/300)),f.id)}
  return fixes
}

// B1420: the Pärnu mnt crossings from Tehnika to the ringtee, each in the tile of its site.
test('the Pärnu mnt crossings reach their tiles and clear the roads under them',()=>{
  const fixes=reaches({'parnu-tehnika-viaduct':[446,2093],'parnu-jarvevana-viaduct':[-211,3946],'tammsaare-rail-bridge':[-405,3998],
    'saku-laagri-viaduct':[-6844,11196],'laagri-rail-bridge':[-7153,10831],'ringtee-parnu-viaduct':[-8902,14039]})
  const checked=clears(fixes)
  assert.ok(checked>=6,'crossings checked '+checked)
})

// B1423: the Paldiski-line rail bridges over Paldiski mnt, Rohu and Tondi, each track bed over its road.
test('the Paldiski-line rail bridges reach their tiles and clear the roads under them',()=>{
  const fixes=reaches({'paldiski-mnt-rail-bridge':[-612,482],'rohu-rail-underpass':[-489,250],'tondi-rail-bridge':[7,2977]})
  for(const f of fixes){
    const rail=f.lines.find(g=>g.kind==='rail'),road=f.lines.find(g=>g.kind==='road')
    assert.ok(rail.bridge&&cross(rail.line,road.line),f.id+' track crosses its road')
  }
  assert.ok(clears(fixes)>=3)
})

// B1424: a cut 7 m deep along z = 0 down at 35 m through a plateau the elevation model leaves at 38 m, and a
// ground line from the cut wall out along x = 600 at 42 m, under a bridge abutment.
test('a ground line raises the plateau, the cut floor wins, on the cut wall the abutment stands straight',()=>{
  const g=prepare([{kind:'road',width:40,blend:30,line:[[300,0,35],[900,0,35]]},{kind:'ground',width:20,blend:[0,25],line:[[600,22,42],[600,80,42]]}],0)
  assert.equal(shape(g,600,40,38),42,'raised on the abutment')
  assert.equal(shape(g,612,40,38),42-2,'1:1 down its sides')
  assert.equal(shape(g,600,10,38),35-.15,'the cut floor wins')
  assert.equal(shape(g,600,28,38),42,'on the wall the abutment holds')
  assert.ok(near(shape(g,640,28,45),35-.15+3.5),'away from it the wall slopes 1:1')
  assert.equal(shape(g,600,80,38),38,'eased into the model at its outer end')
  assert.equal(surface(g,'road',600,40,38),null,'it carries no road')
})

// B1424: Laagna tee in its cut through Lasnamäe and the seven bridges over it, each deck at least 4.5 m over it.
test('the Laagna tee bridges reach their tiles and clear the cut under them',()=>{
  const fixes=reaches({'laagna-cut':[5187,-159],'laagna-kumu-bridge':[3642,342],'laagna-voidujooksu-bridge':[4340,155],
    'laagna-smuuli-bridge':[5187,-159],'laagna-harma-bridge':[5791,-227],'laagna-varraku-bridge':[6614,-295],
    'laagna-mustakivi-bridge':[7512,-512],'laagna-raadiku-bridge':[8356,-653]})
  for(const f of fixes.filter(f=>f.id!=='laagna-cut'))
    assert.ok(f.lines.some(g=>g.kind==='deck'&&fixes[0].lines.some(c=>cross(g.line,c.line))),f.id+' crosses Laagna tee')
  assert.ok(clears(fixes)>=20,'every deck and pavement over the cut')
})

// B1422: the Ülemiste interchange, which lay on one plane: Tartu mnt under the railway, the Ülemiste link and the Peterburi tee
// viaduct, the underpass under Peterburi tee, Peterburi tee through its tunnel and the rail bridges at Veskiposti.
// Every crossing of two lines, not only the first: [upper, lower] heights.
const crossings=(a,b)=>{
  const out=[]
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){const h=cross([a[i-1],a[i]],[b[j-1],b[j]]);if(h)out.push(h)}
  return out
}
test('the Ülemiste interchange reaches its tiles and clears the roads under it',async()=>{
  const fixes=reaches({'ulemiste-rail-bridge':[3008,1658],'ulemiste-peterburi-viaduct':[2944,1577],'ulemiste-underpass':[3275,1534],
    'peterburi-tee-tunnel':[1929,2032],'veskiposti-rail-bridges':[1732,2135]})
  assert.ok(gradeTiles(fixes.filter(f=>f.id==='peterburi-tee-tunnel')).has('7,6'),'the tunnel reaches Tehnika and Filtri tee (x 2056 z 1885)')
  // A deck or track over a road line of the interchange stands 4.5 m over it, or meets it at grade at a junction.
  const lines=fixes.flatMap(f=>f.lines),roads=lines.filter(g=>g.kind==='road')
  let over=0
  for(const up of lines.filter(g=>g.kind==='deck'||g.kind==='rail'))for(const low of roads)for(const [a,b] of crossings(up.line,low.line)){
    assert.ok(a-b>=4.5||Math.abs(a-b)<.3,up.name+' over '+low.name+': '+(a-b).toFixed(2))
    if(a-b>=4.5)over++
  }
  assert.ok(over>=30,'crossings over a road '+over)
  // The measured rail lines replace the B1415 default decks at both rail sites.
  const {railDefaults}=await import('../server/geo.mjs')
  for(const [x,z] of [[3008,1658],[1732,2135]])assert.ok(!railDefaults.some(c=>c.under.some(([u,v])=>Math.hypot(u-x,v-z)<60)),'no default deck at '+x+','+z)
})

test('B1674: a long line looked through by its boxes gives the very answer of one looked through piece by piece',()=>{
  const plain=(line,x,z)=>{
    let bd=Infinity,r=null
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz
      if(len2<1e-4)continue
      const f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/len2)),u=x-a[0]-dx*f,v=z-a[1]-dz*f,d=u*u+v*v
      if(!r||d<bd){bd=d;r={d:Math.hypot(u,v),h:a[2]+(b[2]-a[2])*f,s:a[3]+(b[3]-a[3])*f}}
    }
    return r
  }
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let n=0;n<60;n++){
    let x=rnd()*300,z=rnd()*300,way=rnd()*6,s=0
    const line=[[x,z,rnd()*9,0]],count=17+Math.floor(rnd()*160)
    // Bends, points that lie on one another, right angles on whole metres (ties) and a loop back over itself.
    while(line.length<count){
      const step=rnd()<.1?0:n%3?rnd()*6:Math.ceil(rnd()*3);way+=n%3?(rnd()-.5)*.8:Math.floor(rnd()*3-1)*Math.PI/2
      const u=x+Math.cos(way)*step,v=z+Math.sin(way)*step,a=n%3?u:Math.round(u),b=n%3?v:Math.round(v);s+=Math.hypot(a-x,b-z);x=a;z=b;line.push([x,z,rnd()*9,s])
    }
    for(let k=0;k<200;k++){
      const p=line[Math.floor(rnd()*line.length)],far=k%4?rnd()*20:rnd()*400,at=[p[0]+(k%5?(rnd()-.5)*far:0),p[1]+(k%5?(rnd()-.5)*far:0)]
      assert.deepEqual(nearest(line,...at),plain(line,...at))
    }
  }
  assert.equal(nearest(Array.from({length:40},()=>[1,1,2,0]),3,3),null)
})
