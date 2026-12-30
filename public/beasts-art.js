// B2103: the wild mammals one watches, drawn: the shapes of models/beasts.glb (tools/blender/beasts.py) in the colours below, one mesh an
// animal, and what some of them live on: a beaver's lodge, a seal's rock, an old aspen. A pose turns the pieces round their joints and is
// baked the first time it is needed, one in a while (watch-art.js). The file is fetched when the first of them come near.
import * as T from './vendor/three.module.min.js'
import {group,cyl,orb,box,bake} from './art.js'
import {shapesOf,drawn} from './watch-art.js'

const common={ink:0x1b1a22,glint:0xffffff,hoof:0x2b2522,inner:0xb08c78,antler:0xb0936a}
const parent={side:'back',flank:'side',belly:'flank',rump:'side',shoulder:'side',mane:'back',spot:'back',nape:'back',neck:'side',throat:'neck',cap:'nape',cheek:'neck',mask:'cheek',chin:'throat',bridge:'cap',muzzle:'cheek',lip:'muzzle',nose:'ink',
  ear:'cap',eartip:'ear',thigh:'side',arm:'shoulder',leg:'arm',shin:'leg',sock:'shin',paw:'sock',tail:'back',tailtip:'tail',head:'back',flipper:'back',mark:'back',shade:'fur',tip:'fur',bib:'fur',thorn:'quill',bone:'wing',back:'fur'}
