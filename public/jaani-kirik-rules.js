// B2201: Jaani kirik (St John's Church, 1867, Christoph August Gabler) at the end of Vabaduse väljak as it is: the slender west tower with its
// four pinnacles, open lantern and spire, the gabled porch with the rose window, a high nave between two lower aisles, an annex on
// each side, buttresses with little roofs of their own and the many-sided chancel to Pärnu maantee.
//
// Measured, from the Land Board's ALS point cloud of 2024 (map sheet 588542): where the walls stand, the eaves, ridges and slopes of all roofs, the tower's pinnacles, the lantern and the cross. From
// OpenStreetMap (© contributors): where the buttresses are. From photographs, set against the measured heights: windows, cornices, clock,
// colours. The Land Board's aerial photo: what is paved round it (`yard`). Estimated: the front of the northern annex (taken to be like the
// southern one's), the clerestory's windows on the northern side.
//
// Pure: the drawing (jaani-kirik-art.js), the walls, the ground, the far city (tools/skyline-jaani.mjs) and the tests come from the same numbers.
// The church's own frame: u metres from the porch's front into the church, w across it (south positive) from its middle line; heights in
// metres above the sea, the game's are `datum` lower. Everything is the same on both sides of the middle.
export const datum=14.8,GROUND=17.4,LOW=15.9
export const id='osm:way/26889455',tile={x:600,z:600}
const C=.9772,S=.2126,X=609.341,Z=515.77
export const at=(u,w)=>[X+C*u-S*w,Z+S*u+C*w]
export const own=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
export const turn=(u,w)=>[C*u-S*w,S*u+C*w] // a direction

export const FOOT=18.25,LEDGE=20.45 // the grey plinth's top, the ledge under the windows
export const aisle={u0:6.35,u1:53,half:13.35,eaves:28.5,top:33.36,over:.55}
export const nave={u0:5.05,u1:52.5,half:5.35,eaves:38.2,ridge:41.84,over:.5}
export const porch={u0:0,u1:5.05,half:3.85,eaves:25.85,flat:2.94,top:27.95,cap:.6,peak:28.8}
export const tower={u:4,half:3.25,set:.13,corner:1,panel:38.25,band:[43.9,44.8],belfry:[45,47.85,48.95],frieze:[49.75,50.9],top:51.3,pinnacle:52.5,capped:52.95,clock:41}
export const lantern={foot:54.2,r:1.4,open:[55,56.75],head:57.3,wide:1.78,neck:58.3,spire:.74,tip:65.1,ball:65.95,cross:68}
export const annex={u:29.15,half:4.85,out:21.35,eaves:25.85,flat:3.95,top:28.05,cap:.6,peak:28.85,ridge:28.35}
export const chancel={ring:[[52,-5.6],[55.4,-5.6],[58.7,-2.9],[58.7,2.9],[55.4,5.6],[52,5.6]],eaves:28.4,peak:[52.5,32.45]}
// Along the aisles, u from..to; the front and the back have one at each corner, w from..to.
export const buttress={out:1.75,eaves:25.45,peak:26.4,sides:[[6.35,8.2],[15.2,17.1],[41.85,43.75],[50.9,52.8]],ends:[11.55,13.45]}
export const bays=[11.7,20.7,37.9,47.3],high=[11.7,20.7,29.15,37.9,47.3] // the windows' middles: of the aisles, of the nave over them
// A pointed window: half its width, sill, where the arch begins, its point; in the wall's face, and of the glass `deep` behind it.
export const pane=(half,sill,spring,peak,deep,glass)=>({half,sill,spring,peak,deep,glass:{half:glass[0],sill:glass[1],spring:glass[2],peak:glass[3]}})
export const windows={
  aisle:pane(1.15,20.6,24.1,26,.5,[.7,21.05,23.9,25.55]),
  nave:pane(.68,33.95,35.4,36.45,.3,[.44,34.15,35.35,36.1]),
  porch:pane(.72,20.6,22.7,24,.4,[.42,20.95,22.6,23.55]),
  belfry:pane(.52,45,47.85,48.95,.55,[.34,45,47.7,48.6]),
  door:pane(1.5,17.3,20.95,22.8,.85,[.88,17.3,20.95,22.15])
}
export const rose={r:1.1,glass:.8,deep:.35,h:24.6}
// The height of an arch `s` metres from its middle: two arcs that meet in a point.
export function arch({half,spring,peak},s){const d=Math.abs(s),r=peak-spring,R=(half*half+r*r)/(2*half);return d>=half?spring:spring+Math.sqrt(Math.max(0,R*R-(d+R-half)**2))}

