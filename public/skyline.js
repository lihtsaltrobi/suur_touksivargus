// B1286: the city's skyline far off (rules: skyline-rules.js). Beyond the 3×3 tiles city.js builds round the camera
// the street fog used to leave an empty horizon. Now every packed building (public/skyline.bin, tools/pack-skyline.mjs)
// stands far off as one plain box, and the spires and the TV tower as points: two instanced meshes, standing on a
// coarse far ground (sea, fields, built-up land) drawn only round the camera: three draws. In the built tiles the boxes
// and that ground stand only beyond the fog's end, where the real houses are all fog colour, so nothing stands twice
// or fights its real house. Up to the fog's end a box takes the street fog like the house it stands in for; beyond it
// the boxes come out of the fog as a hazy, darker and bluer silhouette and sink back into the fog colour with distance
// (the sky's own horizon, view.js), and their depth is squeezed just behind the fog, so the houses lost in it do not
// cut holes in the skyline. At night a sparse scatter of windows lights up with the city's own (night.js shares), in
// winter the roofs are white.
import {T} from './art.js'
import {G,onFrame,testApi,p,w,town,scene,camera} from './game.js'
import {windows} from './lit-windows.js'
import {cover} from './winter.js'
import {decode,pick,budget,REPICK,palette,RED_ROOF,glsl,BLUE,BLUE_OVER,HAZE,WINDOW,windowDensity,hole,groundIndex,COVER} from './skyline-rules.js'

