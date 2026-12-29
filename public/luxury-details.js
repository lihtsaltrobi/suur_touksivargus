// B2074: what each luxury home has that no other has, drawn beside its boxes (luxury-art.js): own[id](h, o, far, put, L), in small steps.
import {T,box,cyl,orb,piece} from './art.js'
import {late} from './build-steps.js'
import {roofAt,RIDGE} from './luxury-kiviait.js'
export const LED=0xffe3b0,PANEL=0xfff0d2,PANE=0x33485a,AQUA=0x7fe6f0,TAIL=0xffd48c,FIRE=0xff7a2e,BEACON=0xff3b30
// The outsides of roofs: no lamp of the rooms below lights them (luxury-art.js).
const TAR=[0x26282c,0x303338,0x2a2c31],TILE=[0xa8512f,0xb25a35,0x9c4a2b]
export const skins=[...TAR,...TILE]
export const dim=(hex,k)=>new T.Color(hex).multiplyScalar(k).getHex()
// ---- Shapes that are no boxes. A curved sheet through rows of points, one colour outside and one inside; a beam from point to point.
function sheet(o,outer,inner,P){
  const a=[],b=[];for(let i=1;i<P.length;i++)for(let j=1;j<P[i].length;j++){const [p,q,r,s]=[P[i-1][j-1],P[i][j-1],P[i][j],P[i-1][j]];a.push(...p,...q,...r,...p,...r,...s);b.push(...p,...r,...q,...p,...s,...r)}
  for(const [c,v] of [[outer,a],[inner,b]])if(c!==null){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));piece(o,g,c)}
}
const ahead=new T.Vector3(0,0,1),way=new T.Vector3()
function beam(o,c,p,q,w,h=w){way.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const n=way.length(),m=box(o,c,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,w,h,n);m.quaternion.setFromUnitVectors(ahead,way.normalize());return m}
const upright=new T.Vector3(0,1,0)
function trunk(o,c,p,q,w){way.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const n=way.length(),m=cyl(o,c,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,w,n,w);m.quaternion.setFromUnitVectors(upright,way.normalize());return m}
// ---- What is each home's own.
function* shore(h,o,far,put,L){
  // Bronze fins hold the hall's high roof; the boxes glow along their lower edge.
  for(let x=-7.4;x<6;x+=2.23)put(L.frame,x-.07,x+.07,0,7,-4.62,-4.1)
  if(far)return
  for(const [a,c] of [[-18.1,-8.2],[6.2,19.1]])put(LED,a,c,3.1,3.14,-8.02,-7.96)
  put(LED,-7.8,5.8,3.12,3.15,3.46,3.5);put(LED,-18.1,19.1,-.16,-.13,-17.42,-17.38)
  // The ceiling under the balconies and over the terrace's edge is oak.
  for(const [a,c] of [[-18.3,-8],[6,19.3]])put(L.high,a,c,3.09,3.1,-8.2,-4.05)
  // The door and its glass, the hearth's opening behind the fireplace, house number and bell.
  put(DOOR,-1.98,-.02,0,2.58,6.02,6.18);for(let y=.32;y<2.5;y+=.32)put(dim(DOOR,.78),-1.98,-.02,y-.01,y+.01,6.0,6.2);put(0xc9a24b,-.3,-.24,.8,1.5,6.18,6.26);put(0xc9a24b,-.3,-.24,.8,1.5,5.94,6.02)
  put(0x17120f,5.55,5.66,.25,1.2,-.75,.75)
  yield
}
function* sky(h,o,far,put,L){
  // The house stands clear of the roof on a set-back base of dark louvres, a line of light under its edge.
  put(0x1a1f2b,-14.6,14.8,-2.2,-.5,-5.6,5.6);put(LED,-16.1,16.1,-.52,-.5,-6.7,-6.6);put(LED,-16.1,16.1,-.52,-.5,6.6,6.7);put(LED,-16.2,-16.1,-.52,-.5,-6.6,6.6)
  if(!far)for(let y=-2;y<-.6;y+=.2)put(0x323a4c,-14.68,14.88,y,y+.05,-5.68,5.68)
  // Brass fins along the long sides, closer together towards the bedroom.
  for(let x=-6.9,k=0;x<16.2;x+=k<5?2.3:1.55,k++){put(0xc79c4a,x-.03,x+.03,-.1,6.6,-6.98,-6.62);put(0xc79c4a,x-.03,x+.03,-.1,6.6,6.66,7)}
  // Four slender columns hold the roof out over the terrace.
  for(const z of [-6.4,6.4])put(0xc79c4a,-8.3,-8.18,0,6.6,z-.06,z+.06)
  if(far)return
  yield
  // The lift's two leaves and its lamp; the car lift's plate in the floor and its frame at the back of the gallery.
  put(0x9c7a3e,4.9,6.7,0,2.45,6.28,6.36);put(0xc79c4a,5.0,5.78,.04,2.35,6.24,6.3);put(0xc79c4a,5.82,6.6,.04,2.35,6.24,6.3);put(PANEL,5.55,6.05,2.52,2.6,6.26,6.32)
  put(0x4a5262,8,8.06,.003,.012,.5,6);put(0xf0b63a,15.4,15.5,.003,.012,.4,6.2);put(0xf0b63a,8.9,9,.003,.012,.4,6.2)
  put(LED,7.9,15.9,3.2,3.23,.12,.16)
  // The bar's back wall: three shelves with bottles, lit from behind.
  for(const y of [1.25,1.7,2.15]){put(0xc79c4a,2.2,3.8,y,y+.03,6.12,6.34);put(LED,2.2,3.8,y-.02,y,6.3,6.33);for(let i=0;i<11;i++)cyl(o,[0x2f6b4f,0x8a4b2a,0xb9d3d8,0x6b2a3c,0xc9a24b][(i*3+Math.round(y*10))%5],2.3+i*.14,y+.17,6.22,.07,.26+(i%3)*.04,.07)}
}
const DOOR=0x7a4f30
// The boiler house: the chimney, the boiler and its flue, the crane over the hall, the saw-teeth over the bath.
function* works(h,o,far,put,L){
  const IRON=0x2b2f31,RIVET=0x4a5053,BRICK=0x976050
  // The chimney tapers in ten rings, a white band and its lamp for the aeroplanes on top.
  for(let i=0;i<10;i++){const y=3.2+i*2.4,r=2.5-i*.115;cyl(o,i===8?0xe9e2d4:i%2?BRICK:dim(BRICK,.93),14.5,y+1.2,-6.4,r,2.4,r);if(!far)cyl(o,IRON,14.5,y+2.36,-6.4,r+.05,.09,r+.05)}
  cyl(o,dim(BRICK,.8),14.5,27.3,-6.4,1.62,.36,1.62);orb(o,BEACON,14.5,27.7,-6.4,.3,.3,.3)
  // The saw-teeth: a slope of slate behind each upright pane, brick gables at both ends.
  for(let i=0;i<3;i++){
    const z0=-10+i*5.53,z1=z0+5.3,q=box(o,0x4c5358,-14.05,6.02,(z0+z1)/2+.02,10,.14,Math.hypot(5.3,1.95)+.1);q.rotation.x=Math.atan2(1.95,5.3)
    for(const x of [-19.05,-9.2])for(let k=0;k<16;k++)put(BRICK,x-.22,x+.22,5,5.02+1.95*(1-(k+.5)/16),z0+5.3*k/16,z0+5.3*(k+1)/16)
    if(late())yield
  }
  // Parapets with a stone cap.
  for(const [x0,x1,z0,z1] of [[-9.4,9.4,-10.35,-9.95],[-9.4,9.4,5.95,6.35],[-9.4,-9,-10,-5.3],[9,9.4,-10,-5.3],[-9.4,-9,1.3,6],[9,9.4,1.3,6]]){put(BRICK,x0,x1,9.4,10.15,z0,z1);put(0xc9bfae,x0-.05,x1+.05,10.15,10.24,z0-.05,z1+.05)}
  if(far)return
  // ---- The boiler: a black drum with hoops and rivets, two fire doors with the fire behind them, gauges, the flue up and out.
  const drum=cyl(o,IRON,5.6,2.05,-7.2,2.5,5,2.5);drum.rotation.z=Math.PI/2
  for(const x of [3.2,4.4,5.6,6.8,8]){const r=cyl(o,RIVET,x,2.05,-7.2,2.62,.1,2.62);r.rotation.z=Math.PI/2}
  const face=cyl(o,0x3a3f42,3.04,2.05,-7.2,2.3,.1,2.3);face.rotation.z=Math.PI/2
  put(0x17120f,2.93,3,1.25,1.95,-8,-6.4);for(const z of [-7.62,-6.78]){put(FIRE,2.9,2.95,1.32,1.88,z-.3,z+.3);for(let k=-2;k<3;k++)put(IRON,2.86,2.91,1.3,1.9,z+k*.12-.015,z+k*.12+.015)}
  for(const z of [-7.6,-7.2,-6.8]){const g=cyl(o,0xc9a24b,2.95,2.62,z,.3,.06,.3);g.rotation.z=Math.PI/2;const f=cyl(o,0xf4efe2,2.92,2.62,z,.24,.05,.24);f.rotation.z=Math.PI/2}
  for(const z of [-8.2,-6.2]){const p=cyl(o,0xb87333,5.6,3.75,z,.14,5,.14);p.rotation.z=Math.PI/2;for(const x of [3.3,7.9])cyl(o,0xb87333,x,3.4,z,.14,.8,.14)}
  cyl(o,IRON,7.4,4.9,-7.2,.8,3.4,.8);const out=cyl(o,IRON,11,6.6,-6.9,.8,7.4,.8);out.rotation.z=Math.PI/2;cyl(o,RIVET,7.4,6.6,-7.2,.95,.95,.95);for(const x of [9,12.6]){const r=cyl(o,RIVET,x,6.6,-6.9,.95,.12,.95);r.rotation.z=Math.PI/2}
  yield
  // Riveted trusses under the lantern and the travelling crane with its hook.
  for(const x of [-6,-2,2,6]){put(IRON,x-.07,x+.07,9.16,9.4,-9.8,5.8);for(let z=-9;z<5.6;z+=1.6){const q=box(o,IRON,x,8.86,z,.06,.06,1.7);q.rotation.x=(Math.round((z+9)/1.6)%2?1:-1)*.36}put(IRON,x-.06,x+.06,8.5,8.62,-9.8,5.8)}
  for(const z of [-5,1])put(0xd8a02c,-8.8,8.8,7.94,8.2,z-.12,z+.12);put(0xd8a02c,-.3,.3,8.2,8.46,-5.2,1.2);put(IRON,-.45,.45,7.8,8.4,-2.6,-1.6);put(0x8c8f90,-.02,.02,6.9,7.8,-2.12,-2.08);put(0xd8a02c,-.18,.18,6.6,6.94,-2.2,-2)
  // The steel portal of the door, its lamp and the name of the works in white on the brick; light under the bridge.
  for(const x of [-1.12,1.12])put(IRON,x-.12,x+.12,0,2.9,5.72,6.42);put(IRON,-1.3,1.3,2.8,3.05,5.72,6.9);put(LED,-.9,.9,2.77,2.8,6.45,6.6)
  for(let y=.4;y<2.7;y+=.55)for(let x=-.85;x<1;x+=.34)put(RIVET,x-.03,x+.03,y,y+.06,6.14,6.18)
  put(LED,-7,3.4,4.17,4.2,3.46,3.5);put(LED,-8.6,-1.2,4.12,4.14,-2.12,-2.08)
  // Rails of the old ash line run through the shed's floor and on to the wagon in the yard.
  for(const x of [-4.6,4.6]){put(IRON,x-.09,x+.09,4.4,9.4,5.72,5.8);put(IRON,x-.09,x+.09,0,9.4,-9.82,-9.74)}
}
// The house in the cliff: bronze fins before the hall, the seams of the rock, ivy and a spring by the door.
function* klint(h,o,far,put,L){
  for(let x=-4.8;x<=4.9;x+=1.92)put(L.frame,x-.07,x+.07,4.5,11.6,6.1,6.75)
  put(L.frame,-5.7,5.7,11.5,11.62,7.86,7.94)
  if(far)return
  put(LED,-15.4,15.4,2.66,2.7,14.22,14.27);put(LED,-15.3,-5.1,8.02,8.05,6.1,6.14);put(LED,5.1,15.3,8.02,8.05,6.1,6.14);put(LED,-15.3,15.3,11.55,11.58,.16,.2)
  // Pale spruce under the great roof's overhang and under the terraces' edge.
  put(L.high,-5.6,5.6,11.57,11.6,6.05,7.8);put(L.high,-16.3,16.3,11.57,11.6,.05,1.8)
  yield
  // The door of bronze and its number.
  put(0x7b5a34,-1,1,0,2.7,13.92,14.18);for(let x=-.88;x<1;x+=.22)put(0x5f4527,x-.012,x+.012,.05,2.65,13.88,14.22);put(0xd9b15e,.62,.68,.7,1.7,14.18,14.27)
  // Ivy down the shoulders, ferns on the ledges over the pool.
  for(let i=0;i<46;i++){const s=i%2?1:-1,k=(i*37%23)/23,z=1+((i*53)%29)/29*12.6,top=z>6?4.9:7.8;for(let n=0;n<3;n++)orb(o,[0x44683d,0x527a45,0x3b5c38][(i+n)%3],s*(15.72+(n%2)*.1),top-.15-n*.42-k*.5,z+n*.14,.5,.5,.55)}
  yield
  // The grotto: stalactites over the water, light between the stones.
  for(let i=0;i<26;i++){const x=-13.2+(i*41%60)/10,z=-5.2+(i*29%38)/10,l=.25+(i*17%9)/13,q=cyl(o,[0xb9ae98,0xa59a84,0xc8bda6][i%3],x,4.1-l/2,z,.12+l*.12,l,.12+l*.12);q.rotation.y=i}
  for(const [a,b] of [[-13.3,-10.4],[-10,-7.1]])put(AQUA,a,b,.5,.54,-5.74,-5.7)
  // A shelf of wine along the back wall of the cellar and both its sides.
  for(let y=5;y<7.7;y+=.42){put(0x5b3b28,5.4,15.1,y-.03,y,-11.72,-11.2);for(let x=5.6;x<15;x+=.3){if((x*10+y*31|0)%7===0)continue;const q=cyl(o,[0x233b2b,0x3a1f28,0x2c2a20][(x*10|0)%3],x,y+.09,-11.42,.1,.42,.1);q.rotation.x=Math.PI/2}if(late())yield}
  for(let x=5.4;x<15.2;x+=1.61)put(0x5b3b28,x-.03,x+.03,4.6,7.6,-11.72,-11.2);put(LED,5.4,15.1,7.56,7.6,-11.16,-11.1)
}
// The boat shed: the hull upside down with its ribs and both its stems, piles in the sea, the boat in its slings.
function* keel(h,o,far,put,L){
  const E=x=>Math.max(0,(Math.abs(x)-14.2)/4.8),at=(x,t)=>{const e=Math.min(1,E(x)),s=Math.sqrt(1-e*e);return [x,7.15+e*e*1.9+5.2*Math.sin(t)*(1-.2*e),-2.75-10.35*s*Math.cos(t)]}
  const xs=[-19,-18.7,-18,-17,-15.7,-14.2,-9.5,-4.75,0,4.75,9.5,14.2,15.7,17,18,18.7,19],N=far?10:16,WOOD=0xc79a62
  for(let j=0;j<N;j++){sheet(o,TAR[j%3],j%2?WOOD:dim(WOOD,.93),xs.map(x=>[at(x,Math.PI*(j+1)/N),at(x,Math.PI*j/N)]));if(late())yield}
  // The gunwales and the keel in white, as a hull has them.
  for(let i=1;i<xs.length;i++){for(const t of [0,Math.PI])beam(o,0xefece2,at(xs[i-1],t),at(xs[i],t),.2,.34);const a=at(xs[i-1],Math.PI/2),b=at(xs[i],Math.PI/2);a[1]+=.12;b[1]+=.12;beam(o,0xefece2,a,b,.26,.4)}
  for(const x of [-19,19])beam(o,0xefece2,[x,at(x,0)[1],-2.75],[x,at(x,Math.PI/2)[1]+.3,-2.75],.26,.26)
  // Piles under all that stands over the water, and under the jetty.
  for(const x of [-18.2,-14,-9,-4.2,1,7,13.6])for(const z of [-16.6,-13.2,-8.4,-3.4]){if(x<-4.1&&z>-8||x>-4&&z<-16||x<-17&&z>-9)continue;const low=x<-8&&z<-12?-1.8:-.2;cyl(o,0x4b4038,x,(low-3.6)/2,z,.34,low+3.6,.34)}
  for(const x of [-4.1,1.5,7.6,14.2])cyl(o,0xe9e6dc,x,1.6,-16.3,.24,3.2,.24)
  // The pool's tank in tarred boards, as a barge.
  for(const [a,b,c,d] of [[-17.35,-17.2,-16.95,-11.45],[-6.3,-6.15,-16.95,-11.45],[-17.35,-6.15,-16.95,-16.8],[-17.35,-6.15,-11.6,-11.45]])put(TAR[0],a,b,-1.8,-.28,c,d)
  if(far)return
  // Ribs under the planks and a keelson; a ring of rope round each lamp's foot is the owner's own business.
  for(let x=-13;x<13.1;x+=2.6){let was=null;for(let j=0;j<=12;j++){const p=at(x,.06+(Math.PI-.12)*j/12);p[1]-=.1;if(was)beam(o,0x9a6f42,was,p,.12,.2);was=p}if(late())yield}
  put(0x9a6f42,-14,14,11.98,12.2,-2.9,-2.6)
  // The boat in its slings: mahogany outside, pale within, a deck before the seats.
  const M=0x8c3f1e,half=t=>1.02*Math.pow(Math.max(0,1-Math.pow(Math.max(0,t),2.4)),.7)*(t<-.2?1-(-.2-t)*.22:1),rib=(t,k)=>{const w=half(t),u=k/6*Math.PI,z=-8.4-t*3.6;return [4-w*Math.cos(u),1.95+Math.max(0,t)**3*.35-(.95-.25*Math.max(0,t)**2)*Math.pow(Math.sin(u),.7),z]}
  const ts=[-1,-.6,-.2,.2,.45,.65,.8,.92,1];for(let k=0;k<6;k++)sheet(o,k%2?dim(M,.88):M,0xd2a468,ts.map(t=>[rib(t,k),rib(t,k+1)]))
  sheet(o,0xb86a34,null,ts.slice(4).map(t=>[rib(t,6),rib(t,0)]));put(M,3.02,4.98,1.12,1.96,-4.82,-4.76)
  for(const z of [-10,-8.4,-6.4]){put(0x9c5228,3.12,4.88,1.62,1.68,z-.2,z+.2)}put(0xc9a24b,3.98,4.02,2.05,2.5,-11.6,-11.56)
  for(const z of [-10.2,-6.6]){put(0x2b2f33,1.9,6.1,2.98,3.14,z-.09,z+.09);for(const x of [2.86,5.14])put(0xd9d2c0,x-.02,x+.02,1.0,3,z-.05,z+.05);put(0xd9d2c0,2.86,5.14,.94,.99,z-.05,z+.05)}
  yield
  // Oars, buoys and a coil on the wall of the boathouse; the brass bell by the door; light along the eaves and under the deck's edge.
  for(let i=0;i<4;i++){const z=-12.6+i*.28;put(0xc79a62,13.74,13.8,.3,2.6,z-.03,z+.03);put(0xefece2,13.72,13.78,.3,.95,z-.1,z+.1)}
  for(const [z,c] of [[-3.4,0xd8412f],[-2.7,0xe8b33a]]){cyl(o,c,13.55,1.7,z,.34,.42,.34);orb(o,0xefece2,13.55,1.95,z,.3,.24,.3)}
  cyl(o,0xc9a24b,1.32,2.1,12.28,.2,.22,.2);put(0xc9a24b,1.3,1.34,2.2,2.36,12.12,12.3)
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2,q=box(o,i%5<2?0xd8412f:0xefece2,-1.35+Math.cos(a)*.0,2,12.2,.12,.12,.12);q.position.set(-1.28+Math.cos(a)*.3-.9,1.5+Math.sin(a)*.3,12.22)}
  put(LED,-13.9,13.9,3.02,3.05,-12.02,-11.98);put(LED,-4.4,14.5,3.12,3.15,-16.62,-16.58);put(LED,-18.7,-4.1,-.32,-.29,-17.22,-17.18)
  // The captain's wheel and a brass telescope on the bridge, both only to look at.
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,q=box(o,0x7a4522,3.4+Math.cos(a)*.34,8.25+Math.sin(a)*.34,6.1,.72,.05,.05);q.rotation.z=a;const r=box(o,0x8a5128,3.4+Math.cos(a+.39)*.5,8.25+Math.sin(a+.39)*.5,6.1,.07,.42,.07);r.rotation.z=a+.39}
  put(0x7a4522,3.32,3.48,6.9,8.2,6.1,6.22);cyl(o,0xc9a24b,3.4,8.25,6.06,.14,.1,.14)
}
// The pine house: the old pine in its court, log ends at the corners, the hearth and its chimney.
function* pine(h,o,far,put,L){
  const BARK=0x8a5334,TOP=0xb56f3f,G=[0x2f5a3a,0x376745,0x28503a]
  let y=0,x=-1,z=1.6;for(let i=0;i<8;i++){const u=x+Math.sin(i*1.7)*.12,v=z+Math.cos(i*2.1)*.1;trunk(o,i<3?BARK:TOP,[x,y-.03,z],[u,y+1.75,v],.8-i*.065);x=u;z=v;y+=1.7}
  for(const [a,b,c,r] of [[0,14.2,0,2.9],[2.1,13,.8,2.1],[-2.3,12.6,-.5,2.2],[.6,12.4,-2,1.9],[-.6,12.9,2.2,2],[1.2,15.4,-.6,1.9],[-1,15.8,.7,1.7]]){orb(o,G[Math.round(r*10)%3],x+a,b,z+c,r*1.5,r*.62,r*1.4);if(a)trunk(o,TOP,[x,b-1.6,z],[x+a,b-.2,z+c],.17)}
  // The chimney's head and the lids' edges.
  put(0x6d675e,7.2,8.7,9.6,9.75,-10.5,-7.5);put(0x3a322b,7.6,8.3,9.75,10.1,-9.7,-8.3)
  for(const [a,b,c] of [[-17,13,3.6],[-17,13,7.3],[-17,-3,3.6],[17,13,3.35],[17,-11,3.35]])for(let q=c>4?4:0;q<c;q+=.64){put(dim(tan,.94),a-.5,a+.5,q+.05,q+.27,b-.15,b+.15);put(tan,a-.15,a+.15,q+.37,q+.6,b-.5,b+.5)}
  if(far)return
  yield
  // Bark in plates, roots, ferns and stones in the moss.
  for(let i=0;i<30;i++){const a=i*2.4,q=box(o,i%2?0x6f4229:0x9c6240,-1+Math.cos(a)*.37,.25+i*.12,1.6+Math.sin(a)*.37,.2,.26,.06);q.rotation.y=-a+Math.PI/2}
  for(let i=0;i<6;i++){const a=i*1.05+.3;beam(o,BARK,[-1+Math.cos(a)*.2,.34,1.6+Math.sin(a)*.2],[-1+Math.cos(a)*1.15,-.02,1.6+Math.sin(a)*1.15],.2,.2)}
  for(const [a,b,s] of [[-4.6,4.6,.8],[-3.9,5,.5],[4.6,-1.9,.9],[3.8,-2.3,.45],[-4.9,-.4,.4],[1.9,4.9,.5]])orb(o,[0x8f8a80,0x7f7a71,0x9c968a][Math.round(s*10)%3],a,.12*s,b,s,s*.7,s*.85)
  for(let i=0;i<26;i++){const a=(i*.618%1)*10.6-5.3,b=(i*.381%1)*7.6-2.2;if(Math.hypot(a+1,b-1.6)<1.1||Math.abs(a+4.1)<.8||Math.abs(b-1.4)<.8&&a>0)continue;for(let k=0;k<5;k++){const q=box(o,G[(i+k)%3],a+Math.cos(k*1.26)*.16,.16,b+Math.sin(k*1.26)*.16,.5,.03,.1);q.rotation.set(0,-k*1.26,.5)}}
  yield
  // The hearth of boulders with its fire, wood under it, an oak beam over it.
  put(0x17120f,7.24,7.36,.55,1.5,-9.8,-8.2);for(const c of [-9.4,-9,-8.6])put(FIRE,7.2,7.26,.6,.8+(c+9.4)%.5,c-.14,c+.14);put(0x5b4330,7.05,7.36,1.62,1.8,-10.3,-7.7);for(let i=0;i<7;i++){const q=cyl(o,i%2?0xb98650:0x9a6f42,7.24,.12+(i>3?.2:0),-9.7+(i%4)*.42+(i>3?.2:0),.18,.24,.18);q.rotation.z=Math.PI/2}
  // Lines of light under the eaves; antlers of a branch over the door; slender posts under the bedroom over the pond.
  put(LED,-16.9,-6.2,7.28,7.31,-5.62,-5.58);put(LED,-5.9,7.9,7.28,7.31,-11.1,-11.06);put(LED,8.2,16.8,3.32,3.35,-11.1,-11.06);put(LED,-17.9,-7.6,10.86,10.89,14.04,14.08);put(LED,-3.8,5.8,3.32,3.35,13.3,13.34)
  for(const a of [-16.9,-11.8,-7])put(L.frame,a-.07,a+.07,0,3.7,-5.52,-5.38)
  put(0x5b4330,0,2,0,2.7,12.88,13.16);for(let u=.2;u<2;u+=.2)put(0x47331f,u-.012,u+.012,.05,2.65,12.84,13.2);put(0xc9a24b,.24,.3,.8,1.7,13.16,13.24)
}
const tan=0xb98650
// The merchant's store: the tiled roof and its glass, stepped gables with stone caps, the hoist from the ridge to the cellar, the vault.
function* store(h,o,far,put,L){
  const n=far?5:9,A=roofAt,row=(z0,z1,a,b,s)=>{for(let i=0;i<n;i++){const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n,lift=(i%2)*.03,P=[[s*p,A(p)+.2+lift,z0],[s*q,A(q)+.2+lift,z0]],Q=[[s*p,A(p)+.2+lift,z1],[s*q,A(q)+.2+lift,z1]];sheet(o,TILE[(i+(z0>0?1:0))%3],null,s<0?[Q,P]:[P,Q])}const P=[[s*a,A(a)+.14,z0],[s*b,A(b)+.14,z0]],Q=P.map(p=>[p[0],p[1],z1]);sheet(o,null,0xb98c5c,s<0?[Q,P]:[P,Q])}
  for(const s of [-1,1]){row(-11.4,-3.6,0,7.5,s);if(late())yield;row(-3.6,9.4,4.9,7.5,s)}
  put(0x8a3f24,-.32,.32,RIDGE+.1,RIDGE+.34,-11.4,9.4)
  for(const s of [-1,1])put(0x6a7f78,s*7.5-.09,s*7.5+.09,11.95,12.15,-11.6,9.6)
  // Caps on the steps, a ball on each gable.
  for(const z of [-11.7,9.7]){for(const [y,a,b] of [[14.2,6.2,7.3],[15.9,4.9,6.35],[17.6,3.65,5.1],[19.3,2.4,3.85],[21,1.15,2.6]])for(const s of [-1,1])put(0xe4dccb,Math.min(s*a,s*b),Math.max(s*a,s*b),y,y+.14,z-.38,z+.38);put(0xe4dccb,-1.35,1.35,22.9,23.06,z-.38,z+.38);orb(o,0xc9a24b,0,23.3,z,.24,.24,.24)}
  if(far){for(const s of [-1,1])for(let z=-3.6;z<9;z+=2.6){const P=[[s*4.8,A(4.8)+.02,z+.1],[s*.35,A(.35)+.02,z+.1]],Q=P.map(p=>[p[0],p[1],z+2.5]);sheet(o,PANE,null,s<0?[Q,P]:[P,Q]);sheet(o,PANE,null,s<0?[P,Q]:[Q,P])}return}
  yield
  // Rafters of iron under the glass, purlins, collar beams of oak in the other half.
  for(const s of [-1,1]){for(let z=-3.6;z<9.5;z+=1.3)beam(o,L.frame,[s*4.95,A(4.95),z],[0,A(0),z],.07,.12);for(const x of [1.6,3.2,4.9])put(L.frame,s*x-.04,s*x+.04,A(x)-.06,A(x)+.06,-3.6,9.4);for(let z=-11;z<-3.6;z+=1.5)beam(o,0x6b4a2c,[s*6.9,A(6.9)-.02,z],[0,A(0)-.02,z],.14,.2)}
  for(let z=-11;z<9.4;z+=3)put(0x6b4a2c,-2.4,2.4,18.55,18.75,z-.09,z+.09)
  if(late())yield
  // The hoist: a great wheel under the ridge, a rope down through the shaft, a lamp in a basket at its end.
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,q=box(o,0x6b4a2c,Math.cos(a)*1.15,19.7+Math.sin(a)*1.15,-1.8,.12,.48,.16);q.rotation.z=a;if(i%2===0){const r=box(o,0x7f5a37,Math.cos(a)*.56,19.7+Math.sin(a)*.56,-1.8,1.12,.07,.07);r.rotation.z=a}}
  put(0x4a3422,-3.2,3.2,19.6,19.8,-1.62,-1.42);put(0xcdb98f,1.13,1.19,2.6,19.7,-1.83,-1.77);cyl(o,0x4a3422,1.16,2.2,-1.8,.62,.1,.62);cyl(o,PANEL,1.16,2.38,-1.8,.3,.3,.3);for(const [a,b] of [[-.24,0],[.24,0],[0,.24],[0,-.24]])beam(o,0xcdb98f,[1.16+a,2.25,-1.8+b],[1.16,2.75,-1.8],.03,.03)
  for(const y of [4,7.6,11.2,14.9])for(const [a,b,c,d] of [[-1.46,-1.4,-3.46,-.14],[1.4,1.46,-3.46,-.14],[-1.4,1.4,-3.46,-3.4],[-1.4,1.4,-.2,-.14]]){put(0x6b4a2c,a,b,y-.32,y+.01,c,d);put(LED,a+(a<0&&b<0?.06:-.0),b+(a>0?-.06:.0),y-.36,y-.33,c,d)}
  // The beam over the street with its hook and block.
  put(0x4a3422,-.14,.14,20.5,20.8,9.4,11.6);put(0x2c2a28,-.02,.02,18.2,20.5,11.18,11.22);cyl(o,0x2c2a28,0,18.1,11.2,.24,.3,.24)
  yield
  // The vault over the pool, ribs of cut stone in it.
  const V=t=>[2.05+1.58*Math.sin(t),-7.9+3.45*Math.cos(t)*-1];for(let i=0;i<12;i++){const a=V(Math.PI*i/12),b=V(Math.PI*(i+1)/12);sheet(o,null,i%2?0xcabf9f:0xd6ccb0,[[[6.38,a[0],a[1]],[6.38,b[0],b[1]]],[[-6.38,a[0],a[1]],[-6.38,b[0],b[1]]]])}
  for(const x of [-6.2,-3.2,0,3.2,6.2])for(let i=0;i<12;i++){const a=V(Math.PI*i/12),b=V(Math.PI*(i+1)/12);beam(o,0xb5aa8e,[x,a[0]-.05,a[1]],[x,b[0]-.05,b[1]],.26,.16)}
  yield
  // The arches' ironwork, wall anchors, green shutters by the hall's windows, the merchants' mark over the middle arch.
  for(const [x,y] of [[-6.1,7.3],[6.1,7.3],[-2.2,10.9],[2.2,10.9],[-6.1,10.9],[6.1,10.9]]){put(0x2c2a28,x-.04,x+.04,y-.5,y+.5,9.99,10.05);put(0x2c2a28,x-.2,x+.2,y+.4,y+.48,9.99,10.05);put(0x2c2a28,x-.2,x+.2,y-.48,y-.4,9.99,10.05)}
  for(const [a,b] of [[-4.4,-2.8],[2.8,4.4]])for(const x of [a-.42,b+.02])put(0x3f6a55,x,x+.4,11.9,13.9,10,10.07)
  put(0xe4dccb,.9,2.7,3.05,3.62,9.98,10.08);put(0x8a2f2a,1.55,2.05,3.1,3.56,10.08,10.11);put(0xe4dccb,1.76,1.84,3.1,3.56,10.11,10.13);put(0xe4dccb,1.55,2.05,3.29,3.37,10.11,10.13)
  put(0x3f6a55,-5.7,-3.9,0,2.6,9.52,9.86);for(let u=-5.5;u<-3.9;u+=.2)put(0x2f5142,u-.012,u+.012,.05,2.55,9.48,9.9);for(const y of [.5,2])put(0x2c2a28,-5.66,-3.94,y-.05,y+.05,9.47,9.91);cyl(o,0xc9a24b,-4.2,1.25,9.95,.16,.16,.16)
  // Wine along the cellar's back; green in the winter garden's boxes and up its rafters.
  for(let y=4.5;y<6.8;y+=.42){put(0x5b3b28,.3,6.2,y-.03,y,-11.38,-10.9);for(let x=.5;x<6.1;x+=.3){if((x*10+y*31|0)%7===0)continue;const q=cyl(o,[0x233b2b,0x3a1f28,0x2c2a20][(x*10|0)%3],x,y+.09,-11.12,.1,.42,.1);q.rotation.x=Math.PI/2}if(late())yield}
  put(LED,.3,6.2,6.96,7,-10.92,-10.88)
  for(let i=0;i<40;i++){const s=i%2?1:-1,z=-11+i*.51,k=(i*.618)%1;orb(o,[0x3f7a45,0x4f8a4a,0x2f6540][i%3],s*3.92,15.66+k*.22,z,.55,.5+k*.4,.55);if(i%5===0)orb(o,[0xd8412f,0xe8b33a,0xe07fa0][(i/5)%3],s*3.75,15.9+k*.3,z+.2,.16,.16,.16)}
  put(LED,-3.6,-3.56,14.93,14.96,-11.3,9.3);put(LED,3.56,3.6,14.93,14.96,-11.3,9.3)
}
export const own={tormilind:shore,pilvepiir:sky,katlamaja:works,klindimaja:klint,paadimaja:keel,mannimaja:pine,kiviait:store}
