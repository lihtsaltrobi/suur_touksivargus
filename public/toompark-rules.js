// B1602: Toompea seen from the Toompuiestee pavement. A limestone retaining wall along the top of the slope, gravel
// paths up the slope, a few more trees and firs on it, and benches, bins, lamps and planters along the park side of
// Toompuiestee. Pure data and geometry here, tested in toompark.test.mjs; toompark.js builds it into the tiles.
// Game metres (projection.js); traced by hand from OpenStreetMap (2026-12) against the game's own tiles.

// The wall: OSM barrier=city_wall ways 43905246 and 1567633056, the western edge of Toompea from the Patkuli
// viewing platform (which keeps its own parapet) down to where the castle's tall LoD2 walls begin. Moved 1.7…2.2 m
// down the slope so it stands in front of the old town's low parapet pieces (oldtown.js), clear of the houses and
// of the footway along its foot (OSM 28258400). Samples about 3 m apart: x, z and the height of the top in game
// metres, computed from the tiles' ground: a 1 m parapet over the plateau, the face at least 3.2 m over the slope
// below (at most 2 m over the plateau). The slope is on the left going along: outward is (-dz, dx).
export const wall=[
  [297.7,10,28.1],[295.1,11.4,29.3],[292.4,12.8,31.5],[289.8,14.2,32.3],[287.1,15.6,32.5],[284.5,17,32.5],
  [281.8,18.5,32.4],[279.2,19.9,32.3],[276.5,21.3,32],[273.9,22.8,31.7],[271.4,24.5,31.3],[269,26.2,30.9],
  [266.5,27.9,30.6],[264,29.6,30.4],[261.6,31.4,30.5],[259.5,33.5,30.8],[257.4,35.7,31.1],[255.4,37.8,31.3],
  [253.3,40,31.4],[251.2,42.1,31.5],[249.1,44.3,31.6],[247,46.4,31.7],[245,48.6,31.8],[243.2,51,32],[241.4,53.4,32.1],
  [239.5,55.8,32.2],[237.7,58.2,32.3],[235.8,60.5,32.4],[233.8,62.7,32.5],[231.7,64.9,32.5],[229.7,67.1,32.6],
  [227.7,69.4,32.6],[225.7,71.6,32.7],[223.7,73.8,32.7],[221.7,76,32.7],[219.7,78.3,32.8],[217.9,80.7,32.8],
  [216.4,83.3,32.8],[214.8,85.8,32.9],[213.2,88.3,32.9],[211.6,90.9,32.9],[210,93.4,33],[208.4,96,33.1],[206.9,98.5,33.1],
  [205.3,101.1,33.2],[203.7,103.6,33.2],[202.1,106.2,33.2],[200.5,108.7,33.3],[198.9,111.3,33.4],[197.3,113.8,33.7],
  [195.8,116.4,33.9],[194.2,118.9,34.2],[192.9,121.7,34.4],[191.8,124.4,34.7],[190.6,127.2,34.8],[189.4,129.9,34.8],
  [188.2,132.7,34.8],[187.2,135.5,34.8],[186.3,138.4,34.7],[185.3,141.2,34.5],[184.4,144.1,34.4],[183.5,146.9,34.1],
  [182.5,149.7,33.8],[181.6,152.6,33.6],[180.6,155.4,33.4],[179.6,158.3,33.2],[178.5,161.1,33],[177.4,163.9,32.7],
  [176.4,166.7,32.5],[175.3,169.5,32.3],[174.2,172.3,32.2],[173.1,175.1,32.2],[172,177.9,32.2],[170.9,180.6,32.2],
  [169.9,183.4,32.2],[168.8,186.2,32.1],[167.7,189,32],[166.6,191.8,31.8],[165.5,194.6,31.7],[164.4,197.4,31.5],
  [163.4,200.2,31.4]
]
// Its cross-section: thickness, how deep it goes into the ground, the coping stone on top and its overhang.
export const thick=1.2,sink=.6,coping=.16,lip=.08
// The texture's size on the wall in metres: block courses stay level along the slope.
export const course={u:3,v:1.5}

// The gravel paths on the slope: OSM footways 28258405 (from the pond's corner along the slope to Kuberneri aed) and
// 50659780 (diagonally up towards Patkuli), simplified to 0.3 m. The tiles already draw them as thin lines.
export const paths=[
  [[204.9,38.8],[202,50.2],[196.9,65.6],[189.6,85.1],[180.8,103.6],[173.3,117.9],[161.8,144.5],[140.6,197],[133.8,219],
    [122.2,260.6],[121.2,271.3],[120.3,275.5],[118,282],[117.1,290.5],[120.3,315.7]],
  [[178.1,46.7],[204.4,33.5],[212.3,33],[254.3,2.4],[305.3,-29.1],[336.7,-46.8]]
]
export const pathWidth=2.4,pathLift=.13,pathStep=1.5

