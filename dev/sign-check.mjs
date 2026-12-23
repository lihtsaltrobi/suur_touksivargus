// B1763: how the street names and house numbers stand, over real tiles as the game builds them: signs over a window, a door
// or shop glass (the wall's own picture under them is read back, and the frames beside it), over another sign or a board,
// hidden behind something, two address signs on one front, how high they hang; posts on a carriageway, in a wall or before a
// crossing; and the junctions of named streets where no name is to be seen. Also each middle tile's drawn meshes, triangles
// and build time. The checks read only what is drawn, not the rules' own lists, and run on an older server too.
//   node dev/sign-check.mjs --url http://127.0.0.1:8460 [--url http://127.0.0.1:8461] [--places name,name] [--list] [--runs 3]
// The servers with DEBUG=1; Playwright and the graphics card as in dev/shots.mjs.
import {mkdirSync} from 'node:fs'
import {launch,open,shoot} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {network} from '../public/traffic.js'
import {junctionsOf,POST} from '../public/street-name-rules.js'

const argv=process.argv.slice(2),all=k=>argv.flatMap((a,i)=>a==='--'+k?[argv[i+1]]:[]),only=all('places')[0]?.split(',')
const urls=all('url'),list=argv.includes('--list'),runs=+(all('runs')[0]||1)
if(!urls.length)throw Error('--url http://127.0.0.1:PORT of a DEBUG=1 server')
export const places={juhkentali:[1572,1153],vanalinn:[830,192],kalamaja:[250,-760],mustamae:[-3550,4030],nomme:[-2544,6118],lasnamae:[7550,-430],
  tartu:[117570,114874],aegviidu:[50106,16000],kesklinn:[640,820],tapa:[70002,18413]}