const F=v=>(+v).toFixed(4)
const uniforms={skyNight:{value:0},skySnow:cover.snow,skyHole:{value:new T.Vector4()},skyGround:{value:budget(0).ground}}
// kind: 'boxes' (with windows), 'points' or 'ground' (vertex colours).
function look(kind){
  const win=kind==='boxes',flat=kind==='ground'
  const m=new T.MeshLambertMaterial({color:0xffffff,vertexColors:flat})
  m.defines={...(win?{SKY_WINDOWS:''}:{}),...(flat?{SKY_GROUND:''}:{}),...(kind==='points'?{SKY_POINTS:''}:{})}
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float fogFar;
attribute float skyRoof;
varying float vSkyDepth;varying float vSkyUp;varying float vSkyRoof;
#ifdef SKY_WINDOWS
varying vec3 vSkyFace;varying float vSkySeed;
#endif
varying vec2 vSkyAt;
${glsl}`).replace('#include <project_vertex>',`#include <project_vertex>
	vSkyDepth=-mvPosition.z;vSkyUp=step(.9,normal.y);vSkyRoof=skyRoof;
	// Beyond the fog's end the depth is squeezed along the ray: the same place on the screen, nearer in the depth.
	// (mvPosition itself stays, so the light and the cloud shadows, cloudshade.js, fall where the box really is.)
	if(vSkyDepth>fogFar){vec4 skyMv=mvPosition;skyMv.xyz*=skySqueeze(vSkyDepth,fogFar)/vSkyDepth;gl_Position=projectionMatrix*skyMv;}
#ifdef USE_INSTANCING
	vSkyAt=(modelMatrix*instanceMatrix[3]).xz; // a box or a spire is in the built tiles as a whole, by its middle
#else
	vSkyAt=(modelMatrix*vec4(transformed,1.)).xz;
#endif
#ifdef SKY_WINDOWS
	vec3 skyScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
	vSkyFace=vec3(abs(normal.x)>.5?position.z*skyScale.z:position.x*skyScale.x,position.y*skyScale.y,1.-vSkyUp);
	vSkySeed=fract(instanceMatrix[3].x*.01371+instanceMatrix[3].z*.02913)*61.+normal.x*2.+normal.z;
#endif`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float skyNight;uniform float skySnow;uniform vec4 skyHole;uniform float skyGround;
varying float vSkyDepth;varying float vSkyUp;varying float vSkyRoof;
#ifdef SKY_WINDOWS
varying vec3 vSkyFace;varying float vSkySeed;
#endif
varying vec2 vSkyAt;
${glsl}`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
	// In the built tiles the real houses and ground stand up to the fog's end; beyond it they are all fog colour and
	// these stand in for them, out of the fog as smoothly as anywhere else.
	if(vSkyDepth<fogFar&&all(greaterThan(vSkyAt,skyHole.xy))&&all(lessThan(vSkyAt,skyHole.zw)))discard;`).replace('#include <color_fragment>',`#include <color_fragment>
#ifdef SKY_GROUND
	// Land under snow in winter, not the sea.
	diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),skySnow*.8*step(vSkyRoof,.5));
#else
	// Roofs: red tiles on the old houses, grey felt on the flat ones; white under snow.
	if(vSkyUp>.5){
		diffuseColor.rgb=vSkyRoof>.5?vec3(.55,.12,.07):diffuseColor.rgb*.62;
		diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),skySnow*.85);
	}
#endif`).replace('#include <fog_fragment>',`
	// B1715: the land and the sea only pale into the fog (darkened they made a dark band at the horizon); the boxes
	// turn darker and bluer, the spires keep more of their colour.
#if defined(SKY_GROUND)
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(HAZE.land)},skyGround);
	vec3 skyAir=vec3(1.);
#else
#ifdef SKY_POINTS
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(HAZE.spire)},0.);
#else
	float skyH=skyHaze(vSkyDepth,fogNear,fogFar,${F(HAZE.base)},0.);
	// The shade sides take more of the haze (its own colour's darkness), so far boxes do not hover over the ground.
	float skyLit=skyH;
	if(vSkyDepth>fogFar)skyH=1.-(1.-skyH)*(1.-${F(HAZE.shade)}*(1.-smoothstep(.15,.6,dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)))));
#endif
	vec3 skyAir=mix(vec3(1.),vec3(${BLUE.map(F).join(',')}),smoothstep(fogFar,fogFar+${F(BLUE_OVER)},vSkyDepth));
#endif
	// B1253: the houses' aerial haze up to the fog's end (aerial.js, in the fog chunks), and the sky's colour in
	// this direction for the fog, so the skyline goes on where the real houses went into the haze. Beyond the fog's
	// end its own haze already counts the air up to there: together no more than the larger of the two.
	vec3 skyFog=fogColor;gl_FragColor.rgb*=skyAir;
	if(aerialTone.x>0.){
		float skyA=aerialTone.x*(1.-exp(-aerialDepth(vAerialWay,fogFar)));
		if(vSkyDepth>fogFar)skyH=max(0.,(skyH-skyA)/max(1.-skyA,1e-3));
		gl_FragColor.rgb=aerialHaze(gl_FragColor.rgb,vAerialWay,fogFar);skyFog=aerialSky(vAerialWay);
	}
	gl_FragColor.rgb=mix(gl_FragColor.rgb,skyFog,skyH);
#ifdef SKY_WINDOWS
	if(skyNight>0.&&vSkyFace.z>.5){
		vec2 cell=vSkyFace.xy/vec2(${F(WINDOW.bay)},${F(WINDOW.storey)}),id=floor(cell),f=fract(cell);
		float on=step(skyHash(vec3(id,vSkySeed)),skyNight)*step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.78)*step(.5,id.y);
		// A window smaller than a pixel would flicker: far off the wall glows with the share lit instead.
		on=mix(on,skyNight*.31,smoothstep(.3,.8,max(fwidth(cell.x),fwidth(cell.y))));
		gl_FragColor.rgb+=vec3(1.,.74,.42)*on*${F(WINDOW.lit)}*(1.-.7*skyLit*skyLit); // B1715: lights carry through the thinner part of the haze
	}
#endif`)
  }
  m.customProgramCacheKey=()=>'b1286-skyline-'+kind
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
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.name=name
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
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setAttribute('skyRoof',new T.Float32BufferAttribute(flag,1))
  geo.setIndex(index);geo.computeVertexNormals()
  // Only the cells round the camera are drawn (place(), skyline-rules.js groundIndex): the index is rewritten then.
  geo.setIndex(new T.BufferAttribute(new Uint32Array(index.length),1).setUsage(T.DynamicDrawUsage));geo.setDrawRange(0,0)
  const mesh=new T.Mesh(geo,look('ground'))
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.name='Kauge maapind';mesh.visible=false
  scene.add(mesh)
  return mesh
}

