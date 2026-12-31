// B2114: the materials of a lorry's cab (cab.js): the inside in its own cheap light (the sky through the panes, the sun's patches worked
// out from where the panes are, the glow of the dials), the three panes that show a picture (the panel of the dash, the two mirrors) and
// the drops on the windscreen, which the wipers take away. No lamp, shadow or map of the city is asked.
import {T} from './art.js'
import {JOINTS,SCREEN,SIDE,WIPERS,PANEL} from './cab-art.js'

const n=v=>{const s=String(+v.toFixed(4));return /[.e]/.test(s)?s:s+'.'},vec=(...a)=>`vec${a.length}(${a.map(n).join()})`
export const shared={
  toEye:{value:new T.Matrix4()},joint:{value:JOINTS.map(()=>new T.Matrix4())},
  tint:{value:[new T.Vector3(1,1,1),new T.Vector3(1,1,1),new T.Vector3(1,1,1),new T.Vector3(1,1,1)]}, // its own, the paint, skin, sleeve
  sunWay:{value:new T.Vector3(0,1,0)},sunTone:{value:new T.Vector3()},sky:{value:new T.Vector3(1,1,1)},
  glow:{value:0}, // 0 by day, 1 in the dark: what is lit
  lamps:{value:new T.Vector4()}, // left, right, high beams, retarder
  pictures:{value:new T.Vector2()} // whether each mirror has its picture
}
const blank=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.needsUpdate=true
const {toEye,joint,tint,sunWay,sunTone,sky,glow,lamps,pictures}=shared
// Whether the sun comes to a place in the cab, through which pane it may be.
const sun=`uniform vec3 sunWay;
float pane(vec2 q,vec2 a,vec2 b){vec2 s=smoothstep(a-.012,a+.012,q)*(1.-smoothstep(b-.012,b+.012,q));return s.x*s.y;}
float sunAt(vec3 p){
  if(p.z<${n(SCREEN.z0)}||abs(p.x)>1.2)return 1.;
  float s=0.;
  if(sunWay.z<-.03){vec3 q=p+sunWay*((p.z-${n((SCREEN.z0+SCREEN.z1)/2)})/-sunWay.z);s=pane(q.xy,${vec(-SCREEN.x+.02,SCREEN.y0)},${vec(SCREEN.x-.02,SCREEN.y1-.1)});}
  if(abs(sunWay.x)>.03){vec3 q=p+sunWay*((sign(sunWay.x)*${n(SIDE.x)}-p.x)/sunWay.x);s=max(s,pane(q.zy,${vec(SIDE.z0,SIDE.y0)},${vec(SIDE.z1,SIDE.y1)}));}
  return s;
}`
const end='#include <tonemapping_fragment>\n    #include <colorspace_fragment>'
export const inside=new T.ShaderMaterial({name:'lorryCab',vertexColors:true,side:T.DoubleSide,
  vertexShader:`attribute vec4 how;uniform mat4 toEye;uniform mat4 joint[${JOINTS.length}];uniform vec3 tint[4];
  varying vec3 vAt;varying vec3 vWay;varying vec3 vTone;varying vec2 vLight;
  void main(){
    mat4 j=joint[int(how.x+.5)];vec4 at=j*vec4(position,1.);
    vAt=at.xyz;vWay=mat3(j)*normal;vTone=color*tint[int(how.w+.5)];vLight=how.yz;
    gl_Position=projectionMatrix*(toEye*at);
  }`,
  fragmentShader:`${sun}
  uniform vec3 sunTone;uniform vec3 sky;uniform float glow;
  varying vec3 vAt;varying vec3 vWay;varying vec3 vTone;varying vec2 vLight;
  void main(){
    vec3 w=normalize(vWay);if(!gl_FrontFacing)w=-w;
    float facing=max(0.,dot(w,sunWay));
    vec3 light=sky*vLight.x*(.82+.18*w.y);
    if(facing>0.)light+=sunTone*facing*sunAt(vAt);
    vec3 to=${vec(PANEL.p[0],PANEL.p[1]+.02,PANEL.p[2]+.05)}-vAt;float d=dot(to,to);
    light+=glow*vec3(.15,.25,.28)*(.3+.75*max(0.,dot(w,to)/sqrt(d+.0001)))*.09/(.05+d);
    light+=glow*(vec3(.011,.013,.017)+vec3(.16,.11,.055)*max(0.,.4+.6*w.y)*.3*smoothstep(1.1,2.2,vAt.z));
    gl_FragColor=vec4(vTone*light+vTone*vLight.y*mix(.12,1.25,glow),1.);
    ${end}
  }`})
