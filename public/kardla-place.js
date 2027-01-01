// B2378: Kärdla, the town of Hiiumaa: where its best known houses and things stand. Each stands on its own outline of the Land Board's building model in
// place of the mapped block; chimney, memorials, piers, lamps and benches are OpenStreetMap's (© OpenStreetMap contributors, ODbL). What they look
// like is from photographs on Wikimedia Commons (docs/kardla.md names them). Pure: kardla-houses.js and kardla-shore.js draw, kardla-art.js lays them in the tiles.
// Metres of the game: x east, z south; a turns a house as rotation.y does; its front looks to +v.
import {inside} from './shapes.js'
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z

// id: {x, z, a, r: how near the middle of a mapped house must be to give way, parts: what stops one, [u0,u1,v0,v1,height over the floor]…, keep: [u,v,r]… clear of trees and street things}
const H=(x,z,a,r,parts,more={})=>({x,z,a,r,parts,...more})
export const houses={
  // ---- Vabrikuväljak: the square of the broadcloth mill.
  pikkmaja:H(-113704.23,47940.32,.9647,12,[[-26,29.8,-5.8,6.5,6],[-29.8,-26,.9,6.8,7],[-7.2,-3.2,6.5,8.7,3.2],[-4.3,5,-8.9,-5.8,3]]),
  vabriku6:H(-113651.29,47933.04,-.5905,7,[[-11.4,11.4,-3.3,6.1,5],[-.3,7.6,-6,-3.3,2.8],[-3.1,-.7,6.1,7.4,2.9]]),
  vabriku4:H(-113612.41,47959.01,-.5562,7,[[-8.65,8.65,-3,7.2,5],[-8.6,-4.7,-7.2,-3,2.8],[3,8.5,7.2,8.5,2.8]]),
  vabriku2:H(-113573.93,47986.62,-.592,6,[[-10.4,10.4,-3.2,5.7,5],[-.6,3,-5.6,-3.2,2.6]]),
  vabriku2b:H(-113517.35,47955.8,.942,6,[[-9.7,9.7,-9.35,0,5],[-7,3.3,0,9.2,4]]),
  elektrijaam:H(-113713.34,48026.17,-.614,12,[[-25.3,5,5.7,17.5,5.6],[4.7,31.5,-5.1,7.5,6],[22.6,31.6,-20.5,-5.1,5],[5,14,7.5,14.5,4],[-31.9,-25.3,10,18,4]]),
  korsten:H(-113715,48024,-.614,0,[[-1.9,1.9,-1.9,1.9,30]]),
  kalevimark:H(-113603,48009,-.5,0,[[-.95,.95,-.7,.7,3.8]]),
  // ---- The church in the park.
  kirik:H(-113357.86,48091.81,-.2614,8,[[-16.2,12.5,-8.1,8.1,7.5],[-19.1,-15,-2,2.1,14],[12.5,18,-4.4,3.6,6],[12.5,16.4,3.6,8.1,4]]),
  // ---- Keskväljak and the corner of Hiiu street.
  pritsumaja:H(-113693.1,48763.45,.9801,5,[[-4.9,4.5,-2.6,5.2,6.5],[-4.95,-2.15,-5.2,-2.4,15],[-2.2,.7,-5.2,-2.5,3.2]]),
  pritsukuur:H(-113681.55,48770.5,.9898,4,[[-6.05,6.05,-2.9,2.9,4]]),
  oranz:H(-113634.56,48611.88,-.447,7,[[-12.5,10.3,-4.3,5.9,7.5],[-13.7,-12.4,-1.7,3.3,3.2],[8.9,12.5,2,8,3.2]]),
  bussijaam:H(-113677.88,48209.06,.9744,6,[[-2.6,9.8,2.5,7.4,5.5],[-10,-2.6,2.9,3.15,3.2],[-1.65,8.35,-7.45,2.5,5]],{thin:[[-10,-2.7,3.3,3.8,.8],[-9.95,-9.75,7.1,7.3,3],[-7.55,-7.35,7.1,7.3,3],[-5.15,-4.95,7.1,7.3,3],[-2.85,-2.65,7.1,7.3,3]],roof:[-10.3,-2.3,2.9,7.9,3]}),
  apteek:H(-113433.35,48516.65,.6417,6,[[-10.8,10.8,-5.5,5.5,8],[-1.7,1.7,5.5,6.35,8.5]]),
  kauplus:H(-113677.94,48560.05,-.0185,12,[[-20.6,17.2,-13.3,9.95,7.4],[10.9,15.6,9.8,13.3,3.5],[17.2,20.5,-8.9,7.7,5.3]]),
  kontorid:H(-113646.73,48684.25,-.4009,8,[[-16.3,12.7,-10.6,.5,8.8],[-8.8,12.6,.5,5.6,6.5]]),
  valge:H(-113658.88,48707.93,1.5203,5,[[-8.7,8.7,-4.8,7.2,6.5],[-2,2,6.9,8.1,5]]),
  info:H(-113688.25,48667.9,-.025,4,[[-5.85,5.85,-2.1,2.1,3.3]]),
  valjak:H(-113690,48675,0,0,[],{thin:[[9.7,14.3,.7,5.3,.6],[-8.3,-7.7,-8.3,-7.7,1.1],[2.7,3.3,-13.3,-12.7,1.1],[-4.2,1.2,-25.1,-22.9,1.3]]}),
  roheline:H(-113648.3,48644.67,-2.0403,9,[[-11.2,11.2,-6.25,6.25,9],[-11.2,-3.6,-16.65,-6.25,4.4]]),
  // ---- The market behind the square, the stage in the park.
  turg1:H(-113643.1,48773.45,1.4317,4,[[-4.9,4.9,-4.15,4.15,3.6]]),turg2:H(-113639.5,48786.21,-.6307,3,[[-3.65,3.65,-3.35,3.35,3.6]]),turg3:H(-113632.16,48793.58,.8942,3,[[-3.95,3.95,-3.5,3.5,3.6]]),
  turg4:H(-113645,48799.05,-.6683,3,[[-3.55,3.55,-2.75,2.75,3.6]]),turg5:H(-113661.78,48772.27,-.7188,3,[[-2.45,2.45,-2.25,2.25,3.6]]),turg6:H(-113665.62,48779.17,-.588,3,[[-4,4,-3.35,3.35,3.6]]),turg7:H(-113658.1,48758.42,1.383,3,[[-5.4,5.4,-1.9,1.9,3.6]]),
  laululava:H(-113441,48343,1.294,6,[[-7.9,-2.6,-3.2,-2.7,4],[2.6,7.9,-3.2,-2.7,4]],{deck:[7.9,.76]}),
  // ---- By the sea.
  rannapaargu:H(-113793.13,47686.67,-1.0235,10,[[-13,14.6,-9.9,9.9,8],[-8.3,14.2,-15.8,-9.9,3.9],[-3.5,14.6,9.9,15.9,3.8]],{thin:[[-13,-3.5,15.75,15.9,1],[-13,-12.85,12.1,15.9,1]]}),
  kiik:H(-113848,47746,.4,0,[],{thin:[[-2,-1.8,-1.9,1.9,2],[1.8,2,-1.9,1.9,2],[-1.5,1.5,-1,1,1.4]]}),
  rand:H(-113775,47634,0,0,[],{thin:[[19,25,16,20.05,.6],[-25,-23,21.1,22.9,2],[-21,-19,25.1,26.9,2]]}),
  titekivi:H(-113782,47598,0,0,[],{thin:[[-2,2,-2,2,2.5]]}),
  kuur:H(-113369.76,47499.15,.7522,6,[[-9.4,9.4,-5,5,6]]),
  kaldapark:H(-113350,47440,0,0,[]),
  lounakai:H(-113254.75,47471.75,-.2454,0,[]),pohjakai:H(-113325,47279,-.2603,0,[]),
  kytus:H(-113256.6,47472.6,-.245,3,[[-2,2,-1.25,1.25,2.9]]),kraana:H(-113241,47468.5,-.245,0,[[-.6,.6,-.6,.6,6]]),
  roheline_tuli:H(-113229,47258,0,0,[[-.9,.9,-.9,.9,4.5]]),punane_tuli:H(-113242,47313,0,0,[[-.9,.9,-.9,.9,4.5]]),
  tulelaev:H(-113222.3,47023,1.405,0,[[-20.5,20.5,-4.7,4.7,2.6]]),
}
// The moles, a stretch at a time (a stretch belongs to the tile of its middle): boulders along the sea side of the western one, along both sides of the eastern.
const moles=[[[-113421,47400],[-113412,47394],[-113402,47382],[-113400,47373],[-113416,47319],[-113416,47311],[-113412,47302],[-113406,47297],[-113397,47292],[-113269,47261],[-113232,47258.3]],[[-113240.5,47317],[-113213.5,47472]]]
export const stretches=[]
for(const [k,line] of moles.entries())for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/26));for(let j=0;j<n;j++){const t=(j+.5)/n,id='mole'+stretches.length;houses[id]=H(a+(c-a)*t,b+(d-b)*t,Math.atan2(-(d-b),c-a),0,[],{mole:[l/n,k?7.5:0],thin:k?[[-l/n/2,l/n/2,-5.8,-3.2,.75],[-l/n/2,l/n/2,3.2,5.8,.75]]:[[-l/n/2,l/n/2,-2.4,1.6,.75]]});stretches.push(id)}}
// The floating piers and their yachts, for ships-rules.js: [x, z, u, v, width]; [x, z, heading in hundredths, type].
export const piers=[[-113361,47344.3,-113307,47330.7,2.6],[-113312.5,47311.5,-113302.5,47347,2.8],[-113346.5,47398.4,-113291.5,47385.2,2.6],[-113296.5,47366.5,-113287.5,47401.5,2.8],[-113314.5,47447.5,-113267.5,47434.5,2.6],[-113303,47502.6,-113290.5,47499.5,2.6],[-113224.3,47462,-113225.8,47457,1.4],[-113225.8,47457,-113247.5,47339,2.6]]
// The paved quay round the basin, on the ground as it lies, up to the water's edge.
export const apron=[[-113362,47286],[-113398,47296],[-113396,47330],[-113384,47380],[-113378,47425],[-113362,47462],[-113335,47497],[-113325,47500],[-113229,47476],[-113224,47458],[-113283,47474],[-113300,47466],[-113305,47450],[-113335,47400],[-113345,47345]]
const long=[9.4,7.6,8,5.6]
export const berths=[[0,-1,8,46],[0,1,8,46],[2,-1,12,48],[2,1,12,48],[4,-1,8,44],[4,1,8,44],[7,-1,12,112]].flatMap(([i,g,from,to],k)=>{
  const [x,z,u,v,w]=piers[i],l=Math.hypot(u-x,v-z),c=(u-x)/l,s=(v-z)/l,o=[];for(let d=from,n=k;d<=to;d+=5.4,n+=3){const t=(n*5+k)%4,r=w/2+long[t]/2+.5;o.push([+(x+c*d-g*s*r).toFixed(1),+(z+s*d+g*c*r).toFixed(1),Math.round(Math.atan2(g*s,-g*c)*100),t])}return o})