export const looks={
  poder:{back:0x4b392d,side:0x574231,flank:0x4a3728,belly:0x6a5745,mane:0x382a22,neck:0x50392b,throat:0x3f2f26,cheek:0x634c3c,cap:0x55402f,muzzle:0x77604e,leg:0xa7988a,shin:0xb9ac9c,inner:0x9c806c,rump:0x7a6552},
  metskits:{back:0xa9622f,side:0xb8703a,belly:0xe0c39c,rump:0xf7f2e6,throat:0xdcb98e,cap:0x96603a,cheek:0xb98455,muzzle:0x7f6f64,chin:0xf4eee2,leg:0xb0733f,tail:0xf7f2e6,inner:0xe6cdb0},
  'metskits:winter':{back:0x6f655b,side:0x7f7469,belly:0xb8ac9b,rump:0xf7f2e6,throat:0xd7cfc2,cap:0x6d6055,cheek:0x8b7e70,muzzle:0x5f564f,chin:0xf4eee2,leg:0x7d6a57,tail:0xf7f2e6,inner:0xd8c9b6},
  punahirv:{back:0x7a4c30,side:0x8d5a38,belly:0xb79a76,rump:0xdcbb8a,neck:0x7a4f36,throat:0x5f4030,cap:0x7a5440,cheek:0x8f694c,muzzle:0x5f4d42,chin:0xc7b299,leg:0x76553d,tail:0xc79f6f,inner:0xd8bfa2},
  metssiga:{back:0x413833,side:0x554941,belly:0x62554c,mane:0x28221f,neck:0x4c413a,cap:0x463b35,cheek:0x655850,muzzle:0x5e524b,nose:0xb58f86,leg:0x352d29,ear:0x352c28,tail:0x352d29},
  karu:{back:0x5c3d26,side:0x6d4a30,belly:0x573a26,neck:0x6a462c,cap:0x6b482d,cheek:0x805b3a,muzzle:0xb08a5f,leg:0x4a3221,ear:0x4f341f,inner:0x7a5a40},
  hunt:{back:0x655d53,side:0x8f8574,flank:0xa69a85,belly:0xcdc2ab,throat:0xdcd2be,cap:0x7b7060,cheek:0xc2b69d,mask:0x9b8f7b,muzzle:0xd3c7af,bridge:0x8d8069,leg:0xb7a281,tail:0x847967,tailtip:0x2b2725,ear:0x7d6a50},
  rebane:{back:0xc4561f,side:0xdb6927,belly:0xf0e7d9,throat:0xf6f0e4,cap:0xcf5e24,cheek:0xf3eadc,mask:0xdb6927,muzzle:0xf0dfca,bridge:0xd06a34,leg:0xc85c28,shin:0x2a2322,ear:0x2a2322,tail:0xcf6129,tailtip:0xf8f4ec,inner:0xe9d3bb},
  kahrik:{back:0x5f554b,side:0x8a7c6a,belly:0x463c35,neck:0x82756a,cap:0x8f8271,mask:0x221d1d,cheek:0xc6b9a3,muzzle:0xd4c8b2,bridge:0x9d907c,leg:0x2d2623,tail:0x6b5f52,tailtip:0x38302b,ear:0x2f2826},
  ilves:{back:0xb0875a,side:0xc29a6b,belly:0xf1e7d5,cap:0xb78f61,cheek:0xf3eada,mask:0xc9a377,muzzle:0xf6eee0,leg:0xc9a578,tail:0xb78f61,tailtip:0x1f1b1b,ear:0x3b322d,eartip:0x1f1b1b,spot:0x5c432e,inner:0xe9d6c0},
  mager:{back:0xa19e97,side:0x918d86,belly:0x25211f,neck:0x918d86,throat:0x25211f,nape:0xb9b6ae,cap:0xf6f3ea,cheek:0xf6f3ea,mask:0x1d1a1a,muzzle:0x1d1a1a,lip:0xf6f3ea,bridge:0xf6f3ea,chin:0xe4e0d6,leg:0x25211f,tail:0xaaa79f,ear:0xf2eee4,inner:0x3a3433},
  nugis:{back:0x59371f,side:0x6d452a,belly:0x7c5636,throat:0xf2cf74,chin:0xf2cf74,cheek:0x916a48,muzzle:0x7d5a3e,leg:0x3a2417,tail:0x53331e,ear:0xdfceac},
  kobras:{back:0x6b4529,side:0x7d5434,belly:0x8a6343,cheek:0x86603f,leg:0x46301f,tail:0x3a3331,tailtip:0x3a3331,ear:0x4a3322},
  saarmas:{back:0x523a2a,side:0x634735,belly:0xb89d7f,throat:0xdcc9ac,chin:0xdcc9ac,cheek:0x8b6d53,lip:0xdcc9ac,leg:0x4a3425,tail:0x523a2a},
  siil:{quill:0x56453a,thorn:0xdac8a4,back:0x56453a,leg:0x8a6d50,cap:0x9a7c5a,belly:0xa98d6c,neck:0xbb9d77,cap:0x9a7c5a,cheek:0xc6a981,muzzle:0xb59269,ear:0xa98760},
  halljanes:{fur:0xa77f55,bib:0xf0e2cc,sock:0xd9bd94,tip:0x211c1c,inner:0xe2b79c},
  valgejanes:{fur:0x8b7a69,bib:0xe6e0d6,sock:0xcfc6b8,tip:0x211c1c,inner:0xcfae9a},
  'valgejanes:winter':{fur:0xf7f8f9,bib:0xffffff,sock:0xf1f3f5,tip:0x211c1c,inner:0xf0d9cf},
  orav:{fur:0xc4592a,shade:0xa5471f,bib:0xf7e8d0,sock:0xcf8352,tip:0x7d3718,inner:0xeab093},
  'orav:winter':{fur:0xa56a4a,shade:0x8d5a40,bib:0xf5ece0,sock:0xb98a6a,tip:0x5d3a28,inner:0xe0b49c},
  lendorav:{fur:0xa6a8a2,shade:0x8a8c87,bib:0xf4f2eb,sock:0xd4d4cc,tip:0xa6a8a2,inner:0xe2c4b6},
  hallhuljes:{back:0x686c70,side:0x84888a,flank:0xa7a8a4,belly:0xc9c7be,mark:0x3f4246,neck:0x84888a,throat:0xb7b6ae,head:0x7a7e81,cap:0x666a6e,bridge:0x666a6e,muzzle:0x8d9191,flipper:0x565a5e},
  viiger:{back:0x50555a,side:0x666b70,flank:0x9b9e9d,belly:0xc9c8bf,mark:0xced1ce,neck:0x666b70,throat:0xb4b5b0,head:0x5f6469,cap:0x50555a,bridge:0x50555a,muzzle:0x8a8e8f,flipper:0x474c51},
  lendlane:{back:0x7a5a44,belly:0xd3cabe,head:0x7a5a44,ear:0x4a392f,wing:0x574740,bone:0x3a2d27}
}
export const kinds=Object.keys(looks).filter(k=>!k.includes(':'))
const S=shapesOf('beasts.glb',{looks,parent,common,what:'The beasts'})
export const {loaded,load}=S
const file={halljanes:'hare',valgejanes:'hare'},rigs={halljanes:'leap',valgejanes:'leap',orav:'leap',lendorav:'leap',hallhuljes:'seal',viiger:'seal',lendlane:'bat'}
const shapeName=k=>file[k]||k,rigOf=k=>rigs[k]||'four'
// Bucks carry antlers from spring to autumn, a roe's are off in winter as well.
const antlered={poder:['summer','autumn'],punahirv:['spring','summer','autumn'],metskits:['spring','summer','autumn']}
export const males=Object.keys(antlered)

