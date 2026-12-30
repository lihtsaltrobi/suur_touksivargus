// B2104: the zoo's animals drawn: the shapes of models/zoo.glb (tools/blender/zoo.py) in the colours below, one mesh an animal. They stand,
// walk and lie as the wild ones do (four-legs.js); a pose is baked the first time it is needed, one in a while (watch-art.js). The
// peacock walks free. The file is fetched when somebody comes near the zoo.
import * as T from './vendor/three.module.min.js'
import {shapesOf,drawn} from './watch-art.js'
import {fourLegs,joint,WALK,RUN,DOWN} from './four-legs.js'

const common={ink:0x1b1a22,glint:0xf4efe0,hoof:0x2b2522,inner:0xb08c78,horn:0x8a7a64}
const parent={side:'back',flank:'side',belly:'flank',rump:'side',shoulder:'side',mane:'back',spot:'back',nape:'back',neck:'side',throat:'neck',cap:'nape',cheek:'neck',mask:'cheek',chin:'throat',bridge:'cap',muzzle:'cheek',lip:'muzzle',nose:'ink',
  ear:'cap',eartip:'ear',thigh:'side',arm:'shoulder',leg:'arm',shin:'leg',sock:'shin',paw:'sock',tail:'back',tailtip:'tail',ruff:'mane',trunk:'cheek',crease:'trunk'}
