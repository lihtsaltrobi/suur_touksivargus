// B1431: Jõgeva's railway station and town centre on their OpenStreetMap outlines (© OpenStreetMap contributors,
// ODbL 1.0, 2026-12-17): the old station house (way 211545275, Jaama 3a, old_addr:housename "Jõgeva raudteejaam",
// height 5), the supermarket (way 168974986, Kesk 4, one storey, height 11), Kaubahall (way 213817059, Aia 3, two
// storeys, height 15), Jõgeva Kultuurikeskus (way 215415713, Aia 6, height 15), Jõgeva vallavalitsus (way 160371974,
// Suur 5, height 17) and the square between them (leisure=park way 291244113 with footways 291244111 and 291244084).
// No roof shapes, colours or materials are mapped, so the roofs are flat but for the station's low gable and the
// colours are plain. B1549: the tops are the Land Board nDSM's (80th percentile of the 5 m cells inside, see
// tools/canopy.mjs), not OSM's: the house is 8 m, not 11, and the municipal building has three storeys, not five. Pure geometry, so node tests can import it; jogeva.js builds it.
import {project} from './projection.js'
import {within} from './busstation-rules.js'
import {chains} from './parody-names.js'

const ring=list=>list.map(([lat,lon])=>project([lon,lat]))
// The corners' mean, the closing point once.
export const middle=line=>{const n=line.length-1;return line.slice(0,n).reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0])}
// The chain's made-up name and sign colours (parody-names.js), never the real logo.
const chain=real=>chains.find(c=>c.match.test(real))
const pelver=chain('Jõgeva Selver')
// Each house: its outline, the height to the roof (top), the storeys its walls show, wall and trim colours, what
// its ground floor looks like (shop glass, a lobby or plain windows) and signs on the wall nearest to a point.
export const houses=[
  {id:'jaam',name:'Jõgeva raudteejaam',line:ring([[58.7470852,26.4007546],[58.7470422,26.4005506],[58.7472264,26.4004072],[58.7472693,26.4006113],[58.7470852,26.4007546]]),
    top:5,eaves:3.2,roof:'gable',storeys:1,wall:'#e2d3a8',trim:'#7c5a3a',ground:'windows',
    // The name board faces the tracks and the platform.
    signs:[{text:'JÕGEVA',to:[97262,74752],y:2.75,w:5,h:.8,bg:'#f4efe2',fg:'#172233'}]},
  {id:'pood',name:pelver.name,line:ring([[58.7481432,26.3978366],[58.7481882,26.3981081],[58.7482096,26.3982373],[58.7486795,26.3979503],[58.748608,26.3975561],[58.7481432,26.3978366]]),
    top:8,storeys:1,wall:'#d9dcdd',trim:'#c8202a',ground:'shop',
    // Over the doors on the car park, and on the end the station looks at.
    signs:[{brand:pelver,text:pelver.name,to:[97160,74610],y:6.3,w:8,h:1.6},{brand:pelver,text:pelver.name,to:[97140,74670],y:6.3,w:7,h:1.5}]},
  {id:'hall',name:'Kaubahall',line:ring([[58.7466719,26.3951591],[58.7465621,26.3952252],[58.7465779,26.3953222],[58.7464213,26.3954164],[58.7466324,26.3967144],[58.7468988,26.396554],[58.7466719,26.3951591]]),
    top:11,storeys:2,wall:'#cdbfa6',trim:'#5d4a3a',ground:'shop',
    signs:[{text:'KAUBAHALL',to:[97010,74780],y:8.9,w:14,h:1.5,bg:'#5d4a3a',fg:'#fff6e0'}]},
  {id:'kultuur',name:'Jõgeva Kultuurikeskus',line:ring([[58.7478,26.396848],[58.747781,26.396732],[58.74762,26.396831],[58.747634,26.396916],[58.7475,26.396998],[58.747428,26.396563],
    [58.747491,26.396525],[58.747482,26.396473],[58.747549,26.396432],[58.747557,26.396475],[58.747837,26.396303],[58.747916,26.396778],[58.7478,26.396848]]),
    top:11,storeys:3,wall:'#ecebe4',trim:'#3d5a73',ground:'lobby',
    signs:[{text:'JÕGEVA KULTUURIKESKUS',to:[97060,74760],y:9.85,w:16,h:.9,bg:'#3d5a73',fg:'#ffffff'}]},
  {id:'vald',name:'Jõgeva vallavalitsus',line:ring([[58.7460057,26.3963829],[58.7461087,26.397032],[58.7458275,26.3971983],[58.7457524,26.3967584],[58.7459138,26.3966672],[58.7458776,26.3964526],[58.7460057,26.3963829]]),
    top:11,storeys:3,wall:'#e8dcc0',trim:'#6e6253',ground:'lobby',
    signs:[{text:'JÕGEVA VALLAVALITSUS',to:[97065,74855],y:4.3,w:11,h:.9,bg:'#f6f1e4',fg:'#24324a'}],flag:true}
]
for(const h of houses){
  h.middle=middle(h.line)
  // The wall each sign hangs on: the one whose middle is nearest to its point, at least 4 m long.
  for(const s of h.signs){
    let best=Infinity
    for(let i=1;i<h.line.length;i++){
      const [x,z]=h.line[i-1],[u,v]=h.line[i],len=Math.hypot(u-x,v-z),mx=(x+u)/2,mz=(z+v)/2,d=Math.hypot(mx-s.to[0],mz-s.to[1])
      if(len<4||d>=best)continue
      // The outward normal: the side away from the house's middle.
      let nx=(v-z)/len,nz=-(u-x)/len
      if((mx-h.middle[0])*nx+(mz-h.middle[1])*nz<0){nx=-nx;nz=-nz}
      best=d;Object.assign(s,{x:mx,z:mz,nx,nz,len})
    }
    s.w=Math.min(s.w,s.len-1)
  }
}
export const houseOf=id=>houses.find(h=>h.id===id)
// The square: the mapped park between the one-way loop off Aia, the paths across it as mapped. B1549: lawn with
// the paths across it as the aerial photo shows it, not paved over: the paths are the tile's own footways.
export const square=ring([[58.7469912,26.3968376],[58.7470997,26.3974438],[58.7465598,26.3978085],[58.746532,26.397889],[58.7464874,26.3979266],[58.7463761,26.3972399],
  [58.7466155,26.3970843],[58.74666,26.3970414],[58.7466823,26.3971165],[58.7469355,26.3969502],[58.74693,26.3968859],[58.7469912,26.3968376]])
