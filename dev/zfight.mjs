// B1729: a probe for flat surfaces that fight in depth. It flies a DEBUG=1 server's free camera to each spot, waits
// until the 3×3 tiles round it are built, and lists the pairs of near-flat triangles of the tiles' meshes that lie
// over each other within `--gap` metres (default 3 cm) without a rule that orders them: the same depth pull (the road
// mesh's rank, road-layers.js, or a material's polygon offset), or a pull against the heights (the lower one pulled
// in front). Grouped by the two surfaces (mesh, rank, colour), with a count, the closest gap and an example place.
// Left out: pairs of one colour and one look (but not two carriageways' lanes, B1768), and of two blended overlays that write no depth (contact shadows, stickers). Instanced meshes are not read. One headless GPU browser, closed at the end.
// B1791: --walls looks at the house walls instead (zfight-walls.mjs): upright faces in one plane (default gap 8 cm) that
// look different and can be seen, as square metres and an example place for each pair of houses.
// node dev/zfight.mjs [--walls] --server http://127.0.0.1:8340 [--spots name=x,z;name=x,z] [--gap .03] [--json out.json]
import {writeFileSync} from 'node:fs'
import {launch} from './shots.mjs'
import {scanWalls} from './zfight-walls.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const server=opt('server','http://127.0.0.1:8340'),walls=argv.includes('--walls'),gap=+opt('gap',walls?.08:.03),json=opt('json',null)
const spots=(opt('spots',null)||(walls?[
  'lasnamae=2773,1089','lasnamae-2=5200,500','lasnamae-3=5433,100','mustamae=-2895,3782','mustamae-2=-2128,4309','oismae=-5096,2890','kesklinn=1101,486','annelinn=119525,114929',
]:[
  'vabaduse=586,547','viru=1093,207','raekoja=632,135','kalamaja=-82,-838','lasnamae-prisma=7200,0','ulemiste=3665,1737',
]).join(';')).split(';').map(s=>{const [name,at]=s.split('=');const [x,z]=at.split(',').map(Number);return {name,x,z}})

