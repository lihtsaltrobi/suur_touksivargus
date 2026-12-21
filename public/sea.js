import {T} from './art.js'
import {terrain,deck,overWater} from './streets.js'
import {crosses,cover,cuts,rise,clearance,shoulder} from './water-rules.js'
import {carrier} from './grades.js'
import {now} from './season.js'
import {onJetty} from './fish-rules.js'
import {waveMap} from './waves.js'

export function inBay(tile,x,z){
  return !!tile?.sea?.some(([a,b,c,d])=>x>=tile.x+a&&x<tile.x+b&&z>=c&&z<d)&&
    deck(tile,x,z)==null
}

// Paths and bridges over or along a pond stay walkable within their mapped width.
function onWay(tile,x,z){
  for(const {line,width} of tile.ways||[]){
    const reach=width/2+.6
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
      const f=len2<.01?0:Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/len2))
      if(Math.hypot(x-ax-dx*f,z-az-dz*f)<reach)return true
    }
  }
  return false
}
// B892: in winter Šnelli tiik is frozen. Its ice is ground to walk on, never water to swim in.
const snelli=[5,-80,310,240]
export const frozen=poly=>now.season==='winter'&&poly[0].every((v,i)=>i%2?v>snelli[1]&&v<snelli[3]:v>snelli[0]&&v<snelli[2])
const pond=(tile,x,z,ice)=>!!tile?.ponds?.some(poly=>(ice||!frozen(poly))&&poly.reduce((odd,r)=>odd!==crosses(r,x,z),false))&&!onWay(tile,x,z)&&!onJetty(x,z)
export const inPond=(tile,x,z)=>pond(tile,x,z,false)
export const inWater=(tile,x,z)=>inBay(tile,x,z)||inPond(tile,x,z)
// B1325: on the ice of a frozen pond.
export const icy=(tile,x,z)=>pond(tile,x,z,true)&&!pond(tile,x,z,false)
// Where nothing may grow or stand: water in any season, frozen or not.
export const waterbed=(tile,x,z)=>inBay(tile,x,z)||pond(tile,x,z,true)

