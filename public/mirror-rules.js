// B1814: the houses in the glass. The reflections (skylight.js) mirrored a sky over an empty horizon. Now the houses
// round the eye are drawn into one small panorama, WIDE columns round the compass and HIGH rows from the horizon up to
// TOP, on the processor and without a draw call: the walls in their own colours, lit from the sun's side, with their
// windows. The glass of the houses and the cars mirrors it in front of the sky of the environment map. Pure: skylight.js
// keeps the textures.
export const WIDE=256,HIGH=64,TOP=1.25,REACH=190
// A new panorama after the eye moved this far (metres) or the sun turned by this many degrees; it fades in over FADE seconds.
export const AGAIN={far:9,rise:4,sun:12},FADE=.6
// A wall's own colour as the atlas of facades.js draws it, by its strip.
const WALLS=['#ce7760','#ede0bb','#98bdb3','#e6b461','#8da6c2','#d3c3b4','#676477','#52586e','#5d9393','#c37352','#f4bd8d','#ebdda6','#9aabb5','#c6cdc0']
const PLAIN='#ddd5c3',GLASS=[.16,.22,.3]
const cache=new Map()
export function colourOf(face){
  const hex=face?.tint||WALLS[face?.style]||PLAIN
  let c=cache.get(hex)
  if(!c){const v=parseInt(hex.slice(1),16);c=[16,8,0].map(k=>(((v>>k&255)/255+.055)/1.055)**2.4);cache.set(hex,c)}
  return c
}
// The column of a direction (x, z) and the shader's own u for it: 0 at -z... round by atan(x, z).
export const columnOf=(x,z)=>(Math.atan2(x,z)/(2*Math.PI)+1)%1*WIDE
const seedOf=(a,b,c)=>{let h=Math.imul(a|0,0x9e3779b1)^Math.imul(b|0,0x85ebca77)^Math.imul(c|0,0xc2b2ae3d);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return (h>>>8)/16777216}
export const LIT=.4 // the share of windows with a lamp behind them in the panorama at night
export const near=(b,eye)=>{
  const dx=Math.max(b.minX-eye.x,0,eye.x-b.maxX),dz=Math.max(b.minZ-eye.z,0,eye.z-b.maxZ)
  return dx*dx+dz*dz<REACH*REACH
}
// The panorama of the houses in list ({line, h, base, minX.., face}, h the roof's height in the world) as seen from eye
// into out (WIDE*HIGH*4 bytes): rgb the square root of the lit colour, alpha 0 the sky, 128 a wall, up to 255 a window
// that is lit at night. sun: the way to the sun {x, z}, share: how much of the light on a wall that faces it is the
// sun's. A generator: it yields after every few walls, so the work is spread over frames.
export function* panorama(list,eye,out,{sun={x:0,z:1},share=.6}={},depth=new Float32Array(WIDE*HIGH)){
  out.fill(0);depth.fill(Infinity)
  const flat=Math.hypot(sun.x,sun.z)||1,sx=sun.x/flat,sz=sun.z/flat,rows=HIGH/TOP
  let done=0
  for(const b of list){
    if(!b.line||!(b.h>eye.y+.5)||!near(b,eye))continue
    const rgb=colourOf(b.face),low=b.base??b.face?.y??b.h-60,glazed=b.face&&!b.face.church,n=b.line.length
    const id=Math.round(b.line[0][0]*3)^Math.round(b.line[0][1]*7)
    for(let k=0;k<n;k++){
      const [ax,az]=b.line[k],[bx,bz]=b.line[(k+1)%n],ex=bx-ax,ez=bz-az,len=Math.hypot(ex,ez)
      if(len<.4)continue
      const px=ax-eye.x,pz=az-eye.z,cross=px*ez-pz*ex // twice the area of eye, a, b: 0 edge on
      if(Math.abs(cross)<len*.05)continue
      // The wall's normal towards the eye, and the light on it.
      const side=cross>0?-1:1,nx=side*ez/len,nz=-side*ex/len,light=1-share+share*Math.max(0,nx*sx+nz*sz)
      let from=columnOf(px,pz),span=columnOf(bx-eye.x,bz-eye.z)-from
      if(span>WIDE/2)span-=WIDE;else if(span<-WIDE/2)span+=WIDE
      if(span<0){from+=span;span=-span}
      for(let c=Math.ceil(from-.5);c<from+span-.5+1e-6;c++){
        const a=(c+.5)/WIDE*2*Math.PI,dx=Math.sin(a),dz=Math.cos(a),bend=dx*ez-dz*ex
        if(Math.abs(bend)<1e-6)continue
        const t=cross/bend;if(!(t>.3)||t>REACH*1.5)continue
        const u=(px*dz-pz*dx)/bend*-len // metres along the wall
        const top=Math.min(HIGH,Math.atan2(b.h-eye.y,t)*rows),foot=Math.max(0,Math.atan2(low-eye.y,t)*rows),col=(c%WIDE+WIDE)%WIDE
        // Windows only where one is at least two rows high; farther off the wall takes their mean.
        const fine=t<3.2*HIGH/TOP/2,bay=Math.floor(u/3.3),pane=Math.abs(u/3.3-bay-.5)<.27
        for(let r=Math.ceil(foot-.5);r<top-.5;r++){
          const i=r*WIDE+col
          if(depth[i]<=t+.05)continue // of two walls in one place the first stays
          depth[i]=t
          let glass=0,lamp=0
          if(glazed){
            if(fine){
              const s=(eye.y+t*Math.tan((r+.5)/rows)-low)/3.2,f=Math.floor(s)
              if(pane&&s-f>.28&&s-f<.8&&b.h-low>s*3.2+.6){glass=.85;lamp=seedOf(bay+k*97,f,id)<LIT?1:0}
            }else{glass=.25;lamp=.12}
          }
          for(let q=0;q<3;q++)out[i*4+q]=255*Math.sqrt(Math.min(1,(rgb[q]+(GLASS[q]-rgb[q])*glass)*light))
          out[i*4+3]=128+Math.round(127*lamp)
        }
      }
      if(++done%24===0)yield
    }
  }
}
export const moved=(a,b)=>!a||Math.hypot(a.x-b.x,a.z-b.z)>AGAIN.far||Math.abs(a.y-b.y)>AGAIN.rise||a.sx*b.sx+a.sz*b.sz<Math.cos(AGAIN.sun*Math.PI/180)
// The light on a wall as it is seen, on the scale of the sky's own colours: the fill and the sun, and the sun's share.
export function wallLight(fill,k,sun,power){
  const a=fill.map(v=>v*k/Math.PI),b=sun.map(v=>v*power/Math.PI),l=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
  return {colour:a.map((v,i)=>v+b[i]),share:l(b)/Math.max(l(a)+l(b),1e-6)}
}
// For the shaders of the glass (car-shine.js, lit-windows.js), called by skylight-rules.js patchChunks where the sky's
// reflection is known: the houses stand in front of it. Read straight from the panorama and not through the
// environment map: making that again takes about 4 ms of a small graphics card, and a drive wants it all the time.
// cityMix fades from the last panorama to the new one; cityOn is 0 without any.
export const cityShader=`#ifdef USE_ENVMAP
#define CITY_MIRROR
float cityGlass = 0.0;
uniform sampler2D cityWas;
uniform sampler2D cityNow;
uniform float cityMix;
uniform float cityOn;
uniform vec3 cityLight;
uniform vec3 cityLamp;
vec3 cityMirror( vec3 sky, vec3 toEye, vec3 n, float rough ) {
	if ( cityOn <= 0.0 || rough > 0.7 ) return sky;
	vec3 d = normalize( ( vec4( reflect( - toEye, n ), 0.0 ) * viewMatrix ).xyz );
	float up = asin( clamp( d.y, -1.0, 1.0 ) ) / ${TOP.toFixed(3)};
	if ( up >= 1.0 ) return sky;
	vec2 uv = vec2( atan( d.x, d.z ) * 0.15915494 + 1.0, max( up, ${(.5/HIGH).toFixed(5)} ) );
	float lod = rough * 7.0;
	vec4 c = mix( textureLod( cityWas, uv, lod ), textureLod( cityNow, uv, lod ), cityMix );
	vec3 wall = c.rgb * c.rgb * cityLight + cityLamp * max( c.a * 2.0 - 1.0, 0.0 );
	return mix( sky, wall, min( c.a * 2.0, 1.0 ) * cityOn * smoothstep( -0.35, -0.02, up ) );
}
#endif
`
// The glass of the houses' windows (lit-windows.js): how smooth it is, how much it mirrors seen straight on (coated
// office glass more), and how far a pane hangs out of true (radians), so a wall of windows is no single mirror.
// car: of a car's window; sky: what is left there of the hand-made streak of sky (car-shine.js) beside the real one.
export const PANE={top:TOP,car:.3,sky:.4,rough:.09,home:.1,office:.24,tilt:.014}
// B1245: the glass bends the look into a room or a car by Snell's law, as if all of it were filled with something BEND times
// denser than the air: nothing straight on, more and more towards a slant, where one sees deeper in and not only the near side
// wall. Real panes hardly bend at all; real glass (1.5) through a whole room would be a funhouse.
export const BEND=1.16
