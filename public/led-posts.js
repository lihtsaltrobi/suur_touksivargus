// B2202: the rings of light on the five masts before Jaani kirik (led-posts-rules.js), their mirror image on the paving, and in winter
// the light chains in the bare trees by the church. All in one mesh and one draw, made once when the lamps come on; what moves is
// worked out in its shader from three uniforms, and by day it is not drawn at all. No light of the scene: the shine on the ground is painted.
import {T,litLevel} from './art.js'
import {wet} from './wet.js'
import {now} from './season.js'
import {evergreen} from './tree-rules.js'
import {treeParts} from './tree-model.js'
import {treeLook} from './repeat-rules.js'
import {terrain} from './streets.js'
import {onFrame,p,w,town,camera,net,testApi} from './game.js'
import * as L from './led-posts-rules.js'

const f=v=>v.toFixed(4),ORIGIN=[588.4,506]
const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),ledMix:{value:new T.Vector4(1,0,0,0)},ledTurn:{value:new T.Vector2()},litLevel,uWet:wet.state}
// part: what a corner belongs to (0 rings, 1 the mirror image, 2 a small lamp in a tree, 3 the glow on the ground), its post, and its place in it.
// The mirror image is a strip from the post's foot towards the camera: height h of the post is seen in the ground h·c/(h+c) of the way,
// c being the camera's height, so the colours on the ground run as those on the post.
const material=new T.ShaderMaterial({
  name:'LED-postid',uniforms,fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  // The rings cover what is behind them, the shine is added to it: one blending for both, by the alpha.
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 part;
    varying vec4 vPart;varying vec3 vAt;varying vec2 vRun;
    #include <fog_pars_vertex>
    void main(){
      vec4 at=modelMatrix*vec4(position,1.);vPart=part;vRun=vec2(0.);float up=0.;
      if(part.x>.5&&part.x<1.5){
        vec2 to=cameraPosition.xz-at.xz;float far=max(length(to),.5),c=max(cameraPosition.y-at.y,.3);vec2 d=to/far;
        float s=part.z*min(far*.97,far*${f(L.HIGH+2)}/(${f(L.HIGH+2)}+c)),half_=.12+(far-s)*mix(.004,.021,part.z);
        vRun=vec2(s*c/max(far-s,.05),s);
        at.xz+=d*s+vec2(-d.y,d.x)*part.w*half_;up=1.;
      }else if(part.x>1.5&&part.x<2.5){
        vec3 to=cameraPosition-at.xyz;float far=length(to);vec3 side=normalize(vec3(to.z,0.,-to.x)),over=normalize(cross(to,side));
        float r=max(.038,far*.0013);vRun.x=.038/r;at.xyz+=(side*part.z+over*part.w)*r;
      }else if(part.x>2.5)up=1.;
      // The square rises to the west by 1.2 cm a metre.
      if(up>0.)at.y+=.012*max(0.,588.-at.x);
      vAt=at.xyz;
      vec4 mvPosition=viewMatrix*at;gl_Position=projectionMatrix*mvPosition;
      // The ground is uneven by a hand's breadth: the depth is that of the same line of sight 22 cm higher.
      if(up>0.){float k=1.-min(.5,.22/max(cameraPosition.y-at.y,.3));vec4 over=projectionMatrix*viewMatrix*vec4(mix(cameraPosition,at.xyz,k),1.);if(over.w>.1&&gl_Position.w>.1)gl_Position.z=over.z/over.w*gl_Position.w;}
      #include <fog_vertex>
    }`,
  fragmentShader:`uniform vec4 ledMix;uniform vec2 ledTurn,uWet;uniform float litLevel;
    varying vec4 vPart;varying vec3 vAt;varying vec2 vRun;
    #include <fog_pars_fragment>
    ${L.glsl}
    void main(){
      vec3 c=vec3(0.);float a=0.,wetness=clamp(uWet.x,0.,1.);
      if(vPart.x<.5){
        // A bright line in a dimmer band; from far off, where the lines are finer than the picture, their mean.
        float q=vPart.z/${f(L.RING)},fine=fwidth(q),d=abs(fract(q)-.5),line=1.-smoothstep(.2-fine*.5,.2+fine*.5+.03,d);
        line=mix(line,.42,smoothstep(.45,1.,fine));
        vec3 own=ledColour(vPart.z,vPart.y);float most=max(own.r,max(own.g,own.b));
        c=own*.2+line*(own*.8+.22*most*most);a=.92*litLevel;
      }else if(vPart.x>1.5&&vPart.x<2.5){
        float d=length(vPart.zw);c=vec3(1.,.93,.82)*(1.-smoothstep(.35,1.,d))*min(1.,vRun.x*1.5);
      }else{
        // Only on the square's paving: not over the sunken square, its steps and what lies past them.
        float on=smoothstep(0.,1.5,max(551.2-(vAt.x-541.3)*.4186,535.)-vAt.z)*smoothstep(531.,533.,vAt.x)*smoothstep(464.,467.,vAt.z);
        if(vPart.x<1.5){
          float h=vRun.x,edge=1.-vPart.w*vPart.w;
          c=ledColour(clamp(h,${f(L.LOW)},${f(L.HIGH)}),vPart.y)*edge*edge*smoothstep(0.,1.2,h)*(1.-smoothstep(${f(L.HIGH-1)},${f(L.HIGH+2)},h))*(.16+.55*wetness)/(1.+.025*vRun.y)*smoothstep(1.,.8,vPart.z)*on;
        }else{
          float d=length(vPart.zw);c=ledColour(3.,vPart.y)*(1.-smoothstep(0.,1.,d))*(.045+.05*wetness)*on;
        }
      }
      c*=litLevel;
      #ifdef USE_FOG
      #ifdef FOG_EXP2
      float clear=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
      #else
      float clear=1.-smoothstep(fogNear,fogFar,vFogDepth);
      #endif
      c=c*clear+fogColor*a*(1.-clear);
      #endif
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`
})

const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
// The trees that wear chains: bare ones beside the church and by the wall over the sunken square, not on the way to its door.
export const MOST=14,A_TREE=220
export function chained(trunks,season=now.season){
  if(season!=='winter')return []
  return trunks.filter(([x,z,,kind])=>!evergreen(kind)&&treeParts(kind,true)?.wood&&x>587&&x<640&&(z>468&&z<503||z>534&&z<575))
    .sort((a,b)=>a[0]-b[0]).slice(0,MOST)
}
// The whole shape, a post or a tree at a time. ground(x,z): the game's height.
export function* shape(ground,trees){
  const pos=[],part=[],index=[]
  const quad=(at,ps)=>{const n=pos.length/3;for(let i=0;i<4;i++){pos.push(at[i][0]-ORIGIN[0],at[i][1],at[i][2]-ORIGIN[1]);part.push(...ps[i])}index.push(n,n+1,n+2,n,n+2,n+3)}
  for(const [i,[x,z]] of L.lit.entries()){
    const y=ground(x,z),foot=[x,y+.05,z]
    // What lies on the ground first, so that the posts are laid over it.
    quad([[-7,-7],[7,-7],[7,7],[-7,7]].map(([u,v])=>[x+u,y+.05,z+v]),[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>[3,i,...q]))
    const n=14;for(let k=0;k<n;k++){const a=(k/n)**1.3,b=((k+1)/n)**1.3;quad([foot,foot,foot,foot],[[1,i,a,-1],[1,i,a,1],[1,i,b,1],[1,i,b,-1]])}
    yield
  }
  for(const [i,[x,z]] of L.lit.entries()){
    const y=ground(x,z),r=L.HALF,c=[[-r,-r],[r,-r],[r,r],[-r,r]]
    for(let k=0;k<4;k++){const a=c[k],b=c[(k+1)%4];quad([[x+a[0],y+L.LOW,z+a[1]],[x+b[0],y+L.LOW,z+b[1]],[x+b[0],y+L.HIGH,z+b[1]],[x+a[0],y+L.HIGH,z+a[1]]],[[0,i,L.LOW,0],[0,i,L.LOW,0],[0,i,L.HIGH,0],[0,i,L.HIGH,0]])}
  }
  yield
  for(const [n,[x,z,width,kind,y,tall]] of trees.entries()){
    const {at}=treeParts(kind,true).wood,turn=treeLook(x,z,kind,0).turn,c=Math.cos(turn),s=Math.sin(turn),count=at.length/9
    for(let k=0;k<A_TREE;k++){
      let u,h,v
      if(k<24){const a=k*2.4;u=Math.cos(a)*.24;v=Math.sin(a)*.24;h=.7+k*.09} // wound round the trunk
      else{const q=Math.floor(noise(k,n)*count)*9,e=noise(k+.3,n+5),g=noise(k+.7,n+9)*(1-e);const P=j=>at[q+j]+(at[q+3+j]-at[q+j])*e+(at[q+6+j]-at[q+j])*g;u=P(0);h=P(1);v=P(2);if(h<1.6)continue}
      const o=[x+(u*c+v*s)*width,y+h*tall/6,z+(v*c-u*s)*width]
      quad([o,o,o,o],[[2,0,-1,-1],[2,0,1,-1],[2,0,1,1],[2,0,-1,1]])
    }
    yield
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('part',new T.BufferAttribute(new Float32Array(part),4));g.setIndex(index)
  return g
}

const still=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')??{matches:false},weights=[0,0,0,0],TURN=Math.PI*2
let mesh=null,tile=null,season='',job=null,flagAt=-1,flag=false,force=null,pinned=null
function drop(){if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh=null}job=null;tile=null}
const square=()=>{for(const t of town.tiles.values())if(t.x===600&&t.z===600)return t.built?t:null;return null}
onFrame(507,()=>{
  if(!camera||!town)return
  const on=litLevel.value>.01&&p.room==='city'&&!w.game&&Math.abs(camera.position.x-588)<420&&Math.abs(camera.position.z-506)<420
  if(mesh)mesh.visible=on
  if(!on)return
  const t=square()
  if(t!==tile||season!==now.season)drop()
  if(!t)return
  if(!mesh){
    if(!job){tile=t;season=now.season;job=shape((x,z)=>terrain(t,x,z),chained(t.g.userData.trunks||[]))}
    const step=job.next();if(!step.done)return // a post or a tree a frame
    job=null;mesh=new T.Mesh(step.value,material);mesh.name='LED-postid';mesh.frustumCulled=false;mesh.renderOrder=3
    mesh.position.set(ORIGIN[0],0,ORIGIN[1]);t.g.add(mesh)
  }
  const time=net.now(),s=pinned??L.roundAt(time),hold=still.matches
  if(time>flagAt||time<flagAt-60000){flagAt=time+30000;flag=L.flagDay(time)}
  L.mix(s,force?force==='estonia':flag,hold,weights)
  if(force&&force!=='estonia'){weights.fill(0);weights[force==='mixed'?1:force==='ukraine'?2:0]=1}
  uniforms.ledMix.value.fromArray(weights)
  uniforms.ledTurn.value.set(hold?0:s/L.WAVE%1*TURN,hold?0:s/L.HUES%1)
})
testApi({led:{get mesh(){return mesh},get mix(){return [...weights]},get turn(){return uniforms.ledTurn.value.toArray()},show(kind){force=kind||null},at(s){pinned=s??null}}})
