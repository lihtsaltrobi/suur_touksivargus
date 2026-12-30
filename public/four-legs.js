// B2103, B2104: how a four-legged animal of watch-art.js stands, walks, runs, eats, swims and lies: the wild ones (beasts-art.js) and those of
// the zoo (zoo-art.js) alike. A pose turns the pieces round their joints; whoever draws one bakes it. Angles in radians, + swings a
// foot or a nose forwards and up; the animal faces -z.
import * as T from './vendor/three.module.min.js'

export const WALK=8,RUN=6,DOWN=4 // pictures of a round of the legs; steps of the nose to the ground
export const joint=(g,{x,y,z},flip,turn=0)=>{const o=new T.Group();o.position.set(flip?-x:x,y,z);o.rotation.x=turn;g.add(o);return o}
const straight=[[0,0],[0,0],[0,0],[0,0]]
// One leg at a share of its stride: on the ground for `stance` of it, moving backwards evenly, then lifted and brought forwards.
export function step(at,reach,stance,fold){
  const f=((at%1)+1)%1;if(f<stance)return [reach*(1-2*f/stance),0]
  const s=(f-stance)/(1-stance),e=s*s*(3-2*s);return [-reach+2*reach*e+fold*.25*Math.sin(Math.PI*s),-fold*Math.sin(Math.PI*Math.min(1,s*1.15))]
}
// S: shapesOf(). gait: how far a kind's legs swing at a walk; stiff: how far down a short or stiff neck goes at most.
export function fourLegs(S,{gait={},stiff={}}={}){
  const reachOf=(kind,runs)=>runs?.72:gait[kind]||.40
  // legs: [[upper, lower], …] of the right and left fore, the right and left hind; without them it has none (it swims).
  // extra(head, put, pose): what else hangs on the head (a trunk).
  function build(g,kind,look,pose,extra){
    const {legs=null,neck=0,head=0,yaw=0,tail=0,wag=0,pitch=0,lift=0,buck=false}=pose
    const at=S.at(kind),put=(o,piece,flip)=>S.put(o,kind,piece,flip,look)
    const body=new T.Group();body.position.y=lift;g.add(body)
    // It leans round its hips.
    const lean=new T.Group();lean.position.set(0,at.hind.y,at.hind.z);lean.rotation.x=pitch;body.add(lean);const o=new T.Group();o.position.set(0,-at.hind.y,-at.hind.z);lean.add(o)
    put(o,'body');const n=joint(o,at.neck,false,neck);put(n,'neck');const h=joint(n,at.head,false,head);h.rotation.y=yaw;put(h,'head');if(buck&&S.has(kind,'antler'))put(h,'antler')
    extra?.(h,put,pose)
    const t=joint(o,at.tail,false,tail);t.rotation.y=wag;put(t,'tail')
    legs?.forEach(([a,b],i)=>{const fore=i<2,flip=i%2===1,q=joint(fore?o:body,fore?at.fore:at.hind,flip,a);put(q,fore?'fore':'hind',flip);const l=joint(q,fore?at.wrist:at.hock,flip,b);put(l,fore?'foreleg':'hindleg',flip)})
    return h
  }
  // Metres it goes in one round of the legs, so that no foot slides.
  const stride=(kind,runs)=>2*Math.sin(reachOf(kind,runs))*S.at(kind).fore.y/(runs?.34:.62)
  // How far the neck goes down (radians) for the nose to touch the ground.
  const bowed=new Map()
  function bow(kind){
    if(!bowed.has(kind)){
      const at=S.at(kind),nose=(a,h)=>{const y=at.nose.y*Math.cos(h)-at.nose.z*Math.sin(h),z=at.nose.y*Math.sin(h)+at.nose.z*Math.cos(h),v=at.head.y+y,w=at.head.z+z;return at.neck.y+v*Math.cos(a)-w*Math.sin(a)}
      let a=0;while(a>-(stiff[kind]||2.1)&&nose(a,-a*.30)>.02)a-=.02
      bowed.set(kind,a)
    }
    return bowed.get(kind)
  }
  const poses={
    stand:()=>({legs:straight}),
    look:(kind,i)=>({legs:straight,neck:.10,head:-.04,yaw:i?.65:-.65}),
    // Down in four steps; the fifth is a mouthful.
    eat:(kind,i)=>{const a=bow(kind)*(i>=DOWN?.93:(i+1)/DOWN);return {legs:straight,neck:a,head:stiff[kind]?a*.28:-a*.30,wag:i%2?.12:-.12}},
    walk:(kind,i)=>{const s=i/WALK,r=reachOf(kind);return {legs:[[.75,1],[.25,1],[.5,0],[0,0]].map(([p,f])=>step(s+p,r*(f?1:.92),.62,f?.75:.55)),neck:Math.sin(s*Math.PI*4)*.03,wag:Math.sin(s*Math.PI*2)*.10,lift:-.012*S.at(kind).fore.y*(1+Math.cos(s*Math.PI*4))}},
    run:(kind,i)=>{const s=i/RUN,r=reachOf(kind,true);return {legs:[[.55,1],[.45,1],[.08,0],[0,0]].map(([p,f])=>step(s+p,r,.34,f?1.1:.8)),neck:-.16+Math.sin(s*Math.PI*2)*.07,head:.10,tail:-.35,pitch:Math.sin(s*Math.PI*2)*.055,lift:.05*S.at(kind).fore.y*(1+Math.sin(s*Math.PI*2+1.2))}},
    swim:kind=>({neck:.34,head:-.26,tail:-.22,pitch:.04,lift:-S.at(kind).tail.y*.82})
  }
  // Down on its belly, `low` metres of it under the shoulder left. fold: 'fore' the forearms flat ahead (a cat's, a bear's) or 'under' (hoofs).
  function lie(kind,low,fold,i=0){
    const at=S.at(kind),thin=.045*at.fore.y+.015,flat=Math.PI/2
    const down=at.fore.y-low,bend=(up,room)=>Math.acos(Math.max(-1,Math.min(1,(room-thin)/up)))
    const f=bend(-at.wrist.y,low),h=bend(Math.hypot(at.hock.y,at.hock.z),at.hind.y-down)
    const fore=fold==='under'?[f,-flat-f]:[-f,flat+f],hip=Math.min(h*.92,.95),hind=[hip,flat-hip]
    return {legs:[fore,fore,hind,hind],lift:-down,neck:i?-.30:.12,head:i?.02:-.10,yaw:i?.30:0,tail:.25,wag:i?.5:.35}
  }
  return {build,poses,lie,stride,bow,straight}
}