// ---- The four-legged ones. a: angles in radians, + swings a foot or a nose forwards and up.
const joint=(g,{x,y,z},flip,turn=0)=>{const o=new T.Group();o.position.set(flip?-x:x,y,z);o.rotation.x=turn;g.add(o);return o}
// legs: [[upper, lower], …] of the right and left fore, the right and left hind; without them it has none (it swims).
function build(g,kind,look,{legs=null,neck=0,head=0,yaw=0,tail=0,wag=0,pitch=0,lift=0,buck=false}){
  const at=S.at(kind),put=(o,piece,flip)=>S.put(o,kind,piece,flip,look)
  const body=new T.Group();body.position.y=lift;g.add(body)
  // It leans round its hips.
  const lean=new T.Group();lean.position.set(0,at.hind.y,at.hind.z);lean.rotation.x=pitch;body.add(lean);const o=new T.Group();o.position.set(0,-at.hind.y,-at.hind.z);lean.add(o)
  put(o,'body');const n=joint(o,at.neck,false,neck);put(n,'neck');const h=joint(n,at.head,false,head);h.rotation.y=yaw;put(h,'head');if(buck&&S.has(kind,'antler'))put(h,'antler')
  const t=joint(o,at.tail,false,tail);t.rotation.y=wag;put(t,'tail')
  legs?.forEach(([a,b],i)=>{const fore=i<2,flip=i%2===1,q=joint(fore?o:body,fore?at.fore:at.hind,flip,a);put(q,fore?'fore':'hind',flip);const l=joint(q,fore?at.wrist:at.hock,flip,b);put(l,fore?'foreleg':'hindleg',flip)})
  return h
}
const straight=[[0,0],[0,0],[0,0],[0,0]]
const WALK=8,RUN=6,DOWN=4
// One leg at a share of its stride: on the ground for `stance` of it, moving backwards evenly, then lifted and brought forwards.
function step(at,reach,stance,fold){
  const f=((at%1)+1)%1;if(f<stance)return [reach*(1-2*f/stance),0]
  const s=(f-stance)/(1-stance),e=s*s*(3-2*s);return [-reach+2*reach*e+fold*.25*Math.sin(Math.PI*s),-fold*Math.sin(Math.PI*Math.min(1,s*1.15))]
}
const gait={poder:.34,karu:.42,kobras:.5,mager:.5,saarmas:.5,siil:.6,nugis:.55}
const reachOf=(kind,runs)=>runs?.72:gait[kind]||.40
// Metres it goes in one round of the legs, so that no foot slides.
export function stride(kind,runs){
  if(rigOf(kind)!=='four')return kind==='orav'?.55:runs?2.4:.8
  const long=S.at(kind).fore.y;return 2*Math.sin(reachOf(kind,runs))*long/(runs?.34:.62)
}
// How far the neck goes down (radians) for the nose to touch the ground; an elk browses, a boar and a bear have hardly a neck.
const stiff={poder:.72,metssiga:.62,karu:.80,kahrik:.85,mager:.6,kobras:.6},bowed=new Map()
function bow(kind){
  if(!bowed.has(kind)){
    const at=S.at(kind),nose=(a,h)=>{const y=at.nose.y*Math.cos(h)-at.nose.z*Math.sin(h),z=at.nose.y*Math.sin(h)+at.nose.z*Math.cos(h),v=at.head.y+y,w=at.head.z+z;return at.neck.y+v*Math.cos(a)-w*Math.sin(a)}
    let a=0;while(a>-(stiff[kind]||2.1)&&nose(a,-a*.30)>.02)a-=.02
    bowed.set(kind,a)
  }
  return bowed.get(kind)
}
const four={
  stand:()=>({legs:straight}),
  look:(kind,i)=>({legs:straight,neck:.10,head:-.04,yaw:i?.65:-.65}),
  // Down in four steps; the fifth is a mouthful.
  eat:(kind,i)=>{const a=bow(kind)*(i>=DOWN?.93:(i+1)/DOWN);return {legs:straight,neck:a,head:stiff[kind]?a*.28:-a*.30,wag:i%2?.12:-.12}},
  walk:(kind,i)=>{const s=i/WALK,r=reachOf(kind);return {legs:[[.75,1],[.25,1],[.5,0],[0,0]].map(([p,f])=>step(s+p,r*(f?1:.92),.62,f?.75:.55)),neck:Math.sin(s*Math.PI*4)*.03,wag:Math.sin(s*Math.PI*2)*.10,lift:-.012*S.at(kind).fore.y*(1+Math.cos(s*Math.PI*4))}},
  run:(kind,i)=>{const s=i/RUN,r=reachOf(kind,true);return {legs:[[.55,1],[.45,1],[.08,0],[0,0]].map(([p,f])=>step(s+p,r,.34,f?1.1:.8)),neck:-.16+Math.sin(s*Math.PI*2)*.07,head:.10,tail:-.35,pitch:Math.sin(s*Math.PI*2)*.055,lift:.05*S.at(kind).fore.y*(1+Math.sin(s*Math.PI*2+1.2))}},
  // Only the back and the head over the water; the feet are under it.
  swim:kind=>{const at=S.at(kind);return {neck:.34,head:-.26,tail:kind==='kobras'?-.62:-.22,pitch:.04,lift:-at.tail.y*.94}},
  // A beaver on its haunches, a stick in its hands.
  rest:(kind,i)=>kind==='kobras'?{legs:[[-.1+i*.1,1.2],[-.1+i*.1,1.2],[.5,-.5],[.5,-.5]],pitch:.92,neck:-.55-i*.06,head:-.25,tail:-1.5,lift:-S.at(kind).hind.y*.12}:{legs:[[0,0],[0,0],[.25,-.2],[.25,-.2]],pitch:.12,neck:.30,yaw:i?.6:-.4,head:-.2,tail:.1}
}
const frames={stand:1,look:2,eat:6,walk:WALK,run:RUN,swim:1,rest:2,ball:1,cling:1,sit:2,glide:1,fly:6,hang:1}
// ---- A hare, a squirrel and a flying squirrel, of the pieces of wildlife.py.
const turnsit={hare:.5,orav:.42,lendorav:.42},paws={orav:1.02,lendorav:1.02}
function leaper(g,kind,look,name,i){
  const shape=shapeName(kind),at=S.at(shape),hare=shape==='hare',put=(o,piece,flip)=>S.put(o,shape,piece,flip,look),sits=name==='sit'||name==='look'||name==='eat'&&!hare||name==='rest'
  const o=new T.Group();g.add(o)
  if(name==='cling'){o.rotation.x=Math.PI/2;o.position.set(0,-.02,-.02)}   // head up on a trunk that is behind its belly (+z)
  const head=joint(o,sits?at.headsit:at.head);put(o,sits?'sit':'body');if(name==='eat'&&hare){head.rotation.x=-.75+(i%2)*.1;head.position.y-=.05;head.position.z-=.02}
  if(name==='look')head.rotation.y=i?.6:-.6;put(head,'head')
  for(const d of [1,-1]){const e=joint(head,at.ear,d<0,name==='run'?(hare?.95:.25):name==='walk'?(hare?.35:.1):0);e.rotation.z=-d*(hare?.2:.12);put(e,'ear',d<0)}
  const t=joint(o,sits?at.tailsit:at.tail,false,sits?turnsit[shape]:name==='run'||name==='glide'?-.55:0);put(t,'tail')
  const reach=name==='run'||name==='walk'?Math.sin(i/(name==='run'?RUN:WALK)*Math.PI*2)*(name==='run'?1.35:.8):0
  if(name==='glide'){o.rotation.x=.12;put(o,'glide');return}
  for(const d of [1,-1]){
    const f=joint(o,sits?at.foresit:at.fore,d<0,sits?(paws[shape]||0)+(name==='eat'?(i%2)*.18:0):name==='cling'?.55:reach*.5);put(f,'fore',d<0)
    if(!sits){const h=joint(o,at.hind,d<0,name==='cling'?-.4:-reach*.62);put(h,'hind',d<0)}
  }
  o.position.y+=name==='run'||name==='walk'?Math.max(0,Math.cos(i/(name==='run'?RUN:WALK)*Math.PI*2))*(hare?.13:.05)*(name==='run'?1:.6):0
}
const beat=[.85,.35,-.25,-.6,-.2,.4]
function flier(g,kind,look,name,i){
  if(name==='hang'){S.put(g,kind,'hang');return}
  S.put(g,kind,'fly');const at=S.at(kind).wing;for(const d of [1,-1]){const w=joint(g,at,d<0);w.rotation.z=d*beat[i];S.put(w,kind,'wing',d<0)}
}
// The poses some kinds have not, and what they do instead.
const instead={seal:n=>n==='rest'?'rest':n==='run'||n==='walk'||n==='stand'||n==='look'||n==='eat'?'rest':'swim',bat:n=>n==='hang'?'hang':'fly',leap:n=>n==='stand'?'stand':n,four:n=>n}
function fill(g,kind,look,name,i,buck){
  const rig=rigOf(kind)
  if(rig==='seal')S.put(g,kind,name==='rest'?'lie':'swim')
  else if(rig==='bat')flier(g,kind,look,name,i)
  else if(rig==='leap')leaper(g,kind,look,name,i)
  else if(name==='ball')S.put(g,kind,'ball')
  else build(g,kind,look,{...(four[name]||four.stand)(kind,i),buck})
}
// An animal facing -z, its feet (or the water) at y 0. season: its coat; buck: with antlers, while the kind wears them.
// userData.pose(name,i,now): 'stand', 'look' 0-1, 'eat' 0-5, 'walk' 0-7, 'run' 0-5, 'swim', 'rest' 0-1, 'ball', 'cling', 'sit', 'glide', 'fly' 0-5,
// 'hang'. One not made yet is baked, at most one in 40 ms (the last one stays meanwhile) unless now is true. Says whether it is in it.
let last=0
export function beast(parent,kind,{season='summer',buck=false}={}){
  const look=looks[kind+':'+season]?kind+':'+season:kind;buck=buck&&!!antlered[kind]?.includes(season)
  const key=(name,i)=>'beast:'+look+(buck?':b':'')+':'+name+i,geometry=(name,i)=>S.shapeOf(key(name,i),g=>fill(g,kind,look,name,i,buck)),mesh=drawn(parent,geometry(rigOf(kind)==='seal'?'swim':rigOf(kind)==='bat'?'fly':'stand',0),kind)
  mesh.userData.pose=(name,i=0,now=false)=>{
    name=instead[rigOf(kind)](name);i=((i|0)%frames[name]+frames[name])%frames[name];if(rigOf(kind)==='seal')i=0
    const k=key(name,i);if(!S.ready(k)){const t=performance.now();if(!now&&t-last<40)return false;last=t}
    const g=geometry(name,i);if(mesh.geometry!==g)mesh.geometry=g
    return true
  }
  mesh.userData.rounds={walk:WALK,run:RUN,down:DOWN}
  return mesh
}

