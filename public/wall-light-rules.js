// B1204, B1205: the light a sunlit wall gives back to what stands beside it. The panorama of the houses in the glass
// (mirror-rules.js) knows a wall's direction but not how far it is, so the light lies in a map of its own seen from
// above: SIZE x SIZE cells of CELL metres round the player, fixed to the world. Every stretch of wall that the sun
// reaches adds its colour to the cells near it, by the share of their view it fills. A pixel reads it once, a little
// off its surface the way that looks. Pure: wall-light.js keeps the texture.
import {colourOf} from './mirror-rules.js'

export const SIZE=64,CELL=1.5,HALF=SIZE*CELL/2
// reach: metres to where the light has faded out; part: the longest stretch of wall taken as one; high: the most of a
// wall's height that counts; behind: metres past the wall's face inside its house, for the reads next to it; ahead: how
// far off its surface a pixel reads; sun: metres a house may stand towards the sun and still shade a wall.
export const WALL={reach:12,part:3,high:12,behind:3,ahead:2.5,sun:90,gain:.75}
// A new map after the player moved this far (metres) or the sun turned this much (degrees); it fades in over fade seconds.
export const AGAIN={far:6,sun:2,fade:.8,step:.06}
// The fade goes in steps: the map is mixed and sent to the card for each, and a drive fades most of the time.
export const due=(waited,left)=>waited>=AGAIN.step||waited>=left
const TALL=64 // metres of height the fourth channel spans, from its base