// Along the park side of Toompuiestee (its eastern one-way carriageway) from the Toompark corner by Kopli down to
// Falgi tee: a lamp about every 30 m, between them a bench (its back to the park) with a bin beside it, and once two
// planters with a bush. Each stands on the grass strip between the pavement and the park path or on the park's
// edge: beyond the pavement (5.5 m from the carriageway's middle), off every path and street, 9 m from side streets,
// clear of houses, the pond and the trees and lamps already there (toompark.test.mjs). [kind, x, z, a]: a turns a
// lamp's arm and a bench's seat to the street (a bench's back is its +x, a lamp's head its +z, verges.js).
export const furniture=[
  ['lamp',-65,351.9,-1.39],['bench',-68.6,342.4,.18],['bin',-69.3,340.6,-1.39],['lamp',-71,327.6,-1.39],
  ['bench',-71.8,313.5,.14],['bin',-71.9,315.4,-1.43],['lamp',-75.1,298.3,-1.43],['lamp',-63.1,217.2,-2.11],
  ['bench',-53.3,203.8,-.38],['bin',-54.3,205.5,-1.95],['lamp',-50.6,189,-1.98],['bench',-44.1,181.4,-.41],
  ['bin',-45.2,183,-1.98],['bench',-31.9,146.9,-.41],['bin',-31.5,145,-1.98],['lamp',-27,133.7,-1.97],
  ['bench',-13.9,118.8,-.37],['bin',-13.6,116.9,-1.95],['lamp',-14.8,106.1,-1.95],['bench',-8.3,93.4,-.46],
  ['bin',-7.9,91.5,-2.03],['lamp',-3,79.3,-2.03],['planter',3.7,65.8,-2.03],['planter',5,63.1,-2.03],
  ['lamp',9.7,52.1,-2.03],['bench',17.4,40,-.55],['bin',18.1,38.2,-2.12],['lamp',25.1,27.1,-2.12],
  ['bench',34.3,16.3,-.65],['bin',35.1,14.5,-2.23],['lamp',43.1,4.7,-2.28],['bench',52.9,-5.4,-.81],['bin',54,-7,-2.38],
  ['lamp',62.6,-17,-2.38],['lamp',83.6,-37.7,-2.43],['bench',99.3,-45.5,-.86],['bin',100.5,-47.1,-2.43],
  ['lamp',105.3,-58.3,-2.45],['bench',119.9,-64.2,-.88],['bin',121,-65.8,-2.5],['lamp',131,-73.5,-2.5],
  ['bench',143.3,-81.9,-.94],['bin',144.6,-83.4,-2.51]
].map(([kind,x,z,a])=>({kind,x,z,a}))
// How far each keeps the tile's own trees and benches off (clearings.js keep), and its own reach from its middle.
export const room={lamp:1.5,bench:2,bin:1.2,planter:1.6},size={lamp:.3,bench:1,bin:.4,planter:.8}
// A lamp's head: 1 m out along its arm, 5.13 m up (as verges.js).
export const head=(q,y)=>[q.x+Math.sin(q.a),y+5.13,q.z+Math.cos(q.a)]

// Trees on the bare upper slope in the parks, on a jittered 8 m grid, 4 m from the trees already there, 3.6 m from
// the paths, 6 m from the wall. [x, z, fir]: the tiles' trees choose their kind from where they stand (grove.js),
// so these stand where it comes out a spruce (fir 1) or a round broadleaf (0).
export const trees=[
  [292,-28,0],[259,-20,0],[274,-17,0],[243,-9,0],[309,-15,0],[300,-5,0],[225,6,0],[225,13,1],[268,9,1],[250,18,0],
  [245,26,0],[218,36,0],[226,37,1],[208,45,0],[212,66,0],[187,74,0],[206,78,1],[170,86,0],[179,82,1],[163,94,0],
  [196,91,0],[165,118,0],[153,141,1],[164,166,0],[137,181,0],[136,190,0],[131,197,0],[130,206,0],[122,238,0]
]

