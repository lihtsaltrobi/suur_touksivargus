// B1674: the light from behind (back-light-rules.js: the lit edge of people, animals and cars, the glow of leaves and cloth)
// under WebGPU, whose lighting is three.js's nodes and not the chunks that back-light.js patches. The text is the same one:
// here it gets the names of the sun's maps as webgpu-shadows.js keeps them, is translated, and stands after three.js's
// lights, only in the programs of materials that ask for it (BACK_LIT). Loaded by webgpu-patch.js only.
import {preprocess,translate} from './glsl-wgsl.js'
import {pars,light} from './back-light-rules.js'
import {pars as shadowPars} from './shadow-rules.js'

const edge=/float csmEdge\([^]*?\n\t\}/.exec(shadowPars)?.[0]
// maps: how many maps the sun has. A place that is no longer there says so at once.
export function edgesGlsl(maps){
  const put=(s,...pairs)=>{for(const [from,to] of pairs){if(!s.includes(from))throw new Error('webgpu-edges: '+from);s=s.replaceAll(from,to)}return s}
  const far=maps-1
  const functions=put(pars,
    // No mipmaps in the clouds' map, and WGSL lets nobody ask for a slope within a branch.
    ['texture2D( cloudMap, ( world.xz + cloudShade.xy ) * cloudShade.w )','textureLod( cloudMap, ( world.xz + cloudShade.xy ) * cloudShade.w, 0.0 )'],
    ['vDirectionalShadowCoord[ 0 ]','csmMatrix[ 0 ] * vec4( world + geometryNormal * mat3( viewMatrix ) * csmSet[ 0 ].x, 1.0 )'],
    ['directionalLights[ 0 ].direction * mat3( viewMatrix )','csmWay'],
    ['directionalShadowMatrix[ BACK_FAR ]',`csmMatrix[ ${far} ]`],
    ['directionalShadowMap[ 0 ]','csmMap0'],['directionalShadowMap[ BACK_FAR ]','csmMap'+far])
  const lit=put(light,['directionalLights[ 0 ].direction','( viewMatrix * vec4( csmWay, 0.0 ) ).xyz'],['directionalLights[ 0 ].color','sunColour'],['reflectedLight.directDiffuse','backLit'])
  return `uniform mat4 csmMatrix[ ${maps} ];
uniform vec4 csmSet[ ${maps} ];
uniform vec3 csmWay;
uniform vec3 sunColour;
uniform vec4 cloudShade;
uniform sampler2D cloudMap;
${[...new Set([0,far])].map(i=>`uniform sampler2DShadow csmMap${i};`).join('\n')}
${edge}
${functions}
void main() {
	vec3 backLit = vec3( 0.0 );
${lit}
}`
}
export const edgesWgsl=(maps,shadows=true)=>translate(preprocess(edgesGlsl(maps),{BACK_LIT:'',NUM_DIR_LIGHTS:'1',NUM_DIR_LIGHT_SHADOWS:String(maps),...(shadows?{USE_SHADOWMAP:'',SHADOWMAP_TYPE_PCF:''}:{})}),
  {prefix:'b',globals:{geometryPosition:'vec3',geometryNormal:'vec3',geometryViewDir:'vec3',viewMatrix:'mat4',cameraPosition:'vec3',diffuseColor:'vec4',roomIn:'float',backRim:'float',backThin:'float',backTight:'float',backTint:'vec3'}})

// From webgpu-patch.js: Part, uniformNode and pick are its own. Returns what its setupLights calls after three.js's lights:
// shade: the sun with its maps (webgpu-shadows.js).
export function backEdges(TSL,renderer,lights,backLight,{Part,uniformNode,pick}){
  const {expression,positionView,normalView,positionViewDirection,diffuseColor,cameraViewMatrix,cameraPosition}=TSL
  class Edge extends Part{
    static get type(){return 'EdgePart'}
    get prefix(){return 'b'}
    get part(){return 'edge'}
  }
  const programs=new Map(),nodes={}
  let of=null
  return (b,all,shade)=>{
    if(!shade||!/#define BACK_LIT/.test(b.material._patch?.text.fragment)||!all.some(n=>n.light===shade.sun))return
    const shadows=renderer.shadowMap.enabled
    let q=programs.get(shadows);if(!q)programs.set(shadows,q={fragment:edgesWgsl(shade.n,shadows)})
    if(!of){
      const {sun}=shade,colour=sun.color.clone()
      of={...shade.uniforms,backLight,cloudMap:lights.cloudMap,cloudShade:lights.cloudShade,sunColour:{get value(){return colour.copy(sun.color).multiplyScalar(sun.intensity)}}}
    }
    const t=q.fragment;for(const n in t.uniforms)nodes[n]??=uniformNode({uniforms:of,shared:of},n,t.uniforms[n])
    const own=(n,type)=>[type,()=>expression('g_'+n,type)]
    b.stack.addToStack(new Edge(q,'fragment',[0],pick(t,{geometryPosition:['vec3',positionView],geometryNormal:['vec3',normalView],geometryViewDir:['vec3',positionViewDirection],viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition],
      diffuseColor:['vec4',diffuseColor],roomIn:['float',()=>expression('n_roomIn','float')],backRim:own('backRim','float'),backThin:own('backThin','float'),backTight:own('backTight','float'),backTint:own('backTint','vec3')}),null,nodes))
    b.context.reflectedLight.directDiffuse.addAssign(expression('b_backLit','vec3'))
  }
}