export const list=Object.entries(houses).map(([id,h])=>Object.assign(h,{id}))
export const at=(h,u,v)=>{const c=Math.cos(h.a),s=Math.sin(h.a);return {x:h.x+u*c+v*s,z:h.z-u*s+v*c}}
export const local=(h,x,z)=>{const c=Math.cos(h.a),s=Math.sin(h.a),e=x-h.x,f=z-h.z;return [e*c-f*s,e*s+f*c]}

const cell=v=>Math.round(v/TILE),byCell=new Map()
for(const h of list){const k=cell(h.x)+','+cell(h.z);(byCell.get(k)||byCell.set(k,[]).get(k)).push(h)}
export const near=t=>byCell.get(cell(t.x)+','+cell(t.z))
for(const h of list)h.cores=h.parts.map(([a,b,c,d])=>at(h,(a+b)/2,(c+d)/2))
// A mapped house gives way when its middle lies on one of ours.
export function replaced(line){
  const i=cell(line[0][0]),j=cell(line[0][1]);if(i<-381||i>-376||j<156||j>165)return false
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
  // The building model cuts some houses in two: what stands over the middle of one of our parts goes as well.
  const x=(a+b)/2,z=(c+d)/2;return list.some(h=>h.r&&(Math.hypot(x-h.x,z-h.z)<h.r||h.cores.some(q=>inside({line},q.x,q.z,0))))
}
// The church of the archive of churches (server/churches.mjs), which church.js would draw in its own manner.
export const church='osm:way/215929451'
// The town's big trees: [x, z, kind, size], round the mill's square, by the church, behind the stage and on the meadow by the beach.
export const trees=[[-113684,47965,'linden',1.15],[-113668,47971,'maple',1.1],[-113660,47956,'broadleaf',1.2],[-113628,47978,'linden',1.1],[-113612,47990,'maple',1],[-113640,48000,'spruce',1.25],[-113634,48006,'spruce',1.1],[-113660,47990,'oak',1.1],[-113618,48025,'linden',1.15],[-113590,48004,'broadleaf',1.15],
  [-113728,48012,'broadleaf',1.1],[-113694,48012,'broadleaf',1.15],[-113362,48072,'spruce',1.4],[-113340,48112,'linden',1.2],[-113370,48114,'maple',1.15],[-113328,48083,'oak',1.1],[-113384,48112,'linden',1.1],[-113385,48076,'birch',1.1],
  [-113454,48338,'broadleaf',1.35],[-113456,48345,'maple',1.25],[-113455,48352,'broadleaf',1.3],[-113460,48330,'oak',1.2],[-113450,48361,'linden',1.3],[-113462,48359,'broadleaf',1.25],[-113443,48328,'maple',1.2],[-113436,48322,'linden',1.15],[-113440,48368,'broadleaf',1.2],[-113466,48346,'spruce',1.3],
  [-113812,47668,'broadleaf',1.25],[-113823,47684,'maple',1.15],[-113752,47656,'broadleaf',1.15],[-113744,47662,'linden',1.1],[-113834,47712,'oak',1.1],[-113860,47725,'broadleaf',1.2],[-113432.9,48528.2,'linden',1.25],[-113422.5,48520.4,'linden',1.25]]