// ---- Geometry, shared by the builder and the tests.
// Whether the 300 m tile t (centred on t.x, t.z) holds the point, and the tile's square [x0, z0, x1, z1].
export const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
export const square=t=>[t.x-150,t.z-150,t.x+150,t.z+150]
// The area all of it lies in, so other tiles skip at once.
export const bounds=[-90,-120,345,410]
export const touches=b=>b[0]<bounds[2]&&b[2]>bounds[0]&&b[1]<bounds[3]&&b[3]>bounds[1]
// The outward normal (to the left going along) at each vertex, averaged over the two segments at a bend.
export function normals(line){
  return line.map((_,i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1
    return [-dz/l,dx/l]
  })
}
// Metres along the line at each vertex.
export function lengths(line){
  const s=[0]
  for(let i=1;i<line.length;i++)s.push(s[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return s
}
// A value at a fractional vertex index k, linear between vertices; v(i) gives the value (a number or an array).
export function lerp(v,k){
  const i=Math.min(Math.floor(k),Math.max(0,Math.ceil(k)-1)),f=k-i,a=v(i)
  if(!f)return a
  const b=v(i+1)
  return Array.isArray(a)?a.map((x,j)=>x+(b[j]-x)*f):a+(b-a)*f
}
// The parts of a line inside a square box, as lists of fractional vertex indices: a part that leaves the box ends on
// its edge, so the two tiles of a seam meet at the same point.
export function clip(line,[x0,z0,x1,z1]){
  const parts=[];let part=null
  const ins=([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az
    let t0=0,t1=1
    for(const [p,q] of [[-dx,ax-x0],[dx,x1-ax],[-dz,az-z0],[dz,z1-az]]){
      if(!p){if(q<0){t0=1;t1=0}continue}
      const r=q/p
      if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r)
    }
    if(t0>t1||t1-t0<1e-9){if(part){parts.push(part);part=null}continue}
    const a=i-1+t0,b=i-1+t1
    if(!part||Math.abs(part.at(-1)-a)>1e-9){if(part)parts.push(part);part=[a]}
    part.push(b)
    if(t1<1||!ins(line[i])){parts.push(part);part=null}
  }
  if(part)parts.push(part)
  return parts.filter(p=>p.length>1)
}
// The wall's cross-section at a point p {x, z, top} with outward normal n, on ground(x, z): the inner and outer foot,
// how deep each goes and the top. The top keeps at least half a metre over the ground on both sides, so the wall
// never sinks into the slope even where the ground differs from the one it was planned on.
export function section(p,n,ground){
  const h=thick/2,inner=[p.x-n[0]*h,p.z-n[1]*h],outer=[p.x+n[0]*h,p.z+n[1]*h]
  const gIn=ground(...inner),gOut=ground(...outer)
  return {inner,outer,top:Math.max(p.top,gIn+.5,gOut+.5),lowIn:gIn-sink,lowOut:gOut-sink}
}
// A path as quads across it ([x, z, a] corners, a from -1 at its left edge to 1 at its right), about `step` long.
export function strip(line,width=pathWidth,step=pathStep){
  const pts=[],s=lengths(line),total=s.at(-1),n=Math.max(1,Math.ceil(total/step))
  for(let i=0;i<=n;i++){
    const d=total*i/n;let j=1
    while(j<line.length-1&&s[j]<d)j++
    const k=j-1+(s[j]-s[j-1]?(d-s[j-1])/(s[j]-s[j-1]):0)
    pts.push(k)
  }
  const nl=normals(line),w=width/2,quads=[]
  const at=k=>{const [x,z]=lerp(i=>line[i],k),[nx,nz]=lerp(i=>nl[i],k),l=Math.hypot(nx,nz)||1;return [x,z,nx/l,nz/l]}
  for(let i=1;i<pts.length;i++){
    const [ax,az,anx,anz]=at(pts[i-1]),[bx,bz,bnx,bnz]=at(pts[i])
    const A=a=>[ax+anx*w*a,az+anz*w*a,a],B=a=>[bx+bnx*w*a,bz+bnz*w*a,a]
    quads.push([A(1),A(0),B(0),B(1)],[A(0),A(-1),B(-1),B(0)])
  }
  return quads
}
// A convex polygon of [x, z, a] corners cut to a box (Sutherland–Hodgman), a carried along.
export function cut(poly,[x0,z0,x1,z1]){
  let out=poly
  for(const [f,c] of [[p=>p[0]-x0,0],[p=>x1-p[0],0],[p=>p[1]-z0,1],[p=>z1-p[1],1]]){
    const src=out;out=[]
    for(let i=0;i<src.length;i++){
      const a=src[i],b=src[(i+1)%src.length],fa=f(a),fb=f(b)
      if(fa>=0)out.push(a)
      if(fa>=0!==fb>=0){const t=fa/(fa-fb);out.push(a.map((v,j)=>v+(b[j]-v)*t))}
    }
    if(out.length<3)return []
  }
  return out
}
// The ground the tile's own trees and benches keep off: round each piece of furniture and along the wall. (The
// trees above stand 4 m from the tile's own; a keep would stop them too, since they grow with the tile's own.)
export function keeps(){
  return [...furniture.map(q=>[q.x,q.z,room[q.kind]]),...wall.map(([x,z])=>[x,z,2.2])]
}