// ---- What they live on. top: how high one lies on it over the water (or its ground); r, h: what stops a walker or a boat, h over the ground.
export const seats={lodge:{top:.34,out:1.25,r:1.5,h:1.3},stone:{top:.36,out:0,r:.8,h:.4},rock:{top:.50,out:0,r:1.5,h:.6},aspen:{top:0,out:0,r:.26,h:9},box:{top:0,out:0,r:.1,h:3}}
export const hole=3.1 // metres up the aspen's trunk; its branch: half a metre lower
export function seat(parent,kind,snow){
  const g=group(parent),white=0xf4f7fb
  if(kind==='lodge'){
    // Sticks and mud, a ledge at the water on the side the beaver sits on (-z).
    orb(g,0x5b4a3a,0,.10,.1,3.4,2.0,3.2)
    for(let i=0;i<34;i++){const a=i*2.4,r=.35+(i%5)*.30,s=cyl(g,[0x8a7358,0x6d5843,0xa38c6c,0x5f4c3b][i%4],Math.cos(a)*r,1.10-r*.52,.1+Math.sin(a)*r,.075,1.5,.075);s.rotation.set(Math.sin(a)*(1.0+(i%3)*.16),0,-Math.cos(a)*(1.0+(i%4)*.12))}
    cyl(g,0x54442f,0,.18,-1.25,1.5,.32,1.1);for(let i=0;i<4;i++){const s=cyl(g,0xe0cda6,-.5+i*.32,.37,-1.5+(i%2)*.2,.05,.5,.05);s.rotation.set(0,i*.9,Math.PI/2)} // gnawed white
    if(snow)orb(g,white,0,.86,.15,2.0,.62,1.9)
  }else if(kind==='stone'||kind==='rock'){
    const k=kind==='rock'?1:.58
    cyl(g,0x8d8a86,0,.12*k,0,2.0*k,.72*k,3.0*k);cyl(g,0x9b9893,.05*k,.40*k,0,1.5*k,.20*k,2.5*k);orb(g,0x7d7a77,-.75*k,.05,.5*k,1.5*k,.8*k,1.7*k);orb(g,0x858280,.8*k,.0,-.6*k,1.3*k,.7*k,1.5*k)
    orb(g,0x77756f,1.9*k,-.05,1.3*k,1.1*k,.6*k,.9*k);orb(g,0x8a8784,-1.8*k,-.05,-1.4*k,.9*k,.5*k,1.2*k);cyl(g,0x5f6a55,0,.02,0,2.12*k,.16,3.12*k)
    if(snow){orb(g,white,-.75*k,.34*k,.5*k,1.1*k,.28*k,1.2*k);orb(g,white,1.9*k,.18*k,1.3*k,.9*k,.2*k,.7*k)}
  }else if(kind==='aspen'){
    cyl(g,0x9aa38c,0,4.4,0,.44,9.0,.44);cyl(g,0x6f7568,0,.5,0,.54,1.1,.54);for(let i=0;i<9;i++){const a=i*2.4;box(g,0x4d5148,Math.cos(a)*.215,1.4+i*.72,Math.sin(a)*.215,.10,.05,.10).rotation.y=-a}
    // The hole, seen from all sides: one on each, as a woodpecker leaves them.
    for(let i=0;i<3;i++){const a=i*2.1;cyl(g,0x1f1a17,Math.cos(a)*.205,hole+.34+i*.55,Math.sin(a)*.205,.11,.06,.11).rotation.set(0,-a,Math.PI/2)}
    const b=cyl(g,0x8a937e,.62,hole-.55,0,.10,1.3,.10);b.rotation.z=-Math.PI/2+.10
    for(let i=0;i<11;i++){const a=i*2.4,r=.5+(i%4)*.38,y=6.3+(i%6)*.62,s=cyl(g,0x8a937e,Math.cos(a)*r*.5,y-.2,Math.sin(a)*r*.5,.07,r*1.2,.07);s.rotation.set(Math.sin(a)*1.0,0,-Math.cos(a)*1.0);orb(g,snow?0xdfe6ea:i%3?0x7fa355:0x94b566,Math.cos(a)*r*1.15,y+.25,Math.sin(a)*r*1.15,snow?.5:1.25,snow?.28:.95,snow?.5:1.25)}
    // What one finds under its tree: yellow grains.
    for(let i=0;i<16;i++){const a=i*2.4,r=.32+(i%5)*.07;orb(g,0xd6a52e,Math.cos(a)*r,.05,Math.sin(a)*r,.05,.03,.03)}
  }else{
    // An old mooring post with a box for bats.
    cyl(g,0x6d5b48,0,.6,0,.14,4.6,.14);box(g,0x8a6a48,0,2.62,0,.42,.62,.26);box(g,0x5b4634,0,2.97,0,.56,.07,.42);box(g,0x2a221c,0,2.30,0,.30,.03,.12)
    if(snow)box(g,white,0,3.02,0,.54,.05,.40)
  }
  return bake(g,'beast-seat:'+kind+(snow?':snow':''))
}
