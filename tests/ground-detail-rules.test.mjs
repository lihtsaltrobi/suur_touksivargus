// B1644, B1645: the ground's detail map, the pavement's stones and joints, the kerb and winter on them
// (public/ground-detail-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ANISO,anisotropy,DETAIL,PAVING,kindOf,KERB_LOOK,SNOW,pulse,pulseGLSL,bake,GRASS_SPREAD} from '../public/ground-detail-rules.js'
import {BASE,OLD_DISTRICTS,wear} from '../public/asphalt-rules.js'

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
  // The grass spreads about GRASS_SPREAD; the slopes follow the height (b along x, a along y).
  let sq=0;for(let i=0;i<n*n;i++)sq+=((d[i*4]-127.5)/255)**2
  assert.ok(Math.abs(Math.sqrt(sq/(n*n))-GRASS_SPREAD)<.06)
  let agree=0,total=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const gx=at(x+1,y,1)-at(x-1,y,1),gy=at(x,y+1,1)-at(x,y-1,1)
    if(Math.abs(gx)>3){total++;if(Math.sign(gx)===Math.sign(at(x,y,2)-127.5))agree++}
    if(Math.abs(gy)>3){total++;if(Math.sign(gy)===Math.sign(at(x,y,3)-127.5))agree++}
  }
  assert.ok(total>100&&agree/total>.95,agree+'/'+total)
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

test('B1645 the pavement by the street\'s wear: pavers on main roads, slabs on streets, asphalt in old districts', () => {
  assert.equal(kindOf(BASE.main),'pavers');assert.equal(kindOf(BASE.arterial),'pavers')
  assert.equal(kindOf(BASE.street),'slabs')
  const old=wear({name:'Sõpruse pst',width:7},['','','Mustamäe linnaosa',''])
  assert.ok(OLD_DISTRICTS.has('Mustamäe linnaosa'));assert.equal(kindOf(old),'asphalt')
  assert.ok(PAVING.slabs.from<PAVING.asphalt.from)
  // A pavement without its street's code (a bend or a fork of another way) is laid as a common street's.
  assert.equal(kindOf(PAVING.base),kindOf(BASE.street))
  for(const k of ['pavers','slabs']){
    const p=PAVING[k]
    assert.ok(p.joint>0&&p.joint<.02&&p.size.every(s=>s>=.1&&s<=.6),k)
    assert.ok(p.edge<Math.min(...p.size)/2&&p.dark>0&&p.dark<1&&p.grey>=0&&p.grey<=1&&p.shade>.7&&p.shade<=1,k)
  }
})

test('B1645 the kerb reads: its top lighter, its face darker, its arris catching the light; snow never on its face', () => {
  assert.ok(KERB_LOOK.top>1&&KERB_LOOK.face<1&&KERB_LOOK.arris>0&&KERB_LOOK.round<.1)
  const [a,b]=SNOW.upright
  assert.ok(a<b&&b<1&&a>0)
  for(const k of ['pavement','path','joints','kerb','wet'])assert.ok(SNOW[k]>0&&SNOW[k]<1,k)
  assert.ok(SNOW.pavement<1&&SNOW.bank<1,'some of the pavement and its stones show in winter')
  const w=read('winter.js')
  assert.match(w,/float onKerb=lying\*/)
  assert.match(w,/normal=normalize\(normal-\(viewMatrix\*vec4\(roadBump\.x,0\.,roadBump\.y,0\.\)\)\.xyz\)/)
})

test('B1645 a pavement keeps its rows out to its full width and its paving to the houses', () => {
  const s=read('streets.js')
  assert.match(s,/walkAt=m=>5\.3\+\.1\*Math\.min\(6\.5,/)
  assert.ok(5.3+.1*6.5<6,'below the dropped kerb\'s code')
})