inside.uniforms={toEye,joint,tint,sunWay,sunTone,sky,glow}
// The lamps in the panel's picture: [x, y, w, h] in its 0..1, from below left; which of shared.lamps lights it.
export const LAMPS=[[.345,.73,.07,.17],[.585,.73,.07,.17],[.428,.73,.06,.17],[.512,.73,.06,.17]]
export const panes=new T.ShaderMaterial({name:'lorryPanes',
  vertexShader:'attribute vec3 spot;uniform mat4 toEye;varying vec3 vSpot;varying vec3 vAt;void main(){vSpot=spot;vAt=position;gl_Position=projectionMatrix*(toEye*vec4(position,1.));}',
  fragmentShader:`uniform sampler2D panel;uniform sampler2D leftGlass;uniform sampler2D rightGlass;uniform vec4 lamps;uniform vec3 sky;uniform float glow;uniform vec2 pictures;
  varying vec3 vSpot;varying vec3 vAt;
  float box(vec4 r,vec2 q){vec2 s=step(r.xy,q)*step(q,r.xy+r.zw);return s.x*s.y;}
  void main(){
    vec2 q=vSpot.xy,m=1.-q; // a drawn picture has its first row above
    vec4 dash=texture2D(panel,q),a=texture2D(leftGlass,m),b=texture2D(rightGlass,m);
    float off=${LAMPS.map((r,i)=>`box(${vec(...r)},q)*(1.-lamps.${'xyzw'[i]})`).join('+')};
    vec3 seen=dash.rgb*(sky*.42+vec3(.10+.95*glow))*(1.-.93*off);
    // A mirror without a picture: the sky above, the road below.
    vec3 plain=sky*mix(vec3(.10,.105,.11),vec3(.5,.58,.68),smoothstep(.42,.56,q.y+(q.x-.5)*.06));
    gl_FragColor=vec4(vSpot.z<.5?seen:plain,1.);
    ${end}
    if(vSpot.z>1.5){if(pictures.y>.5)gl_FragColor.rgb=b.rgb;}else if(vSpot.z>.5&&pictures.x>.5)gl_FragColor.rgb=a.rgb;
  }`})
