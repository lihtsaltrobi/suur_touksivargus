// B1219: the clouds in the sky cast moving shadows on the town (cloudshade-rules.js). Their footprints are baked once
// into a texture of one cloud period (B2432: anew as they grow); every lit material looks it up where the sun comes in and takes that much of
// the sun away, so the patches drift over streets, roofs, cars and people with the clouds. Off in the minigames.
import {T} from './art.js'
import {bake,offset,depth,shadeAt,period,top} from './cloudshade-rules.js'
import {forecast} from './weather.js'
import {citySeconds} from './clock.js'
import {now} from './season.js'
import {onFrame,testApi,w,net,scene,camera} from './game.js'

const size=256,data=bake(size),STEP=.02
let baked=0
const map=new T.DataTexture(data,size,size,T.RedFormat,T.UnsignedByteType)
Object.assign(map,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearFilter,generateMipmaps:false,needsUpdate:true})
// x, z: where the town is in the texture, in metres; y: how dark; w: 1 / period. sun: the sun's way in the world, so
// only the sun is shaded and not the light of the wardrobe mirror (hair.js).
const shade={value:{x:0,y:0,z:0,w:1/period}},way={value:{x:0,y:1,z:0}},cloudMap={value:map}
// (Our own renderer has the clouds in its text of the lights: own/text.js.)
T.forWebGL(({ShaderChunk:C})=>{
  C.lights_pars_begin='uniform sampler2D cloudMap;\nuniform vec4 cloudShade;\nuniform vec3 cloudSun;\n'+C.lights_pars_begin
  C.lights_fragment_begin=C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
		if ( cloudShade.z > 0.0 && dot( ( vec4( directionalLight.direction, 0.0 ) * viewMatrix ).xyz, cloudSun ) > 0.998 ) {
			vec3 cloudAt = cameraPosition + ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz;
			if ( cloudAt.y < ${top.toFixed(1)} ) directLight.color *= 1.0 - cloudShade.z * texture2D( cloudMap, ( cloudAt.xz + cloudShade.xy ) * cloudShade.w ).r;
		}`)
})
// Shared by reference as in mist.js; the texture is copied per material but its pixels are uploaded once.
T.everywhere(({ShaderLib,UniformsLib})=>{for(const q of [UniformsLib.lights,...Object.values(ShaderLib).map(s=>s.uniforms).filter(u=>u.directionalLights)])Object.assign(q,{cloudMap,cloudShade:shade,cloudSun:way})})

let sun
const v=new T.Vector3()
export const cloudShadow={on:true,depth:0,offset:{x:0,z:0},
  // How much sun reaches the ground at x, z: 1 in the open, less under a cloud.
  at:(x,z)=>shadeAt(data,size,x,z,cloudShadow.offset,cloudShadow.depth)}
onFrame(525,()=>{
  sun??=scene?.children.find(o=>o.isDirectionalLight&&o.castShadow)
  if(!sun||!camera)return
  const indoors=!!w.game||!cloudShadow.on,seconds=citySeconds(net.now(),net.epoch),cloud=indoors?0:forecast(seconds,now.season).cloud
  cloudShadow.depth=depth({cloud,indoors})
  // (A change of the weather takes half a minute: a new one about each second of it.)
  if(!indoors&&Math.abs(cloud-baked)>STEP||cloud===0&&baked){baked=cloud;bake(size,cloud,data);map.needsUpdate=true}
  v.subVectors(sun.position,sun.target.position).normalize()
  cloudShadow.offset=offset(seconds,v)
  Object.assign(shade.value,{x:cloudShadow.offset.x,y:cloudShadow.offset.z,z:cloudShadow.depth})
  Object.assign(way.value,{x:v.x,y:v.y,z:v.z})
})
testApi({cloudShadow})
