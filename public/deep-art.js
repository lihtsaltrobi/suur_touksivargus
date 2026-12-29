// B2092: what one sees under the sea's surface: its light, the floor with stones and plants, fish, the surface from below, the hulls
// of ships above, and the motes that show one moves. Loaded only when somebody first goes under (deep.js). Every material is one
// small program of its own that does its own light and haze, so the city's lights, shadows and fog have no part in it.
import * as T from './vendor/three.module.min.js'
import {cell,depthAt,rocky,green,offshore,things,hash,noise} from './deep-rules.js'

export const u={dTime:{value:0},dDay:{value:1},dSea:{value:0},dSun:{value:new T.Vector3(.3,.9,.2)},
  dLampA:{value:new T.Vector4(0,0,0,0)},dLampB:{value:new T.Vector4(0,0,0,0)},dWayA:{value:new T.Vector3(0,0,-1)},dWayB:{value:new T.Vector3(0,0,-1)},dSky:{value:new T.Color(.5,.7,.8)}}
// The colour of the water in a direction, seen from a depth; how much of it lies before a thing; the light on a thing.
const common=`uniform float dTime;uniform float dDay;uniform float dSea;uniform vec3 dSun;uniform vec4 dLampA;uniform vec4 dLampB;uniform vec3 dWayA;uniform vec3 dWayB;uniform vec3 dSky;
float deepLeft(float depth){return exp(-max(depth,0.0)/20.0);}
vec3 deepTone(vec3 way,float depth){
  float up=way.y;
  vec3 c=mix(vec3(.012,.062,.070),vec3(.045,.235,.225),smoothstep(-.75,.35,up));
  c=mix(c,vec3(.17,.50,.44),smoothstep(.25,1.0,up));
  float near=max(dot(way,dSun),0.0);
  c+=vec3(.10,.16,.10)*near*near*near;
  return c*(.035+dDay)*(.16+.84*deepLeft(depth));
}
float deepHaze(float far){return 1.0-exp(-pow(far/52.0,1.4));}
float deepWeb(vec2 p){
  float t=dTime*.55;
  vec2 q=p+vec2(sin(p.y*.9+t)*.55+sin(p.y*.37-t*.7),sin(p.x*.8-t*1.1)*.6+cos(p.x*.31+t*.6));
  float a=abs(sin(q.x*.8+sin(q.y*.6+t))),b=abs(sin(q.y*.9+sin(q.x*.7-t)+q.x*.35));
  float w=1.0-min(a,b);
  return w*w*w*w;
}
float deepLamp(vec3 at,vec3 face,vec4 lamp,vec3 way){
  vec3 to=at-lamp.xyz;float far=length(to);to/=max(far,.01);
  float cone=smoothstep(.80,.97,dot(to,way));
  return lamp.w*cone*(.25+.75*max(dot(face,-to),0.0))/(1.0+far*far*.005)*exp(-far/34.0);
}
vec3 deepLit(vec3 paint,vec3 at,vec3 face,float shine){
  float depth=dSea-at.y,left=deepLeft(depth);
  float web=deepWeb(at.xz+dSun.xz*depth*.6)*exp(-max(depth,0.0)/9.0)*max(face.y,0.0);
  vec3 sky=vec3(.50,.95,.80)*(.26+.30*face.y+.44*max(dot(face,dSun),0.0)+1.5*web)*left*(.05+dDay);
  vec3 lamp=vec3(1.0,.92,.74)*(deepLamp(at,face,dLampA,dWayA)+deepLamp(at,face,dLampB,dWayB))*(1.0+shine);
  return paint*(sky*2.1+vec3(.010,.030,.034)+lamp*1.9);
}
vec3 deepThrough(vec3 c,vec3 at){
  vec3 to=at-cameraPosition;float far=length(to);
  vec3 way=to/max(far,.01);
  return mix(c*exp(-far*vec3(.022,.004,.007)),deepTone(way,dSea-cameraPosition.y),deepHaze(far));
}
float deepHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float deepNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(deepHash(i),deepHash(i+vec2(1.0,0.0)),f.x),mix(deepHash(i+vec2(0.0,1.0)),deepHash(i+vec2(1.0,1.0)),f.x),f.y);
}
`
const end=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`
const make=(vertexShader,fragmentShader,o={})=>new T.ShaderMaterial({uniforms:u,vertexShader:common+vertexShader,fragmentShader:common+fragmentShader,fog:false,...o})

// ---- The floor with what stands on it: one mesh a square, its buffers made once and filled again when it is moved.
const floorMaterial=()=>make(`attribute vec3 tone;attribute float sway;varying vec3 vAt;varying vec3 vNormalAt;varying vec3 vTone;varying float vSway;
void main(){
  vec3 at=(modelMatrix*vec4(position,1.0)).xyz;
  float bend=max(sway,0.0);
  at.x+=sin(dTime*1.1+at.x*.35+at.z*.21)*bend*.34;at.z+=cos(dTime*.83+at.z*.31)*bend*.26;
  vAt=at;vNormalAt=normal;vTone=tone;vSway=sway;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.0);
}`,`varying vec3 vAt;varying vec3 vNormalAt;varying vec3 vTone;varying float vSway;
void main(){
  vec3 n=normalize(vNormalAt),paint=vTone;
  if(vSway<-.5){
    float far=length(vAt-cameraPosition);
    float grain=deepNoise(vAt.xz*9.0)*.5+deepNoise(vAt.xz*2.3)*.5;
    float ripple=sin(vAt.x*5.2+vAt.z*2.1+deepNoise(vAt.xz*.55)*7.0);
    float near=1.0-smoothstep(12.0,45.0,far),sand=smoothstep(.10,.16,paint.r);
    paint*=.72+.56*grain;paint*=1.0+.10*ripple*near*sand;
    n=normalize(n+vec3(.16,0.0,.07)*cos(vAt.x*5.2+vAt.z*2.1+deepNoise(vAt.xz*.55)*7.0)*near*sand);
  }
  vec3 c=deepThrough(deepLit(paint,vAt,n,0.0),vAt);
  gl_FragColor=vec4(c,1.0);${end}
}`,{side:T.DoubleSide})

const steps=14,ground=(steps+1)**2
// Small shapes the floor is set with, as lists of points: {at,normal,sway,tone(shade),index}.
function shape(build){const s={p:[],n:[],w:[],q:[],i:[]};build(s);return {...s,count:s.p.length/3}}
const point=(s,x,y,z,nx,ny,nz,w,q)=>{s.p.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;s.n.push(nx/l,ny/l,nz/l);s.w.push(w);s.q.push(q);return s.p.length/3-1}
function blade(s,a,r,long,wide,lean,parts,dark,light){
  const c=Math.cos(a),n=Math.sin(a);let was=null
  for(let k=0;k<=parts;k++){
    const f=k/parts,out=r+lean*f*f,w=wide*(1-f*f*.85),y=long*f,x=c*out,z=n*out,q=dark+(light-dark)*f
    const i=point(s,x-n*w,y,z+c*w,c*.5,.8,n*.5,long*f*f,q),j=point(s,x+n*w,y,z-c*w,c*.5,.8,n*.5,long*f*f,q)
    if(was!=null)s.i.push(was,was+1,i,was+1,j,i)
    was=i
  }
}
function lump(s,x,y,z,r,flat,seed,detail=1,q=1,sway=0){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,known=new Map(),ids=[]
  for(let k=0;k<p.count;k++){
    const key=p.getX(k).toFixed(3)+','+p.getY(k).toFixed(3)+','+p.getZ(k).toFixed(3)
    let i=known.get(key)
    if(i==null){
      const h=1+(hash(Math.round(p.getX(k)*50),Math.round(p.getZ(k)*50),seed+Math.round(p.getY(k)*50))-.5)*.3,a=p.getX(k)*h,b=p.getY(k)*h*flat,c=p.getZ(k)*h
      i=point(s,x+a*r,y+b*r,z+c*r,p.getX(k),p.getY(k)/flat,p.getZ(k),sway,q*(.75+.35*p.getY(k)));known.set(key,i)
    }
    ids.push(i)
  }
  s.i.push(...ids);g.dispose()
}
const shapes={
  weed:[0,1].map(v=>shape(s=>{for(let k=0;k<7;k++)blade(s,k*2.4+v,.05+.07*k*.5,.8+hash(k,v,1)*.7,.026,.12+hash(k,v,2)*.35,4,.45,1.25)})),
  tuft:[0,1].map(v=>shape(s=>{for(let k=0;k<11;k++){const a=k*2.4+v,h=.28+hash(k,v,3)*.34;blade(s,a,.03,h,.055,.16+hash(k,v,4)*.3,2,.4,1.2);blade(s,a+.35,.12,h*.8,.04,.24,2,.5,1.4)}})),
  stone:[0,1,2].map(v=>shape(s=>lump(s,0,.18,0,.8,.62,v*7+3,2))),
  shells:[0,1].map(v=>shape(s=>{for(let k=0;k<13;k++){const a=k*2.4,r=.09*Math.sqrt(k)*1.5;lump(s,Math.cos(a)*r,.05+.09*hash(k,v,6),Math.sin(a)*r,.085+.05*hash(k,v,5),.55,k,0,.8+.6*hash(k,v,7))}})),
  sponge:[0].map(()=>shape(s=>{for(let k=0;k<7;k++){const a=k*2.4;blade(s,a,.05,.25+.2*hash(k,8),.05,.2,3,.8,1.3);lump(s,Math.cos(a)*.25,.3+.18*hash(k,8),Math.sin(a)*.25,.07,1,k,0,1.3)}}))
}
const paints={weed:[[.05,.17,.045],[.12,.24,.05]],tuft:[[.11,.085,.02],[.19,.15,.035]],stone:[[.13,.135,.13],[.24,.19,.165]],shells:[[.022,.025,.05],[.07,.055,.06]],sponge:[[.22,.26,.07],[.34,.27,.08]]}
const mostPoints=ground+10000,mostIndex=steps*steps*6+36000
const sand=[.235,.205,.145],mud=[.085,.10,.082],rock=[.115,.115,.105]
export class Square{
  constructor(material){
    const g=this.g=new T.BufferGeometry(),a=(n,k)=>new T.BufferAttribute(new Float32Array(mostPoints*k),k)
    g.setAttribute('position',a('position',3));g.setAttribute('normal',a('normal',3));g.setAttribute('tone',a('tone',3));g.setAttribute('sway',a('sway',1))
    g.setIndex(new T.BufferAttribute(new Uint16Array(mostIndex),1))
    const ix=g.index.array;let k=0
    for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const n=j*(steps+1)+i;ix[k++]=n;ix[k++]=n+steps+1;ix[k++]=n+1;ix[k++]=n+1;ix[k++]=n+steps+1;ix[k++]=n+steps+2}
    g.boundingSphere=new T.Sphere(new T.Vector3(cell/2,-20,cell/2),60)
    this.o=new T.Mesh(g,material);this.o.name='Merepõhi';this.o.matrixAutoUpdate=false;this.o.visible=false;this.i=this.j=null
    this.high=new Float32Array((steps+3)**2)
  }
  // most: the share of the plants and stones a weaker computer draws.
  fill(i,j,sea,most){
    const {g,o,high}=this,P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.tone.array,W=g.attributes.sway.array,X=g.index.array,s=cell/steps,row=steps+3
    this.i=i;this.j=j
    for(let b=0;b<row;b++)for(let a=0;a<row;a++)high[b*row+a]=-depthAt(i*cell+(a-1)*s,j*cell+(b-1)*s)
    let least=0,top=-99
    for(let b=0;b<=steps;b++)for(let a=0;a<=steps;a++){
      const n=b*(steps+1)+a,h=(b+1)*row+a+1,y=high[h],x=i*cell+a*s,z=j*cell+b*s,nx=(high[h-1]-high[h+1])/(2*s),nz=(high[h-row]-high[h+row])/(2*s),l=Math.hypot(nx,1,nz),r=rocky(x,z),d=-y
      P[n*3]=a*s;P[n*3+1]=y;P[n*3+2]=b*s;N[n*3]=nx/l;N[n*3+1]=1/l;N[n*3+2]=nz/l;W[n]=-1;least=Math.min(least,y);top=Math.max(top,y)
      const m=Math.min(1,Math.max(0,(d-14)/22)),grown=r*green(d)*(.4+.6*noise(x/7,z/7,8))
      for(let c=0;c<3;c++){let v=sand[c]+(mud[c]-sand[c])*m;v+=(rock[c]-v)*r;v+=([.075,.085,.025][c]-v)*grown;C[n*3+c]=v}
    }
    let n=ground,k=steps*steps*6
    for(const t of things(i,j,most)){
      const list=shapes[t.kind],S=list[Math.floor(t.a*50)%list.length];if(n+S.count>mostPoints||k+S.i.length>mostIndex)break
      const y=-depthAt(t.x,t.z)-(t.kind==='stone'?.1*t.s:.02),c=Math.cos(t.a)*t.s,e=Math.sin(t.a)*t.s,[p,q]=paints[t.kind],x=t.x-i*cell,z=t.z-j*cell,cu=c/t.s,eu=e/t.s,weedy=t.kind==='stone'?green(-y)*.55:0
      for(let v=0;v<S.count;v++){
        const m=n+v,a=S.p[v*3],h=S.p[v*3+1],b=S.p[v*3+2],na=S.n[v*3],nb=S.n[v*3+2],f=S.q[v],w=weedy*Math.max(0,S.n[v*3+1])
        P[m*3]=x+a*c+b*e;P[m*3+1]=y+h*t.s;P[m*3+2]=z-a*e+b*c;N[m*3]=na*cu+nb*eu;N[m*3+1]=S.n[v*3+1];N[m*3+2]=-na*eu+nb*cu;W[m]=S.w[v]*t.s
        for(let l=0;l<3;l++){const v0=(p[l]+(q[l]-p[l])*t.t)*f;C[m*3+l]=v0+([.07,.09,.025][l]-v0)*w}
      }
      for(let v=0;v<S.i.length;v++)X[k+v]=S.i[v]+n
      n+=S.count;k+=S.i.length
    }
    for(const name of ['position','normal','tone','sway']){const a=g.attributes[name];a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
    g.index.clearUpdateRanges();g.index.addUpdateRange(0,k);g.index.needsUpdate=true;g.setDrawRange(0,k)
    g.boundingSphere.center.y=(least+top)/2;g.boundingSphere.radius=cell*.72+(top-least)/2+4
    o.position.set(i*cell,sea,j*cell);o.updateMatrix();o.updateMatrixWorld(true);o.visible=true
  }
}
export {floorMaterial}

// ---- The water all round, drawn behind everything; shafts of light when one looks up.
export function dome(){
  const o=new T.Mesh(new T.SphereGeometry(300,24,20),make(`varying vec3 vWay;
