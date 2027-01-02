// B1255: low mist (mist-rules.js). The fog chunks every lit, basic and sprite material and the sea share get a
// layer whose density falls with height above the lowest ground around the camera; its four numbers and its colour
// are one shared uniform, set here once a frame. Off indoors and in the minigames (w.game).
import {T} from './art.js'
import {strength,layer,bedOf,ring,ease,mornings,openOf,openness,HOUSES} from './mist-rules.js'
import {forecast} from './weather.js'
import {citySeconds,daylightAt,dayMs,cityEpoch} from './clock.js'
import {classAt} from './landcover-rules.js'
import {now} from './season.js'
import {seaMaterial} from './sea.js'
import {onFrame,testApi,G,w,net,town,scene,camera} from './game.js'

const fog={value:{x:0,y:0,z:6,w:0}},tint={value:{x:.8,y:.82,z:.85}}
T.everywhere(({ShaderChunk:C,ShaderLib,UniformsLib})=>{
  C.fog_pars_vertex=C.fog_pars_vertex.replace('varying float vFogDepth;','varying float vFogDepth;\n\tvarying float vFogY;')
  C.fog_vertex=C.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;\n\tvFogY = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );')
  C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;\n\tvarying float vFogY;\n\tuniform vec4 heightFog;\n\tuniform vec3 mistColor;')
  C.fog_fragment=C.fog_fragment.replace('\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`\tif ( heightFog.x > 0.0 ) {
\t\tfloat mistFrom = max( cameraPosition.y - heightFog.y, 0.0 ) / heightFog.z, mistTo = max( vFogY - heightFog.y, 0.0 ) / heightFog.z;
\t\tfloat mistMean = abs( mistTo - mistFrom ) < 1e-3 ? exp( - mistFrom ) : ( exp( - mistFrom ) - exp( - mistTo ) ) / ( mistTo - mistFrom );
\t\tgl_FragColor.rgb = mix( gl_FragColor.rgb, mistColor, heightFog.w * ( 1.0 - exp( - heightFog.x * vFogDepth * mistMean ) ) );
\t}
\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`)
  // Shared by reference: a uniform's plain-object value is copied as it is, so one write reaches every material.
  for(const s of Object.values(ShaderLib))if(s.uniforms.fogColor){s.uniforms.heightFog=fog;s.uniforms.mistColor=tint}
  Object.assign(UniformsLib.fog,{heightFog:fog,mistColor:tint})
})
Object.assign(seaMaterial.uniforms,{heightFog:fog,mistColor:tint})

const was={x:0,z:0},silver=new T.Color().setRGB(.835,.859,.886),c=new T.Color()
export const mist={on:true,strength:0,base:null,want:{strength:0,base:null,open:0},open:null,uniform:fog.value,color:tint.value,sampled:-1}
onFrame(524,dt=>{
  if(!scene?.fog||!camera)return
  const indoors=!!w.game||!mist.on,f=indoors?null:forecast(citySeconds(net.now(),net.epoch),now.season)
  mist.want.strength=indoors?0:strength({minutes:G.minutes,season:now.season,cloud:f.cloud,rain:f.rain,snow:!!f.snow,
    open:mist.open??0,morning:mornings(Math.floor((net.now()-(net.epoch??cityEpoch))/dayMs))})
  const t=G.elapsed??0,{x,z}=camera.position
  // Who is somewhere else at once does not watch the mist of the last place turn into this one's.
  if(Math.abs(x-was.x)+Math.abs(z-was.z)>400)mist.base=mist.open=mist.want.base=null
  was.x=x;was.z=z
  if(!indoors&&town&&(t-mist.sampled>.5||mist.want.base==null)){
    mist.sampled=t
    const open=[]
    const beds=ring.map(([dx,dz])=>{
      const t=town.current(x+dx,z+dz);if(!t)return NaN
      // (Over water it lies on the water, not on the bed.)
      const h=town.height(x+dx,z+dz),level=town.waterUnder(x+dx,z+dz)?.level,wet=level>h+.05
      open.push(openOf(classAt(t.cover,t.x-150,t.z-150,x+dx,z+dz),wet,(t.solids?.length??0)<HOUSES));return wet?level:h
    })
    mist.want.open=openness(open);mist.want.base=bedOf(beds,mist.want.open)
  }
  mist.strength=indoors?0:ease(mist.strength,mist.want.strength,dt,3)
  mist.base=ease(mist.base,mist.want.base,dt,8);mist.open=ease(mist.open,mist.want.open,dt,8)
  Object.assign(fog.value,mist.base==null||mist.strength<.002?{x:0,w:0}:layer(mist.strength,mist.base,mist.open??0))
  // Paler than the far fog by day and at dawn, a lamp-lit grey at night.
  // (B2432: in the screen's own values, as the fog chunk mixes: fogColor is turned into them by the renderer, this is not. Handed over linear it was a dull dark grey.)
  c.copy(scene.fog.color).convertLinearToSRGB().lerp(silver,.3-.12*(1-daylightAt(G.minutes)))
  Object.assign(tint.value,{x:c.r,y:c.g,z:c.b})
},{turn:true})
testApi({mist})