export const paths=[ring([[58.7464563,26.3978112],[58.7466463,26.3975301],[58.7466941,26.39746],[58.7469999,26.3970123]]),
  ring([[58.7466182,26.3970035],[58.7466433,26.3971219],[58.7466941,26.39746],[58.7467317,26.397626]])]
export const squareMiddle=middle(square)
// How far x,z lies from a polyline.
function gapTo(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
// Along a path every `step` metres from `from` on: [x,z,a] beside it at `side` metres (a: the path's heading).
function along(line,from,step,side,n){
  const out=[];let walked=0,next=from
  for(let i=1;i<line.length&&out.length<n;i++){
    const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
    while(next<=walked+len&&out.length<n){const f=next-walked,s=out.length%2?-side:side;out.push([x+dx*f+dz*s,z+dz*f-dx*s,Math.atan2(dx,dz),Math.sign(s)]);next+=step}
    walked+=len
  }
  return out
}
// Benches beside the long diagonal path facing it, lamps on its other side, trees in the corners clear of the paths.
export const benches=along(paths[0],12,14,2.2,5)
export const lamps=along(paths[0],5,16,-2.2,5).concat(along(paths[1],8,20,2,2))
export const trees=[]
for(let x=97066;x<97130;x+=7)for(let z=74764;z<74845;z+=7)
  if(within(square,x,z)&&gapTo(square,x,z)>2.5&&gapTo(square,x,z)<7&&paths.every(p=>gapTo(p,x,z)>5)&&trees.every(([u,v])=>Math.hypot(u-x,v-z)>12))trees.push([x,z])
// B1549: Betti Alver's memorial in the park named after her between Kesk and the station (OSM node 10866826610,
// historic=memorial, memorial=statue), facing west across the park towards the square.
export const alver={...Object.fromEntries(['x','z'].map((k,i)=>[k,project([26.39897,58.74695])[i]])),a:-1.3,name:'Betti Alver'}
// Kept clear of the tiles' own trees, benches and lamps (city.js): circles over the square, and round the memorial.
export const clears=[[97080,74790,16],[97100,74800,16],[97108,74825,12],[97085,74825,12],[alver.x,alver.z,3.5]]
export const onSquare=(x,z)=>within(square,x,z)
// A generic house (OSM, Overpass, LoD2 or a stand-in) whose middle falls in one of these outlines gives way.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  if(Math.abs(x-97120)>300||Math.abs(z-74760)>300)return false // most callers are far away
  return houses.some(h=>within(h.line,x,z))
}
// The tile that draws a house or the square: the one holding its middle.
export const owner=([x,z])=>[Math.round(x/300)*300,Math.round(z/300)*300]
