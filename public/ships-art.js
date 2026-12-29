// B1394: the ships and yachts, built of simple solids and joined into one mesh each. The bow points to -z, y=0 is the
// water. Every name and livery is made up: no real ship, line or logo is copied.
// B1827: they are made in Blender now (tools/blender/ships.py, vessel-model.js) and painted here; the solids below are what is
// drawn when that file cannot be had.
import {T,box,cyl} from './art.js'
import {joining} from './weld.js'
import {finish} from './build-steps.js'
import {kinds} from './ships-rules.js'
import {has,put,lights} from './vessel-model.js'

const dark=0x1c2430,pane=0x2f4354,white=0xf2f3ef,steel=0x8d949c,orange=0xff6a1f,rust=0x7c2f26
const flat=(c,at)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshStandardMaterial({color:c}))
}
// One level of a hull seen from above: height, half beam, stern, where the sides begin to close, and the tip.
const ring=([y,b,stern,shoulder,tip])=>{
  const at=f=>shoulder+(tip-shoulder)*f,half=[[b*.94,stern],[b,stern-4],[b,shoulder],[b*.9,at(.3)],[b*.66,at(.62)],[b*.32,at(.87)],[.15,tip]]
  return [...half.map(([x,z])=>[x,y,z]),...half.reverse().map(([x,z])=>[-x,y,z])]
}
// The shell between two levels, closed on top with its own colour.
function shell(g,c,low,high,deck=c){
  const a=ring(low),b=ring(high),n=a.length,at=[],top=[]
  for(let i=0;i<n;i++){const j=(i+1)%n;at.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i])}
  for(let i=1;i<n-1;i++)top.push(...b[0],...b[i],...b[i+1])
  g.add(flat(c,at),flat(deck,top))
}
const half=([,b,,shoulder,tip],z)=>{ // how far a level reaches to the side at z
  if(z>=shoulder)return b
  const f=(shoulder-z)/(shoulder-tip),k=[[0,1],[.3,.9],[.62,.66],[.87,.32],[1,0]],i=k.findIndex(q=>q[0]>=f)
  return i<1?b:b*(k[i-1][1]+(k[i][1]-k[i-1][1])*(f-k[i-1][0])/(k[i][0]-k[i-1][0]))
}
// Rows of windows on both sides of a level, following its curve a little way towards the bow.
function windows(g,lit,level,ys,from,to,step,w=1.5,h=1.05){
  for(const y of ys)for(let z=from;z<=to;z+=step)for(const s of [-1,1]){
    const x=s*(half(level,z)+.02),turn=s*Math.atan2(half(level,z+1)-half(level,z-1),2)
    const m=box(g,pane,x,y,z,.08,h,w);m.rotation.y=turn
    if((Math.round(z*7+y*13)%5+5)%5)box(lit,0xffffff,x,y,z,.14,h*.82,w*.86).rotation.y=turn
  }
}
// A flat patch painted on one side: its corners as [z, y].
function sweep(g,c,x,d,pts){
  const at=[];for(let i=1;i<pts.length-1;i++)for(const [z,y] of d<0?[pts[0],pts[i],pts[i+1]]:[pts[0],pts[i+1],pts[i]])at.push(x+d*.1,y,z)
  g.add(flat(c,at))
}
const band=(g,c,level,y,h,from,to,out=.06)=>{for(const s of [-1,1])box(g,c,s*level[1],y,(from+to)/2,out*2,h,to-from)}
function mast(g,x,y,z,h){cyl(g,steel,x,y+h/2,z,.35,h,.35);box(g,steel,x,y+h*.6,z,4,.18,.18);box(g,white,x,y+h*.84,z,3.4,.3,.4);box(g,dark,x,y+h,z,.5,.5,.5)}
function funnel(g,c,top,x,y,z,w,h,d,tilt=.12){
  const m=box(g,c,x,y+h/2,z,w,h,d);m.rotation.x=tilt
  const k=box(g,top,x,y+h,z+h*tilt*.5,w*1.02,h*.22,d*1.02);k.rotation.x=tilt
  for(const s of [-1,1])cyl(g,dark,x+s*w*.22,y+h*1.14,z+h*tilt*.55,.9,1.3,.9)
}
function boats(g,x,y,from,to,step){
  for(let z=from;z<=to;z+=step)for(const s of [-1,1]){
    box(g,orange,s*x,y,z,2.2,1.5,7.4);box(g,white,s*x,y+.95,z,1.7,.6,5.4);box(g,steel,s*(x-.9),y+1.7,z-2.6,1.5,.2,.2);box(g,steel,s*(x-.9),y+1.7,z+2.6,1.5,.2,.2)
  }
}
const liveries=[
  {hull:0x1e4fa3,side:white,mark:0x35b8e0,funnel:0x1e4fa3,top:white},
  {hull:white,side:white,mark:0x17a08c,funnel:0x17a08c,top:white},
  {hull:0xc9242b,side:white,mark:0xf6c445,funnel:0xc9242b,top:white},
  {hull:0x24345c,side:0xf4f0e4,mark:0xf07f2e,funnel:0xf07f2e,top:0x24345c}
]
function ferry(g,lit,{length:l,beam:b},look){
  const k=liveries[look],s=l/184,e=l/2,h=b/2
  const hull=[11,h,e,-e+44*s,-e],lower=[20,h-.35,e-9*s,-e+46*s,-e+19*s],upper=[26,h-1.3,e-22*s,-e+44*s,-e+30*s]
  shell(g,rust,[-2.5,h*.86,e-5,-e+52*s,-e+13*s],[1,h*.97,e-1,-e+50*s,-e+6*s])
  shell(g,k.hull,[1,h*.97,e-1,-e+50*s,-e+6*s],hull,0x5f8f78)
  shell(g,k.side,[11,h-.25,e-7*s,-e+46*s,-e+15*s],lower,0x6d7a80)
  shell(g,k.side,[20,h-1.3,e-20*s,-e+44*s,-e+27*s],upper,0x5f8f78)
  // A broad wave of the livery's second colour along the hull, rising towards the stern.
  for(const d of [-1,1]){
    band(g,k.mark,[0,h],7.9,1.5,-e+52*s,e-18*s);band(g,k.mark,[0,h-.35],12.1,.5,-e+50*s,e-12*s)
    sweep(g,k.mark,d*(h-.24),d,[[e-74*s,11.2],[e-46*s,11.2],[e-22*s,20],[e-34*s,20]])
    sweep(g,k.mark,d*(h-.24),d,[[e-84*s,11.2],[e-79*s,11.2],[e-39*s,20],[e-42*s,20]])
  }
  windows(g,lit,[0,h-.3,0,-e+46*s,-e+17*s],[14.4,17.6],-e+30*s,e-46*s,3.4)
  windows(g,lit,[0,h-1.3,0,-e+44*s,-e+28*s],[21.8,24.4],-e+38*s,e-26*s,3)
  windows(g,lit,[0,h,0,-e+50*s,-e],[4.6],-e+60*s,e-60*s,7,1,.8)
  boats(g,h-.2,18.6,-e+62*s,e-62*s,11.5)
  // The bridge right across the ship with its wings, and the front windows under it.
  box(g,k.side,0,27.6,-e+45*s,b+1.6,3.2,8);box(g,pane,0,28.2,-e+41*s-.05,b+1,1.3,.2);box(lit,0xffffff,0,28.2,-e+41*s-.14,b*.5,.9,.1)
  for(const d of [-1,1])box(g,pane,d*(h+.82),28.2,-e+44*s,.1,1.3,5)
  for(const y of [14.4,17.6])box(g,pane,0,y,-e+17.4*s,b*.3,1,.6)
  mast(g,0,29,-e+48*s,9)
  funnel(g,k.funnel,k.top,0,26,e-52*s,look%2?7:9.5,9,9)
  if(look===2)funnel(g,k.funnel,k.top,0,26,e-70*s,9.5,8,8)
  box(g,white,0,27.3,e-36*s,12,2.6,12);box(g,0x3f8fb8,0,26.1,e-27*s,9,.3,5)
  // The stern gate the cars drive through.
  box(g,dark,0,5.4,e-.35,b*.72,7.4,.9);box(g,steel,0,5.4,e+.12,b*.66,6.8,.16);for(const x of [-.22,0,.22])box(g,dark,b*x,5.4,e+.22,.2,6.6,.1)
  for(const d of [-1,1]){box(g,dark,d*h*.5,4.4,-e+16*s,.3,1.8,.3);box(g,dark,d*(half(hull,-e+12*s)-.1),7.2,-e+12*s,.5,2,1.6)}
}
function cruise(g,lit,{length:l,beam:b}){
  const e=l/2,h=b/2
  shell(g,rust,[-2.5,h*.86,e-4,-e+48,-e+13],[1,h*.97,e-1,-e+46,-e+6])
  shell(g,0x203a72,[1,h*.97,e-1,-e+46,-e+6],[6.4,h*.99,e,-e+42,-e+2.4]);shell(g,white,[6.4,h*.99,e,-e+42,-e+2.4],[10,h,e,-e+40,-e],0x7d8f86)
  shell(g,white,[10,h-.3,e-5,-e+44,-e+18],[21,h-.5,e-9,-e+44,-e+24],0x7d8f86);shell(g,white,[21,h-1.2,e-18,-e+46,-e+30],[28,h-1.5,e-24,-e+46,-e+33],0x5f8f78)
  band(g,0xe9b23a,[0,h],8.6,.5,-e+44,e-6)
  // Balconies: a pane with a white rail in front of it.
  windows(g,lit,[0,h-.4,0,-e+44,-e+20],[12,14.7,17.4,20],-e+46,e-12,3.1,2.2,1.5)
  for(const y of [11.3,14,16.7,19.3])band(g,white,[0,h-.1],y,.5,-e+45,e-11,.12)
  windows(g,lit,[0,h-1.4,0,-e+46,-e+31],[22.8,25.6],-e+48,e-28,3.1,2.2,1.4)
  windows(g,lit,[0,h,0,-e+46,-e],[4.2],-e+54,e-20,5,.9,.9)
  boats(g,h+.2,9.4,-e+56,e-40,11)
  box(g,white,0,29.6,-e+44,b+.8,3,7);box(g,pane,0,30.1,-e+40.4,b,1.2,.2)
  mast(g,0,31,-e+48,8);funnel(g,0xe9b23a,0x203a72,0,28,e-44,8,9,8)
  box(g,0x46b6d8,0,28.15,-e+74,9,.3,16);cyl(g,0xe8506a,6,30,e-62,1.1,4,1.1);const slide=box(g,0xe8506a,3,30.4,e-66,1.3,.5,12);slide.rotation.x=.26
}
function freight(g,lit,{length:l,beam:b}){
  const e=l/2,h=b/2
  shell(g,rust,[-2.5,h*.88,e-4,-e+36,-e+9],[1.6,h*.97,e-1,-e+34,-e+5]);shell(g,0x1f5c4a,[1.6,h*.97,e-1,-e+34,-e+5],[10,h,e,-e+30,-e],0x6a6f74)
  shell(g,0x1f5c4a,[10,h-.1,-e+52,-e+30,-e+.6],[13.6,h,-e+52,-e+29,-e-.4],0x6a6f74)
  band(g,white,[0,h],8.4,.5,-e+32,e-3)
  // The house forward, with the open cargo deck behind it.
  box(g,white,0,16.8,-e+40,b-1.2,6.6,18);box(g,white,0,21.2,-e+38,b-4,3,12);box(g,white,0,23.6,-e+35,b+.8,2.6,6);box(g,pane,0,24,-e+31.9,b,1.1,.2)
  windows(g,lit,[0,h-.6,0,-e+10,-e],[15.4,18.4],-e+33,-e+47,2.8)
  mast(g,0,25,-e+39,7);funnel(g,0x1f5c4a,0xf0c23c,0,13,e-16,5,8,6);box(g,white,0,12,e-16,b*.6,5,10)
  // Trailers in rows, and containers two high.
  const tones=[0xd9dadb,0x3867a8,0xc8443a,0xe0a52e,0x5d8f4c,0x9aa3ab]
  for(let r=0;r<5;r++)for(let c=0;c<6;c++){
    const z=-e+60+r*14.6,x=(c-2.5)*3.4,t=tones[(r*7+c*5)%6]
    if((r*3+c)%7===0)continue
    box(g,t,x,12.35,z,2.5,2.9,12.6);box(g,dark,x,10.6,z,2.2,.6,12.2);if((r+c)%3===0)box(g,tones[(r+c*2)%6],x,15.2,z,2.5,2.6,12.2)
  }
  box(g,dark,0,5.4,e-.3,b*.7,7,.9);box(g,steel,0,5.4,e+.2,b*.64,6.4,.14)
}
function icebreaker(g,lit,{length:l,beam:b}){
  const e=l/2,h=b/2,blue=0x14315e
  shell(g,rust,[-2.5,h*.8,e-6,-e+34,-e+17],[1.2,h*.95,e-1.5,-e+30,-e+9]);shell(g,blue,[1.2,h*.95,e-1.5,-e+30,-e+9],[8.6,h,e,-e+26,-e],0x3f6b54)
  shell(g,blue,[8.6,h-.1,-e+30,-e+26,-e+.4],[10.2,h,-e+30,-e+26,-e-.4],0x3f6b54)
  band(g,0xf0c23c,[0,h],7.2,.5,-e+28,e-3)
  box(g,white,0,11.8,-e+42,b-3,6.4,28);box(g,white,0,17.2,-e+40,b-5,4.6,20);box(g,white,0,21.2,-e+37,b+.6,3.4,9);box(g,pane,0,21.7,-e+32.4,b,1.5,.2)
  for(const d of [-1,1])box(g,pane,d*(h+.34),21.7,-e+36.4,.1,1.5,7)
  windows(g,lit,[0,h-1.5,0,-e+10,-e],[10.6,13.4],-e+31,-e+54,2.6);windows(g,lit,[0,h-2.5,0,-e+10,-e],[17.4],-e+33,-e+48,2.6)
  mast(g,0,23,-e+38,10);funnel(g,blue,0xf0c23c,0,15,-e+53,6,8.5,7,.06);boats(g,h-1,16.8,-e+49,-e+49,9)
  // Helicopter deck and the towing gear astern.
  box(g,0x3f6b54,0,12.6,e-17,b-2,.5,17);cyl(g,0xf0c23c,0,12.9,e-17,11,.1,11);cyl(g,0x3f6b54,0,12.95,e-17,9.6,.1,9.6);box(g,white,0,13.05,e-17,1.1,.06,5.4);for(const d of [-1,1])box(g,white,d*1.9,13.05,e-17,.9,.06,5.4)
  for(const d of [-1,1])for(const z of [e-25,e-9])box(g,steel,d*(h-2),10.6,z,.5,4,.5)
  box(g,orange,-4,10.2,-e+16,1.2,3,1.2);const jib=box(g,orange,-4,13.4,-e+11.5,.8,.8,11);jib.rotation.x=.35
}
function steamer(g,lit,{length:l,beam:b}){
  const e=l/2,h=b/2,buff=0xe3ba62
  shell(g,rust,[-2.5,h*.8,e-5,-e+30,-e+12],[1,h*.95,e-1.4,-e+28,-e+6]);shell(g,0x15171b,[1,h*.95,e-1.4,-e+28,-e+6],[7.2,h,e,-e+24,-e],0xa4764a)
  band(g,white,[0,h],6.7,.28,-e+26,e-3)
  box(g,white,0,8.8,2,b-5,3.2,42);box(g,0xa4764a,0,10.6,2,b-3.6,.3,44);box(g,white,0,12,-13,b-8,2.8,10);box(g,0x7a4a2c,0,14.6,-15,b-9,2.6,5);box(g,pane,0,15,-17.6,b-10,1,.16)
  windows(g,lit,[0,h-2.45,0,-e+6,-e],[9],-17,21,3,1,1)
  for(const z of [-6,4,14]){cyl(g,buff,0,15.4,z,3.4,9.6,3.4);cyl(g,0x15171b,0,20.2,z,3.5,1.6,3.5);for(const s of [-1,1])cyl(g,white,s*3.4,12,z-3,1,3,1)}
  for(const z of [-25,26]){cyl(g,buff,0,17,z,.5,20,.5);box(g,buff,0,20,z,6,.25,.25)}
  for(const s of [-1,1])for(const z of [-2,8,18]){box(g,white,s*(h-1.9),12,z,1.9,1.2,6.4);box(g,steel,s*(h-1.9),13.2,z-2.4,.2,2,.2);box(g,steel,s*(h-1.9),13.2,z+2.4,.2,2,.2)}
  box(g,0x3a3f46,0,8,-e+14,5,1.6,3)
}
// B1827: the colours of the ships of Blender that are not in vessel-model.js looks; a ferry's are its livery's.
const pine=0x5f8f78,cargo=Object.fromEntries([0xd9dadb,0x3867a8,0xc8443a,0xe0a52e,0x5d8f4c,0x9aa3ab].map((c,i)=>['t'+i,c]))
const paints={
  cruise:{hull:0x203a72,side:white,mark:0xe9b23a,funnel:0xe9b23a,top:0x203a72,deck:pine,pool:0x46b6d8,slide:0xe8506a},
  freight:{hull:0x1f5c4a,side:white,line:white,funnel:0x1f5c4a,top:0xf0c23c,deck:0x6a6f74,...cargo},
  icebreaker:{hull:0x14315e,side:white,mark:0xf0c23c,funnel:0x14315e,top:0xf0c23c,deck:0x3f6b54},
  steamer:{hull:0x15171b,buff:0xe3ba62,teak:0xa4764a,cover:0xe8e2d0,red:0x8e2f28}
}
function model(g,lit,kind,look){
  const k=liveries[look],big=kind==='ferry'||kind==='express',colours=big?{...k,deck:pine}:paints[kind]
  put(g,kind,colours);if(big)put(g,kind+(look===2?'pair':'funnel'),k)
  lights(lit,kind)
}
const builders={ferry,express:ferry,cruise,freight,icebreaker,steamer}
function meshes(g){
  const list=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)list.push({m:o,matrix:o.matrixWorld})})
  return joining(list)
}
const made=new Map()
export const ship=(kind,look)=>finish(shaping(kind,look))
// B1982: in steps: the ships of a harbour came into sight together and held a picture for 70 ms on a console.
export function* shaping(kind,look=0){
  const key=kind+look+has(kind)
  if(!made.has(key)){
    const g=new T.Group(),lit=new T.Group();if(has(kind))model(g,lit,kind,look);else builders[kind](g,lit,kinds[kind],look)
    yield;const skin=yield* meshes(g);yield;made.set(key,{skin,lit:yield* meshes(lit)})
  }
  return made.get(key)
}
// Where the name stands on each side: height, distance from the bow, letter height and colours.
export const nameplate=(kind,look)=>({
  ferry:[4.6,64,2.6],express:[4.6,58,2.4],cruise:[7.9,36,1.9],freight:[5.6,44,2.2],icebreaker:[4.6,36,1.8],steamer:[4.6,32,1.5]
}[kind].concat({ferry:liveries[look].hull,express:liveries[look].hull,cruise:white,freight:0x1f5c4a,icebreaker:0x14315e,steamer:0x15171b}[kind]))

