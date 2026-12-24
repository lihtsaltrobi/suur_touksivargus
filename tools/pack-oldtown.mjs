// B1012: the real shapes of the old town's houses, for public/oldtown.js.
// node tools/pack-oldtown.mjs tallinn.gml oldtown-osm.json 2026-12-17 writes server/oldtown.json.gz from
// the national 3D building data (hooned_lod2-Tallinn-citygml.zip, unpacked), the output of
// tools/extract-oldtown.py and the date both were fetched.
import {createReadStream,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {ShapeUtils,Vector2} from '../public/vendor/three.module.min.js'
import {E,N,data} from '../server/geo.mjs'
import {tidy,far} from './tidy-oldtown.mjs'
import {inOldTown,onToompea,kinds,covers,spires} from '../public/oldtown-rules.js'

const within=(l,x,z)=>{
  let hit=false
  for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>z)!==(l[j][1]>z)&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])hit=!hit
  return hit
}
const turn=l=>l.reduce((s,p,k)=>{const q=l[(k+1)%l.length];return s+q[0]*p[1]-p[0]*q[1]},0)/2
const middle=l=>[0,1].map(i=>(Math.min(...l.map(p=>p[i]))+Math.max(...l.map(p=>p[i])))/2)

// Buildings as 3D faces [x,y,z], read member by member like server/land.mjs does.
const members=[]
{
  let text=''
  for await(const chunk of createReadStream(process.argv[2]).setEncoding('utf8')){
    const parts=(text+chunk).split('</core:cityObjectMember>');text=parts.pop()
    for(const m of parts){
      const faces=[...m.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(r=>{
        const c=r[1].trim().split(/\s+/).map(Number),l=[]
        for(let k=0;k<c.length-2;k+=3){const p=[c[k+1]-E,c[k+2],N-c[k]];if(!l.length||Math.hypot(...p.map((v,i)=>v-l.at(-1)[i]))>.02)l.push(p)}
        if(l.length>1&&Math.hypot(...l[0].map((v,i)=>v-l.at(-1)[i]))<=.02)l.pop()
        return l
      }).filter(l=>l.length>2)
      if(!faces.length)continue
      const [x,z]=middle(faces.flat().map(p=>[p[0],p[2]]))
      // Toompea's houses outside the old town only keep the wall off them (B1477).
      if(inOldTown(x,z)||onToompea(x,z))members.push({x:+x.toFixed(1),z:+z.toFixed(1),faces,own:inOldTown(x,z)})
    }
  }
}

const paint=c=>{
  const named={white:'#f4efe4',gray:'#a9a69f',grey:'#a9a69f',black:'#33333a',brown:'#7a5138',gold:'#c9a24a'}[c]||c
  return /^#[0-9a-f]{6}$/i.test(named||'')?parseInt(named.slice(1),16):-1
}
const drawn=JSON.parse(readFileSync(process.argv[3],'utf8')).map(([line,t])=>({line:line.map(project),t}))
// B1477: a retaining wall counts only where it carries on from a mapped town wall, as the castle's south wall
// does from Pikk Hermann.
{
  const ends=new Set(drawn.filter(o=>o.t.wall&&!o.t.retaining).flatMap(o=>o.line.map(p=>p.join())))
  for(let i=drawn.length;i--;)if(drawn[i].t.retaining&&![drawn[i].line[0],drawn[i].line.at(-1)].some(p=>ends.has(p.join())))drawn.splice(i,1)
}
const osm=drawn.filter(o=>!o.t.wall),cityWall=drawn.filter(o=>o.t.wall&&!o.t.retaining).flatMap(o=>o.line.slice(1).flatMap((q,k)=>[.1,.3,.5,.7,.9].map(f=>o.line[k].map((v,i)=>v+(q[i]-v)*f))))
// Red and brown tiles unless the map says copper, or a grey or dark roof.
function cover(t){
  const c=paint(t['roof:colour']),m=t['roof:material']
  if(m==='copper')return covers.copper
  if(c>=0){const r=c>>16,g=c>>8&255,b=c&255;return g>r*1.08&&g>=b?covers.copper:r<g*1.18&&r<b*1.3?covers.metal:covers.tiles}
  return covers.tiles
}

const key=l=>l.map(p=>p.map(v=>v.toFixed(2))).join(' '),tiles={}
let count=0,hidden=0,blind=0
const houses=members.map(m=>{
  const all=m.faces.flat(),floor=Math.min(...all.map(p=>p[1]))
  // Blocky spires go: oldtown.js turns the real ones on the stumps.
  for(const s of spires)if(s.cut)for(const p of all)if(p[1]>floor+s.cut&&Math.hypot(p[0]-s.x,p[2]-s.z)<s.clear)p[1]=floor+s.cut
  const flat=m.faces.map(l=>{
    let nx=0,ny=0,nz=0
    l.forEach(([a,b,c],i)=>{const [d,e,f]=l[(i+1)%l.length];nx+=(b-e)*(c+f);ny+=(c-f)*(a+d);nz+=(a-d)*(b+e)})
    const size=Math.hypot(nx,ny,nz)
    return {l,up:size?ny/size:0,size:size/2,n:[nx/size,nz/size]}
  }).filter(f=>f.size>.03)
  // A point on a straight edge only adds triangles.
  for(const f of flat)if(Math.abs(f.up)<.5||!f.l.every(p=>p[1]<floor+.1))for(let i=f.l.length-1;i>=0&&f.l.length>3;i--){
    const p=f.l[i],a=f.l.at(i-1),b=f.l[(i+1)%f.l.length],u=b.map((v,k)=>v-a[k]),v=p.map((w,k)=>w-a[k]),d=Math.hypot(...u)
    const t=d?u.reduce((s,w,k)=>s+w*v[k],0)/d/d:0
    if(t>=0&&t<=1&&Math.hypot(...v.map((w,k)=>w-t*u[k]))<.06)f.l.splice(i,1)
  }
  const seen=new Set(),outer=[],yards=[]
  for(const {l,up} of flat){
    if(Math.abs(up)<.5||!l.every(p=>p[1]<floor+.1))continue
    const line=l.map(p=>[p[0],p[2]]);if(seen.has(key(line)))continue
    seen.add(key(line));(turn([...line])>0?outer:yards).push(line)
  }
  if(!outer.length)outer.push(...yards.splice(0))
  return {...m,floor,flat,outer,yards}
}).filter(m=>m.outer.length),packed=houses.filter(h=>h.own)

// The neighbour's roof at a point, in metres above sea level.
const roofs=houses.map(h=>{
  const tri=[]
  for(const {l,up} of h.flat)if(Math.abs(up)>.08&&!l.every(p=>p[1]<h.floor+.1)){
    const line=l.map(p=>new Vector2(p[0],p[2]))
    for(const t of ShapeUtils.triangulateShape(line,[]))tri.push(t.map(i=>l[i]))
  }
  return tri
})
function roofAt(i,x,z){
  let top
  for(const [p,q,r] of roofs[i]){
    const d=(q[2]-r[2])*(p[0]-r[0])+(r[0]-q[0])*(p[2]-r[2]);if(Math.abs(d)<1e-6)continue
    const u=((q[2]-r[2])*(x-r[0])+(r[0]-q[0])*(z-r[2]))/d,v=((r[2]-p[2])*(x-r[0])+(p[0]-r[0])*(z-r[2]))/d
    if(u<0||v<0||u+v>1)continue
    const y=u*p[1]+v*q[1]+(1-u-v)*r[1];if(!(top>=y))top=y
  }
  return top
}

const d=v=>Math.round(v*10)
packed.forEach(h=>{const own=houses.indexOf(h)
  const X=p=>d(p[0]-h.x),Z=p=>d(p[2]-h.z),Y=y=>d(y-h.floor)
  const tags=osm.filter(o=>within(o.line,h.x,h.z)||h.outer.some(l=>within(l,...middle(o.line)))).map(o=>o.t)
  const t=Object.assign({},...tags.sort((a,b)=>Object.keys(a).length-Object.keys(b).length))
  const named=n=>tags.some(t=>t.name?.includes(n))
  // A house of the town wall: long, thin, and the mapped wall runs along it.
  const thin=h.outer.length===1&&Math.abs(turn([...h.outer[0]]))*2/h.outer[0].reduce((s,p,i,l)=>s+Math.hypot(p[0]-l[(i+1)%l.length][0],p[1]-l[(i+1)%l.length][1]),0)<6.5
  const kind=named('Raekoda')?kinds.hall:thin&&cityWall.filter(([x,z])=>within(h.outer[0],x,z)).length>2?kinds.fort:/church|cathedral/.test(t.building)?kinds.church:t.man_made==='tower'||/gate|tower/.test(t.historic||'')?kinds.fort:kinds.house
  const main=named('Nevski')?covers.metal:named('Raekoda')?covers.tiles:cover(t),walls=[],gables=[],top=[]
  for(const {l,up,n} of h.flat){
    if(Math.abs(up)<=.08){
      // Cut the wall at each of its corners and take every strip from the lowest edge to the highest.
      const along=[n[1],-n[0]],s=p=>p[0]*along[0]+p[2]*along[1],base=l[0],at=v=>[base[0]+along[0]*(v-s(base)),0,base[2]+along[1]*(v-s(base))]
      const cuts=[...new Set(l.map(p=>+s(p).toFixed(2)))].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.04),strips=[]
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],b=cuts[i],mid=(a+b)/2,edges=[]
        l.forEach((p,k)=>{
          const q=l[(k+1)%l.length],u=s(p),v=s(q)
          if(Math.min(u,v)<mid&&Math.max(u,v)>mid){const y=w=>p[1]+(q[1]-p[1])*Math.min(1,Math.max(0,(w-u)/(v-u)));edges.push([y(a),y(b)])}
        })
        edges.sort((p,q)=>p[0]+p[1]-q[0]-q[1])
        for(let k=0;k+1<edges.length;k+=2){
          const [l0,l1]=edges[k],[h0,h1]=edges[k+1],low=Math.max(l0,l1),high=Math.min(h0,h1)
          if(high-low<.05){strips.push({a,b,tri:[[a,l0],[b,l1],[b,h1],[a,h0]]});continue}
          const last=strips.findLast(q=>!q.tri)
          if(last&&last.b===a&&Math.abs(last.low-low)<.06&&Math.abs(last.high-high)<.06)last.b=b
          else strips.push({a,b,low,high})
          if(Math.abs(h0-h1)>.05)strips.push({a,b,tri:[[a,high],[b,high],h0>h1?[a,h0]:[b,h1]]})
          if(Math.abs(l0-l1)>.05)strips.push({a,b,tri:[[a,low],[b,low],l0<l1?[a,l0]:[b,l1]]})
        }
      }
      for(const q of strips){
        if(q.tri){for(let i=2;i<q.tri.length;i++){const f=[q.tri[0],q.tri[i-1],q.tri[i]].flatMap(([v,y])=>{const p=at(v);return [X(p),Y(y),Z(p)]});gables.push(...f)}continue}
        const p=at(q.a),r=at(q.b),m=at((q.a+q.b)/2);let {low,high}=q,fire=0
        for(const side of [.7,-.7]){
          const x=m[0]+n[0]*side,z=m[2]+n[1]*side
          if(h.outer.some(l=>within(l,x,z))&&!h.yards.some(l=>within(l,x,z)))continue
          const next=houses.findIndex((o,i)=>i!==own&&o.own&&Math.hypot(o.x-x,o.z-z)<90&&o.outer.some(l=>within(l,x,z))&&!o.yards.some(l=>within(l,x,z)))
          if(next<0)continue
          const roof=roofAt(next,x,z);if(!(roof>low+.3))continue
          fire=1;low=Math.min(roof-.4,high)
        }
        if(high-low<.15){hidden++;continue}
        blind+=fire;walls.push(X(p),Z(p),X(r),Z(r),Y(low),Y(high),fire)
      }
    }else if(!l.every(p=>p[1]<h.floor+.1)&&up>0){
      const line=l.map(p=>new Vector2(p[0],p[2]))
      const size=Math.abs(ShapeUtils.area(line))
      for(const f of ShapeUtils.triangulateShape(line,[]))top.push(up>.985&&size>25?covers.flat:main,...f.flatMap(i=>[X(l[i]),Y(l[i][1]),Z(l[i])]))
    }
  }
  const ring=l=>l.flatMap(p=>[d(p[0]-h.x),d(p[1]-h.z)]),holes=h.outer.map(()=>[])
  for(const y of h.yards){const i=h.outer.findIndex(l=>within(l,...y[0]));if(i>=0)holes[i].push(ring(y))}
  const [a,b]=h.outer[0][0],tile=[a,b].map(v=>Math.round(v/300)).join(',')
  ;(tiles[tile]??=[]).push([kind,paint(t['building:colour']),h.x,+h.floor.toFixed(1),h.z,h.outer.map(ring),holes,walls,gables,top]);count++
})
// The free-standing town wall: the mapped line where no house stands on it and no street or path goes
// through, in pieces of up to 12 m that each stand on their own bit of ground (floor null).
const ways=JSON.parse(gunzipSync(await data('walks',2,0))).map(([width,,...f])=>Object.assign(f.flatMap((v,k)=>k%2?[]:[[v,f[k+1]]]),{width}))
// The distance to a line, and how square to the wall (ux,uz) its nearest stretch runs: 0 along it, 1 across.
const near=(x,z,l,ux=0,uz=0)=>{let best=Infinity,cross=0;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],[c,e]=l[i],u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),g=Math.hypot(x-a-t*u,z-b-t*v);if(g<best){best=g;cross=Math.abs(u*uz-v*ux)/(Math.hypot(u,v)||1)}}return [best,cross]}
const off=(x,z,l)=>near(x,z,l)[0]
// B1477: on Toompea a path along the wall's foot or top keeps it, as in Kuberneri aed and on Falgi tee,
// unless it runs over the wall's inner half (half: the piece's half width).
const blocks=(x,z,ux,uz,half)=>ways.some(l=>{const [g,cross]=near(x,z,l,ux,uz);return g<3.2&&(!onToompea(x,z)||cross>.45||g<l.width/2+half/2)})
// Only between the wall towers, as the same tag marks the earth bastions, or on Toompea (B1477): its walls
// stand on the bank, Pikk Hermann's side, along Falgi tee and round the bastions, with no tall tower near.
const towers=Object.values(tiles).flat().filter(h=>h[0]===kinds.fort&&Math.max(...h[9].filter((_,i)=>i%10%3===2))>190)
// and the towers OpenStreetMap has where the laser data has none, as Pikk Hermann and Pilsticker.
const mapped=osm.filter(o=>o.t.man_made==='tower').map(o=>middle(o.line))
const tower=(x,z)=>towers.some(h=>Math.hypot(h[2]-x,h[4]-z)<42)||mapped.some(([u,v])=>Math.hypot(u-x,v-z)<42)
let pieces=0;const laid=[]
for(const {line,t} of drawn.filter(o=>o.t.wall))for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[c,e]=line[i],len=Math.hypot(c-a,e-b),ux=(c-a)/len,uz=(e-b)/len
  // A retaining wall, or Toompea's away from its towers, is a bank wall: thin, 1.2 m over the high side
  // (the client lifts each piece by the slope under it), with no roof.
  const mid=[(a+c)/2,(b+e)/2],bank=t.retaining||onToompea(...mid)&&!tower(...mid)
  const w=bank?6:12,top=bank?12:74,ridge=bank?12:86
  const open=s=>{const x=a+ux*s,z=b+uz*s;return (onToompea(x,z)||!t.retaining&&inOldTown(x,z)&&towers.some(h=>Math.hypot(h[2]-x,h[4]-z)<42))&&!houses.some(h=>Math.hypot(h.x-x,h.z-z)<120&&h.outer.some(l=>within(l,x,z)))&&!blocks(x,z,ux,uz,w/10)&&!laid.some(l=>off(x,z,l)<2)}
  for(let s=0;s<len;){
    if(!open(s)){s+=.5;continue}
    let f=s;while(f<Math.min(len,s+12)&&open(Math.min(len,f+.5)))f=Math.min(len,f+.5)
    if(f-s>=1.5){
      const x=+(a+ux*(s+f)/2).toFixed(1),z=+(b+uz*(s+f)/2).toFixed(1),h=d((f-s)/2+.3)
      const p=(u,v)=>[Math.round(ux*u-uz*v),Math.round(uz*u+ux*v)],q=[p(-h,-w),p(h,-w),p(h,w),p(-h,w)],eave=[p(-h,-w-3),p(h,-w-3),p(h,w+3),p(-h,w+3)],m=[p(-h,0),p(h,0)]
      const roof=(...t)=>[covers.tiles,...t.flat()],at=([u,v],y)=>[u,y,v]
      ;(tiles[[x,z].map(v=>Math.round(v/300)).join(',')]??=[]).push([kinds.fort,-1,x,null,z,[turn(q.map(v=>[...v]))>0?q.flat():[...q].reverse().flat()],[[]],q.flatMap((v,k)=>[...v,...q[(k+1)%4],0,top,0]),
        ...bank?[[],[covers.flat,...at(q[0],top),...at(q[1],top),...at(q[2],top),covers.flat,...at(q[0],top),...at(q[2],top),...at(q[3],top)]]:[
        [...at(q[0],top),...at(q[3],top),...at(m[0],ridge),...at(q[1],top),...at(q[2],top),...at(m[1],ridge)],
        [...roof(at(eave[0],top-1),at(eave[1],top-1),at(m[1],ridge)),...roof(at(eave[0],top-1),at(m[1],ridge),at(m[0],ridge)),...roof(at(eave[2],top-1),at(eave[3],top-1),at(m[0],ridge)),...roof(at(eave[2],top-1),at(m[0],ridge),at(m[1],ridge))]]])
      pieces++;laid.push([[a+ux*s,b+uz*s],[a+ux*f,b+uz*f]])
    }
    s=f+.5
  }
}
// B1963: a few whole slopes for each roof instead of the survey's scraps, and the same houses for far off.
tidy(tiles)
writeFileSync(new URL('../public/oldtown-far.bin',import.meta.url),gzipSync(far(tiles).bytes,{level:9}))
const out=gzipSync(JSON.stringify({source:'Maa- ja Ruumiamet LoD2 buildings; © OpenStreetMap contributors, ODbL 1.0; '+process.argv[4],tiles}),{level:9})
writeFileSync(new URL('../server/oldtown.json.gz',import.meta.url),out)
const list=Object.values(tiles).flat(),sum=(i,n)=>list.reduce((s,h)=>s+h[i+1].length/n,0)
console.log(pieces+' pieces of town wall, '+count+' houses in '+Object.keys(tiles).length+' tiles ('+Object.keys(tiles).join(' ')+'), '+sum(6,7)+' walls ('+blind+' fire walls, '+hidden+' hidden left out), '+sum(7,9)+' gable and '+sum(8,10)+' roof triangles, '+out.length+' bytes')
const tall=h=>[h[2]|0,h[4]|0,Math.max(...h[9].filter((_,i)=>i%10%3===2))/10].join(',')
console.log('churches '+list.filter(h=>h[0]===1).map(tall).join(' ')+'\nforts '+list.filter(h=>h[0]===2).map(tall).join(' '))
process.exit(0)