void main(){vec4 at=modelMatrix*vec4(position,1.0);vWay=at.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*at;gl_Position.z=gl_Position.w;}`,`varying vec3 vWay;
void main(){
  vec3 way=normalize(vWay);float depth=dSea-cameraPosition.y;vec3 c=deepTone(way,depth);
  vec2 lie=way.xz/(abs(way.y)+.45)-dSun.xz*.8;float turn=atan(lie.y,lie.x);
  float shaft=sin(turn*9.0+dTime*.13)*sin(turn*17.0-dTime*.19)*sin(turn*5.0+dTime*.07);
  c+=vec3(.05,.12,.10)*max(shaft,0.0)*smoothstep(.05,.8,way.y)*dDay*exp(-max(depth,0.0)/12.0);
  c+=(deepHash(gl_FragCoord.xy*.013)-.5)/300.0;
  gl_FragColor=vec4(c,1.0);${end}
}`,{side:T.BackSide,depthWrite:false}))
  o.renderOrder=2;o.frustumCulled=false;o.name='Vesi ümberringi';return o
}
// ---- The surface from below: a round window to the sky, and round it a mirror of the water.
export function ceiling(){
  const g=new T.CircleGeometry(230,48);g.rotateX(Math.PI/2)
  const o=new T.Mesh(g,make(`varying vec3 vAt;void main(){vec4 at=modelMatrix*vec4(position,1.0);vAt=at.xyz;gl_Position=projectionMatrix*viewMatrix*at;}`,`varying vec3 vAt;