// Ground kept clear of trees and street things.
export const clear=list.flatMap(h=>h.parts.flatMap(([u0,u1,v0,v1])=>{const n=Math.max(1,Math.round((u1-u0)/9)),r=Math.max((u1-u0)/n,v1-v0)/2+1.4;return Array.from({length:n},(_,i)=>{const q=at(h,u0+(u1-u0)*(i+.5)/n,(v0+v1)/2);return [q.x,q.z,r]})}))

// The middle of the clock's face on the fire station's tower, in the station's frame (kardla-houses.js draws the face, kardla-work.js its hands).
export const clock={u:-2.15,v:-3.8,y:10.2}

// The doors of the places of the map that are in these houses: [what its name says, house, u, v, the way out of the door in the house's frame].
const doors=[[/^rannapaargu/i,'rannapaargu',-14.1,1.6,-Math.PI/2],[/apteek/i,'apteek',0,7.45,0],[/^kuur/i,'kuur',4.5,6.1,0],[/^pikk maja/i,'pikkmaja',-8.3,7.6,-Math.PI/2],[/baaba/i,'vabriku6',-1.9,8.5,0]]
export function doorOf(place){
  if(Math.abs(place.x+113600)>1500||Math.abs(place.z-48400)>1500)return null
  const d=doors.find(([n,id])=>n.test(place.name||'')&&Math.hypot(place.x-houses[id].x,place.z-houses[id].z)<40);if(!d)return null
  const h=houses[d[1]];return {...at(h,d[2],d[3]),a:h.a+d[4]}
}