// ---- Yachts and small motorboats. tone picks the hull's colour.
const tones=[white,white,0x24467c,0xb73a34,0xf3ead2,0x1f5c4a]
// B1827: Blender's yacht is 9.4 m and its motorboat 8 m long; the shorter ones are the same, drawn in.
const drawn=[['yacht',9.4,3],['yacht',9.4,3],['motor',8,2.8],['motor',8,2.8]]
function pieces(){
  const out=[]
  if(has('yacht'))return small.flatMap(({length,beam,sails},i)=>tones.map(tone=>{
    const o=new T.Group(),g=new T.Group(),[name,l,b]=drawn[i];g.add(o);o.scale.set(beam/b,(1+length/l)/2,length/l)
    put(o,name,{hull:tone,foul:0x31506e,deck:0xd8c7a0,cover:0x2a5fa8,motor:dark});return {g,length,beam,sails}
  }))
  for(const [l,b,sails] of [[9.4,3,true],[7.6,2.6,true],[8,2.8,false],[5.6,2.1,false]])for(const tone of tones){
    const g=new T.Group(),e=l/2,h=b/2
    shell(g,0x31506e,[-.5,h*.6,e-.5,-e*.1,-e+1],[.18,h*.9,e-.1,-e*.15,-e+.5]);shell(g,tone,[.18,h*.9,e-.1,-e*.15,-e+.5],[1,h,e,-e*.2,-e],0xd8c7a0)
    if(sails){
      box(g,white,0,1.25,-.3,b*.56,.5,l*.4);box(g,pane,0,1.3,-.3,b*.58,.2,l*.32);cyl(g,0xdcdfe2,0,1+l*.62,-e*.22,.13,l*1.24,.13)
      box(g,0xdcdfe2,0,2.1,e*.22,.1,.1,l*.42);box(g,0x2a5fa8,0,2.26,e*.22,.26,.3,l*.4);box(g,0xdcdfe2,0,1+l*.8,-e*.22,b*.8,.06,.06)
    }else{
      box(g,white,0,1.6,-.2,b*.7,1.2,l*.32);const w=box(g,pane,0,1.9,-.2-l*.165,b*.62,.6,.1);w.rotation.x=-.3;box(g,pane,0,1.8,-.2,b*.72,.4,l*.22)
      box(g,0xc89b62,0,1.1,e*.6,b*.7,.3,.5);box(g,dark,0,.9,e+.25,.5,1.1,.5)
    }
    out.push({g,length:l,beam:b,sails})
  }
  return out
}
// Everything that lies still in one yacht harbour, as one mesh: jetties, gangways and boats.
// Built about [X, Z]. jetties: {x, z, a, w, l, tops} with the height of the deck every `span` metres along it;
// each boat has its own water height y.
export const span=3
export const marina=(...all)=>finish(mooring(...all))
export function* mooring(jetties,list,[X,Z]){
  const g=new T.Group(),kit=pieces();yield
  for(const {x,z,a,w,l,tops} of jetties){
    const j=new T.Group(),step=l/(tops.length-1);j.position.set(x-X,0,z-Z);j.rotation.y=a;g.add(j)
    for(let i=1;i<tops.length;i++){
      const from=tops[i-1],to=tops[i],m=new T.Group();m.position.set(0,(from+to)/2,-l/2+(i-.5)*step);m.rotation.x=-Math.atan2(to-from,step);j.add(m)
      const long=Math.hypot(step,to-from)+.02;box(m,0x9aa0a4,0,-.34,0,w*.9,.5,long);box(m,0xb08a5e,0,-.05,0,w,.1,long)
      if(w>1.3&&i%4===2){box(m,white,w/2-.25,.5,0,.22,1,.22);box(m,0x2a6fb8,w/2-.25,.92,0,.24,.18,.24)}
    }
  }
  for(const b of list){const q=kit[b.type*tones.length+b.tone].g.clone();q.position.set(b.x-X,b.y,b.z-Z);q.rotation.y=b.a;g.add(q)}
  yield;return yield* meshes(g)
}
export const small=[[9.4,3,true],[7.6,2.6,true],[8,2.8,false],[5.6,2.1,false]].map(([length,beam,sails])=>({length,beam,sails}))
export {tones}