void main(){
  vec3 to=vAt-cameraPosition;float far=length(to);vec3 way=to/max(far,.01);
  vec2 p=vAt.xz;float t=dTime,calm=1.0/(1.0+far*.035);
  vec2 slope=vec2(cos(p.x*.42+p.y*.23+t*1.1)*.10+cos(p.x*1.7-p.y*.9+t*2.0)*.07+cos(p.y*3.1+p.x*2.2-t*2.7)*.045,cos(p.y*.37-p.x*.19+t*.9)*.10+cos(p.y*1.5+p.x*1.1-t*1.8)*.07+cos(p.x*2.9-p.y*2.6+t*3.1)*.045)*calm;
  float up=clamp(way.y+dot(way.xz,slope)*1.3,0.0,1.0);
  float open=smoothstep(.60,.74,up);
  vec3 sky=dSky*(.75+.5*up);
  float sun=max(dot(normalize(way+vec3(slope.x,0.0,slope.y)*.8),dSun),0.0);
  sky+=vec3(1.0,.92,.72)*(pow(sun,60.0)*4.0+pow(sun,9.0)*.5)*dDay;
  vec3 mirror=deepTone(vec3(way.x,-way.y*.35,way.z),dSea-cameraPosition.y+3.0)*(1.0+2.6*deepWeb(p*.55)*calm)+vec3(.01,.03,.03)*dDay;
  vec3 c=mix(mirror,sky*vec3(.62,.95,.86),open);
  gl_FragColor=vec4(mix(c,deepTone(way,dSea-cameraPosition.y),deepHaze(far*.8)),1.0);${end}
}`,{side:T.DoubleSide}))
  o.frustumCulled=false;o.name='Merepind alt';return o
}
// ---- Motes: a box of them that goes with the eye; each stays where it is in the water.
export function motes(count=700){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1),seed=new Float32Array(count*4)
  g.index=q.index;g.setAttribute('position',q.attributes.position)
  for(let i=0;i<count*4;i++)seed[i]=hash(i,5,9)
  g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));g.instanceCount=count
  const o=new T.Mesh(g,make(`attribute vec4 seed;varying vec2 vAcross;varying float vLight;varying float vFar;