// In the page: every built tile's signs against what is drawn round them.
async function audit(middle){
  const {STRIP_WINDOWS}=await import('./facade-kits-rules.js'),{inside,distance}=await import('./shapes.js')
  const tiles=[...test.town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-middle[0])<450&&Math.abs(t.z-middle[1])<450),out=[]
  const solids=tiles.flatMap(t=>t.solids)
  const glassAt=(strip,k,px,py)=>{
    if(strip===4)return py>4&&py<92
    if(strip===26)return py<106
    if(strip===28)return py>29&&py<101
    if(strip===6)return px>12&&px<116&&py>22&&py<112
    if(strip===16)return Math.abs(px-64)<26&&py>12&&py<120
    const t=STRIP_WINDOWS[strip]
    for(const p of [t,t?.more].filter(Boolean))for(const [x,y,w,h,mask] of p.open){
      const dx=(p.shift||0)*(k%2?-1:1)
      if(mask>>k&1&&px>x+dx&&px<x+dx+w&&py>y&&py<y+h)return true
    }
    return false
  }
  for(const t of tiles){
    const mine=t.signed?t.signed:[...(t.plates||[]).map(p=>({...p,text:(p.street?p.street+' ':'')+p.text,street:p.street||(p.corner?p.text:'')})),
      ...(t.posts||[]).map(([x,z])=>{ // an older server's posts: the name sample they stand beside
        let best=null,d=11;for(const [a,b,text,angle] of t.names){const s=Math.hypot(a-x,b-z),off=Math.abs((a-x)*Math.cos(angle)-(b-z)*Math.sin(angle));if(s<d&&off<.6){d=s;best={text,angle}}}
        return {x,z,y:t.height(x,z)+2.64,nx:Math.sin(best?.angle||0),nz:Math.cos(best?.angle||0),w:best?Math.min(4,1+best.text.length*.16):1,h:.57,text:best?.text||'?',street:best?.text,post:true}})]
    const walls=[],parts=[]
    let calls=0,triangles=0
    t.g.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry,p=g.attributes.position,n=(g.index?g.index.count:p.count)/3*(o.isInstancedMesh?o.count:1)
      calls++;triangles+=n
      if(o.name.startsWith('facade kits')){
        const m=o.instanceMatrix.array,frame=!g.attributes.wearShape
        for(let i=0;i<o.count;i++)parts.push({m:m.subarray(i*16,i*16+16),frame})
      }else if(g.attributes.room&&g.attributes.uv&&g.index)walls.push({p:p.array,uv:g.attributes.uv.array,ix:g.index.array,atlas:o.material.map?.image?.height===29*128})
    })
    // The walls' triangles by squares of 6 m.
    const cells=new Map(),key=(x,z)=>Math.floor(x/6)*65536+Math.floor(z/6)
    for(const w of walls)for(let i=0;i<w.ix.length;i+=3){
      const a=w.ix[i]*3,b=w.ix[i+1]*3,c=w.ix[i+2]*3,x0=Math.min(w.p[a],w.p[b],w.p[c]),x1=Math.max(w.p[a],w.p[b],w.p[c]),z0=Math.min(w.p[a+2],w.p[b+2],w.p[c+2]),z1=Math.max(w.p[a+2],w.p[b+2],w.p[c+2])
      if(x1-x0>200||z1-z0>200)continue
      for(let u=Math.floor(x0/6);u<=Math.floor(x1/6);u++)for(let v=Math.floor(z0/6);v<=Math.floor(z1/6);v++){const k=u*65536+v;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(w,i)}
    }
    // The nearest wall triangle from o along d within far: {d, strip, k, px, py}.
    const ray=(ox,oy,oz,dx,dz,far)=>{
      let best=null,least=far
      const seen=cells.get(key(ox,oz))||[]
      for(let q=0;q<seen.length;q+=2){
        const w=seen[q],i=seen[q+1],P=w.p,a=w.ix[i]*3,b=w.ix[i+1]*3,c=w.ix[i+2]*3
        const e1x=P[b]-P[a],e1y=P[b+1]-P[a+1],e1z=P[b+2]-P[a+2],e2x=P[c]-P[a],e2y=P[c+1]-P[a+1],e2z=P[c+2]-P[a+2]
        const hx=-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y,det=e1x*hx+e1y*hy+e1z*hz
        if(Math.abs(det)<1e-9)continue
        const sx=ox-P[a],sy=oy-P[a+1],sz=oz-P[a+2],u=(sx*hx+sy*hy+sz*hz)/det;if(u<-1e-4||u>1.0001)continue
        const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dz*qz)/det;if(v<-1e-4||u+v>1.0001)continue
        const d=(e2x*qx+e2y*qy+e2z*qz)/det;if(d<0||d>=least)continue
        least=d
        const A=w.ix[i]*2,B=w.ix[i+1]*2,C=w.ix[i+2]*2,U=w.uv[A]*(1-u-v)+w.uv[B]*u+w.uv[C]*v,T=(1-(w.uv[A+1]*(1-u-v)+w.uv[B+1]*u+w.uv[C+1]*v))*29,s=((U*4)%4+4)%4
        best={d,strip:w.atlas?Math.floor(T):-1,k:Math.floor(s),px:s%1*128,py:T%1*128}
      }
      return best
    }
    const rows=[]
    for(const s of mine){
      const bad=[],ground=t.height(s.x+s.nx*.6,s.z+s.nz*.6),row={x:+s.x.toFixed(1),z:+s.z.toFixed(1),text:s.text,street:s.street||'',post:!!s.post,high:+(s.y-ground).toFixed(2),bad}
      rows.push(row)
      if(s.post){
        const here=[...new Set([[s.x,s.z],...(t.posts||[]).filter(([x,z])=>Math.hypot(x-s.x,z-s.z)<2.2)].map(p=>p))].at(-1)
        const [x,z]=here
        if(t.ways.some(w=>w.width>=3&&distance(w.line,x,z)<w.width/2+.2))bad.push('post on the road')
        if(solids.some(o=>inside(o,x,z,.12)))bad.push('post in a wall')
        if((t.crossWalks||[]).some(w=>{const u=x-w.x,v=z-w.z;return Math.abs(u*w.dx+v*w.dz)<1.6&&Math.abs(-u*w.dz+v*w.dx)<w.hw+2.2}))bad.push('post before a crossing')
        for(const k of [-1,1])if(solids.some(o=>inside(o,s.x+s.nz*s.w/2*k,s.z-s.nx*s.w/2*k,.02)))bad.push('board into a wall')
        continue
      }
      const tx=s.nz,tz=-s.nx
      let glass=0,hidden=0,none=0
      for(const u of [-.48,-.25,0,.25,.48])for(const v of [-.46,0,.46]){
        const x=s.x+tx*u*s.w,z=s.z+tz*u*s.w,y=s.y+v*s.h
        const hit=ray(x+s.nx*.02,y,z+s.nz*.02,-s.nx,-s.nz,.5)
        if(!hit)none++
        else if(hit.strip>=0&&glassAt(hit.strip,hit.k,hit.px,hit.py))glass++
        const over=ray(x+s.nx*1.6,y,z+s.nz*1.6,-s.nx,-s.nz,1.5)
        if(over)hidden++
      }
      if(glass)bad.push('over a painted window')
      if(none>7&&!s.old)row.off=true
      if(hidden)bad.push('behind an awning or balcony')
      let frame=0,part=0
      for(const {m,frame:f} of parts){
        const cx=m[12]+m[8]/2-s.x,cz=m[14]+m[10]/2-s.z
        if(Math.abs(cx)>12||Math.abs(cz)>12)continue
        const half=(p,r)=>(Math.abs(m[0]*p+m[2]*r)+Math.abs(m[4]*p+m[6]*r)+Math.abs(m[8]*p+m[10]*r))/2
        const cy=m[13]+m[9]/2-s.y,hy=(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]))/2
        if(Math.abs(cy)>hy+s.h/2-.01||Math.abs(cx*tx+cz*tz)>half(tx,tz)+s.w/2-.01)continue
        const off=cx*s.nx+cz*s.nz,h=half(s.nx,s.nz)
        if(off+h<-.12||off-h>1.2)continue
        if(f)frame++;else part++
      }
      if(frame)bad.push('over a window or door frame')
      if(part)bad.push('over a board, pipe, door or balcony')
      if(mine.some(o=>o!==s&&!o.post&&o.nx*s.nx+o.nz*s.nz>.9&&Math.abs(o.y-s.y)<(o.h+s.h)/2&&Math.abs((o.x-s.x)*tx+(o.z-s.z)*tz)<(o.w+s.w)/2&&Math.abs((o.x-s.x)*s.nx+(o.z-s.z)*s.nz)<1))bad.push('over another sign')
      const own=t.solids.findIndex(o=>o.line&&inside(o,s.x-s.nx*.4,s.z-s.nz*.4,0))
      if(own>=0&&mine.some(o=>o!==s&&!o.post&&o.nx*s.nx+o.nz*s.nz>.98&&Math.abs((o.x-s.x)*s.nx+(o.z-s.z)*s.nz)<.3&&inside(t.solids[own],o.x-o.nx*.4,o.z-o.nz*.4,0)))bad.push('two on one front')
    }
    const way=({line,width,name,limits,link,bridge,passage})=>({line,width,name,limits,link,bridge,passage})
    out.push({i:t.x/300,j:t.z/300,rows,calls,triangles,ms:t.buildMs,houses:t.addresses.filter(a=>a[3]).length,ways:t.ways.map(way),reach:(t.reach||[]).map(way),posts:(t.posts||[]).length})
  }
  return out
}

