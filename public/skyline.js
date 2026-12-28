// B1286: the city's skyline far off (rules: skyline-rules.js). Beyond the 3×3 tiles city.js builds round the camera
// the street fog used to leave an empty horizon. Now every packed building (public/skyline.bin, tools/pack-skyline.mjs)
// stands far off as one plain box (B1744: the old town's houses, towers and churches with their roofs on), and the spires
// and the TV tower as points: two instanced meshes, standing on a coarse far ground (sea, fields, built-up land) drawn
// only round the camera: three draws. In the built tiles the boxes and that ground take over from the real ones where the
// street fog begins to eat those (skyline-rules.js zone): the ground by a screen-door cross-fade over some twenty metres,
// each box as a whole in half a second (B1838, turn()), drawn before its own house, so nothing stands twice. B1762: from there on they keep the haze the house had there and
// only pale with distance, a hazy, darker and bluer silhouette that sinks into the fog colour (the sky's own horizon,
// view.js); their depth is squeezed just behind that place, so nothing the fog has eaten cuts holes in them. At
// B1963: Tallinn's old town is not boxes but its own houses (oldtown-far-rules.js) in a mesh more, a fourth draw; and by day the walls have
// windows too, drawn in the shader. At
// night a sparse scatter of windows lights up with the city's own (night.js shares), in winter the roofs are white.
import {T} from './art.js'
import {G,onFrame,testApi,p,w,town,scene,camera} from './game.js'
import {windows} from './lit-windows.js'
import {cover} from './winter.js'
import {waves,waterState,tide} from './sea.js'
import {farShader} from './water-look-rules.js'
import {noise,dither} from './fade-art.js'
import {unpackFar,farOrder,FAR_TOWN} from './oldtown-far-rules.js'
import {inOldTown} from './oldtown-rules.js'
import {begin} from './build-steps.js'
import {middleOn,shares} from './middle-switch.js'
import {sharesGLSL} from './middle-rules.js'
import {decode,picking,standingUp,budget,ownHouse,panes,RED,GLASS,GLASS_SHARE,ROCK,REPICK,palette,COLOUR,RED_ROOF,OLD,BLIND,glsl,zone,turn,viewOf,SQUEEZE,BLUE,BLUE_OVER,HAZE,WINDOW,windowDensity,standingTiles,MASK,ALOFT,SEAM,seam,FINE,fineGround,NEAREST,groundIndex,COVER} from './skyline-rules.js'