void main(){
  vec3 box=vec3(26.0,16.0,26.0),drift=vec3(sin(dTime*.21+seed.w*6.0)*.6,-dTime*.05,cos(dTime*.17+seed.w*9.0)*.6);
  vec3 at=cameraPosition+(fract(seed.xyz+(drift-cameraPosition)/box)-.5)*box;
  vec4 eye=viewMatrix*vec4(at,1.0);float far=length(eye.xyz),big=(.006+.016*seed.w*seed.w)*(at.y<dSea-.05?1.0:0.0);
  eye.xy+=position.xy*big*(1.0+far*.12);
  vAcross=position.xy*2.0;vFar=far;
  vLight=.18*deepLeft(dSea-at.y)*(.06+dDay)+deepLamp(at,normalize(cameraPosition-at),dLampA,dWayA)*1.3+deepLamp(at,normalize(cameraPosition-at),dLampB,dWayB)*1.3;
  gl_Position=projectionMatrix*eye;
}`,`varying vec2 vAcross;varying float vLight;varying float vFar;
void main(){
  float round=1.0-smoothstep(.2,1.0,length(vAcross));
  gl_FragColor=vec4(vec3(.75,1.0,.88)*vLight*round*smoothstep(.4,1.6,vFar)*(1.0-smoothstep(8.0,13.0,vFar)),1.0);${end}
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  o.frustumCulled=false;o.renderOrder=6;o.name='Hõljum';return o
}