// In the page: every near-flat triangle of the tiles within 160 m of (x,z)'s tile, then the unordered pairs.
function scan([x,z,gap]){
  const out=[],tris=[]
  const tiles=[...test.town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-x)<460&&Math.abs(t.z-z)<460)
  const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join('')
  const name=o=>{const n=[];for(let p=o;p&&n.length<3;p=p.parent)if(p.name)n.push(p.name);return n.join('<')}
  let meshes=0
  for(const t of tiles)t.g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.visible||!o.geometry?.attributes?.position)return
    const m=Array.isArray(o.material)?o.material[0]:o.material
    if(!m||m.depthTest===false||m.colorWrite===false)return
    meshes++
    o.updateWorldMatrix(true,false)
    const e=o.matrixWorld.elements,geo=o.geometry,p=geo.attributes.position,col=geo.attributes.color,rank=geo.attributes.rank,idx=geo.index
    const slush=geo.attributes.slush,paving=geo.attributes.paving
    const n=idx?idx.count:p.count
    const W=i=>{const a=p.getX(i),b=p.getY(i),c=p.getZ(i);return [e[0]*a+e[4]*b+e[8]*c+e[12],e[1]*a+e[5]*b+e[9]*c+e[13],e[2]*a+e[6]*b+e[10]*c+e[14]]}
    const units=m.polygonOffset?m.polygonOffsetUnits+m.polygonOffsetFactor:0
    const desc=(name(o)||m.type.replace('Mesh','').replace('Material',''))+(m.map?' tex':'')+(m.transparent?' transp':'')+(m.depthWrite?'':' nodw')
    for(let k=0;k+2<n;k+=3){
      const i0=idx?idx.getX(k):k,i1=idx?idx.getX(k+1):k+1,i2=idx?idx.getX(k+2):k+2
      const A=W(i0),B=W(i1),C=W(i2)
      const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2]
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)
      if(len<.004||Math.abs(ny)/len<.98)continue // under 2 dm² or tilted more than 11°
      const cx=(A[0]+B[0]+C[0])/3,cy=(A[1]+B[1]+C[1])/3,cz=(A[2]+B[2]+C[2])/3
      const t=test.town.current(cx,cz);if(!t)continue
      const ground=t.height(cx,cz);if(!(cy-ground>-.6&&cy-ground<.6))continue // the ground's own layers, not roofs or decks
      const r=rank?rank.getX(i0):0
      const color=col?hex(col.getX(i0),col.getY(i0),col.getZ(i0)):m.color?'#'+m.color.getHexString():'-'
      const look=(slush?Math.round(slush.getX(i0)*4)/4:'')+'/'+(paving?Math.round(paving.getX(i0)):'')
      // The depth pull in steps: two a rank (road-layers.js steps), a polygon offset's units (negative pulls closer).
      tris.push({A,B,C,mesh:o.id,desc,nodw:m.transparent&&!m.depthWrite,rank:r,bias:2*r-units,color,look,lift:+(cy-ground).toFixed(3),order:o.renderOrder,
        x0:Math.min(A[0],B[0],C[0]),x1:Math.max(A[0],B[0],C[0]),z0:Math.min(A[2],B[2],C[2]),z1:Math.max(A[2],B[2],C[2])})
    }
  })
  // The height of triangle q over (px,pz), or null outside it.
  const at=(q,px,pz)=>{
    const [a,b,c]=[q.A,q.B,q.C],d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
    if(Math.abs(d)<1e-9)return null
    const l1=((b[2]-c[2])*(px-c[0])+(c[0]-b[0])*(pz-c[2]))/d,l2=((c[2]-a[2])*(px-c[0])+(a[0]-c[0])*(pz-c[2]))/d,l3=1-l1-l2
    if(l1<-1e-4||l2<-1e-4||l3<-1e-4)return null
    return l1*a[1]+l2*b[1]+l3*c[1]
  }
  const cells=new Map(),S=2
  tris.forEach((q,i)=>{
    if(q.x1-q.x0>60||q.z1-q.z0>60)return
    for(let a=Math.floor(q.x0/S);a<=Math.floor(q.x1/S);a++)for(let b=Math.floor(q.z0/S);b<=Math.floor(q.z1/S);b++){
      const k=a*100003+b;let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(i)
    }
  })
  const seen=new Set(),groups=new Map()
  for(const c of cells.values()){
    if(c.length>400)continue
    for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){
      const p=tris[c[i]],q=tris[c[j]]
      if(p.x0>=q.x1||q.x0>=p.x1||p.z0>=q.z1||q.z0>=p.z1)continue
      // One colour and one look: a fight hardly anyone sees. One colour with another pattern (pavers and asphalt
      // footways) counts, and so do two carriageways' lanes (B1768): each has its own wheel tracks and edges.
      const lane=o=>o.look[0]!=='/'&&Math.abs(parseFloat(o.look))<=1.5
      if(p.color===q.color&&p.look===q.look&&!(lane(p)&&lane(q)))continue
      // Overlays that blend and write no depth (contact shadows, stickers) over each other: no fight to see.
      if(p.nodw&&q.nodw)continue
      const key=Math.min(c[i],c[j])+':'+Math.max(c[i],c[j]);if(seen.has(key))continue;seen.add(key)
      // Points of p (its middle and towards its corners) over q.
      let hit=null
      for(const f of [0,.6]){
        const mx=(p.A[0]+p.B[0]+p.C[0])/3,mz=(p.A[2]+p.B[2]+p.C[2])/3
        for(const v of f?[p.A,p.B,p.C]:[p.A]){
          const px=mx+(v[0]-mx)*f,pz=mz+(v[2]-mz)*f,yq=at(q,px,pz),yp=at(p,px,pz)
          if(yq==null||yp==null)continue
          const d=yp-yq
          if(Math.abs(d)<gap&&(!hit||Math.abs(d)<Math.abs(hit.d)))hit={d,px,pz}
        }
      }
      if(!hit)continue
      // Ordered: the higher one also pulled at least as far forward and something tells them apart; else they fight.
      const [hi,lo]=hit.d>=0?[p,q]:[q,p],d=Math.abs(hit.d)
      const fight=hi.bias===lo.bias?(d<gap):(hi.bias<lo.bias&&d>.0005)
      if(!fight)continue
      const g=[hi.desc+' r'+hi.rank+' '+hi.color+' '+hi.look+' +'+hi.lift,lo.desc+' r'+lo.rank+' '+lo.color+' '+lo.look+' +'+lo.lift].join('  OVER  ')
      const gk=hi.desc+'|'+hi.rank+'|'+hi.color+'|'+lo.desc+'|'+lo.rank+'|'+lo.color
      let s=groups.get(gk);if(!s)groups.set(gk,s={what:g,n:0,min:9,at:null,bias:[hi.bias,lo.bias]})
      s.n++;if(d<s.min){s.min=+d.toFixed(4);s.at=[+hit.px.toFixed(1),+hit.pz.toFixed(1)]}
    }
  }
  return {tiles:tiles.length,meshes,tris:tris.length,pairs:[...groups.values()].sort((a,b)=>b.n-a.n)}
}