export const looks={
  jaakaru:{back:0xf1ead9,side:0xf6f0e2,flank:0xebe2cc,belly:0xe0d5ba,neck:0xf3ecdc,cap:0xf5efe1,cheek:0xf1ead9,muzzle:0xe9e0cb,leg:0xeee5d1,ear:0xe6dcc5,inner:0x9a8c7c,paw:0xe8dfc9},
  tiiger:{back:0xd9731f,side:0xe58229,flank:0xeaa253,belly:0xf5ead6,neck:0xe07b25,throat:0xf5ead6,cap:0xdb7823,cheek:0xf6efe2,mask:0xe58a34,muzzle:0xf8f3ea,bridge:0xdc7f2d,chin:0xf8f3ea,leg:0xe08836,paw:0xf0dcc0,tail:0xdd7a26,tailtip:0x231b18,ear:0x2a211d,inner:0xf1e6d4,spot:0x231b18},
  lovi:{back:0xc0955a,side:0xcda468,flank:0xd5b27b,belly:0xe0c79a,mane:0x5a3a20,ruff:0x8f5d2a,neck:0x7a4d26,cap:0xc59c62,cheek:0xd9b985,muzzle:0xe8d5b1,leg:0xcba66c,tail:0xc0955a,tailtip:0x4a2f1b,ear:0xb08a55,inner:0xe4d0ac},
  lovinna:{back:0xc39a60,side:0xd0a96f,flank:0xd9b984,belly:0xe8d4ad,cap:0xc79f66,cheek:0xdcbe8c,muzzle:0xecdcbb,leg:0xcfab74,tail:0xc39a60,tailtip:0x4a2f1b,ear:0xb58f5a,inner:0xe8d6b4},
  leopard:{back:0xd6a552,side:0xdfb46a,flank:0xe6c78c,belly:0xf4ead6,cap:0xd6a758,cheek:0xeedbb5,mask:0xdcb26b,muzzle:0xf6efe0,leg:0xdfb975,paw:0xeedcb8,tail:0xd6a552,tailtip:0x2a211c,ear:0x3a2e26,inner:0xe9d6b4,spot:0x2a211c},
  irbis:{back:0xa9a69d,side:0xbab7ae,flank:0xcdcbc3,belly:0xf0eee8,cap:0xa9a69d,cheek:0xe2e0d8,mask:0xbdbab1,muzzle:0xf0eee8,leg:0xc2bfb6,paw:0xdad8d0,tail:0xadaaa1,tailtip:0x3b3a3a,ear:0x4a4846,inner:0xd6d3ca,spot:0x3b3a3a},
  manul:{back:0x948a76,side:0xa69c87,flank:0xb8ae98,belly:0xcfc6b2,cap:0x8f8571,cheek:0xc4baa5,mask:0xa39985,muzzle:0xe2dccd,leg:0x9f947e,tail:0x978d79,tailtip:0x33302c,ear:0xa89a7e,inner:0xd3c9b3},
  pesukaru:{back:0x6f6a62,side:0x868078,flank:0x98928a,belly:0xa7a198,neck:0x8f8981,cap:0x7a746c,mask:0x211d1d,cheek:0xe3ded4,muzzle:0xe9e4da,bridge:0x4b4641,leg:0x6b655e,paw:0x3a3633,tail:0x9a9288,tailtip:0x2b2828,ear:0xd8d2c7,inner:0x5a544e},
  kaamel:{back:0xa87544,side:0xb5834f,flank:0xb08049,belly:0x9c6d3d,mane:0x916237,neck:0xad7b48,throat:0x8a5a31,cap:0x9a693b,cheek:0xb98a58,muzzle:0xc79c6c,leg:0xb08150,paw:0x8d6741,tail:0x8a5a31,tailtip:0x5e3d22,ear:0x9a693b,inner:0xc9a37a},
  ninasarvik:{back:0x77726c,side:0x837e77,flank:0x7b766f,belly:0x8f8880,neck:0x7c7770,cap:0x77726c,cheek:0x88827b,muzzle:0x918b83,leg:0x736e68,sock:0x68635e,tail:0x6c6761,tailtip:0x33302d,ear:0x6c6761,inner:0xa49a90,hoof:0xb5ac9e,horn:0xa89d8a},
  elevant:{back:0x7f7a76,side:0x8b8681,flank:0x85807b,belly:0x958f88,neck:0x837e79,cap:0x8a8580,cheek:0x8f8984,chin:0x8a837d,crease:0x7c7772,leg:0x7d7873,sock:0x736e69,tail:0x77726d,tailtip:0x2f2c2a,ear:0x77726e,inner:0xa3958d,hoof:0xc9bfae},
  tur:{back:0x7d5230,side:0x8f6038,flank:0x9b6d43,belly:0xc3a47c,rump:0xcbb08b,neck:0x875a35,cap:0x7a5030,cheek:0x96683f,muzzle:0x6b4a31,leg:0x5e3f28,sock:0xd8c7a8,mane:0x4a3020,tail:0x4a3020,ear:0x7a5030,inner:0xcbb08b,horn:0x5b5148},
  paabulind:{back:0x1f6f64,breast:0x1c46b8,wing:0xb49a72,beak:0xcabb9e,thigh:0x3a4a44,leg:0x8d8172,train:0x2f7f3f,wingtip:0x4f9a3a,shaft:0x8a7f63,eyespot:0x2fb7c4,glint:0xf4efe0,ink:0x14224f}
}
export const kinds=Object.keys(looks)
const S=shapesOf('zoo.glb',{looks,parent,common,what:'The zoo animals'})
export const {loaded,load,at}=S
const legs=fourLegs(S,{gait:{jaakaru:.40,elevant:.28,ninasarvik:.34,kaamel:.38,manul:.5,pesukaru:.5,tur:.36},stiff:{jaakaru:1.0,elevant:.06,ninasarvik:.72,manul:.8,pesukaru:.95,tiiger:1.05,lovi:1.0,lovinna:1.05,leopard:1.1,irbis:1.1,kaamel:1.2}})
const {build,poses}=legs
const under=['kaamel','tur','ninasarvik']
// How far the trunk hangs forwards: [its root, its middle] for each pose; without a word it swings a little.
const trunks={stand:()=>[.06,.16],look:i=>[.30,.7+i*.3],walk:i=>[.10+.10*Math.sin(i/WALK*Math.PI*2),.20],eat:i=>i>=DOWN?[.35,-2.1-(i-DOWN)*.1]:[.42-.10*i,.30-.05*i],show:i=>[1.55+i*.15,.95],swim:()=>[1.2,.8],lie:()=>[.3,.6]}
const own={
  ...poses,
  lie:(kind,i)=>legs.lie(kind,{ninasarvik:.40,kaamel:.42}[kind]??S.at(kind).fore.y*(under.includes(kind)?.42:.40),under.includes(kind)?'under':'fore',i),
  // At its feeding: a bear stands up on its hind legs, a cat puts its forefeet up, an elephant showers; the others stretch their necks.
  show:(kind,i)=>kind==='jaakaru'?{legs:[[-.55+i*.25,.7],[-.55+i*.1,.6],[0,0],[0,0]],pitch:1.12,neck:-.62,head:-.18,yaw:i?.25:-.2,tail:0,lift:-.05}
    :['tiiger','leopard','irbis','lovinna','lovi','manul'].includes(kind)?{legs:[[.9-i*.5,.2],[.3+i*.5,.2],[.12,-.1],[.12,-.1]],pitch:.62,neck:-.25,head:-.10,tail:-.5,wag:i?.5:-.5}
    :kind==='pesukaru'?{legs:[[.4+i*.3,.6],[.4+i*.3,.6],[.1,0],[.1,0]],pitch:1.0,neck:-.6,head:-.3,tail:-.6}
    :{legs:legs.straight,neck:.22,head:i?.22:.06,yaw:i?.2:-.2,wag:i?.3:-.3}
}
const frames={stand:1,look:2,eat:6,walk:WALK,run:RUN,swim:1,lie:2,show:2}
function peacock(g,name,i){
  const at=S.at('paabulind'),put=(o,piece,flip)=>S.put(o,'paabulind',piece,flip),s=name==='walk'||name==='run'?Math.sin(i/WALK*Math.PI*2):0
  put(g,'body');const n=joint(g,at.neck,false,name==='eat'?-1.5-(i%2)*.25:-.10*Math.abs(s));put(n,'neck')
  for(const d of [1,-1])put(joint(g,at.leg,d<0,s*d*.55),'leg',d<0)
  put(joint(g,at.train,false,name==='show'?-.12:0),name==='show'?'fan':'train')
}
function fill(g,kind,name,i){
  if(kind==='paabulind')return peacock(g,name,i)
  build(g,kind,kind,own[name](kind,i),kind==='elevant'?(h,put)=>{const [a,b]=trunks[name](i),t=joint(h,S.at(kind).trunk,false,a);put(t,'trunk');put(joint(t,S.at(kind).trunk2,false,b),'trunk2')}:null)
}
// The poses some kinds have not, and what they do instead: an elephant does not lie down before people.
const instead=(kind,name)=>kind==='elevant'&&name==='lie'?'stand':kind==='paabulind'&&(name==='lie'||name==='look'||name==='swim')?'stand':name
// An animal facing -z, its feet (or the water) at y 0. userData.pose(name,i,now): 'stand', 'look' 0-1, 'eat' 0-5, 'walk' 0-7, 'run' 0-5, 'swim',
// 'lie' 0-1, 'show' 0-1. One not made yet is baked, at most one in 40 ms (the last one stays meanwhile) unless now is true.
let last=0
export function creature(parent,kind,size=1){
  const key=(name,i)=>'zoo:'+kind+':'+name+i,geometry=(name,i)=>S.shapeOf(key(name,i),g=>fill(g,kind,name,i)),mesh=drawn(parent,geometry('stand',0),kind)
  mesh.scale.setScalar(size);mesh.name='Loomaaia '+kind
  mesh.userData.pose=(name,i=0,now=false)=>{
    name=instead(kind,name);i=((i|0)%frames[name]+frames[name])%frames[name]
    const k=key(name,i);if(!S.ready(k)){const t=performance.now();if(!now&&t-last<40)return false;last=t}
    const g=geometry(name,i);if(mesh.geometry!==g)mesh.geometry=g
    return true
  }
  mesh.userData.rounds={walk:WALK,run:RUN,down:DOWN};mesh.userData.went=0
  return mesh
}
// Metres it goes in one round of its legs.
export const stride=(kind,size=1)=>size*(kind==='paabulind'?.42:legs.stride(kind))