panes.uniforms={toEye,panel:{value:blank},leftGlass:{value:blank},rightGlass:{value:blank},lamps,sky,glow,pictures}
panes.toneMapped=true
// The drops: cells with one drop each, that grows with the seconds since a wiper went by. wipe: the phase (parts-rules.js), whether they
// go, seconds a round, how wet the rest is. flakes: snow.
export const wet=new T.ShaderMaterial({name:'lorryDrops',transparent:true,depthWrite:false,
  vertexShader:'uniform mat4 toEye;varying vec3 vAt;void main(){vAt=position;gl_Position=projectionMatrix*(toEye*vec4(position,1.));}',
  fragmentShader:`uniform vec4 wipe;uniform vec4 rain;uniform vec3 sky;varying vec3 vAt;
  float some(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  // Seconds since the blade was here, or -1 where it never comes.
  float since(vec2 q,vec2 pivot,float R,float from){
    vec2 d=q-pivot;float r=length(d),a=atan(d.y,d.x)-from;
    if(r<R*.4||r>R||a<0.||a>1.5)return -1.;
    float up=.62/3.14159*asin(sqrt(clamp(a/1.5,0.,1.)));
    return min(fract(wipe.x-up),fract(wipe.x-.62+up))*wipe.z;
  }
  vec2 drops(vec2 p,float full,float seed){
    p.y+=rain.y*(.2+.8*some(vec2(floor(p.x),seed)))*.35;
    vec2 c=floor(p),f=fract(p)-.5;float h=some(c+seed),g=some(c+seed+9.7);
    vec2 o=(vec2(g,fract(g*13.7))-.5)*.5;float size=(.13+.25*h*h)*smoothstep(h*.85,h*.85+.2,full);
    vec2 d=(f-o)*vec2(1.12,.92);float l=length(d);
    return size<.01?vec2(0.):vec2(smoothstep(size,size*.72,l),clamp(.5+d.y/size*.6-d.x/size*.25,0.,1.));
  }
  void main(){
    float t=-1.;${WIPERS.map(w=>`{float s=since(vAt.xy,${vec(w.x,.965)},${n(w.r)},${n(w.from)});if(s>=0.)t=t<0.?s:min(t,s);}`).join('')}
    float full=wipe.w;if(t>=0.&&wipe.y>.5)full=min(full,t*rain.x);
    vec2 a=drops(vAt.xy*34.,full,1.),b=drops(vAt.xy*71.+3.,full,5.);
    float body=max(a.x,b.x*.8);if(body<.02)discard;
    float up=a.x>b.x?a.y:b.y;
    vec3 c=mix(mix(vec3(.16,.18,.2),vec3(1.05,1.1,1.15),up*up),vec3(1.1),rain.z);
    gl_FragColor=vec4(c*sky*.8+.012,body*mix(.55,.85,rain.z));
    ${end}
  }`})
wet.uniforms={toEye,wipe:{value:new T.Vector4(0,0,1,0)},rain:{value:new T.Vector4(1,0,0,0)},sky}