const F=v=>(+v).toFixed(4)
export const uniforms={skyNight:{value:0},skySnow:cover.snow,skyOrigin:{value:new T.Vector2()},skyRowsA:{value:new T.Vector4()},skyRowsB:{value:new T.Vector4()},skySeam:{value:new T.Vector2()},skyZone:{value:new T.Vector2(1e4,2e4)},skyFrom:{value:new T.Vector4()},skyTo:{value:new T.Vector4()},skyTurn:{value:1},fadeFrame:dither,skyGround:{value:budget(0).ground},waves,waterState,time:tide}
// kind: 'boxes' (with windows), 'points', 'ground' (vertex colours) or 'town' (the old town's houses: vertex colours and windows).
function look(kind){
  const real=kind==='town',win=kind==='boxes'||real,flat=kind==='ground'
  const m=new T.MeshLambertMaterial({color:0xffffff,vertexColors:flat||real,side:win&&!real?T.DoubleSide:T.FrontSide})
  m.defines={...(win?{SKY_WINDOWS:''}:{}),...(real?{SKY_TOWN:''}:{}),...(flat?{SKY_GROUND:''}:{}),...(kind==='points'?{SKY_POINTS:''}:{})}
  const middle=middleOn&&!real // B2154: gives way where the middle level stands
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms,middle?{midShares:shares}:{})
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float fogFar;uniform vec2 skySeam;
#ifdef SKY_TOWN
attribute vec3 skyHouse;attribute vec3 skyWall;
const float skyRoof=0.;
#else
attribute float skyRoof;
#endif
varying float vSkyDepth;varying float vSkyUp;varying float vSkyRoof;
#ifdef SKY_WINDOWS
varying vec3 vSkyFace;varying float vSkySeed;
#endif
varying vec2 vSkyAt;varying float vSkyTaken;
${glsl}`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
#if defined(SKY_WINDOWS)&&!defined(SKY_TOWN)
	// B1744: a roof is a box whose top is drawn together over its middle: a ridge along x, or a point.
	float skyKind=floor(skyRoof*.5);
	if(skyKind>2.5){
		if(abs(normal.z)>.5)objectNormal=vec3(0.,1.,2.*normal.z);
		else if(skyKind>3.5&&abs(normal.x)>.5)objectNormal=vec3(2.*normal.x,1.,0.);
	}
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
#if defined(SKY_WINDOWS)&&!defined(SKY_TOWN)
	if(skyKind>2.5&&position.y>.5){transformed.z=0.;if(skyKind>3.5)transformed.x=0.;}
#endif
#ifdef SKY_GROUND
	// B1879: seen from above it dips under the edge of a built tile (skyline-rules.js SEAM).
	if(skySeam.x>0.){
		float skyBy=max(max(skyStands(position.xz+vec2(1.,1.)),skyStands(position.xz+vec2(-1.,1.))),max(skyStands(position.xz+vec2(1.,-1.)),skyStands(position.xz+vec2(-1.,-1.))));
		transformed.y-=skySeam.x*skyBy*(1.-smoothstep(${F(SEAM.near)},${F(SEAM.far)},distance(position.xz,cameraPosition.xz)));
	}
#endif`).replace('#include <project_vertex>',`#include <project_vertex>
	vSkyDepth=-mvPosition.z;vSkyUp=step(.9,normal.y);vSkyRoof=mod(skyRoof,2.);
	// Where the boxes take over the depth is squeezed: the same place on the screen, nearer in the depth.
	// (mvPosition itself stays, so the light and the cloud shadows, cloudshade.js, fall where the box really is.)
	float skyNear=skySqueeze(vSkyDepth,fogFar);
	if(skyNear<vSkyDepth){
		vec4 skyMv=mvPosition;skyMv.xyz*=skyNear/vSkyDepth;
		vec4 skyClip=projectionMatrix*skyMv;
		gl_Position=vec4(gl_Position.xy,skyClip.z/skyClip.w*gl_Position.w,gl_Position.w);
	}
#if defined(USE_INSTANCING)||defined(SKY_TOWN)
#ifdef SKY_TOWN
	vec3 skyMiddle=skyHouse;
#else
	vec3 skyMiddle=(modelMatrix*instanceMatrix[3]).xyz;
#endif
	// a box or a spire is in the built tiles as a whole, by its middle
	vSkyAt=skyMiddle.xz;vSkyTaken=skyStands(skyMiddle.xz)>.5?skyTaken(skyMiddle):2.; // 2: no tile there yet
#else
	vSkyAt=(modelMatrix*vec4(transformed,1.)).xz;vSkyTaken=0.;
#endif
#ifdef SKY_TOWN
	vSkyUp=step(skyWall.z,-.5)*(skyWall.z>-1.5?.7:1.); // B2006: the slopes hold less snow than a flat roof, as near by (winter.js tiles)
	vSkyFace=vec3(skyWall.xy,skyWall.z>.5?2.:0.);
	vSkySeed=fract(skyHouse.x*.01371+skyHouse.z*.02913)*61.+floor(normal.x*2.+.5)*2.+floor(normal.z*2.+.5);
#elif defined(SKY_WINDOWS)
	vec3 skyScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
	vSkyFace=vec3(abs(normal.x)>.5?position.z*skyScale.z:position.x*skyScale.x,position.y*skyScale.y,floor(skyRoof*.5));
	if(vSkyFace.z>2.5&&(vSkyFace.z>3.5||abs(normal.x)<.5))vSkyUp=1.; // a pitched roof is all tiles but for its gables
	vSkyFace.z=vSkyUp>.5||vSkyFace.z>1.5?0.:1.+vSkyFace.z;
	vSkySeed=fract(instanceMatrix[3].x*.01371+instanceMatrix[3].z*.02913)*61.+normal.x*2.+normal.z;
#endif`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float skyNight;uniform float skySnow;uniform vec2 skySeam;uniform float skyGround;uniform float fadeFrame;
varying float vSkyDepth;varying float vSkyUp;varying float vSkyRoof;
#ifdef SKY_WINDOWS
varying vec3 vSkyFace;varying float vSkySeed;
${panes}
#endif
#ifdef SKY_GROUND
uniform sampler2D waves;uniform vec4 waterState;uniform float time;
#endif
varying vec2 vSkyAt;varying float vSkyTaken;
${glsl}${middle?sharesGLSL:''}`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
${middle?`	if(${noise()}<midShare(vSkyAt).${kind==='points'?'x':'y'})discard;\n`:''}	// In the built tiles the real houses and ground stand till the fog takes them; there these take over: the ground pixel
	// by pixel, a box as a whole, but not where it is too near to be drawn before its house (skySqueeze). B1879: where no
	// tile stands yet they are all there is, and stay.
#ifdef SKY_GROUND
	if(vSkyDepth<skyZone.y&&skyStands(vSkyAt)>.5&&(skySeam.y<=0.||skyStands(vSkyAt+skySeam.yy)*skyStands(vSkyAt-skySeam.yy)*skyStands(vSkyAt+vec2(skySeam.y,-skySeam.y))*skyStands(vSkyAt+vec2(-skySeam.y,skySeam.y))>.5)){
		float skyShare=smoothstep(skyZone.x,skyZone.y,vSkyDepth);
#else
	if(vSkyDepth<skyZone.y&&vSkyTaken<1.5){
		float skyShare=vSkyTaken*step(skyZone.x-(skyZone.y-skyZone.x)*${F(SQUEEZE.lead)},vSkyDepth);
#endif
		if(skyShare<=${noise()})discard;
	}
#ifdef SKY_WINDOWS
	// Where a box's front goes and its real house has a yard there, its own far walls stand behind it, not the fogged
	// real ones. Further off they are never seen.
	if(!gl_FrontFacing&&vSkyDepth>skyZone.y+100.)discard;
#endif`).replace('#include <color_fragment>',`#include <color_fragment>
#ifdef SKY_GROUND
	// Land under snow in winter, not the sea.
	diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),skySnow*.8*step(vSkyRoof,.5));
#else
	// Roofs: red tiles on the old houses, grey felt on the flat ones; white under snow.
	if(vSkyUp>.5){
#ifndef SKY_TOWN
		diffuseColor.rgb=vSkyRoof>.5?vec3(${RED.map(F).join(',')}):diffuseColor.rgb*.62;
#endif
		diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),skySnow*.85*vSkyUp);
	}
#ifdef SKY_WINDOWS
	// B1963: windows by day: dark glass in the wall, a pane as wide as its share of the pixel (skyline-rules.js panes).
	else if(vSkyFace.z>.5&&vSkyFace.y<0.)diffuseColor.rgb=vec3(${ROCK.map(F).join(',')}); // B1998: the rock wall under it
	else if(vSkyFace.z>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${GLASS.map(F).join(',')}),${F(GLASS_SHARE)}*skyPane(vSkyFace));
#endif
#endif`).replace('#include <opaque_fragment>',`#include <opaque_fragment>
#if defined(SKY_GROUND)&&defined(USE_FOG)
	// B1963: the far sea is water up to the shore, the sky in it, as the bay's own where its waves end (sea.js).
	float skySea=smoothstep(.35,.65,vSkyRoof);
	if(skySea>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,farWater(waves,vSkyAt,normalize(vAerialWay),time,waterState.x,waterState.y),skySea);
#endif`).replace('#include <fog_pars_fragment>',kind==='ground'?'#include <fog_pars_fragment>\n'+farShader:'#include <fog_pars_fragment>').replace('#include <fog_fragment>',`
	// B1715: the land and the sea only pale into the fog (darkened they made a dark band at the horizon); the boxes
	// turn darker and bluer, the spires keep more of their colour.
#if defined(SKY_GROUND)
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(HAZE.land)},skyGround);
	vec3 skyAir=vec3(1.);
#else
#ifdef SKY_POINTS
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(-HAZE.spire)},0.);
#else
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,0.,0.);
	// The shade sides take more of the haze (its own colour's darkness), so far boxes do not hover over the ground;
	// some of it already where a box takes over, where the fog on its house's shade side is as pale (B1838).
	float skyLit=skyH;
	skyH=1.-(1.-skyH)*(1.-${F(HAZE.shade)}*smoothstep(skyZone.x-(skyZone.y-skyZone.x)*${F(SQUEEZE.lead)},skyZone.y,vSkyDepth)*(1.-smoothstep(.15,.6,dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)))));
#endif
	vec3 skyAir=mix(vec3(1.),vec3(${BLUE.map(F).join(',')}),smoothstep(skyZone.x,skyZone.x+${F(BLUE_OVER)},vSkyDepth));
#endif
	// B1253: the houses' aerial haze up to the fog's end (aerial.js, in the fog chunks) under it, as on them, and the
	// sky's colour in this direction for the fog, so the skyline goes on where the real houses went into the haze.
	vec3 skyFog=fogColor;gl_FragColor.rgb*=skyAir;
	if(aerialTone.x>0.){
		gl_FragColor.rgb=aerialHaze(gl_FragColor.rgb,vAerialWay,fogFar);skyFog=aerialSky(vAerialWay);
	}
	gl_FragColor.rgb=mix(gl_FragColor.rgb,skyFog,skyH);
#ifdef SKY_WINDOWS
	if(skyNight>0.&&vSkyFace.z>.5){
		vec2 cell=skyCell(vSkyFace),id=floor(cell);
		// B1744: in the old town few, small and warm ones.
		float old=step(1.5,vSkyFace.z),lit=skyNight*mix(1.,${F(WINDOW.old)},old);
		// A window smaller than a pixel would flicker: far off the wall glows with the share lit instead.
		float on=mix(step(skyHash(vec3(id,vSkySeed)),lit)*step(.5,id.y),lit*.85,smoothstep(.3,.8,max(fwidth(cell.x),fwidth(cell.y))))*skyPane(vSkyFace)*step(0.,vSkyFace.y);
		gl_FragColor.rgb+=mix(vec3(1.,.74,.42),vec3(1.,.62,.28),old)*on*${F(WINDOW.lit)}*(1.-.7*skyLit*skyLit); // B1715: lights carry through the thinner part of the haze
	}
#endif`)
  }
  m.customProgramCacheKey=()=>'b2006-skyline-'+kind+(middle?'-middle':'')
  return m
}
// A unit box standing on its base, without the bottom; an eight-sided point on its base, open below.
function boxGeometry(){
  const g=new T.BoxGeometry(1,1,1).translate(0,.5,0),index=[...g.index.array]
  index.splice(18,6) // the -y face
  g.setIndex(index);g.clearGroups()
  return g
}
const pointGeometry=()=>new T.ConeGeometry(1,1,8,1,true).translate(0,.5,0)
function instanced(geo,material,max,name){
  geo.setAttribute('skyRoof',new T.InstancedBufferAttribute(new Float32Array(max),1).setUsage(T.DynamicDrawUsage))
  const mesh=new T.InstancedMesh(geo,material,max)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.userData.byBox='sides';mesh.castShadow=mesh.receiveShadow=false;mesh.name=name
  scene.add(mesh)
  return mesh
}