export const tide={value:0}
// B1726: shared with ponds and the open sea off Aegna. The tier is uniform across a draw, so
// switching detail costs no shader compile. The light follows the dome and the weather in aerial.js.
const waves={value:waveMap()}
export const waterLight={value:new T.Vector4()},waterState={value:new T.Vector4()},waterLamp={value:new T.Vector4()}
const water=calm=>new T.ShaderMaterial({
  uniforms:{time:tide,waves,waterLight,waterState,waterLamp,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,
  vertexShader:`
    #include <fog_pars_vertex>
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    #include <fog_pars_fragment>
    varying vec3 world;
    uniform float time;
    uniform sampler2D waves;
    uniform vec4 waterLight,waterState,waterLamp;
    // xy: slope, z: crest height. Rotate the slopes back from the patch's wind direction.
    // Travel a whole number of repeats per tide cycle (4096 seconds), shorter waves moving slower.
    vec3 wave(vec2 p,vec2 wind,float scale,vec2 travel){
      mat2 turn=mat2(wind,vec2(-wind.y,wind.x));
      vec3 w=texture2D(waves,(p*turn)*scale-travel*(time/4096.)).xyz-vec3(128./255.);
      return vec3(turn*w.xy,w.z);
    }
    void main(){
      vec3 eye=normalize(cameraPosition-world);
      float day=waterState.x,wet=waterState.y,tier=waterState.z;
      vec2 p=world.xz;
      vec3 w=wave(p,vec2(.8,.6),1./33.,vec2(281.,21.));
      w+=wave(p,vec2(.96,-.28),1./12.7,vec2(407.,-39.))*.83;
      if(tier<2.5){
        w+=wave(p,vec2(.28,.96),1./5.1,vec2(677.,61.))*.6;
        if(tier<1.5){
          w+=wave(p,vec2(.6,-.8),1./2.17,vec2(1053.,-97.))*.43;
          w+=wave(p,vec2(1.,0.),1./.81,vec2(1781.,138.))*.29;
        }
      }
      vec2 slope=w.xy*(${calm?'.19':'.73'}+wet*.13);
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      vec3 reflected=reflect(-eye,normal);
      // Schlick for air/water. Below-horizon rays see another wave face.
      float edge=1.-clamp(dot(normal,eye),0.,1.);
      float fresnel=.021+.979*edge*edge*edge*edge*edge;
      vec3 sky=vec3(0.);
      #ifdef USE_FOG
        sky=tier<2.5?aerialSkyLinear(reflected):mix(aerialHorizon,aerialMid,clamp(reflected.y*4.,0.,1.));
      #endif
      float crest=clamp(.4+w.z,0.,1.);
      vec3 body=mix(vec3(.005,.035,.057),vec3(.015,.117,.13),crest*crest);
      body*=.025+day*(.98-.43*wet);
      vec3 color=mix(body,sky,fresnel*(.32+.52*smoothstep(-.18,.08,reflected.y)));
      // A broken path of light on facets facing the sun (moon after dusk).
      float glint=max(0.,dot(reflected,waterLight.xyz));
      vec3 light=mix(vec3(.48,.62,1.),mix(vec3(1.,.43,.16),vec3(1.,.93,.78),day*day),smoothstep(.1,.45,day));
      float shine=tier<2.5?pow(glint,740.)+.05*pow(glint,48.):pow(glint,220.);
      color+=light*waterLight.w*shine;
      if(tier<1.5){
        float cap=${calm?'0.':'smoothstep(.57,.84,w.z)*waterState.w'};
        color=mix(color,vec3(.65,.78,.79)*day,cap);
        if(waterLamp.w>0.){
          vec3 toLamp=waterLamp.xyz-world;
          float spot=max(0.,dot(reflected,normalize(toLamp)));
          color+=vec3(.36,.16,.04)*waterLamp.w*pow(spot,62.)/(1.+.008*dot(toLamp,toLamp));
        }
      }
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment> // B1303, B1304: the same curve and exposure as the shore around it
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
})
export const seaMaterial=water(false)
// B1500: the pond stays level and has only quiet ripples.
export const pondMaterial=water(true)

// B1726: the spans are often only 2 m wide and their ends do not line up. Follow the actual
// ground triangles (including their x+z diagonal) so a short edge meets a long one at the same
// height. The waves are entirely in the normals, also on the ferry's much coarser sheet.
export function bay(t){
  if(!t.sea.length)return
  const points=[],indices=[],cells=t.grades?.length?96:16,cell=300/cells
  // Interior vertices belong to up to four cells. Sample their terrain only once.
  const nodes=new Int32Array((cells+1)**2).fill(-1)
  function vertex(x,z){
    const i=(x-t.x+150)/cell,j=(z-t.z+150)/cell
    const k=Number.isInteger(i)&&Number.isInteger(j)?j*(cells+1)+i:-1
    if(k>=0){
      if(nodes[k]>=0)return nodes[k]
      nodes[k]=points.length/3
    }
    points.push(x,terrain(t,x,z)+rise,z)
    return points.length/3-1
  }
  for(const [a,b,c,d] of t.sea){
    for(let i=Math.floor((t.x+a)/cell);i*cell<t.x+b;i++)for(let j=Math.floor(c/cell);j*cell<d;j++){
      const l=Math.max(t.x+a,i*cell),r=Math.min(t.x+b,(i+1)*cell)
      const top=Math.max(c,j*cell),bottom=Math.min(d,(j+1)*cell)
      const nw=vertex(l,top),ne=vertex(r,top),sw=vertex(l,bottom),se=vertex(r,bottom)
      const diag=(i+j+1)*cell
      if(l+top>=diag||r+bottom<=diag){indices.push(nw,ne,sw,sw,ne,se);continue}
      // The diagonal cuts one edge on either side of the NW–SE line. A complete cell
      // needs just the two middle triangles. A clipped corner can leave an extra one.
      let p=ne,q=sw
      if(r+top>diag){p=vertex(diag-top,top);indices.push(p,ne,se)}
      if(r+top<diag){p=vertex(r,diag-r);indices.push(nw,ne,p)}
      if(l+bottom>diag){q=vertex(l,diag-l);indices.push(q,se,sw)}
      if(l+bottom<diag){q=vertex(diag-bottom,bottom);indices.push(nw,q,sw)}
      indices.push(nw,p,q,q,p,se)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,seaMaterial)
  mesh.name='Tallinna laht';mesh.userData.tileGeometry=true;t.g.add(mesh)
}

let ice
const iceMaterial=()=>ice||=new T.MeshStandardMaterial({color:0xd3ebf5,roughness:.28,flatShading:true,side:T.DoubleSide})
// Ponds use the bay's surface. Inland water (B860) is flat [x,z,...] rings, the outline first and any islands after
// it, even-odd over all rings (water-rules.js), so islands and clipped seams stay dry.
export function ponds(t){
  const solid=t.ponds?.filter(frozen)||[],open=t.ponds?.filter(p=>!solid.includes(p))||[]
  surface(t,open,rise,pondMaterial,'Tiigid')
  // Ice lies just over the ground that people walk on.
  if(solid.length)surface(t,solid,.07,iceMaterial(),'Jää').receiveShadow=true
}
// B1500: the water of the tile's own square, out of the roads over it, on the ground mesh's own grid (water-rules.js
// cover): the old ear-cut triangles split at their middles left cracks and slivers, and the seams overlapped.
function surface(t,polys,height,material,name){
  if(!polys.length)return
  const box=[t.x-150,t.z-150,t.x+150,t.z+150],cell=t.grades?.length?300/96:300/48
  const skip=w=>!!(t.grades?.length&&carrier(t.grades,w))
  const cut=[...cuts([...t.ways||[],...t.reach||[]],box,skip),...bridgeCuts(t)]
  const nodes=new Map(),node=(i,j)=>{const k=i*1e6+j;let h=nodes.get(k);if(h===undefined)nodes.set(k,h=terrain(t,i*cell,j*cell)+height);return h}
  const points=[]
  for(const poly of polys)for(const [a,b,c,col,row,upper] of cover(poly,box,cut,cell))for(const [x,z] of [a,b,c]){
    // Linear in the ground mesh's triangle, so pieces meet without a step and a crack between them.
    const u=x/cell-col,v=z/cell-row
    points.push(x,upper?node(col+1,row+1)*(u+v-1)+node(col+1,row)*(1-v)+node(col,row+1)*(1-u):node(col,row)*(1-u-v)+node(col+1,row)*u+node(col,row+1)*v,z)
  }
  if(!points.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.name=name;mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
}
// B1500: where an OSM bridge over water stays under clearance over it (by its ends, where the hump of overWater
// eases into the road), the water is cut under it like under a road, a metre at a time.
export function bridgeCuts(t){
  const out=[]
  for(const w of t.ways||[]){
    // B1606: a bridge on a measured deck over water (bridge-decks.json) too, by its ends where it eases into the bank.
    if(!w.bridge||!overWater(t,w).over&&!(t.grades?.length&&carrier(t.grades,w)?.water))continue
    const r=w.width/2+shoulder(w)
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l)
      if(l<.1)continue
      const ux=(bx-ax)/l,uz=(bz-az)/l
      for(let k=0;k<=n;k++){
        const s=l*k/n,x=ax+ux*s,z=az+uz*s
        if(Math.abs(x-t.x)>151+r||Math.abs(z-t.z)>151+r)continue // B1606: only what reaches the tile's own water
        if(deck(t,x,z,w)>=terrain(t,x,z)+rise+clearance-.05)continue
        const s0=Math.max(0,s-.6),s1=Math.min(l,s+.6),nx=-uz*r,nz=ux*r
        out.push([[ax+ux*s0+nx,az+uz*s0+nz],[ax+ux*s1+nx,az+uz*s1+nz],[ax+ux*s1-nx,az+uz*s1-nz],[ax+ux*s0-nx,az+uz*s0-nz]])
      }
    }
  }
  return out
}

export function swim(body,time,moving){
  body.position.y=-.95+Math.sin(time*4)*.048
  const {arms,legs,shins}=body.userData.joints
  body.rotation.x=moving?-.41:0
  for(let i=0;i<2;i++){
    const wave=time*4+i*Math.PI
    arms[i].rotation.x=moving?1.4+Math.sin(wave)*1.5:.6
    arms[i].rotation.z=(i?1:-1)*(.84+.4*Math.cos(wave))
    legs[i].rotation.x=-.44+.32*Math.sin(wave)
    shins[i].rotation.x=-.37
  }
}