// ---- Things in one paint a corner: ships, wrecks, fish, hulls. wag: how a fish swims; pane: glass that shines from within.
export const body=({wag=false,pane=false,shine=0,both=false}={})=>make(`${wag?'':''}attribute vec3 color;varying vec3 vAt;varying vec3 vN;varying vec3 vTone;
void main(){
  vec4 local=vec4(position,1.0);vec3 n=normal;
  #ifdef USE_INSTANCING
    ${wag?`float beat=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3+dTime*${(+wag).toFixed(1)};float tail=smoothstep(-.15,.55,position.z);local.x+=sin(beat-position.z*4.0)*.16*tail*tail;`:''}
    local=instanceMatrix*local;n=mat3(instanceMatrix[0].xyz,instanceMatrix[1].xyz,instanceMatrix[2].xyz)*n;
  #endif
  vec4 at=modelMatrix*local;vAt=at.xyz;vN=mat3(modelMatrix[0].xyz,modelMatrix[1].xyz,modelMatrix[2].xyz)*n;vTone=color;
  gl_Position=projectionMatrix*viewMatrix*at;
}`,`varying vec3 vAt;varying vec3 vN;varying vec3 vTone;
void main(){
  vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
  vec3 eye=normalize(cameraPosition-vAt);float glint=pow(max(dot(n,normalize(eye+dSun)),0.0),24.0)*${(+shine).toFixed(2)}*deepLeft(dSea-vAt.y)*dDay;
  vec3 c=${pane?'vec3(1.0,.70,.34)*(.30+.55*pow(1.0-max(dot(n,eye),0.0),1.5))+vec3(.02,.05,.05)':`deepLit(vTone,vAt,n,${(+shine).toFixed(2)})+vec3(.6,.9,.8)*glint`};
  c=deepThrough(c,vAt);
  gl_FragColor=vec4(c,${pane?'.62':'1.0'});${end}
}`,{side:both?T.DoubleSide:T.FrontSide,transparent:pane,depthWrite:!pane})
export const bubble=()=>make(`varying vec3 vAt;varying vec3 vN;
void main(){vec4 at=modelMatrix*instanceMatrix*vec4(position,1.0);vAt=at.xyz;vN=position;gl_Position=projectionMatrix*viewMatrix*at;}`,`varying vec3 vAt;varying vec3 vN;
void main(){
  vec3 eye=normalize(cameraPosition-vAt),n=normalize(vN);float rim=pow(1.0-max(dot(n,eye),0.0),2.0),far=length(vAt-cameraPosition);
  float light=(.12+dDay)*deepLeft(dSea-vAt.y)+deepLamp(vAt,n,dLampA,dWayA);
  gl_FragColor=vec4(vec3(.7,1.0,.92)*light*(rim*.8+.08+.5*smoothstep(.75,1.0,dot(n,dSun)))*(1.0-deepHaze(far)),1.0);${end}
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
// The beam of a lamp in the water: a cone that is brighter near the glass; +z of the thing is its way.
export function beam(){
  const g=new T.CylinderGeometry(4.6,.22,17,20,6,true);g.translate(0,8.5,0);g.rotateX(Math.PI/2)
  const o=new T.Mesh(g,make(`varying vec3 vN;varying vec3 vAt;varying float vOut;
void main(){vec4 at=modelMatrix*vec4(position,1.0);vAt=at.xyz;vN=mat3(modelMatrix[0].xyz,modelMatrix[1].xyz,modelMatrix[2].xyz)*normal;vOut=position.z/17.0;gl_Position=projectionMatrix*viewMatrix*at;}`,`varying vec3 vN;varying vec3 vAt;varying float vOut;
void main(){
  float side=abs(dot(normalize(vN),normalize(cameraPosition-vAt)));
  float a=smoothstep(0.0,.8,side)*(1.0-vOut)*(1.0-vOut)*.16*exp(-length(vAt-cameraPosition)/45.0);
  gl_FragColor=vec4(vec3(1.0,.93,.74)*a,1.0);${end}
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
  o.renderOrder=5;o.name='Valgusvihk';return o
}

// ---- The animals. Each looks along −z like everything in the game and is one metre long; colours are a corner's.
function painted(parts){
  const p=[],n=[],c=[],ix=[]
  for(const [g,tone] of parts){
    const from=p.length/3,P=g.attributes.position,N=g.attributes.normal
    for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));c.push(...tone(P.getX(i),P.getY(i),P.getZ(i),N.getY(i)))}
    if(g.index)for(const i of g.index.array)ix.push(from+i);else for(let i=0;i<P.count;i++)ix.push(from+i)
    g.dispose()
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g
}
// A body of rings along z: [z, half width, half height, middle's height].
function loft(rings,sides=8){
  const p=[],ix=[],[a,b]=[rings[0],rings.at(-1)];rings=[[a[0]-.001,.0005,.0005,a[3]],...rings,[b[0]+.001,.0005,.0005,b[3]]] // shut at both ends
  for(const [z,w,h,y=0] of rings)for(let k=0;k<sides;k++){const a=k/sides*2*Math.PI;p.push(Math.cos(a)*w,y+Math.sin(a)*h,z)}
  for(let r=1;r<rings.length;r++)for(let k=0;k<sides;k++){const a=(r-1)*sides+k,b=(r-1)*sides+(k+1)%sides;ix.push(a,b,a+sides,b,b+sides,a+sides)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g
}
// A thin fin: a triangle list in the plane x=0 (or lying, flat), both ways round.
function fin(points,flat=false){
  const p=[],put=l=>{for(const [z,y] of l)p.push(flat?y:0,flat?0:y,z)}
  for(let i=1;i<points.length-1;i++){put([points[0],points[i],points[i+1]]);put([points[0],points[i+1],points[i]])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,f)))