// The far ground of each packed region in one mesh: sea, fields and woods, built-up land.
const covers={[COVER.sea]:0x6f9db0,[COVER.green]:0x7f9a66,[COVER.town]:0x9d998c}
function groundMesh(grounds){
  const pos=[],col=[],flag=[],index=[],c=new T.Color()
  for(const g of grounds){
    const first=pos.length/3
    for(let k=0;k<g.h;k++)for(let i=0;i<g.w;i++){
      const n=k*g.w+i
      pos.push(g.x0+i*g.step,g.y[n]-.6,g.z0+k*g.step) // a little under the real ground at the seam
      c.setHex(covers[g.cover[n]]??covers[COVER.green]);col.push(c.r,c.g,c.b);flag.push(g.cover[n]===COVER.sea?1:0)
      if(i&&k){const a=first+n,b=a-1,u=a-g.w,v=u-1;index.push(v,b,u,u,b,a)}
    }
  }
  const geo=new T.BufferGeometry(),coarse=pos.length/3,fine=FINE.cells*(FINE.split+1)**2 // B1879: room for the finer cells
  for(let k=0;k<fine;k++){pos.push(0,0,0);col.push(0,0,0);flag.push(0)}
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setAttribute('skyRoof',new T.Float32BufferAttribute(flag,1))
  geo.setIndex(index);geo.computeVertexNormals()
  // Only the cells round the camera are drawn (place(), skyline-rules.js groundIndex): the index is rewritten then.
  geo.userData={coarse,fine}
  for(const a of Object.values(geo.attributes))a.setUsage(T.DynamicDrawUsage)
  geo.setIndex(new T.BufferAttribute(new Uint32Array(index.length+FINE.cells*FINE.split**2*6),1).setUsage(T.DynamicDrawUsage));geo.setDrawRange(0,0)
  const mesh=new T.Mesh(geo,look('ground'))
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.name='Kauge maapind';mesh.visible=false
  scene.add(mesh)
  return mesh
}