const {browser}=await launch()
const result={}
try{
  const page=await browser.newPage({viewport:{width:640,height:400}})
  await page.addInitScript(()=>{try{localStorage.setItem('debug-open','0')}catch{}})
  // Joining now and then stalls on a fresh page (shots.mjs open): a reload and another try.
  for(let tries=3;;){
    // A server just started is slow to serve its first page.
    if(!await page.goto(server+'/?test',{timeout:90000}).then(()=>true,()=>false)){if(--tries<=0)throw Error('no page at '+server);continue}
    await page.locator('#nickname').fill('Zfight')
    const jacket=page.locator('#join fieldset label').nth(0);if(await jacket.isVisible())await jacket.click()
    await page.locator('#join button[type=submit]').click({timeout:15000}).catch(()=>{})
    if(await page.waitForFunction(()=>window.test?.w?.net?.online&&window.debug?.ready,null,{timeout:45000}).then(()=>true,()=>false))break
    if(--tries<=0)throw Error('no window.debug after joining '+server)
  }
  for(const s of spots){
    await page.evaluate(([x,z])=>debug.lookAt(x,z,80,0,60),[s.x,s.z])
    const ok=await page.waitForFunction(([x,z])=>{const t=test.town.current(x,z);return !!t?.built&&debug.ready()},[s.x,s.z],{timeout:120000,polling:500}).then(()=>true,()=>false)
    await page.waitForTimeout(1500)
    const r=await page.evaluate(walls?scanWalls:scan,[s.x,s.z,gap])
    result[s.name]=r
    if(walls){
      console.log(`\n== ${s.name} (${s.x},${s.z}) ${ok?'':'NOT READY '}tiles ${r.tiles} houses ${r.houses} upright tris ${r.tris}: ${r.pairs.reduce((a,p)=>a+p.area,0)} m² of fighting walls in ${r.pairs.length} places`)
      for(const p of r.pairs.slice(0,+opt('top',14)))console.log(String(p.area).padStart(6),'m² min',p.min,' at',p.at.join(','),' strips',p.strips.join(' '))
      continue
    }
    const total=r.pairs.reduce((a,p)=>a+p.n,0)
    console.log(`\n== ${s.name} (${s.x},${s.z}) ${ok?'':'NOT READY '}tiles ${r.tiles} meshes ${r.meshes} flat tris ${r.tris}: ${total} fighting pairs in ${r.pairs.length} kinds`)
    for(const p of r.pairs.slice(0,+opt('top',14)))console.log(String(p.n).padStart(6),' min',p.min,' at',p.at.join(','),' bias',p.bias.join('/'),' ',p.what)
  }
}finally{await browser.close()}
if(json)writeFileSync(json,JSON.stringify(result,null,1))
