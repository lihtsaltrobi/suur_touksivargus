// B2417: what stands at the places of the tasks of Hiiumaa: the fold of Sääretirp's strays and the heaps of stones, the line and the board of Kivivise. Laid into the
// tiles in one mesh each of the shared painted material; what moves is in hiiu-throw.js, hiiu-sheep.js and hiiu-stamps.js.
import {group,sign} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {meshOf} from './vabaohu-art.js'
import {now} from './season.js'
import {slab} from './props-rules.js'
import * as F from './old-farm-kit.js'
import {owns} from './hiiu-place.js'
import {rock} from './hiiu-spit.js'
import {sheetMesh} from './vargamae-art.js'
import * as R from './hiiu-throw-rules.js'
import * as S from './hiiu-sheep-rules.js'

const WOOD=F.colours.pole,OLD=F.colours.oldLog,tile=v=>Math.round(v/300)*300
// A fence of two rails from a to b, in world metres; y: the ground.
function rails(s,[x0,z0,x1,z1],y){
  const a=y(x0,z0),b=y(x1,z1);s.frame(0,0,0,0)
  for(const h of [.42,.78,1.08])s.pole(WOOD,[x0,a+h,z0],[x1,b+h+.03,z1],.045,5,.9+.15*s.r())
  for(const [x,h,z] of [[x0,a,z0],[x1,b,z1]])s.pole(OLD,[x,h-.3,z],[x+.03,h+1.3,z],.075,6)
}
const has=(t,x,z)=>tile(x)===t.x&&tile(z)===t.z,reaches=(t,x,z,r)=>Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r
floors.push(function*(t){
  const fold=reaches(t,S.fold.x,S.fold.z,16),field=reaches(t,R.line.x,R.line.z,40);if(!fold&&!field)return
  const s=new F.Sheet(),y=(x,z)=>t.height(x,z),snow=now.season==='winter'
  if(fold){
    t.keep.push([S.fold.x,S.fold.z,S.fold.r+3]);for(const [x,z,r] of S.clear)t.keep.push([x,z,r])
    for(const q of S.panels){const x=(q[0]+q[2])/2,z=(q[1]+q[3])/2;if(!has(t,x,z))continue;rails(s,q,y);const dx=q[2]-q[0],dz=q[3]-q[1];t.solids.push(solid(x,z,.14,Math.hypot(dx,dz),y(x,z)+1.1,Math.atan2(dx,dz)))}
    if(owns(t,S.fold.x,S.fold.z)){
      s.frame(S.fold.x,y(S.fold.x,S.fold.z),S.fold.z,.4);s.lathe(F.colours.hay||F.colours.straw,0,0,[[0,1.5],[.5,1.25],[.95,.5],[1.05,.06]],9,.18);if(snow)s.lathe(F.colours.snow,0,0,[[.7,.95],[1,.5],[1.12,.05]],9,.2)
      s.frame(S.fold.x+1.9,y(S.fold.x+1.9,S.fold.z-1),S.fold.z-1,1.1);F.trough(s)
    }
    plate(t,s,S.sign,'Lambaaed','Võta eksinud lammas kaasa',y)
  }
  if(field){
    for(const [x,z,r] of R.clear)t.keep.push([x,z,r])
    for(const k of R.stones)if(has(t,k.x,k.z)){
      const big=k.id==='rahn';for(let i=0;i<(big?4:13);i++){const a=i*2.4,d=big?.55*(i>0):.12+.05*i,x=k.x+Math.cos(a)*d,z=k.z+Math.sin(a)*d;if(k.flat){s.frame(x,y(x,z),z,a);s.lathe([0x9a968e,0x7c7d80,0x8d8b86][i%3],0,0,[[.02,.15],[.07,.18],[.11,.12],[.12,.01]],7,.15)}else rock(s,x,y(x,z)+(big||i>7?0:.08),z,big?.8:.3,snow)}
    }
    // The line: planks sunk into the shingle, white on top.
    for(let u=-R.line.half;u<R.line.half;u+=1.75){const a=R.line.x+u,b=a+1.7;if(has(t,a,R.line.z)){const m=(a+b)/2,h=y(m,R.line.z);s.frame(m,h,R.line.z,0);s.box(0xf2efe6,0,.035,0,1.7,.08,.22,0,Math.atan2(y(b,R.line.z)-y(a,R.line.z),1.7))}}
    for(const e of [-1,1]){const x=R.line.x+e*(R.line.half+.2);if(has(t,x,R.line.z)){const h=y(x,R.line.z);s.frame(0,0,0,0);s.pole(0xf2efe6,[x,h-.2,R.line.z],[x,h+1.5,R.line.z],.05,6);s.pole(0xb5332b,[x,h+1.1,R.line.z],[x,h+1.5,R.line.z],.056,6)}}
    const b=R.board;if(owns(t,b.x,b.z)){const h=y(b.x,b.z);s.frame(b.x,h,b.z,b.a);for(const e of [-1,1])s.box(OLD,e*1.02,1,0,.11,2.3,.11);s.box(0x3d4a40,0,1.45,-.01,1.94,1.2,.05);s.box(OLD,0,2.1,0,2.3,.07,.34);t.props.push(slab(b.x,b.z,2.1,.2,h+2.1,b.a));t.keep.push([b.x,b.z,3])}
  }
  if(s.at.length)yield* meshOf(s,t.g,'Hiiumaa tegevused')
})
function plate(t,s,q,title,line,y){
  if(!owns(t,q.x,q.z))return
  const h=y(q.x,q.z),g=group(t.g,q.x,h,q.z,q.a);s.frame(q.x,h,q.z,q.a);for(const e of [-1,1])s.box(OLD,e*.72,.75,0,.08,1.6,.08);s.box(F.colours.board,0,1.25,0,1.6,.62,.05)
  sign(g,title,0,1.38,.03,1.3,.22,'#8f8674','#2a2a22');sign(g,line,0,1.12,.03,1.4,.12,'#8f8674','#2a2a22');t.props.push(slab(q.x,q.z,1.6,.15,h+1.6,q.a))
}
// A mesh of its own in the painted material: draw(sheet) round the origin.
export function thing(parent,draw,name=''){const s=new F.Sheet(),g=group(parent);s.frame(0,0,0,0);draw(s);sheetMesh(s,g,name);return g}
// The gate of the fold, its hinge at the origin, its length along +x.
export const gate=parent=>thing(parent,s=>{const l=S.fold.gate*2-.1;for(const h of [.3,.66,1.02])s.pole(WOOD,[0,h,0],[l,h,0],.04,5);for(const x of [.05,l-.05])s.pole(OLD,[x,.15,0],[x,1.2,0],.05,5);s.pole(WOOD,[.05,.3,0],[l,1.02,0],.035,5)},'Aiavärav')
export const stoneArt=(parent,k)=>thing(parent,s=>{if(k.flat)s.lathe(0x8d8b86,0,0,[[-.05,.1],[0,.17],[.05,.1],[.055,.01]],8);else{s.seed?.(3);rock(s,0,-k.size*.35,0,k.size*2)}},'Kivi')
// A float on the sea with a pole and a flag.
export const float=(parent,colour,flag)=>thing(parent,s=>{s.lathe(colour,0,0,[[-.25,.2],[0,.42],[.3,.34],[.5,.06]],9);s.pole(0xe8e4d8,[0,.4,0],[0,flag?2.7:1.5,0],.045,5);if(flag)for(const [a,k] of [[.05,1],[-.05,.85]])s.quad([0,1.9,a],[1.15,2.05,a],[1.15,2.55,a],[0,2.65,a],0xffca28,k)},'Poi')
export const stampBox=parent=>thing(parent,s=>{s.box(0xb5332b,0,0,0,.3,.24,.16);s.box(0x8a2620,0,.14,.01,.34,.05,.22);s.box(0xf4f1e6,0,0,.083,.2,.12,.01);s.pole(0x3d4147,[.19,.02,.05],[.19,-.2,.07],.022,6)},'Templikarp')