// B1963: the old town's houses, one mesh with its corners' own colours; the index is written anew, far to near, where the camera moves.
let old=null,oldAsked=false
async function loadTown(){
  oldAsked=true
  try{
    const r=await fetch('/oldtown-far.bin');if(!r.ok)return
    const far=unpackFar(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())),geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(far.position,3));geo.setAttribute('normal',new T.BufferAttribute(far.normal,4,true));geo.setAttribute('color',new T.BufferAttribute(far.tint,4,true))
    geo.setAttribute('skyHouse',new T.BufferAttribute(far.middle,3));geo.setAttribute('skyWall',new T.BufferAttribute(far.wall,3))
    geo.setIndex(new T.BufferAttribute(new Uint32Array(far.count),1).setUsage(T.DynamicDrawUsage));geo.computeBoundingSphere()
    old=new T.Mesh(geo,look('town'));old.userData.houses=far.houses;old.userData.byBox='sides';old.frustumCulled=old.castShadow=old.receiveShadow=false;old.name='Kauge vanalinn';old.visible=false
    scene.add(old);at.level=-1
  }catch(e){console.warn('old town',e.message)}
}
const colours=palette.map(h=>new T.Color().setHex(h))
let data=null,asked=false,boxes=null,points=null,land=null,windowsOn=false
const at={x:Infinity,z:Infinity,level:-1,aloft:false},mask=new Float64Array(2+MASK),fogAt={near:-1,far:-1},turning={},way=new T.Vector3()
let up=0 // the camera's height above the ground
async function load(){
  asked=true
  try{
    if(typeof DecompressionStream==='undefined')return
    const r=await fetch('/skyline.bin')
    if(!r.ok)return
    const bytes=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    data=decode(bytes)
  }catch(e){console.warn('skyline',e.message)}
}
// B1837: in steps, a frame each; B1982: of a millisecond, and at once only where the player is somewhere else: the first time,
// another tier and the old town's file coming in the middle of a drive held a frame up for 50 ms. What is written meanwhile
// is a copy: the graphics card may be sent the arrays in any frame.
let placing=null,taken=null // B1963: the boxes the old town's own houses stand for
function place(aloft,now){
  placing=placed(aloft)
  do further();while(now&&placing)
}
const further=()=>{if(!placing)return;begin();if(placing.next().done)placing=null}
let sheet=null // the copy: {e, roof, tint}
function* placed(aloft){
  const level=G.quality||0,{windows:win,ground:reach}=budget(level)
  if(!boxes){
    boxes=instanced(boxGeometry(),look('boxes'),budget(0).max+budget(0).roofs,'Kauge siluett')
    points=instanced(pointGeometry(),look('points'),Math.max(64,data.spires.n),'Kauged tornid')
    if(data.grounds.length)land=groundMesh(data.grounds)
  }
  const c={x:camera.position.x,z:camera.position.z}
  Object.assign(at,{x:c.x,z:c.z,level,aloft})
  if(!oldAsked&&Math.hypot(c.x-FAR_TOWN.x,c.z-FAR_TOWN.z)<FAR_TOWN.reach)loadTown()
  const near=old&&Math.hypot(c.x-FAR_TOWN.x,c.z-FAR_TOWN.z)<FAR_TOWN.reach
  if(near)taken??=data.boxes.tone.map((t,k)=>inOldTown(data.boxes.x[k],data.boxes.z[k])&&ownHouse(data.boxes,k)?1:0)
  yield
  const chosen=yield* picking(data,c.x,c.z,level,aloft?0:NEAREST,near?taken:null)
  yield
  const {e,roof,tint}=sheet??={e:boxes.instanceMatrix.array.slice(),roof:boxes.geometry.attributes.skyRoof.array.slice(),tint:boxes.instanceColor.array.slice()},{x,z,w:W,d:D,a,h,ground,tone}=data.boxes
  let n=0
  yield* standingUp(data,chosen.boxes,c.x,c.z,level,(k,lo,hi,kind)=>{
    const cs=Math.cos(a[k]),sn=Math.sin(a[k]),o=n*16
    // The box's own x and z axes; a gable's ridge (x) runs along the longer side.
    let wx=cs*W[k],wz=sn*W[k],dx=-sn*D[k],dz=cs*D[k]
    if(kind===1&&D[k]>W[k])[wx,wz,dx,dz]=[dx,dz,-wx,-wz]
    e[o]=wx;e[o+1]=0;e[o+2]=wz;e[o+3]=0
    e[o+4]=0;e[o+5]=hi-lo;e[o+6]=0;e[o+7]=0
    e[o+8]=dx;e[o+9]=0;e[o+10]=dz;e[o+11]=0
    e[o+12]=x[k];e[o+13]=ground[k]+lo;e[o+14]=z[k];e[o+15]=1
    const t=tone[k]
    colours[(t&COLOUR)%colours.length].toArray(tint,n*3)
    // Read back in the shader: the roof's colour, then twice what it is: 0 a block with windows, 1 an old house, 2 no windows,
    // 3 a gable roof, 4 a point.
    roof[n]=(t&RED_ROOF?1:0)+2*(kind?2+kind:t&BLIND?2:t&OLD?1:0)
    n++
  })
  yield
  if(old){old.userData.near=near;if(near){farOrder(old.userData.houses,c.x,c.z,old.geometry.index.array);old.geometry.index.needsUpdate=true}}
  boxes.instanceMatrix.array.set(e.subarray(0,n*16));boxes.geometry.attributes.skyRoof.array.set(roof.subarray(0,n));boxes.instanceColor.array.set(tint.subarray(0,n*3))
  boxes.count=n
  const s=data.spires,pe=points.instanceMatrix.array
  let m=0
  for(const k of chosen.spires){
    const r=s.r[k],o=m*16
    pe.fill(0,o,o+16);pe[o]=r;pe[o+5]=s.top[k]-s.base[k];pe[o+10]=r
    pe[o+12]=s.x[k];pe[o+13]=s.ground[k]+s.base[k];pe[o+14]=s.z[k];pe[o+15]=1
    colours[(s.tone[k]&COLOUR)%colours.length].toArray(points.instanceColor.array,m*3)
    m++
  }
  points.count=m
  for(const mesh of [boxes,points]){
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=mesh.geometry.attributes.skyRoof.needsUpdate=true
  }
  windowsOn=win;uniforms.skyGround.value=reach
  yield
  if(land){
    const geo=land.geometry,{index,attributes}=geo,{coarse,fine}=geo.userData,all=Object.values(attributes)
    const n=fineGround(data.grounds,c.x,c.z,coarse,(slot,a,wa,b,wb,c,wc)=>{
      for(const {array:e,itemSize:m} of all)for(let k=0;k<m;k++)e[(coarse+slot)*m+k]=e[a*m+k]*wa+e[b*m+k]*wb+e[c*m+k]*wc
    },index.array,groundIndex(data.grounds,c.x,c.z,reach,index.array,FINE.near))
    for(const a of all){a.clearUpdateRanges?.();a.addUpdateRange?.(coarse*a.itemSize,fine*a.itemSize);a.needsUpdate=true}
    land.geometry.setDrawRange(0,n);index.clearUpdateRanges?.();index.addUpdateRange?.(0,n);index.needsUpdate=true
  }
}
// After the city's camera (view.js 500) and the debug flight (505), before the frame is drawn.
onFrame(506,()=>{
  const city=!!town&&p?.room==='city'&&!w?.game
  if(city&&!asked)load()
  const show=city&&!!data
  if(boxes){boxes.visible=points.visible=show&&boxes.count+points.count>0}
  if(land)land.visible=show
  if(old)old.visible=show&&!!old.userData.near
  if(!show)return
  const c=camera.position
  if(town.current(c.x,c.z)?.built)up=c.y-town.height(c.x,c.z) // over a missing tile it is as high as it was
  const aloft=up>(at.aloft?ALOFT*.75:ALOFT)
  const gone=Math.hypot(c.x-at.x,c.z-at.z)
  if(gone>REPICK*3)place(aloft,true)
  else if((G.quality||0)!==at.level||aloft!==at.aloft||gone>REPICK)place(aloft,false)
  else further()
  boxes.visible=points.visible=boxes.count+points.count>0
  // The tiles of city.js that stand (round the player, or the debug flight): only there do these give way (B1879).
  standingTiles(town.tiles.values(),c.x,c.z,mask)
  uniforms.skyOrigin.value.fromArray(mask);uniforms.skyRowsA.value.fromArray(mask,2);uniforms.skyRowsB.value.fromArray(mask,6)
  uniforms.skySeam.value.fromArray(seam(up))
  const {near,far}=scene.fog
  if(near!==fogAt.near||far!==fogAt.far){fogAt.near=near;fogAt.far=far;uniforms.skyZone.value.fromArray(zone(near,far))}
  camera.getWorldDirection(way)
  // The far plane lies nearer than the old town, so three.js would leave it out: it goes only where the camera looks away.
  if(old?.visible)old.visible=(FAR_TOWN.x-c.x)*way.x+(FAR_TOWN.z-c.z)*way.z>-FAR_TOWN.half
  uniforms.skyTurn.value=turn(turning,viewOf(c.toArray(),way.toArray(),uniforms.skyZone.value.toArray()),c.toArray(),performance.now()/1000)
  uniforms.skyFrom.value.fromArray(turning.from);uniforms.skyTo.value.fromArray(turning.to)
  uniforms.skyNight.value=windowsOn?windowDensity({home:windows.home.value,office:windows.office.value}):0
})
testApi({skyline:{get loaded(){return !!data},get boxes(){return boxes?.count||0},get town(){return old},get spires(){return points?.count||0},
  get ground(){return land?land.geometry.drawRange.count/3:0},get data(){return data},replace(){at.level=-1}}})
