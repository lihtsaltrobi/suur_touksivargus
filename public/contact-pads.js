// B1618: the contact pads of a tile's street things (contact-pads-rules.js) as one mesh: dark, see-through, drawn
// over the road's every layer (road-layers.js decal) and following the ground and the kerb's lift under each corner.
// One draw call a tile, however many things stand on it.
// B1284, B1212: and round the street trees' trunks; how dark and how wide they show follows the light each frame
// (contact.js sets the uniforms below from contact-rules.js lightOf), with a ring of occlusion at a post's foot.
import {T} from './art.js'
import {late} from './build-steps.js'
import {hanger} from './hung.js'
import {decal} from './road-layers.js'
import {padsOf,padPoints,padFaces,padLamp} from './contact-pads-rules.js'
import {glsl,RING,FADE,MOST} from './contact-rules.js'
import {Pile} from './piles.js'
import {floats,indexed} from './pile-art.js'

// The light the contact shadows follow: strength and soft (contact-rules.js lightOf), lamp the extra under a lit lamp,
// ring the foot ring's share (0 on the low setting), on 0 to switch them all off (a page comparing with and without).
export const contactLight={uContactStrength:{value:1},uContactSoft:{value:0},uContactLamp:{value:0},uContactRing:{value:1},uContactOn:{value:1}}
const f=v=>(+v).toFixed(3)
const head=`uniform float uContactStrength;uniform float uContactSoft;uniform float uContactLamp;uniform float uContactRing;uniform float uContactOn;
${glsl}`
// A dark see-through overlay fades into the fog by its alpha, not by turning the fog's colour.
const fog=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.a *= 1.0 - fogFactor;
#endif`
// For contact.js too: the shared uniforms, the profile and the fog, round a body that sets float contactAlpha.
export function contactShader(s,body,vertexHead='',vertexBody=''){
  Object.assign(s.uniforms,contactLight)
  if(vertexHead)s.vertexShader=vertexHead+'\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+vertexBody)
  s.fragmentShader=s.fragmentShader.replace('void main() {',head+'\nvoid main() {')
    .replace('#include <color_fragment>',`#include <color_fragment>
	float contactAlpha=0.;
	{${body}}
	diffuseColor=vec4(0.,0.,0.,min(contactAlpha,${f(MOST)})*uContactOn);`)
    .replace('#include <fog_fragment>',fog)
}
const material=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
// vColor: out (0 at the foot, 1 faded out), near a lamp, dark (negative: a round pad, ringed at its foot).
material.onBeforeCompile=s=>contactShader(s,`float dark=abs(vColor.b),ringed=step(vColor.b,0.);
	contactAlpha=dark*(uContactStrength+uContactLamp*vColor.g)*contactProfile(vColor.r,uContactSoft)
	  +ringed*uContactRing*${f(RING.dark)}*(1.-smoothstep(0.,${f(RING.width/FADE)},vColor.r));`)
material.customProgramCacheKey=()=>'b1284pads'
const hang=hanger('pads',(t,geo)=>{
  const mesh=new T.Mesh(geo,material)
  mesh.name='Kontaktvarjud';mesh.renderOrder=1;mesh.userData.tileGeometry=true
  t.g.add(mesh);return mesh
})
const five=new Float64Array(256)
// trees: [[x,z,width]] the street trees' trunks (grove.js records them on t.g).
export function* contactPads(t,poles=[],trees=t.g?.userData.trunks||[]){
  const pads=padsOf(t.things||[],poles,trees,t.utilityPads||[]) // B1279: and the street's cabinets
  if(!pads.length)return
  const pos=new Pile(),col=new Pile(),index=new Pile(),lamps=t.lamps||[]
  const add=p=>{
    const n=padPoints(p,five),faces=padFaces(!!p.round),base=pos.length/3,lamp=padLamp(p,lamps),sign=p.round?-1:1
    // Over the pavement's top (.061 over the ground and the kerb's lift t.height has) and the asphalt (.074).
    for(let i=0;i<n*5;i+=5){pos.push(five[i],t.height(five[i],five[i+1])+.078,five[i+1]);col.push(five[i+3],lamp,five[i+4]*sign)} // padColour()
    for(let i=0;i<faces.length;i+=3)index.push(base+faces[i],base+faces[i+1],base+faces[i+2])
  }
  for(const p of pads){if(late())yield;add(p)}
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',floats(pos,3))
  geo.setAttribute('color',floats(col,3))
  geo.setIndex(indexed(index))
  for(const l of [pos,col,index])l.clear()
  yield* hang(t,geo)
}