export const corner=(x,z)=>[Math.round(x/CELL)*CELL-HALF,Math.round(z/CELL)*CELL-HALF]
export const moved=(a,b)=>!a||Math.hypot(a.x-b.x,a.z-b.z)>AGAIN.far||a.way.x*b.way.x+a.way.y*b.way.y+a.way.z*b.way.z<Math.cos(AGAIN.sun*Math.PI/180)
// How much of the view of a spot on the ground a stretch of wall fills: d metres before its plane, r from its middle.
export function view(d,r,length,height){
  const rr=Math.max(r*r,length*length/6,.8),e=Math.max(0,1-r*r/WALL.reach**2)
  return Math.max(d,.75)*length/(2*Math.PI)*(1/rr-1/(rr+height*height))*e*e
}
const inside=(line,x,z)=>{
  let c=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){const p=line[i],q=line[j],az=p[1],bz=q[1];if(az>z!==bz>z&&x<(q[0]-p[0])*(z-az)/(bz-az)+p[0])c=!c}
  return c
}
// The houses that may shade as rows of numbers: height, box, and where its outline's corners begin and end in `corners` (x, z, the first one
// again at the end). They are gone through thousands of times for one map, and from lists of lists every number read was a new object (B2299).
const ROW=7
export function outlines(list){
  let n=0;for(const b of list)n+=b.line.length+1
  const houses=new Float64Array(list.length*ROW),corners=new Float64Array(n*2);let at=0,o=0
  for(const b of list){
    houses[o]=b.h;houses[o+1]=b.minX;houses[o+2]=b.maxX;houses[o+3]=b.minZ;houses[o+4]=b.maxZ;houses[o+5]=at;o+=ROW
    for(let k=0;k<=b.line.length;k++){const p=b.line[k%b.line.length];corners[at++]=p[0];corners[at++]=p[1]}
    houses[o-1]=at-2
  }
  return {houses,corners}
}
// Does a house stand between the point and the sun? way: the unit way to the sun; seen: outlines() of the houses.
export function shaded({houses,corners},x,y,z,way){
  const flat=Math.sqrt(way.x*way.x+way.z*way.z);if(flat<1e-3)return false
  const ux=way.x/flat,uz=way.z/flat,rise=way.y/flat
  for(let o=0;o<houses.length;o+=ROW){
    const h=houses[o];if(!(h>y))continue
    // The house's box against the ray, then its outline.
    const most=rise>1e-3?Math.min(WALL.sun,(h-y)/rise):WALL.sun,tx=x+ux*most,tz=z+uz*most
    if(Math.max(x,tx)<houses[o+1]||Math.min(x,tx)>houses[o+2]||Math.max(z,tz)<houses[o+3]||Math.min(z,tz)>houses[o+4])continue
    for(let k=houses[o+5]|0,end=houses[o+6]|0;k<end;k+=2){
      const ax=corners[k],az=corners[k+1],ex=corners[k+2]-ax,ez=corners[k+3]-az,cross=ux*ez-uz*ex
      if(Math.abs(cross)<1e-6)continue
      const px=ax-x,pz=az-z,t=(px*ez-pz*ex)/cross,s=(px*uz-pz*ux)/cross
      if(t>0&&t<most&&s>=0&&s<=1)return true
    }
  }
  return false
}
// How much of a stretch of wall the sun reaches: it is asked at three heights.
function sunOn(seen,cx,cz,nx,nz,low,high,way){
  const x=cx+nx*.3,z=cz+nz*.3;let sun=0
  if(!shaded(seen,x,low+high*.2,z,way))sun+=1/3
  if(!shaded(seen,x,low+high*.5,z,way))sun+=1/3
  if(!shaded(seen,x,low+high*.8,z,way))sun+=1/3
  return sun
}
// The light of a stretch of wall about cx,cz into the cells round it. B1982: a function of its own: in the generator below every
// number of these cells was made an object, 11 MB in 670 m of driving.
function spread(sum,x0,z0,cx,cz,nx,nz,length,high,line,top,rgb,sun,face){
  const red=rgb[0],green=rgb[1],blue=rgb[2]
  const i0=Math.max(0,Math.ceil((cx-x0-WALL.reach)/CELL-.5)),i1=Math.min(SIZE-1,Math.floor((cx-x0+WALL.reach)/CELL-.5))
  const j0=Math.max(0,Math.ceil((cz-z0-WALL.reach)/CELL-.5)),j1=Math.min(SIZE-1,Math.floor((cz-z0+WALL.reach)/CELL-.5))
  for(let j=j0;j<=j1;j++)for(let q=i0;q<=i1;q++){
    const x=x0+(q+.5)*CELL,z=z0+(j+.5)*CELL,dx=x-cx,dz=z-cz,d=dx*nx+dz*nz
    if(d<-WALL.behind||d<0&&!inside(line,x,z))continue
    const v=view(d,Math.hypot(dx,dz),length,high)*sun*face,o=(j*SIZE+q)*5
    sum[o]+=red*v;sum[o+1]+=green*v;sum[o+2]+=blue*v
    sum[o+3]+=v*top;sum[o+4]+=v
  }
}
const turnOf=line=>{let area=0;for(let k=0,n=line.length;k<n;k++){const p=line[k],q=line[(k+1)%n];area+=p[0]*q[1]-q[0]*p[1]}return area>0?1:-1}
function bytes(sum,out,base){
  for(let i=0;i<SIZE*SIZE;i++){
    const o=i*5,v=sum[o+4]
    for(let c=0;c<3;c++)out[i*4+c]=Math.round(255*Math.sqrt(Math.min(1,sum[o+c])))
    out[i*4+3]=v>0?Math.round(255*Math.max(0,Math.min(1,(sum[o+3]/v-base)/TALL))):0
  }
}
// The map into out (SIZE*SIZE*4 bytes): rgb the square root of the light for a sun of 1, alpha the top of the walls it
// comes from over base. at: {x, z, way, base}. A generator: it yields after every few walls.
export function* light(list,at,out,sum=new Float32Array(SIZE*SIZE*5)){
  sum.fill(0)
  const [x0,z0]=corner(at.x,at.z),{way}=at,span=HALF+WALL.reach,far=span+WALL.sun,seen=[],near=[]
  for(const b of list)if(b.line&&b.base===undefined&&b.maxX>at.x-far&&b.minX<at.x+far&&b.maxZ>at.z-far&&b.minZ<at.z+far){
    seen.push(b);if(b.maxX>at.x-span&&b.minX<at.x+span&&b.maxZ>at.z-span&&b.minZ<at.z+span)near.push(b)
  }
  const shades=outlines(seen)
  yield
  let done=0
  for(const b of near){
    const line=b.line,n=line.length,rgb=colourOf(b.face),low=b.face?.y??b.h-8,high=Math.min(b.h-low,WALL.high)
    if(!(high>1))continue
    const turn=turnOf(line)
    for(let k=0;k<n;k++){
      const [ax,az]=line[k],[bx,bz]=line[(k+1)%n],ex=bx-ax,ez=bz-az,len=Math.hypot(ex,ez)
      if(len<.4)continue
      const nx=turn*ez/len,nz=-turn*ex/len,face=nx*way.x+nz*way.z
      if(face<=.02)continue
      const parts=Math.ceil(len/WALL.part),length=len/parts
      for(let i=0;i<parts;i++){
        const s=(i+.5)/parts,cx=ax+ex*s,cz=az+ez*s
        if(Math.abs(cx-at.x)>span||Math.abs(cz-at.z)>span)continue
        const sun=sunOn(shades,cx,cz,nx,nz,low,high,way)
        if(++done%2===0)yield
        if(!sun)continue
        spread(sum,x0,z0,cx,cz,nx,nz,length,high,line,b.h,rgb,sun,face)
      }
    }
  }
  yield
  bytes(sum,out,at.base)
}
// The last map as the new one's cells see it (a: its corner, b: the new one's), so that one fades into the other.
export function shifted(from,a,b,out){
  const dx=Math.round((b[0]-a[0])/CELL),dz=Math.round((b[1]-a[1])/CELL)
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
    const x=i+dx,z=j+dz,o=(j*SIZE+i)*4,on=x>=0&&x<SIZE&&z>=0&&z<SIZE,s=(z*SIZE+x)*4
    for(let c=0;c<4;c++)out[o+c]=on?from[s+c]:0
  }
}
// The strength of the sun on the walls: none from the moon, nor from a sun at the horizon.
export const strength=(power,height)=>WALL.gain*power*Math.max(0,Math.min(1,height*12))