const colours=palette.map(h=>new T.Color().setHex(h))
let data=null,asked=false,boxes=null,points=null,land=null,windowsOn=false
const at={x:Infinity,z:Infinity,level:-1}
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
function place(){
  const level=G.quality||0,{max,windows:win,ground:reach}=budget(level)
  if(!boxes){
    boxes=instanced(boxGeometry(),look('boxes'),budget(0).max,'Kauge siluett')
    points=instanced(pointGeometry(),look('points'),Math.max(64,data.spires.n),'Kauged tornid')
    if(data.grounds.length)land=groundMesh(data.grounds)
  }
  const c=camera.position,chosen=pick(data,c.x,c.z,level)
  const e=boxes.instanceMatrix.array,roof=boxes.geometry.attributes.skyRoof.array,{x,z,w:W,d:D,a,h,ground,tone}=data.boxes
  let n=0
  for(const k of chosen.boxes.slice(0,max)){
    const cs=Math.cos(a[k]),sn=Math.sin(a[k]),o=n*16
    e[o]=cs*W[k];e[o+1]=0;e[o+2]=sn*W[k];e[o+3]=0
    e[o+4]=0;e[o+5]=h[k];e[o+6]=0;e[o+7]=0
    e[o+8]=-sn*D[k];e[o+9]=0;e[o+10]=cs*D[k];e[o+11]=0
    e[o+12]=x[k];e[o+13]=ground[k];e[o+14]=z[k];e[o+15]=1
    colours[(tone[k]&127)%colours.length].toArray(boxes.instanceColor.array,n*3)
    roof[n]=tone[k]&RED_ROOF?1:0
    n++
  }
  boxes.count=n
  const s=data.spires,pe=points.instanceMatrix.array
  let m=0
  for(const k of chosen.spires){
    const r=s.r[k],o=m*16
    pe.fill(0,o,o+16);pe[o]=r;pe[o+5]=s.top[k]-s.base[k];pe[o+10]=r
    pe[o+12]=s.x[k];pe[o+13]=s.ground[k]+s.base[k];pe[o+14]=s.z[k];pe[o+15]=1
    colours[(s.tone[k]&127)%colours.length].toArray(points.instanceColor.array,m*3)
    m++
  }
  points.count=m
  for(const mesh of [boxes,points]){
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=mesh.geometry.attributes.skyRoof.needsUpdate=true
  }
  if(land){
    const index=land.geometry.index,n=groundIndex(data.grounds,c.x,c.z,reach,index.array)
    land.geometry.setDrawRange(0,n);index.clearUpdateRanges?.();index.addUpdateRange?.(0,n);index.needsUpdate=true
  }
  windowsOn=win;uniforms.skyGround.value=reach
  Object.assign(at,{x:c.x,z:c.z,level})
}
// After the city's camera (view.js 500) and the debug flight (505), before the frame is drawn.
onFrame(506,()=>{
  const city=!!town&&p?.room==='city'&&!w?.game
  if(city&&!asked)load()
  const show=city&&!!data
  if(boxes){boxes.visible=points.visible=show&&boxes.count+points.count>0}
  if(land)land.visible=show
  if(!show)return
  const c=camera.position
  if((G.quality||0)!==at.level||Math.hypot(c.x-at.x,c.z-at.z)>REPICK)place()
  boxes.visible=points.visible=boxes.count+points.count>0
  // The tiles city.js keeps (round the player, or the debug flight): their square, where the real city stands.
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const t of town.tiles.values()){x0=Math.min(x0,t.x-150);z0=Math.min(z0,t.z-150);x1=Math.max(x1,t.x+150);z1=Math.max(z1,t.z+150)}
  if(x0<x1)uniforms.skyHole.value.set(x0,z0,x1,z1);else uniforms.skyHole.value.set(...hole(c.x,c.z))
  uniforms.skyNight.value=windowsOn?windowDensity({home:windows.home.value,office:windows.office.value}):0
})
testApi({skyline:{get loaded(){return !!data},get boxes(){return boxes?.count||0},get spires(){return points?.count||0},
  get ground(){return land?land.geometry.drawRange.count/3:0},get data(){return data},replace(){at.level=-1}}})
