// B2074: what each luxury home has that no other has, drawn beside its boxes (luxury-art.js): own[id](h, o, far, put, L), in small steps.
import {T,box,cyl,orb} from './art.js'
import {late} from './build-steps.js'
export const LED=0xffe3b0,PANEL=0xfff0d2,PANE=0x33485a,AQUA=0x7fe6f0,TAIL=0xffd48c,FIRE=0xff7a2e,BEACON=0xff3b30
export const dim=(hex,k)=>new T.Color(hex).multiplyScalar(k).getHex()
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
export const own={tormilind:shore,pilvepiir:sky,katlamaja:works,klindimaja:klint}
