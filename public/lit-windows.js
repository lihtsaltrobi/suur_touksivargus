// B1224: the windows of the buildings light up one by one. A wall's texture has a second picture that is
// white where the glass is; every window keeps its own number from the wall it is in and its place there.
// By day this costs one comparison per pixel. night.js sets the shares.
import {T} from './art.js'

export const windows={home:{value:0},shop:{value:0}}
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
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height
  const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)
  return {
    g,
    // The light of a room: brighter towards the lamp above, with dark glazing bars.
    pane(x,y,w,h,bars=[]){
      const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,'#fff');grad.addColorStop(1,'#a8a8a8')
      g.fillStyle=grad;g.fillRect(x,y,w,h);this.dark(...bars)
    },
    dark(...list){g.fillStyle='#000';for(const [x,y,w,h] of list)g.fillRect(x,y,w,h)},
    texture(){const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.anisotropy=4;return map}
  }
}
// Walls carry a whole number above 0 in the room attribute, roofs and awnings 0.
export function glowing(material,mask,rows,shopRow){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    Object.assign(s.uniforms,{uPanes:{value:mask},uHome:windows.home,uShop:windows.shop,uCutN:cuts.n,uCutA:cuts.a,uCutB:cuts.b})
    s.vertexShader='attribute float room;varying float vRoom;varying vec3 vCut;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRoom=room;\n#ifdef USE_INSTANCING\nvCut=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvCut=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif')
    s.fragmentShader=`uniform sampler2D uPanes;uniform float uHome;uniform float uShop;varying float vRoom;
      uniform int uCutN;uniform vec4 uCutA[${CUTS}];uniform vec4 uCutB[${CUTS}];varying vec3 vCut;\n`+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      for(int i=0;i<${CUTS};i++){
        if(i>=uCutN)break;
        vec4 a=uCutA[i],b=uCutB[i];vec2 d=vCut.xz-a.xy;
        if(abs(dot(d,a.zw))<b.x&&abs(dot(d,vec2(-a.w,a.z)))<b.w&&vCut.y>b.y&&vCut.y<b.z)discard;
      }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(uShop+uHome>0.){
        float pane=texture2D(uPanes,vMapUv).r,room=floor(vRoom+.5);
        float own=fract(sin(dot(vec2(floor(vMapUv.x*4.),room),vec2(12.9898,78.233)))*43758.5453),tone=fract(own*57.31);
        float row=floor((1.-vMapUv.y)*${rows}.),share=row==${shopRow}.?uShop:uHome;
        // Most rooms are warm, some have a white lamp and a few only a television.
        vec3 light=tone>.93?vec3(.3,.46,.8):tone>.75?vec3(.95,.88,.74):mix(vec3(.95,.52,.2),vec3(1.,.72,.38),tone);
        // The painted reflections stay faintly visible, so a window near by is not a blank sheet.
        float shade=.34+1.5*dot(diffuseColor.rgb,vec3(.3,.59,.11));
        totalEmissiveRadiance+=light*(pane*min(shade,1.)*step(.5,room)*step(own,share)*(.6+.4*fract(tone*31.7)));
      }`)
  }
  material.customProgramCacheKey=()=>'b1224'+rows+key
  return material
}