// The shader: with the light probe only (the better tiers, skylight.js), and not on the walls themselves, whose
// material says NO_WALL_LIGHT.
export const head=`#if defined( USE_LIGHT_PROBES ) && ! defined( NO_WALL_LIGHT )
uniform sampler2D wallLight;
uniform vec4 wallAt;
uniform vec3 wallSun;
#endif
`
const probe='irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );'
// The same for WebGPU (sky-mirror-rules.js), at a point (a name) and its normal in the world, added to `to`.
export const wallGlsl=(at,normal,to)=>`	vec2 wallQ = ( ${at}.xz + ${normal}.xz * ${WALL.ahead.toFixed(1)} - wallAt.xy ) * ${(1/(SIZE*CELL)).toFixed(8)};
	vec4 wallC = textureLod( wallLight, wallQ, 0.0 );
	wallQ = abs( wallQ - 0.5 );
	${to} += wallC.rgb * wallC.rgb * wallSun * ( ( 1.0 - smoothstep( 0.32, 0.47, max( wallQ.x, wallQ.y ) ) ) * saturate( ( wallC.a * ${TALL.toFixed(1)} + wallAt.z - ${at}.y ) * 0.3 + 0.7 ) );
`
export function patchLights(chunk){
  if(!chunk.includes(probe))throw new Error('wall-light: three.js shader chunk changed')
  return chunk.replace(probe,probe+`
		#ifndef NO_WALL_LIGHT
			vec3 wallP = cameraPosition + ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz;
			vec2 wallQ = ( wallP.xz + ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xz * ${WALL.ahead.toFixed(1)} - wallAt.xy ) * ${(1/(SIZE*CELL)).toFixed(8)};
			vec4 wallC = textureLod( wallLight, wallQ, 0.0 );
			wallQ = abs( wallQ - 0.5 );
			irradiance += wallC.rgb * wallC.rgb * wallSun * ( ( 1.0 - smoothstep( 0.32, 0.47, max( wallQ.x, wallQ.y ) ) ) * saturate( ( wallC.a * ${TALL.toFixed(1)} + wallAt.z - wallP.y ) * 0.3 + 0.7 ) );
		#endif`)
}