if(import.meta.main){
  const {browser}=await launch(),dir='.debug/sign-check',o={...parseArgs(['--time','13:00','--season','summer','--weather','clear','--size','480x300'])}
  mkdirSync(dir,{recursive:true})
  const table={}
  try{
    for(const url of urls){
      const side={...await open(browser,url,o,url),name:'s'},sum={},cost={}
      const add=(k,n=1)=>sum[k]=(sum[k]||0)+n
      for(const [name,[x,z]] of Object.entries(places)){
        if(only&&!only.includes(name))continue
        const times=[]
        let tiles
        for(let r=0;r<runs;r++){
          if(r)side.flushed=false
          await shoot(side,[{name,look:[x,z,30,0,20]}],o,'check',dir)
          if(!r)tiles=await side.page.evaluate(audit,[x,z])
          times.push(await side.page.evaluate(([x,z])=>test.town.current(x,z).buildMs,[x,z]))
        }
        const near=tiles.find(t=>t.i===Math.round(x/300)&&t.j===Math.round(z/300))
        cost[name]={calls:near.calls,triangles:Math.round(near.triangles),ms:+times.sort((a,b)=>a-b)[times.length>>1].toFixed(0),'house signs':near.rows.filter(r=>!r.post).length,posts:near.posts,houses:near.houses}
        const signs=tiles.flatMap(t=>t.rows)
        for(const t of tiles){
          add('tiles');add('addresses',t.houses);add('posts',t.posts)
          for(const r of t.rows){
            if(!r.post){add('house signs');if(r.high<2)add('lower than 2 m');if(r.high>4.4)add('higher than 4.4 m')}
            if(r.bad.length&&!r.post)add('house signs with a fault')
            for(const b of new Set(r.bad)){add(b);if(list)console.log(name,b,r.text,r.x+','+r.z,r.high)}
          }
          for(const j of junctionsOf(network([...t.ways,...t.reach]))){
            if(Math.round(j.x/300)!==t.i||Math.round(j.z/300)!==t.j)continue
            // One at the edge of the nine tiles has signs that were not looked at.
            if(Math.max(Math.abs(j.x-near.i*300),Math.abs(j.z-near.j*300))>425)continue
            add('junctions')
            const shown=j.names.filter(n=>signs.some(s=>s.street===n&&Math.hypot(s.x-j.x,s.z-j.z)<30+j.r)).length
            if(!shown){add('junctions with no name');if(list)console.log(name,'no name',j.names.join(' / '),j.x.toFixed(0)+','+j.z.toFixed(0))}
            else if(shown<j.names.length)add('junctions with a name missing')
          }
        }
      }
      table[url]=sum
      console.log(url);console.table(cost)
      await side.page.close()
    }
  }finally{await browser.close()}
  const keys=[...new Set(Object.values(table).flatMap(Object.keys))]
  console.table(Object.fromEntries(keys.map(k=>[k,Object.fromEntries(Object.entries(table).map(([u,s])=>[u,s[k]||0]))])))
}
