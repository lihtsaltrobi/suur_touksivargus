// B1204, B1205: the light of the sunlit walls on the street beside them (wall-light-rules.js has the rules). view.js
// calls wallLit() every frame. The map is made on the processor, a little a frame, and goes into every lit material but
// the walls' own: one read a pixel, no light, no pass and no draw call.
import {T} from './art.js'
import {SIZE,AGAIN,due,corner,moved,light,shifted,strength,head,patchLights} from './wall-light-rules.js'
import {G,testApi} from './game.js'

const N=SIZE*SIZE*4,shown=new Uint8Array(N),was=new Uint8Array(N),next=new Uint8Array(N),sum=new Float32Array(SIZE*SIZE*5)
const map=new T.DataTexture(shown,SIZE,SIZE,T.RGBAFormat)
Object.assign(map,{magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true})
// three.js copies a texture for each material, and a copy would keep the pixels of its day: all share this one.
map.clone=()=>map
const wallAt={value:{x:0,y:0,z:0,w:0}},wallSun={value:{r:0,g:0,b:0}},wallLight={value:map}
T.forWebGL(({ShaderChunk:C})=>{
  C.lights_pars_begin=head+C.lights_pars_begin
  C.lights_fragment_begin=patchLights(C.lights_fragment_begin)
})
T.everywhere(({ShaderLib,UniformsLib})=>{for(const q of [UniformsLib.lights,...Object.values(ShaderLib).map(s=>s.uniforms).filter(u=>u.directionalLights)])Object.assign(q,{wallLight,wallAt,wallSun})})

const at={on:true,job:null,last:null,next:null,fade:1,drawn:0,maxMs:0,ms:0,map:shown,wallAt:wallAt.value,wallSun:wallSun.value},colour=new T.Color()
// o: {way (clock.js sunWay), disc (sunDisc), sun (hex), power, game}, tier: 'ibl' or 'hemi' (skylight.js), eye: the camera's
// place. The fade is in real seconds, as skylight.js has it.
const now={x:0,z:0,way:null}
let before=0,waited=0
export function wallLit(o,tier,eye){
  const t0=performance.now(),dt=Math.min(.1,(t0-before)/1000);before=t0
  const k=at.on&&tier==='ibl'&&!o.game&&G.solids?.length?strength(o.power,o.disc.y):0
  colour.setHex(o.sun);wallSun.value.r=colour.r*k;wallSun.value.g=colour.g*k;wallSun.value.b=colour.b*k
  if(!k){at.job=at.last=null;return}
  if(at.fade<1){
    waited+=dt
    if(!due(waited,(1-at.fade)*AGAIN.fade))return
    at.fade=Math.min(1,at.fade+waited/AGAIN.fade);waited=0
    for(let i=0;i<N;i++)shown[i]=was[i]+(next[i]-was[i])*at.fade
    map.needsUpdate=true;return
  }
  if(!at.job){
    now.x=eye.x;now.z=eye.z;now.way=o.way
    if(at.last&&at.last.n===G.solids.length&&!moved(at.last,now))return
    at.next={x:eye.x,z:eye.z,way:{x:o.way.x,y:o.way.y,z:o.way.z},base:Math.round(eye.y/8)*8-16,n:G.solids.length};at.job=light(G.solids,at.next,next,sum);at.ms=0
  }
  let done=false
  while(!(done=at.job.next().done)&&performance.now()-t0<.3);
  const ms=performance.now()-t0;at.ms+=ms;at.maxMs=Math.max(at.maxMs,ms)
  if(!done)return
  const [x,z]=corner(at.next.x,at.next.z)
  if(at.last)shifted(shown,corner(at.last.x,at.last.z),[x,z],was);else was.fill(0)
  shown.set(was);map.needsUpdate=true;wallAt.value.x=x;wallAt.value.y=z;wallAt.value.z=at.next.base
  at.drawn++;at.job=null;at.last=at.next;at.fade=0;waited=0
}
testApi({wallLight:at})
