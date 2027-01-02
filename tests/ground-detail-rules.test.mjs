// B1644, B1645: the ground's detail map, the pavement's stones and joints, the kerb and winter on them
// (public/ground-detail-rules.js). B1646: asphalt pavements, split for bikes where wide, cobbles in the old towns and
// pavers on pedestrian streets.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ANISO,anisotropy,DETAIL,PAVING,PAVEMENT,COBBLES,SPLIT,bikeWidth,OLD_TOWNS,oldTownAt,cobbled,pavementKind,footwayKind,pavementCode,pavementOf,
  KERB_LOOK,SNOW,pulse,pulseGLSL,laidGLSL,bake,drifts,lawn,gravel,GRASS_SPREAD} from '../public/ground-detail-rules.js'
import {decode} from '../public/asphalt-rules.js'
import {walkWidth} from '../public/kerb-rules.js'
import {classes} from '../public/road-surface.js'
import {red} from '../public/cycle-ways-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1644 anisotropic filtering by the quality tier: the most on the sharpest, less from the low tier on', () => {
  assert.equal(anisotropy(0),16);assert.equal(anisotropy(undefined),16);assert.equal(anisotropy(1),8)
  for(let l=2;l<ANISO.length;l++)assert.ok(anisotropy(l)<=4&&anisotropy(l)>=2,'tier '+l)
  assert.equal(anisotropy(99),ANISO.at(-1));assert.equal(anisotropy(-3),16)
  for(let l=1;l<ANISO.length;l++)assert.ok(ANISO[l]<=ANISO[l-1],'never more on a lower tier')
  // The aerial photo and the detail map both follow it.
  assert.match(read('city.js'),/map\.anisotropy=filtering\(G\.quality\)/)
  assert.match(read('ground-detail.js'),/LinearMipmapLinearFilter/)
})

test('B1644 the detail map tiles a 300 m tile without a seam and is placed from the tile corner', () => {
  assert.equal(300%DETAIL.period,0)
  assert.equal(DETAIL.period%DETAIL.near,0);assert.equal(DETAIL.period%DETAIL.far,0)
  assert.match(read('winter.js'),/mod\(modelMatrix\[3\]\.xz/)
})

test('B1644 the baked detail map: tiling, centred, its slopes the height\'s, the same every time', () => {
  const n=64,d=bake(n),at=(x,y,c)=>d[(((y+n)%n)*n+(x+n)%n)*4+c]
  assert.equal(d.length,n*n*4)
  assert.deepEqual(bake(n),d)
  for(const c of [0,1,2,3]){
    let s=0,inner=0,edge=0
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      s+=at(x,y,c)
      if(x<n-1)inner+=Math.abs(at(x+1,y,c)-at(x,y,c))
    }
    for(let y=0;y<n;y++)edge+=Math.abs(at(0,y,c)-at(n-1,y,c))
    const mean=s/(n*n)
    assert.ok(mean>90&&mean<165,'channel '+c+' mean '+mean)
    // Across the wrap the map changes no more than between neighbours inside it.
    assert.ok(edge/n<=2.5*inner/(n*(n-1))+2,'channel '+c+' seam '+edge/n+' vs '+inner/(n*(n-1)))
  }
  // The grass spreads about GRASS_SPREAD; the slopes follow the snow's height (b along x, a along y), which is worked out at half the size.
  let sq=0;for(let i=0;i<n*n;i++)sq+=((d[i*4]-127.5)/255)**2
  assert.ok(Math.abs(Math.sqrt(sq/(n*n))-GRASS_SPREAD)<.06)
  let agree=0,total=0
  const m=n/2,h=drifts(m),high=(x,y)=>h[((y+m)%m)*m+(x+m)%m]*255
  for(let y=0;y<m;y++)for(let x=0;x<m;x++){
    const gx=high(x+1,y)-high(x-1,y),gy=high(x,y+1)-high(x,y-1)
    if(Math.abs(gx)>3){total++;if(Math.sign(gx)===Math.sign(at(2*x,2*y,2)-127.5))agree++}
    if(Math.abs(gy)>3){total++;if(Math.sign(gy)===Math.sign(at(2*x,2*y,3)-127.5))agree++}
  }
  assert.ok(total>100&&agree/total>.95,agree+'/'+total)
})