const fish=({deep=.13,wide=.06,back,side,belly,fins,mark,long=1})=>{
  const tone=(x,y,z)=>{let c=y>0?mix(side,back,y/deep*1.6):mix(side,belly,-y/deep*1.8);if(mark)c=mark(c,x,y,z);if(z<-.36&&z>-.42&&Math.abs(y-.015)<.05&&Math.abs(x)>wide*.35)c=[.01,.01,.01];return c},f=()=>fins
  return painted([[loft([[-.5,.004,.008],[-.44,wide*.5,deep*.42],[-.38,wide*.72,deep*.64],[-.25,wide,deep*.93],[-.05,wide,deep],[.15,wide*.72,deep*.74],[.32,wide*.3,deep*.32],[.38,wide*.12,deep*.2]].map(r=>[r[0]*long,...r.slice(1)])),tone],
    [fin([[.35,0],[.52,.15],[.46,.0],[.52,-.15]]),f],[fin([[-.12,deep*.9],[.02,deep*1.55],[.12,deep*.7]]),f],[fin([[.06,-deep*.8],[.16,-deep*1.35],[.2,-deep*.55]]),f],
    [fin([[-.22,wide*.8],[-.08,wide*2.1],[-.1,wide*.8]],true),f],[fin([[-.22,-wide*.8],[-.08,-wide*2.1],[-.1,-wide*.8]],true),f]])
}
export const animals={
  raim:()=>fish({deep:.105,wide:.045,back:[.03,.09,.13],side:[.45,.52,.55],belly:[.75,.78,.78],fins:[.18,.22,.24]}),
  kilu:()=>fish({deep:.10,wide:.04,back:[.05,.12,.12],side:[.55,.6,.6],belly:[.8,.82,.8],fins:[.25,.28,.28]}),
  ahven:()=>fish({deep:.165,wide:.07,back:[.05,.10,.03],side:[.28,.30,.08],belly:[.6,.55,.35],fins:[.62,.13,.03],mark:(c,x,y,z)=>Math.sin(z*27)>.45&&y>-.07?mix(c,[.03,.045,.02],.75):c}),
  tursk:()=>fish({deep:.135,wide:.09,back:[.12,.10,.05],side:[.24,.20,.11],belly:[.6,.56,.46],fins:[.16,.13,.07],mark:(c,x,y,z)=>hash(Math.round(z*17),Math.round(y*25),2)>.6?mix(c,[.09,.07,.03],.6):c}),
  lohe:()=>fish({deep:.115,wide:.06,back:[.05,.08,.10],side:[.42,.46,.48],belly:[.75,.76,.74],fins:[.12,.14,.15],mark:(c,x,y,z)=>y>.02&&hash(Math.round(z*24),Math.round(y*40),3)>.72?mix(c,[.03,.03,.04],.7):c}),
  lest:()=>painted([[loft([[-.5,.01,.01],[-.42,.12,.025],[-.25,.23,.04],[0,.28,.045],[.2,.17,.035],[.34,.05,.02],[.4,.035,.012]],10),(x,y,z)=>y>-.01?mix([.13,.10,.055],[.24,.19,.10],hash(Math.round(x*16),Math.round(z*16),4)):[.6,.57,.5]],
    [fin([[.36,0],[.54,.11],[.54,-.11]],true),()=>[.14,.11,.06]],[fin([[-.3,.18],[0,.36],[.25,.12]],true),()=>[.15,.12,.07]],[fin([[-.3,-.18],[0,-.36],[.25,-.12]],true),()=>[.15,.12,.07]]]),
  meduus:()=>{
    const parts=[[new T.SphereGeometry(.5,14,7,0,Math.PI*2,0,Math.PI*.55).scale(1,.62,1),(x,y,z,n)=>{const r=Math.hypot(x,z),ring=Math.abs(Math.hypot(Math.abs(x)-.13,Math.abs(z)-.13)-.075)<.045&&r<.36;return ring?[.62,.40,.62]:mix([.30,.42,.46],[.62,.72,.74],r*1.7)}]]
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,g=fin([[-.05,.12],[.05,.12],[.03,-.35],[-.02,-.42]]);g.rotateY(a);g.translate(Math.sin(a)*.1,0,Math.cos(a)*.1);parts.push([g,()=>[.55,.60,.62]])}
    return painted(parts)
  },
  hyljes:()=>painted([[loft([[-.5,.02,.02,.01],[-.46,.05,.05,.01],[-.38,.075,.075,.015],[-.3,.075,.08,0],[-.12,.125,.13],[.1,.12,.12],[.3,.06,.06],[.4,.03,.03]],10),(x,y,z)=>z<-.42&&Math.abs(y-.03)<.03&&Math.abs(x)>.025?[.01,.01,.01]:mix(y>0?[.13,.14,.14]:[.32,.32,.30],[.06,.065,.07],hash(Math.round(z*19),Math.round((x+y)*19),6)>.66?.7:0)],
    [fin([[.36,.02],[.53,.11],[.5,.02]],true),()=>[.1,.1,.1]],[fin([[.36,-.02],[.53,-.11],[.5,-.02]],true),()=>[.1,.1,.1]],[fin([[-.2,.09],[-.02,.23],[-.08,.09]],true),()=>[.11,.11,.11]],[fin([[-.2,-.09],[-.02,-.23],[-.08,-.09]],true),()=>[.11,.11,.11]]])
}
// The part of a ship that is under water, one metre long, wide and deep, bow −z.
export const hull=()=>painted([[loft([[-.5,.01,.35,-.35],[-.42,.2,.5,-.5],[-.25,.42,.72,-.45],[0,.5,.8,-.4],[.3,.48,.78,-.4],[.47,.4,.6,-.35],[.5,.3,.45,-.3]],12),(x,y)=>y<-.12?[.16,.045,.035]:[.05,.055,.06]]])
export {painted,loft,fin}