// ---- The panel's picture: the dials as they are painted, and over them the small screen, which changes.
const W=768,H=256,px=x=>W/2+x/PANEL.w*W,py=y=>H/2-y/PANEL.h*H,ink='#eef3f4',amber='#ffb35c'
const font=(size,weight=700)=>`${weight} ${size}px ui-rounded, "Segoe UI", system-ui, sans-serif`
function dial(c,x,y,r,{marks,every=1,words,red=2,SPAN}){
  c.save();c.translate(x,y);c.fillStyle='#0c0e11';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.lineWidth=r*.045;c.strokeStyle='#4a535c';c.stroke()
  for(let i=0;i<=marks;i++){const a=-SPAN+2*SPAN*i/marks,s=Math.sin(a),k=-Math.cos(a),big=i%every===0;c.strokeStyle=i/marks>=red?'#ff5a4a':ink;c.lineWidth=big?r*.045:r*.022;c.beginPath();c.moveTo(s*r*.9,k*r*.9);c.lineTo(s*r*(big?.74:.82),k*r*(big?.74:.82));c.stroke()}
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';for(const [k,t,size] of words){const a=-SPAN+2*SPAN*k;c.font=font(r*size);c.fillText(t,Math.sin(a)*r*.54,-Math.cos(a)*r*.54)}
  c.restore()
}
let canvas=null,face=null,map=null,said=''
export function panel(mids,SPAN){
  if(map)return map
  face=document.createElement('canvas');face.width=W;face.height=H;let c=face.getContext('2d');c.fillStyle='#07080a';c.fillRect(0,0,W,H)
  const at=i=>[px(mids[i][0]),py(mids[i][1])]
  dial(c,...at(0),.066/PANEL.w*W,{SPAN,marks:12,every:2,words:[0,20,40,60,80,100,120].map(v=>[v/120,String(v),.21])});dial(c,...at(1),.066/PANEL.w*W,{SPAN,marks:15,every:5,red:.82,words:[[0,'0',.22],[1/3,'10',.22],[2/3,'20',.22],[1,'30',.22]]})
  dial(c,...at(2),.03/PANEL.w*W,{SPAN,marks:4,every:2,words:[[0,'0',.4],[1,'1',.4]]});dial(c,...at(3),.03/PANEL.w*W,{SPAN,marks:4,every:2,words:[[0,'0',.4],[1,'10',.4]]})
  c.fillStyle='#8c979f';c.textAlign='center';c.font=font(14,600);c.fillText('km/h',px(mids[0][0]),py(mids[0][1]-.043));c.fillText('p/min × 100',px(mids[1][0]),py(mids[1][1]-.043));c.font=font(11,600);c.fillText('kütus',px(mids[2][0]),py(mids[2][1]-.021));c.fillText('õhk',px(mids[3][0]),py(mids[3][1]-.021))
  // The lamps, all lit: the shader puts out those that are not.
  const box=i=>{const [x,y,w,h]=LAMPS[i];return [x*W,(1-y-h)*H,w*W,h*H]},arrow=(i,m)=>{const [x,y,w,h]=box(i),u=x+w/2,v=y+h/2;c.fillStyle='#4ee07c';c.beginPath();for(const [a,b] of [[-20,0],[2,-16],[2,-7],[19,-7],[19,7],[2,7],[2,16]])c.lineTo(u+m*a,v+b);c.fill()}
  arrow(0,1);arrow(1,-1)
  {const [x,y,w,h]=box(2),u=x+w/2,v=y+h/2;c.fillStyle='#5aa8ff';c.beginPath();c.arc(u+2,v,12,-1.57,1.57);c.fill();c.strokeStyle='#5aa8ff';c.lineWidth=3;for(const k of [-9,-3,3,9]){c.beginPath();c.moveTo(u-4,v+k);c.lineTo(u-18,v+k);c.stroke()}}
  {const [x,y,w,h]=box(3),u=x+w/2,v=y+h/2;c.strokeStyle=amber;c.lineWidth=3;c.beginPath();c.arc(u,v,10,0,7);c.stroke();c.beginPath();c.arc(u,v,16,2.4,3.9);c.stroke();c.beginPath();c.arc(u,v,16,-.8,.8);c.stroke();c.fillStyle=amber;c.font=font(14);c.textBaseline='middle';c.fillText('R',u,v+1)}
  canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.name='lorry panel';panes.uniforms.panel.value=map
  said='';write({gear:'N',set:'',left:'',clock:'',retard:''});return map
}
// The small screen: the gear, the clock, the speed that is held, the way to go. Drawn anew only when one of them is another.
export function write(s){
  const now=[s.gear,s.set,s.left,s.clock,s.retard].join('|');if(!canvas||now===said)return false
  said=now;const c=canvas.getContext('2d');c.drawImage(face,0,0)
  const x=px(-.096),y=py(.03),w=px(.096)-x,h=py(-.014)-y
  c.fillStyle='#0f1c22';c.fillRect(x,y,w,h);c.strokeStyle='#33464f';c.lineWidth=2;c.strokeRect(x,y,w,h);c.textBaseline='middle'
  c.textAlign='left';c.fillStyle='#ffd479';c.font=font(46,800);c.fillText(s.gear,x+12,y+h/2+2)
  c.textAlign='right';c.fillStyle='#dff6f4';c.font=font(22);c.fillText(s.clock,x+w-10,y+17);c.fillStyle='#8fe3d2';c.fillText(s.left||s.set,x+w-10,y+h-16);if(s.left&&s.set){c.fillStyle='#ffd479';c.font=font(15);c.textAlign='center';c.fillText(s.set.replace(' km/h',''),x+w*.45,y+h-15)}
  map.needsUpdate=true;return true
}
