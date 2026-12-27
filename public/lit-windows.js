// B1224: the windows of the buildings light up one by one. A wall's texture has a second picture that is
// white where the glass is; every window keeps its own number from the wall it is in and its place there.
// By day this costs one comparison per pixel. night.js sets the shares.
import {T} from './art.js'
import {roomGlsl} from './room-rules.js'
import {PANE,cityShader} from './mirror-rules.js'
import {cityMirror} from './city-mirror.js'
import {backLit} from './back-light-rules.js'
import {paper} from './paper.js' // B1982

export const windows={home:{value:0},shop:{value:0},office:{value:0}}
// B1282: the rooms behind the glass (room-rules.js), 1 on, 0 off; night.js follows the graphics setting.
export const rooms={on:{value:1}}
// B1529: doorways cut into the house walls where a room stands behind them (interiors.js, interior-rules.js cutOf).
// Up to four; with none (the usual case far from any room) the walls pay one comparison per pixel.
export const CUTS=4
export const cuts={n:{value:0},a:{value:Array.from({length:CUTS},()=>new T.Vector4())},b:{value:Array.from({length:CUTS},()=>new T.Vector4())}}
export function setCuts(list){
  const n=Math.min(CUTS,list.length);cuts.n.value=n
  for(let i=0;i<n;i++){const c=list[i];cuts.a.value[i].set(c.x,c.z,c.ax,c.az);cuts.b.value[i].set(c.half,c.bottom,c.top,c.depth)}
}
// A black picture as large as the wall texture, with a pen that follows the same strips.
export function maskFor(canvas){
  const c=paper(canvas.width,canvas.height),g=c.getContext('2d'),dark=()=>{g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)}
  dark()
  return {
    g,blank:dark,
    // The light of a room: brighter towards the lamp above, with dark glazing bars.
    pane(x,y,w,h,bars=[]){
      const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,'#fff');grad.addColorStop(1,'#a8a8a8')
      g.fillStyle=grad;g.fillRect(x,y,w,h);this.dark(...bars)
    },
    // B1229: blue is what is painted over the bare wall, glass or not (relief-rules.js); the light reads the red.
    dark(...list){g.fillStyle='#00f';for(const [x,y,w,h] of list)g.fillRect(x,y,w,h)},
    cover(x,y,w,h){g.globalCompositeOperation='lighter';g.fillStyle='#00f';g.fillRect(x,y,w,h);g.globalCompositeOperation='source-over'},
    texture(){const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.anisotropy=4;return map}
  }
}
// Walls carry a whole number above 0 in the room attribute, roofs and awnings 0.
// B1540: rows lists for each row (strip) of the texture what lights its windows (night-rules.js facadeRows):
// the weights of the home, shop and office shares and how many windows a bay holds. Each window draws its number
// from the same integer hash as night-rules.js windowSeed. Its light also shines through the fog, so a far
// tower is a pattern of lit windows and not a dark block.
// B1282: rooms, roomRows() of the same strips (room-rules.js), puts a room behind each window; without it the glass
// stays as painted.
const f=v=>(+v).toFixed(3)
// B1251: cloth, the row of the awnings' stripes: their cloth lets the sun behind it through (back-light-rules.js).
// B1245: look (room-rules.js roomGlsl): {live: the rooms' sizes as uniforms, margin}.
export function glowing(material,mask,rows,roomRows=null,cloth=-1,look={}){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey(),n=rows.length
  const room=roomRows?roomGlsl(roomRows,look):{head:'',body:'vec3 roomGlow=vec3(1.);float roomPainted=dot(diffuseColor.rgb,vec3(.3,.59,.11));'}
  // still: these are the material's own and never others, so all walls with the same text share a program (webgpu-patch.js): each new
  // house had its own put together, word for word the same as the last one's.
  const vec=list=>({value:list.map(v=>new T.Vector4(...v)),still:true}),sizes=roomRows&&look.live?{uRoomA:vec(roomRows.map(r=>r.room)),uRoomB:vec(roomRows.map(r=>r.glass))}:null
  const table=`const vec4 uWindowRows[${n}]=vec4[${n}](${rows.map(r=>`vec4(${f(r[0])},${f(r[1])},${f(r[2])},${f(r[3]??1)})`).join(',')});`
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    Object.assign(s.uniforms,cityMirror,{uPanes:{value:mask,still:true},uHome:windows.home,uShop:windows.shop,uOffice:windows.office,uCutN:cuts.n,uCutA:cuts.a,uCutB:cuts.b,uRoomsOn:rooms.on},sizes)
    s.vertexShader='attribute float room;varying float vRoom;varying vec3 vCut;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRoom=room;\n#ifdef USE_INSTANCING\nvCut=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvCut=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif')
    s.fragmentShader=cityShader+`uniform sampler2D uPanes;uniform float uHome;uniform float uShop;uniform float uOffice;varying float vRoom;
      ${table}
      float windowSeed(float col,float room){
        uint h=(uint(int(col))*0x9e3779b1u)^(uint(int(room))*0x85ebca77u);
        h^=h>>15u;h*=0x2c1b3c6du;h^=h>>12u;h*=0x297a2d39u;h^=h>>15u;
        return float(h>>8u)/16777216.;
      }
      ${room.head}
      uniform int uCutN;uniform vec4 uCutA[${CUTS}];uniform vec4 uCutB[${CUTS}];varying vec3 vCut;\n`+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      // B1229: read once, for the room, the mirror, the light and the wall's relief.
      vec4 paneAt=texture2D(uPanes,vMapUv);
      for(int i=0;i<${CUTS};i++){
        if(i>=uCutN)break;
        vec4 a=uCutA[i],b=uCutB[i];vec2 d=vCut.xz-a.xy;
        if(abs(dot(d,a.zw))<b.x&&abs(dot(d,vec2(-a.w,a.z)))<b.w&&vCut.y>b.y&&vCut.y<b.z)discard;
      }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      ${room.body}
      // B1814: the glass is smooth and mirrors the houses and the sky round it (skylight.js), each pane hung a little
      // out of true, so its picture breaks at every window.
      #ifdef USE_ENVMAP
      float mirrorPane=0.;
      if(vRoom>.5){
        mirrorPane=smoothstep(.2,.45,paneAt.r);
        if(mirrorPane>0.){
          vec4 paneKind=uWindowRows[clamp(int((1.-vMapUv.y)*${n}.),0,${n-1})];
          float paneCol=floor(vMapUv.x*4.*paneKind.w),paneRoom=floor(vRoom+.5);
          roughnessFactor=mix(roughnessFactor,${f(PANE.rough)},mirrorPane);
          vec3 hang=vec3(windowSeed(paneCol+3001.,paneRoom),windowSeed(paneCol+6007.,paneRoom),windowSeed(paneCol+8009.,paneRoom))-.5;
          normal=normalize(normal+hang*${f(PANE.tilt*2)}*mirrorPane);
          mirrorPane*=paneKind.z>paneKind.x+paneKind.y?${f(PANE.office)}:${f(PANE.home)};
        }
      }
      cityGlass=mirrorPane;
      #endif
      vec3 windowGlow=vec3(0.);
      if(uShop+uHome+uOffice>0.){
        float pane=paneAt.r,room=floor(vRoom+.5);
        vec4 kind=uWindowRows[clamp(int((1.-vMapUv.y)*${n}.),0,${n-1})];
        float col=floor(vMapUv.x*4.*kind.w),share=dot(kind.xyz,vec3(uHome,uShop,uOffice))*(.65+.7*windowSeed(-7.,room));
        float own=windowSeed(col,room),tone=windowSeed(col+7919.,room);
        // Most rooms are warm, some have a white lamp and a few only a television; offices are a warm white.
        vec3 light=kind.z>kind.x+kind.y?mix(vec3(1.,.9,.72),vec3(1.,.76,.44),tone):
          tone>.94?vec3(.3,.46,.8):tone>.8?vec3(.95,.88,.74):mix(vec3(1.,.5,.16),vec3(1.,.7,.34),tone/.8);
        // The painted reflections stay faintly visible, so a window near by is not a blank sheet. Kept below the
        // tone mapping's roll-off (light-rules.js), so the warm ones stay orange and do not bleach to white.
        // B1282: from the painted glass, before a room took its place, and in the pattern of that room's lamp.
        float shade=.34+1.5*roomPainted;
        windowGlow=light*roomGlow*(pane*min(shade,1.)*step(.5,room)*step(own,share)*(.5+.35*fract(tone*31.7)));
        totalEmissiveRadiance+=windowGlow;
      }`).replace('#include <fog_fragment>',`#include <fog_fragment>
      #ifdef USE_FOG
      gl_FragColor.rgb+=windowGlow*fogFactor*.8;
      #endif`)
    if(cloth>=0)backLit(s,{thin:`vRoom<.5&&abs((1.-vMapUv.y)*${n}.-${cloth}.5)<.5?1.:0.`})
  }
  material.customProgramCacheKey=()=>'b1814'+(cloth>=0?'b1251':'')+(roomRows?'b1282':'')+(look.live?'live':'')+table+key
  return material
}