// B1775 (rob #22175): "the ground should not simply be a repeated tile". laidGLSL again in numbers, over the baked map.
const fr=v=>v-Math.floor(v),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function turn(k,metres){
  const n=DETAIL.period/metres,t=6.2831853*fr(k*.763932+.13)
  return [Math.floor(n*Math.cos(t)+.5),Math.floor(n*Math.sin(t)+.5),n]
}
function patches(x,z,slow){
  const {trend,wave}=DETAIL.patch,k=.5*(x*trend[0]+z*trend[1]+wave*slow)
  return [Math.floor(k),Math.floor(k+.5)+.5,ss(.1,.9,1-Math.abs(2*fr(k)-1))]
}
test('B1775 each patch lies turned its own way, yet a tile\'s edge falls on the same place of the map in all of them', () => {
  const angles=new Set()
  for(let k=-40;k<40;k+=.5)for(const metres of [DETAIL.near,DETAIL.far,DETAIL.near*DETAIL.snowSize,DETAIL.far*DETAIL.snowSize]){
    const [a,b,n]=turn(k,metres)
    // 300 m further along either axis: whole maps on, along both of its sides.
    for(const v of [a,b])assert.ok(Number.isInteger(300*v/DETAIL.period))
    assert.ok(Math.abs(Math.hypot(a,b)/n-1)<.08,'the size stays about '+metres+' m')
    if(metres===DETAIL.near)angles.add(Math.round(Math.atan2(b,a)*18/Math.PI))
  }
  assert.ok(angles.size>25,'turned every way: '+angles.size)
  for(const part of ['fract(k*.7639320+.13)','floor(n*vec2(cos(t),sin(t))+.5)','smoothstep(.1,.9,1.-abs(2.*fract(k)-1.))'])assert.ok(laidGLSL.includes(part),part)
})
test('B1775 a reading has faded out wherever its patch ends, so no seam shows', () => {
  let last=null,ends=0
  for(let x=0;x<400;x+=.01){
    const p=patches(x,.6*x,.5+.5*Math.sin(x/7))
    if(last){
      if(p[0]!==last[0]){ends++;assert.ok(p[2]<.001&&last[2]<.001,'first at '+x)}
      if(p[1]!==last[1]){ends++;assert.ok(p[2]>.999&&last[2]>.999,'second at '+x)}
    }
    last=p
  }
  assert.ok(ends>40)
})
test('B1775 the grass does not come round again at the map\'s own step', () => {
  const N=DETAIL.size,d=bake(N),texel=(u,v)=>d[((Math.floor(fr(v)*N)%N)*N+Math.floor(fr(u)*N)%N)*4]/255-.5
  const at=(x,z)=>{
    const [a,b,w]=patches(x,z,.5+.5*Math.sin(x*.31+1)*Math.sin(z*.27)),read=(k,metres)=>{
      const [m,n]=turn(k,metres)
      return texel((m*x-n*z)/DETAIL.period+fr(k*.7548777),(n*x+m*z)/DETAIL.period+fr(k*.5698403))
    }
    return (read(a,DETAIL.near)*w+read(b,DETAIL.far)*(1-w))/Math.sqrt(w*w+(1-w)*(1-w))
  }
  const plain=(x,z)=>texel(x/2,z/2)*.6+texel(z/5,x/5)*.4 // B1644
  const same=(f,step,along)=>{
    let xy=0,xx=0
    for(let i=0;i<60;i++)for(let j=0;j<60;j++){const x=i*2.137,z=j*1.913,v=f(x,z);xx+=v*v;xy+=v*(along?f(x+step,z):f(x,z+step))}
    return xy/xx
  }
  assert.ok(same(plain,2,true)>.5&&same(plain,10,true)>.95,'the old lay repeats: '+same(plain,2,true))
  for(const step of [2,3,4,5,6,10,60])for(const along of [true,false])assert.ok(Math.abs(same(at,step,along))<.2,step+' m: '+same(at,step,along))
})
test('B1775 the ground reads the detail map twice, as before, and lets it go to its mean from high up', () => {
  const w=read('winter.js'),ground=w.slice(w.indexOf('  ground(s){'),w.indexOf('  road(s){'))
  assert.equal(ground.match(/laid\(vDetailAt/g).length,2);assert.doesNotMatch(ground,/texture2D\(uDetail/)
  assert.equal(laidGLSL.match(/textureGrad/g).length,1)
  assert.ok(DETAIL.calm[0]<DETAIL.calm[1]&&DETAIL.calm[1]<DETAIL.near/10)
})

test('B1645 a joint filtered along its own axis: crisp near, its mean share far off, never more or less on average', () => {
  const w=.02
  assert.equal(pulse(0,0,w),1);assert.equal(pulse(.5,0,w),0);assert.equal(pulse(1.01,0,w),1)
  assert.ok(pulse(.01,.005,w)>.99&&pulse(.4,.005,w)<.01,'crisp under a small footprint')
  for(const a of [2,3.7,10])for(const c of [0,.3,.71])assert.ok(Math.abs(pulse(c,a,w)-2*w)<.02,'far '+a)
  // Averaged over a cell the share is 2w whatever the footprint, so far pavement keeps the near one's tone.
  for(const a of [.001,.05,.3,1,1.7]){
    let s=0;const m=4000
    for(let i=0;i<m;i++)s+=pulse(i/m,a,w)
    assert.ok(Math.abs(s/m-2*w)<.004,'mean at '+a+': '+s/m)
  }
  // The GLSL is the same integral.
  assert.match(pulseGLSL,/floor\(x\)\*2\.\*w\+min\(f,w\)\+max\(0\.,f-\(1\.-w\)\)/)
  assert.match(read('winter.js'),/\$\{pulseGLSL\}/)
})

const TALLINN=['Harju maakond','Tallinn','Kesklinna linnaosa','Vanalinna asum']
const TARTU=['Tartu maakond','Tartu','Kesklinna linnaosa','Vanalinna asum']
const VILJANDI=['Viljandi maakond','Viljandi','Vanalinna linnaosa','']
const NARVA=['Ida-Viru maakond','Narva','Vanalinna linnaosa','']
const RAKVERE=['Lääne-Viru maakond','Rakvere','Vanalinna linnaosa','']

test('B1646 a street\'s pavement is asphalt; a wide one is split for bikes unless the street has its own cycle way', () => {
  const street={name:'Kotzebue',width:7},main={name:'Narva mnt',width:7}
  assert.equal(pavementKind(street,{W:walkWidth(street)}),'asphalt')
  assert.equal(walkWidth(main),4);assert.equal(pavementKind(main,{W:walkWidth(main)}),'split')
  assert.equal(pavementKind(main,{W:walkWidth(main),cycle:true}),'asphalt','cycle lanes on the carriageway')
  assert.equal(pavementKind(main,{W:walkWidth(main),beside:true}),'asphalt','a cycle path of its own beside it')
  assert.equal(pavementKind(main,{W:3}),'asphalt','narrowed by the houses')
  assert.equal(pavementKind(null),'asphalt')
  // The bike half lies at the kerb and leaves the walkers at least as much again.
  assert.equal(bikeWidth(SPLIT.from-.01),0);assert.equal(bikeWidth(undefined),0)
  for(const W of [3.5,4,5,6]){
    const b=bikeWidth(W)
    assert.ok(b>=SPLIT.min&&b<=SPLIT.max&&Math.abs(b*10-Math.round(b*10))<1e-9,W+': '+b)
    assert.ok(W-SPLIT.stone-b>=b-.05,'walkers keep '+(W-SPLIT.stone-b)+' of '+W)
  }
  // Its red is the cycle paths' red, as the shader sees it (linear).
  const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
  SPLIT.color.forEach((c,i)=>assert.ok(Math.abs(c-lin(((red>>(16-8*i))&255)/255))<1e-3))
})

test('B1646 the old towns: Tallinn, Tartu, Viljandi, Pärnu (and Rakvere\'s setts); not Narva\'s rebuilt one', () => {
  assert.equal(oldTownAt(TALLINN,720,-126)?.name,'Tallinn') // Pikk
  assert.equal(oldTownAt([],720,-126)?.name,'Tallinn','by its walls, labels or none')
  assert.equal(oldTownAt(TALLINN,1480,124),null,'Narva mnt in Kesklinn')
  assert.equal(oldTownAt(TARTU,117490,114705)?.name,'Tartu')
  assert.equal(oldTownAt(['Tartu maakond','Tartu','Kesklinna linnaosa','Uueturu asum'],117000,114000),null)
  assert.equal(oldTownAt(VILJANDI,51790,118900)?.name,'Viljandi')
  assert.equal(oldTownAt(['Pärnu maakond','Pärnu','Kesklinna linnaosa','Kesklinna asum'],-12400,117506)?.name,'Pärnu') // Rüütli
  assert.equal(oldTownAt(['Pärnu maakond','Pärnu','Kesklinna linnaosa','Eeslinna asum'],-12000,118100),null)
  assert.equal(oldTownAt(NARVA,0,0),null)
  assert.equal(oldTownAt(RAKVERE,0,0)?.name,'Rakvere')
  for(const o of OLD_TOWNS)assert.ok(o.at||o.town&&(o.district||o.quarter),o.name)
})

test('B1646 cobbles: an old town\'s setts and paving stones, and where the map is thin its narrow plain streets', () => {
  const tallinn=oldTownAt(TALLINN,720,-126),tartu=oldTownAt(TARTU,0,0),rakvere=oldTownAt(RAKVERE,0,0)
  assert.ok(cobbled({name:'Lai',width:4,surface:'sett'},tallinn))
  assert.ok(cobbled({name:'Raekoja plats',width:2,surface:'paving_stones'},tallinn))
  assert.ok(!cobbled({name:'Kanuti',width:4},tallinn),'Tallinn\'s map says which are setts')
  assert.ok(!cobbled({name:'Rotermanni',width:5.5,surface:'sett'},null),'setts outside an old town stay setts')
  assert.ok(cobbled({name:'Gildi',width:5.5},tartu),'a narrow Tartu street the map says nothing of')
  assert.ok(!cobbled({name:'Vabaduse pst',width:7},tartu),'the riverside road stays asphalt')
  assert.ok(!cobbled({name:'Gildi',width:5.5,surface:'concrete'},tartu))
  assert.ok(!cobbled({name:'Tõusu',width:5.5},rakvere)&&cobbled({name:'Pikk',width:5.5,surface:'sett'},rakvere))
  // Its pavements are cobbles too, never split; the shader's pattern for it lies past the map's classes.
  assert.equal(pavementKind({name:'Lai',width:7,surface:'sett'},{old:tallinn,W:5}),'cobbles')
  assert.equal(pavementKind({name:'Lai',width:7,surface:'sett'},{W:5}),'split','not in an old town: as any street')
  assert.ok(COBBLES>=classes.length)
})

test('B1646 footways: pavers on pedestrian streets, cobbles in an old town, asphalt otherwise, the map\'s own surface kept', () => {
  const tallinn=oldTownAt(TALLINN,720,-126)
  assert.equal(footwayKind({width:2}),'asphalt')
  assert.equal(footwayKind({width:2,name:'Kalaranna promenaad'}),'pavers')
  assert.equal(footwayKind({width:2,name:'Pikk',surface:'sett'},tallinn),'cobbles')
  assert.equal(footwayKind({width:2,name:'Staapli',surface:'sett'}),null,'Kalamaja\'s setts stay setts')
  assert.equal(footwayKind({width:2,name:'Kalma plats',surface:'paving_stones'}),null,'and its pavers pavers')
  assert.equal(footwayKind({width:2,surface:'gravel'},tallinn),null)
  assert.equal(footwayKind({width:2},tallinn),'asphalt','an old town\'s plain footway is not a street')
})

test('B1646 the pavement\'s code: kind, bike half and wear survive a float32 vertex attribute', () => {
  for(const kind of Object.keys(PAVEMENT))for(const bike of [0,1.5,1.8,2.5])for(const w of [.02,.3,.46,.9,.96]){
    const v=Math.fround(pavementCode(kind,w,bike)),c=pavementOf(v)
    assert.equal(c.kind,kind);assert.ok(Math.abs(c.bike-bike)<1e-9,kind+' '+bike);assert.ok(Math.abs(c.wear-w)<1e-4)
    // The street's own reader sees a pavement without kerbs or meets where it is plain asphalt.
    if(kind==='asphalt'&&!bike){const d=decode(v);assert.equal(d.kerbs,0);assert.equal(d.meets,0)}
  }
  assert.equal(pavementOf(0),null);assert.equal(pavementOf(3),null)
  assert.equal(pavementOf(pavementCode('asphalt')).wear.toFixed(2),PAVING.base.toFixed(2))
  // The shader reads it the same way, and draws cobbles for the pattern and the pavement kind.
  const w=read('winter.js')
  assert.match(w,/walkKind=mod\(bits,4\.\)\*known/);assert.match(w,/bike=floor\(bits\/4\.\+\.01\)\*\.1\*known/)
  assert.match(w,/if\(k>\$\{F\(COBBLES-\.5\)\}\)/)
  assert.match(w,/abs\(walkKind-\$\{F\(PAVEMENT\.cobbles\)\}\)<\.5/)
  const s=read('streets.js')
  assert.match(s,/street=walkCoded;strip\(point,m,l,side\*\(half\+Wp\/2\),Wp/)
  assert.match(s,/const patternOf=way=>cobblesOf\(way\)\?COBBLES:pattern\(way\)/)
})

test('B1646 the looks: asphalt darker new and paler worn, cobbles grey to brown with darker joints', () => {
  const [fresh,worn]=PAVING.asphalt.color
  fresh.forEach((c,i)=>assert.ok(c<worn[i]&&c>.05&&worn[i]<.35))
  const {grey,brown,gaps,gap,size}=PAVING.cobbles
  assert.ok(size>=.1&&size<=.2&&gap>0&&gap<.3)
  for(const i of [0,1,2])assert.ok(gaps[i]<Math.min(grey[i],brown[i])/3)
  assert.ok(brown[0]-brown[2]>grey[0]-grey[2],'brown is warmer')
})

test('B1645 the kerb reads: its top lighter, its face darker, its arris catching the light; snow never on its face', () => {
  assert.ok(KERB_LOOK.top>1&&KERB_LOOK.face<1&&KERB_LOOK.arris>0&&KERB_LOOK.round<.1)
  const [a,b]=SNOW.upright
  assert.ok(a<b&&b<1&&a>0)
  for(const k of ['kerb','wet'])assert.ok(SNOW[k]>0&&SNOW[k]<1,k)
  const w=read('winter.js')
  assert.match(w,/float onKerb=lying\*/)
  assert.match(w,/normal=normalize\(normal-\(viewMatrix\*vec4\(roadBump\.x,0\.,roadBump\.y,0\.\)\)\.xyz\)/)
})

test('B1645 a pavement keeps its rows out to its full width and its paving to the houses', () => {
  const s=read('streets.js')
  assert.match(s,/walkAt=m=>5\.3\+\.1\*Math\.min\(6\.5,/)
  assert.ok(5.3+.1*6.5<6,'below the dropped kerb\'s code')
})

// B1668: winter as the photos of snowy streets show it (rob: "Vaata mingeid lumise tänava pilte netist").
const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
test('B1668 the winter pavement is packed light snow with a darker, browner walking lane, no hard-edged patches', () => {
  const {packed,worn,wear,lane,from,middle}=SNOW.walk
  assert.ok(lum(packed)>.5&&lum(packed)<.75,'off-white to light grey, darker than fresh snow')
  assert.ok(packed[0]>=packed[2],'a little beige, not blue')
  assert.ok(lum(worn)<lum(packed)/2&&worn[0]>worn[2],'the lane is darker and brown-grey')
  assert.ok(wear>.5&&wear<1&&lane>.3&&lane<1&&from>1&&middle>0)
  const w=read('winter.js')
  assert.doesNotMatch(w,/float lies=/,'no patches cleared to the stones (B1645)')
  assert.doesNotMatch(w,/float ragged=/,'no painted bank on the pavement (B1652)')
  assert.match(w,/edgeAt=-vReach\.y/,'the snow lies thicker along the wall')
})
test('B1668 the carriageway: packed snow, dark wet wheel tracks, brown slush between them; main roads cleared more', () => {
  const {snow,cleared,wet,slush,foot,gauge,track,lane,side,main,often}=SNOW.road
  assert.ok(lum(snow)>lum(cleared)&&lum(cleared)>lum(slush)&&lum(slush)>lum(foot)&&lum(foot)>lum(wet),'snow, cleared, slush, foot slush, wet tracks')
  assert.ok(slush[0]>slush[2],'slush is grey-brown')
  assert.ok(gauge>1.3&&gauge<1.9&&track>.1&&track<.5&&lane>2.5&&lane<4&&side<main&&often[0]<often[1])
  assert.ok(SNOW.paint>.5&&SNOW.paint<1&&SNOW.gloss>0&&SNOW.gloss<1)
  const g=read('winter.js')
  assert.match(g,/vSlush>3\.25\|\|slushNoise/,'a red cycle lane is under the snow')
  assert.match(read('wet.js'),/wetMask\*=mix\(1\.,snowWet,uSnow\)/,'only the wet tracks shine')
})
test('B1668 the bank: white on top, its road side grey-brown, lumpy, lit by its own smooth normals', () => {
  assert.ok(lum(SNOW.heap.grime)<.5&&SNOW.heap.grime[0]>SNOW.heap.grime[2]&&SNOW.heap.dirt>0&&SNOW.heap.relief>0)
  const w=read('winter.js')
  assert.match(w,/else if\(vSlush>9\.5&&vSlush<11\.5\)\{/)
  assert.match(w,/if\(vSlush>9\.5&&vSlush<11\.5\)normal=normalize\(vBankN\);/)
  assert.match(w,/vBankN=normalMatrix\*objectNormal;/)
})
test('B2455 the lawn is drawn of blades and the gravel of stones: sharp edges, not soft blots', () => {
  const n=256
  for(const [name,g] of [['lawn',lawn(n)],['gravel',gravel(n)]]){
    let step=0,sum=0,sq=0
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=g[y*n+x];assert.ok(Number.isFinite(v));sum+=v;sq+=v*v;step+=Math.abs(g[y*n+(x+1)%n]-v)}
    const sd=Math.sqrt(sq/(n*n)-(sum/(n*n))**2)
    assert.ok(step/(n*n)/sd>.35,name+': neighbours differ by '+step/(n*n)/sd+' of the spread')
  }
  const w=read('winter.js')
  assert.match(w,/DETAIL\.grit\)\}\*gd\.g/,'stones on bare ground');assert.match(w,/snowY\.xz\)\.rg/,'stones on a gravel road')
})