// ---- Its walls ----
const box=(u0,u1,w0,w1)=>[[u0,w0],[u1,w0],[u1,w1],[u0,w1]]
export const buttresses=[1,-1].flatMap(s=>[
  ...buttress.sides.map(([a,b])=>({at:[(a+b)/2,s*aisle.half],to:[0,s],half:(b-a)/2})),
  ...[[aisle.u0,-1],[aisle.u1,1]].map(([u,d])=>({at:[u,s*(buttress.ends[0]+buttress.ends[1])/2],to:[d,0],half:(buttress.ends[1]-buttress.ends[0])/2}))
])
// Closed rings in the church's frame and their tops.
export const bodies=[
  {ring:box(aisle.u0,aisle.u1,-aisle.half,aisle.half),h:aisle.eaves},{ring:box(nave.u0,nave.u1,-nave.half,nave.half),h:nave.eaves},
  {ring:box(porch.u0,porch.u1,-porch.half,porch.half),h:porch.eaves},{ring:box(tower.u-tower.half,tower.u+tower.half,-tower.half,tower.half),h:tower.capped},
  {ring:box(annex.u-annex.half,annex.u+annex.half,-annex.out,annex.out),h:annex.eaves},{ring:chancel.ring,h:chancel.eaves},
  ...buttresses.map(({at:[u,w],to:[a,b],half})=>({ring:a?box(Math.min(u,u+a*buttress.out),Math.max(u,u+a*buttress.out),w-half,w+half):box(u-half,u+half,Math.min(w,w+b*buttress.out),Math.max(w,w+b*buttress.out)),h:buttress.eaves}))
]
export const solids=()=>bodies.map(({ring,h})=>{
  const line=ring.map(p=>at(...p));line.push([...line[0]]);const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  return {line,h:h-datum,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
})
export const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}

// ---- The ground round it ----
// What is paved: before the front and along the north side up to the path by Pärnu maantee, and the way past the southern side. The
// strips by the walls stay green.
export const yard=[
  [[599.7,489.2],[611,490.6],[621,494.4],[626,491.6],[634,491.4],[646,496.4],[656,500.2],[668.6,504.4],[671.4,506.6],[668.4,508.8],[648.4,504.2],at(34.4,-21),at(24.2,-21),at(24.2,-13),at(8.4,-13),at(8.4,-15.6),at(4.2,-15.6),
    at(4.2,-4.9),at(4.6,-4.9),at(4.6,4.9),at(4.2,4.9),at(4.2,15.6),at(8.4,15.6),at(8.4,13),at(24.2,13),at(24.2,21),at(34.4,21),at(34.7,21.6),at(50.6,22.6),[656.4,550],[654.6,551.6],[641.4,548.3],[633.9,548.4],[637.6,555],[642.4,560],[648.4,563.6],[651.4,566.4],[648,575],[645,574.5],[639.5,567.5],[632,556.6],[624.4,546.9],[618,540.4],[607.5,532],[603.4,528.2],[599.8,524.4]]
]
export const onYard=(x,z)=>x>599&&x<672&&z>488&&z<576&&inRing(yard[0],x,z)
// Low bushes: before both halves of the front, and the hedge along the grass by the south-eastern side.
export const hedges=[[at(5,-10.9),at(5,-5.4)],[at(5,5.4),at(5,10.9)],[at(35.4,20.7),at(49.6,21.6)],[at(50.2,21),at(54,14.8)]]
// Nothing grows, stands or parks in it or where one walks round it.
export function taken(x,z){
  if(x<598||x>674||z<486||z>577)return false
  const [u,w]=own(x,z),v=Math.abs(w);return u>-3&&u<60.5&&v<15.8||u>22&&u<36&&v<23.5||onYard(x,z)
}
