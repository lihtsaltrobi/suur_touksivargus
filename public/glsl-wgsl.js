// B1674: the GLSL of our material patches as WGSL. The patches (onBeforeCompile) stay written once, in GLSL; under
// WebGPU webgpu-patch.js collects them and this file translates them. Pure (text in, text out), so it is tested in
// Node. It is loaded only together with the WebGPU renderer. It is not a general GLSL compiler: it knows what the
// patches use and throws on the rest, naming it, so a new patch that needs more fails in tests/webgpu-patch.test.mjs.
//
// Every name of the GLSL gets the prefix g_ (or another, for two translations in one shader), so nothing meets a WGSL keyword or a name three.js makes. The outermost
// variables of main() become module variables: the parts of main (see SPLIT) and the nodes around them share them.
// A uniform is written @u{name}, a texture @t{name}, its sampler @s{name}; the bridge puts three.js's names there.

import {finish} from './build-steps.js'
export const SPLIT='SECTION_SPLIT'
const vec=/^([biu]?)vec([234])$/,mat=/^mat([234])$/
const baseOf={'':'float',b:'bool',i:'int',u:'uint'},scalarW={float:'f32',int:'i32',uint:'u32',bool:'bool'}
const size=t=>vec.test(t)?+vec.exec(t)[2]:1
const base=t=>{const m=vec.exec(t);return m?baseOf[m[1]]:t}
const vecOf=(b,n)=>n===1?b:({float:'',bool:'b',int:'i',uint:'u'})[b]+'vec'+n
const arrayOf=/^(.+)\[(\d+)\]$/
export function wgslType(t){
  if(scalarW[t])return scalarW[t]
  let m=vec.exec(t);if(m)return `vec${m[2]}<${scalarW[baseOf[m[1]]]}>`
  m=mat.exec(t);if(m)return `mat${m[1]}x${m[1]}<f32>`
  m=arrayOf.exec(t);if(m)return `array<${wgslType(m[1])},${m[2]}>`
  if(t==='sampler2D')return 'texture_2d<f32>'
  throw new Error('GLSL type '+t)
}
const types=new Set(['void','float','int','uint','bool','vec2','vec3','vec4','ivec2','ivec3','ivec4','uvec2','uvec3','uvec4','bvec2','bvec3','bvec4','mat2','mat3','mat4','sampler2D','sampler2DShadow'])
const skipWords=new Set(['highp','mediump','lowp','precise'])

// The value of a constant expression in numbers: '1&&(3>=2)'. Worked out here: the game's own page may not run code made
// from text (Content-Security-Policy in deploy/Caddyfile), so Function() failed there, and only there (rob's phone, 25 December).
const ranks=[['||'],['&&'],['==','!='],['<=','>=','<','>'],['+','-'],['*','/','%']]
const does={'||':(a,b)=>+(!!a||!!b),'&&':(a,b)=>+(!!a&&!!b),'==':(a,b)=>+(a===b),'!=':(a,b)=>+(a!==b),'<=':(a,b)=>+(a<=b),'>=':(a,b)=>+(a>=b),'<':(a,b)=>+(a<b),'>':(a,b)=>+(a>b),'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'%':(a,b)=>a%b}
export function sum(text){
  const t=text.match(/\d+\.?\d*|\.\d+|&&|\|\||[=!<>]=|[-+*/%<>!()]|\S/g)||[];let at=0
  const wrong=()=>{throw new Error('not a constant: '+text)}
  const one=()=>{
    const w=t[at++]
    if(w==='!')return +!one()
    if(w==='-')return -one()
    if(w==='+')return one()
    if(w==='('){const v=level(0);if(t[at++]!==')')wrong();return v}
    const n=Number(w);if(w===undefined||Number.isNaN(n))wrong()
    return n
  }
  const level=k=>{
    if(k===ranks.length)return one()
    let v=level(k+1)
    while(ranks[k].includes(t[at])){const f=does[t[at++]];v=f(v,level(k+1))}
    return v
  }
  const v=level(0);if(at<t.length)wrong()
  return v
}

// #define, #ifdef, #ifndef, #if, #elif, #else, #endif, with the defines three.js sets for the material.
export function preprocess(src,defines={}){
  const d=new Map(Object.entries(defines).map(([k,v])=>[k,String(v===true||v===undefined?'':v)])),out=[],stack=[]
  const live=()=>stack.every(s=>s.on)
  const test=e=>{
    let s=e.replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g,(_,a,b)=>d.has(a??b)?'1':'0')
    for(let i=0;i<4;i++)s=s.replace(/[A-Za-z_]\w*/g,n=>d.has(n)?d.get(n)||'0':'0')
    return !!sum(s)
  }
  for(const line of src.replace(/\/\*[^]*?\*\//g,' ').split('\n')){
    const m=/^\s*#\s*(\w+)\s*(.*?)\s*$/.exec(line.replace(/\/\/.*$/,''))
    if(!m){if(live())out.push(line);continue}
    const [,word,rest]=m,top=stack.at(-1)
    if(word==='ifdef'||word==='ifndef'||word==='if'){
      const on=live()&&(word==='if'?test(rest):d.has(rest)===(word==='ifdef'))
      stack.push({on,done:on,outer:live()})
    }else if(word==='elif'){const on=top.outer&&!top.done&&test(rest);top.on=on;top.done||=on}
    else if(word==='else'){top.on=top.outer&&!top.done;top.done=true}
    else if(word==='endif')stack.pop()
    else if(!live())continue
    else if(word==='define'){
      const k=/^(\w+)(\()?\s*(.*)$/.exec(rest);if(k[2])throw new Error('#define with arguments: '+rest)
      d.set(k[1],k[3])
    }else if(word==='undef')d.delete(rest)
    else if(word==='include')throw new Error('unresolved '+line.trim())
    else if(!['pragma','extension'].includes(word))throw new Error('#'+word)
  }
  let s=out.join('\n')
  for(const [k,v] of d)if(v!=='')s=s.replace(new RegExp('\\b'+k+'\\b','g'),v)
  return s
}

const tokenRe=/\s+|\/\/[^\n]*|(0[xX][\da-fA-F]+[uU]?|\d+[uU](?![\w.])|(?:\d+\.\d*|\.\d+|\d+(?=[eE]))(?:[eE][+-]?\d+)?f?|\d+)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|[-+*/%&|^]=|[-+*/%<>=!&|^~?:;,.(){}[\]])/gy
export function tokens(src){
  const out=[];tokenRe.lastIndex=0
  while(tokenRe.lastIndex<src.length){
    const at=tokenRe.lastIndex,m=tokenRe.exec(src)
    if(!m)throw new Error('GLSL text: '+src.slice(at,at+30))
    if(m[1]!==undefined)out.push({k:'n',v:m[1]});else if(m[2]!==undefined){if(!skipWords.has(m[2]))out.push({k:'w',v:m[2]})}
    else if(m[3]!==undefined)out.push({k:'o',v:m[3]})
  }
  return out
}

const same=['abs','sign','floor','ceil','fract','sqrt','exp','exp2','log','log2','sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','radians','degrees','normalize','saturate','round','trunc','transpose']
const spread={min:'min',max:'max',clamp:'clamp',step:'step',pow:'pow',atan:'atan2'}
const compare={lessThan:'<',lessThanEqual:'<=',greaterThan:'>',greaterThanEqual:'>=',equal:'==',notEqual:'!='}
const constants={PI:'3.141592653589793',PI2:'6.283185307179586',PI_HALF:'1.5707963267948966',RECIPROCAL_PI:'0.3183098861837907',RECIPROCAL_PI2:'0.15915494309189535',EPSILON:'1e-6'}
const helpers={
  mod:(t,G)=>`fn ${G}l_mod_${t}(x:${wgslType(t)},y:${wgslType(t)})->${wgslType(t)}{return x-y*floor(x/y);}`,
  // WGSL leaves smoothstep with falling edges undefined; the patches use it, as every GLSL driver computes it.
  smoothstep:(t,G)=>`fn ${G}l_smoothstep_${t}(a:${wgslType(t)},b:${wgslType(t)},x:${wgslType(t)})->${wgslType(t)}{let t=clamp((x-a)/(b-a),${wgslType(t)}(0.),${wgslType(t)}(1.));return t*t*(3.-2.*t);}`,
  mat3of4:(_,G)=>`fn ${G}l_mat3of4(m:mat4x4<f32>)->mat3x3<f32>{return mat3x3<f32>(m[0].xyz,m[1].xyz,m[2].xyz);}`,
  // B1676: a picture drawn into a render target has its top row first in WebGPU, its bottom row in GLSL.
  up:(_,G)=>`fn ${G}l_up(uv:vec2<f32>)->vec2<f32>{return vec2<f32>(uv.x,1.-uv.y);}`,
  row:(_,G)=>`fn ${G}l_row(p:vec2<i32>,s:vec2<u32>)->vec2<i32>{return vec2<i32>(p.x,i32(s.y)-1-p.y);}`,
  dot:(_,G)=>`fn ${G}l_dot(uv:vec2<f32>,s:vec2<u32>)->vec2<i32>{let z=vec2<f32>(s);return vec2<i32>(clamp(floor(vec2<f32>(uv.x,1.-uv.y)*z),vec2<f32>(0.),z-1.));}`,
  lit:(_,G)=>`fn ${G}l_lit(t:texture_depth_2d,s:sampler_comparison,p:vec3<f32>)->f32{return textureSampleCompareLevel(t,s,vec2<f32>(p.x,1.-p.y),p.z);}`,
  near:(_,G)=>`fn ${G}l_near(t:texture_2d<f32>,uv:vec2<f32>)->vec4<f32>{let s=vec2<f32>(textureDimensions(t));return textureLoad(t,vec2<i32>(min(fract(uv)*s,s-1.)),0);}`
}

// src: preprocessed GLSL with one void main(). stage: 'vertex' or 'fragment'. globals: {name:type} the bridge fills or
// reads (attributes, gl_ names, three.js's own variables). near: textures without a sampler (nearest both ways).
// pictures (B1676): what a full-screen pass reads: {name:'picture'|'depth'}, drawn into a render target, so the other way up;
// a depth has one number and no sampler. A sampler2DShadow is always such a one, compared by its sampler.
// B1982: translating(): the same by one declaration, or one statement of main(), after the other, with a pause after each: the text of a
// house's wall takes 4 to 14 ms.
export const translate=(...of)=>finish(translating(...of))
export function* translating(src,{stage='fragment',globals={},near=[],pictures={},prefix='g'}={}){
  const G=prefix+'_'
  const tk=tokens(src),uniforms={},attributes={},varyings={},used=new Set(),written=new Set(),moduleOut=[],needs=new Map(),functions=new Map()
  let p=0,temp=0,depth=0,inMain=false,before=[],after=[]
  const top=new Map(),scopes=[top],names=new Set(),parts=[]
  for(const [n,t] of Object.entries(globals))top.set(n,{c:G+n,t,kind:'global',n})
  for(const [n,v] of Object.entries(constants))if(!top.has(n))top.set(n,{c:v,t:'float',kind:'const'})
  const peek=(o=0)=>tk[p+o]?.v,is=v=>tk[p]?.v===v,fail=m=>{throw new Error(`GLSL ${m} near: ${tk.slice(Math.max(0,p-12),p+6).map(t=>t.v).join(' ')}`)}
  const take=v=>{if(v!==undefined&&tk[p]?.v!==v)fail('wants '+v);return tk[p++]?.v},maybe=v=>is(v)&&(p++,true)
  const need=(h,t='')=>{const k=h+t;if(!needs.has(k))needs.set(k,helpers[h](t,prefix))}
  const find=n=>{for(let i=scopes.length-1;i>=0;i--){const v=scopes[i].get(n);if(v)return v}}
  const module=n=>{let c=G+n;for(let i=2;names.has(c);i++)c=`${G}${n}_${i}`;names.add(c);return c}
  for(const n of Object.keys(globals))names.add(G+n)

  const cast=(e,b)=>base(e.t)===b?e.c:`${wgslType(vecOf(b,size(e.t)))}(${e.c})`
  const widen=(e,n,b=base(e.t))=>size(e.t)===n?cast(e,b):`${wgslType(vecOf(b,n))}(${cast(e,b)})`
  const field=(e,s)=>{
    const m=arrayOf.exec(e.t);if(m){if(s==='length')return {c:m[2],t:'int'};fail('field of an array')}
    if(!/^([xyzw]{1,4}|[rgba]{1,4}|[stpq]{1,4})$/.test(s)||!vec.test(e.t))fail(`field .${s} of ${e.t}`)
    const f=[...s].map(c=>'xyzw'['xyzw'.includes(c)?'xyzw'.indexOf(c):'rgba'.includes(c)?'rgba'.indexOf(c):'stpq'.indexOf(c)]).join('')
    return {c:`${e.c}.${f}`,t:vecOf(base(e.t),f.length),of:e,f,root:e.root}
  }
  const construct=(t,a)=>{
    const W=wgslType(t)
    if(scalarW[t])return {c:`${W}(${size(a[0].t)>1?a[0].c+'.x':a[0].c})`,t}
    const m=mat.exec(t)
    if(m){
      if(a.length===1&&t==='mat3'&&a[0].t==='mat4'){need('mat3of4');return {c:`${prefix}l_mat3of4(${a[0].c})`,t}}
      if(a.length===1&&a[0].t===t)return a[0]
      if(a.length===1)fail(`${t}(${a[0].t})`)
      return {c:`${W}(${a.map(e=>cast(e,'float')).join(',')})`,t}
    }
    const n=size(t),b=base(t)
    if(a.length===1){const s=size(a[0].t);return s===1?{c:`${W}(${cast(a[0],b)})`,t}:s===n?{c:cast(a[0],b),t}:s>n?{c:cast({c:`${a[0].c}.${'xyzw'.slice(0,n)}`,t:vecOf(base(a[0].t),n)},b),t}:fail(`${t}(${a[0].t})`)}
    let left=n;const c=[]
    for(const e of a){if(left<=0)fail(t+' has too many parts');const s=size(e.t);c.push(s>left?cast({c:`${e.c}.${'xyzw'.slice(0,left)}`,t:vecOf(base(e.t),left)},b):cast(e,b));left-=s}
    if(left>0)fail(t+' has too few parts')
    return {c:`${W}(${c.join(',')})`,t}
  }
  const sampler=e=>e.sampler??fail('a texture is wanted')
  const seen=(picture,c)=>({c:picture==='depth'?`vec4<f32>(${c},0.,0.,1.)`:c,t:'vec4'})
  function sample(name,a){
    const {t,s,near:plain,picture,shadow}=sampler(a[0]),uv=a[1].c
    if(shadow){need('lit');return {c:`${prefix}l_lit(${t},${s},${uv})`,t:'float'}}
    if(picture&&(plain||picture==='depth')){need('dot');return seen(picture,`textureLoad(${t},${prefix}l_dot(${uv},textureDimensions(${t})),0)`)}
    // No mipmaps, so no slope either: WGSL lets nobody ask for it within a branch.
    if(picture){need('up');return {c:`textureSampleLevel(${t},${s},${prefix}l_up(${uv}),0.)`,t:'vec4'}}
    if(plain){need('near');return {c:`${prefix}l_near(${t},${uv})`,t:'vec4'}}
    if(name==='textureGrad')return {c:`textureSampleGrad(${t},${s},${uv},${a[2].c},${a[3].c})`,t:'vec4'}
    if(/Lod/.test(name)||stage==='vertex')return {c:`textureSampleLevel(${t},${s},${uv},${a[2]?.c??'0.'})`,t:'vec4'}
    if(a[2])return {c:`textureSampleBias(${t},${s},${uv},${a[2].c})`,t:'vec4'}
    return {c:`textureSample(${t},${s},${uv})`,t:'vec4'}
  }
  function call(name,a){
    if(types.has(name))return construct(name,a)
    const list=functions.get(name)
    if(list){
      const f=list.find(f=>f.params.length===a.length&&f.params.every((q,i)=>q.t===a[i].t));if(!f)fail(`no ${name}(${a.map(e=>e.t)})`)
      const args=f.params.flatMap((q,i)=>{
        if(q.t==='sampler2D'){const s=sampler(a[i]);if(s.near||s.picture||s.shadow)fail('a nearest texture or a picture as an argument');return [s.t,s.s]}
        if(!q.out)return [a[i].c]
        const tmp='o_'+ ++temp;before.push(`var ${tmp}:${wgslType(q.t)}=${a[i].c};`);after.push(store(a[i],tmp));return ['&'+tmp]
      })
      return {c:`${f.c}(${args.join(',')})`,t:f.t,call:true}
    }
    const t=a[0]?.t,n=Math.max(...a.map(e=>size(e.t))),b=a.length?base(t):'float'
    if(same.includes(name)&&a.length===1)return {c:`${name}(${a[0].c})`,t}
    if(spread[name])return {c:`${spread[name]}(${a.map(e=>widen(e,n,b)).join(',')})`,t:vecOf(b,n)}
    if(name==='mod'||name==='smoothstep'){const v=vecOf('float',n);need(name,v);return {c:`${prefix}l_${name}_${v}(${a.map(e=>widen(e,n,'float')).join(',')})`,t:v}}
    if(name==='mix'){
      const m=Math.max(size(a[0].t),size(a[1].t),size(a[2].t)),v=vecOf(b,m)
      return base(a[2].t)==='bool'?{c:`select(${widen(a[0],m)},${widen(a[1],m)},${a[2].c})`,t:v}:{c:`mix(${widen(a[0],m)},${widen(a[1],m)},${widen(a[2],m)})`,t:v}
    }
    if(compare[name])return {c:`(${a[0].c}${compare[name]}${a[1].c})`,t:vecOf('bool',n)}
    if(name==='any'||name==='all')return {c:`${name}(${a[0].c})`,t:'bool'}
    if(name==='not')return {c:`(!${a[0].c})`,t}
    if(name==='dot'||name==='distance')return {c:n===1?(name==='dot'?`(${a[0].c}*${a[1].c})`:`abs(${a[0].c}-${a[1].c})`):`${name}(${a[0].c},${a[1].c})`,t:'float'}
    if(name==='length')return {c:n===1?`abs(${a[0].c})`:`length(${a[0].c})`,t:'float'}
    if(name==='cross'||name==='reflect'||name==='refract')return {c:`${name}(${a.map(e=>e.c).join(',')})`,t}
    if(name==='inversesqrt')return {c:`inverseSqrt(${a[0].c})`,t}
    if(name==='dFdx'||name==='dFdy'||name==='fwidth'){if(stage==='vertex')fail(name+' in a vertex shader');return {c:name==='dFdx'?`dpdx(${a[0].c})`:name==='dFdy'?`(-dpdy(${a[0].c}))`:`fwidth(${a[0].c})`,t}}
    if(name==='packHalf2x16')return {c:`pack2x16float(${a[0].c})`,t:'uint'}
    if(name==='unpackHalf2x16')return {c:`unpack2x16float(${a[0].c})`,t:'vec2'}
    if(name==='floatBitsToUint')return {c:`bitcast<${wgslType(vecOf('uint',n))}>(${a[0].c})`,t:vecOf('uint',n)}
    if(/^texture(2D|Lod|Grad|2DLodEXT)?$/.test(name))return sample(name,a)
    if(name==='texelFetch'&&sampler(a[0]).picture){const {t,picture}=sampler(a[0]);need('row');return seen(picture,`textureLoad(${t},${prefix}l_row(${a[1].c},textureDimensions(${t})),0)`)}
    if(name==='texelFetch')return {c:`textureLoad(${sampler(a[0]).t},${a[1].c},${a[2].c})`,t:'vec4'}
    if(name==='textureSize'&&sampler(a[0]).picture)return {c:`vec2<i32>(textureDimensions(${sampler(a[0]).t}))`,t:'ivec2'}
    if(name==='textureSize')return {c:`vec2<i32>(textureDimensions(${sampler(a[0]).t},${a[1].c}))`,t:'ivec2'}
    // Into a render target the picture stays linear; on the screen the text brings its own (webgpu-patch.js encode).
    if(name==='linearToOutputTexel')return a[0]
    if(name==='pow2')return {c:`pow(${a[0].c},${widen({c:'2.',t:'float'},n)})`,t}
    fail('function '+name)
  }
  const args=()=>{const a=[];take('(');if(!maybe(')')){do a.push(assign());while(maybe(','));take(')')}return a}
  function primary(){
    const t=tk[p++];if(!t)fail('ends early')
    if(t.k==='n'){
      if(/^0x/i.test(t.v)||/^\d+u?$/i.test(t.v))return {c:t.v.toLowerCase(),t:/u$/i.test(t.v)?'uint':'int'}
      let v=t.v.replace(/f$/,'');if(v.startsWith('.'))v='0'+v
      return {c:v,t:'float',lit:true}
    }
    if(t.v==='('){const e=expression();take(')');return {c:`(${e.c})`,t:e.t}}
    if(t.k!=='w')fail('token '+t.v)
    if(t.v==='true'||t.v==='false')return {c:t.v,t:'bool'}
    if(types.has(t.v)){
      if(maybe('[')){let n=is(']')?null:+take();take(']');const a=args();n??=a.length;return {c:`array<${wgslType(t.v)},${n}>(${a.map(e=>e.c).join(',')})`,t:`${t.v}[${n}]`}}
      return call(t.v,args())
    }
    const v=find(t.v)
    if(is('(')&&!(v&&v.kind!=='const'))return call(t.v,args())
    if(!v)fail('unknown name '+t.v)
    if(v.kind==='global')used.add(v.n)
    if(v.sampler)return {c:t.v,t:v.t,sampler:v.sampler}
    return {c:v.c,t:v.t,root:v,pad:v.kind==='uniform'&&arrayOf.test(v.t)}
  }
  function postfix(){
    let e=primary()
    for(;;){
      if(maybe('.')){
        const s=take()
        if(s==='length'&&is('(')){take('(');take(')')}
        e=field(e,s)
      }else if(maybe('[')){
        const i=expression();take(']');const m=arrayOf.exec(e.t),el=m?m[1]:mat.test(e.t)?'vec'+mat.exec(e.t)[1]:base(e.t)
        // three.js pads every element of a uniform array to 16 bytes.
        e={c:`${e.c}[${i.c}]${e.pad&&size(el)<4&&!mat.test(el)?'.'+'xyzw'.slice(0,size(el)):''}`,t:el,root:e.root}
      }else if(is('++')||is('--')){const o=take();written.add(e.root?.n);return {c:`${e.c}${o}`,t:e.t,step:true}}
      else return e
    }
  }
  function unary(){
    if(is('++')||is('--')){const o=take(),e=unary();written.add(e.root?.n);return {c:`${e.c}${o}`,t:e.t,step:true}}
    if(is('-')||is('!')||is('~')){const o=take(),e=unary();return {c:`(${o}${e.c})`,t:e.t}}
    if(maybe('+'))return unary()
    return postfix()
  }
  const level=[['||'],['^^'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>='],['<<','>>'],['+','-'],['*','/','%']]
  function join(o,a,b){
    if(o==='&&'||o==='||')return {c:`(${a.c}${o}${b.c})`,t:'bool'}
    if(o==='^^')return {c:`(${a.c}!=${b.c})`,t:'bool'}
    if(o==='==')return {c:size(a.t)>1?`all(${a.c}==${b.c})`:`(${a.c}==${b.c})`,t:'bool'}
    if(o==='!=')return {c:size(a.t)>1?`any(${a.c}!=${b.c})`:`(${a.c}!=${b.c})`,t:'bool'}
    if('<>=='.includes(o[0])&&o!=='<<'&&o!=='>>')return {c:`(${a.c}${o}${b.c})`,t:'bool'}
    if(o==='<<'||o==='>>')return {c:`(${a.c}${o}${cast(b,'uint')})`,t:a.t}
    let t
    if(mat.test(a.t)||mat.test(b.t)){
      if(o==='/')return {c:`(${a.c}*(1./${b.c}))`,t:a.t}
      t=vec.test(a.t)?a.t:vec.test(b.t)?b.t:mat.test(a.t)?a.t:b.t
    }else{
      if(base(a.t)!==base(b.t))fail(`${a.t} ${o} ${b.t}`)
      if(size(a.t)>1&&size(b.t)>1&&a.t!==b.t)fail(`${a.t} ${o} ${b.t}`)
      t=size(a.t)>=size(b.t)?a.t:b.t
      // WGSL has no bits of a vector with those of one number.
      if('&|^'.includes(o)&&size(a.t)!==size(b.t))return {c:`(${widen(a,size(t))}${o}${widen(b,size(t))})`,t}
    }
    return {c:`(${a.c}${o}${b.c})`,t}
  }
  function binary(l=0){
    if(l===level.length)return unary()
    let e=binary(l+1)
    while(tk[p]?.k==='o'&&level[l].includes(peek())){const o=take();e=join(o,e,binary(l+1))}
    return e
  }
  function ternary(){
    const e=binary();if(!maybe('?'))return e
    const a=assign();take(':');const b=assign();if(a.t!==b.t)fail(`${a.t} : ${b.t}`)
    return {c:`select(${b.c},${a.c},${e.c})`,t:a.t}
  }
  // What stores the value (WGSL text) in e, a swizzle one part at a time.
  function store(e,value){
    if(!e.root)fail('cannot be assigned')
    if(e.root.kind==='uniform'||e.root.kind==='const')fail('assigns a constant')
    if(e.root.n)written.add(e.root.n)
    if(!e.f||e.f.length===1)return `${e.c}=${value};`
    const s='s_'+ ++temp;return `{let ${s}=${value};${[...e.f].map((f,i)=>`${e.of.c}.${f}=${s}.${'xyzw'[i]};`).join('')}}`
  }
  function assign(){
    const e=ternary(),o=peek();if(!/^([-+*/%&|^]|<<|>>)?=$/.test(o??''))return e
    take();const v=assign();if(v.stored)fail('a chain of assignments')
    const r=o==='='?v:join(o.slice(0,-1),e,v)
    if(r.t!==e.t)fail(`${e.t} ${o} ${v.t}`)
    return {c:store(e,r.c),t:e.t,stored:true}
  }
  function expression(){let e=assign();while(is(',')){if(!e.stored)fail('comma');take();const n=assign();e={c:e.c+text(n),t:n.t,stored:true}}return e}
  const text=e=>e.stored?e.c:e.step?e.c+';':e.call?(e.t==='void'?`${e.c};`:`_=${e.c};`):`_=${e.c};`
  const flush=s=>{const r=before.join('')+s+after.join('');before=[];after=[];return r}
  function declare(constant=false){
    const t=take(),out=[]
    do{
      const n=take();let type=t
      if(maybe('[')){type=`${t}[${is(']')?0:+take()}]`;take(']')}
      let v=null;if(maybe('=')){v=assign();if(type.endsWith('[0]'))type=v.t;if(v.t!==type)fail(`${type} ${n} = ${v.t}`)}
      const hoist=scopes.length===1||(inMain&&depth===1)
      if(hoist&&constant&&v&&arrayOf.test(type)){const c=module(n);moduleOut.push(`const ${c}:${wgslType(type)}=${v.c};`);scopes.at(-1).set(n,{c,t:type,kind:'const'});continue}
      if(hoist){
        const c=module(n);scopes.at(-1).set(n,{c,t:type,kind:'private',n})
        // Outside main() the value goes into the declaration.
        if(scopes.length===1){moduleOut.push(`var<private> ${c}:${wgslType(type)}${v?'='+v.c:''};`);continue}
        moduleOut.push(`var<private> ${c}:${wgslType(type)};`);out.push(`${c}=${v?v.c:wgslType(type)+'()'};`)
      }else{scopes.at(-1).set(n,{c:G+n,t:type,kind:'local'});out.push(`var ${G}${n}:${wgslType(type)}${v?'='+v.c:''};`)}
    }while(maybe(','))
    return out.join('')
  }
  const isDeclaration=()=>types.has(peek())&&tk[p+1]?.k==='w'
  function simple(){
    if(is('const')){take();return flush(declare(true))}
    if(isDeclaration())return flush(declare())
    return flush(text(expression()))
  }
  function block(){
    if(!is('{'))return `{${statement()}}`
    take('{');scopes.push(new Map());depth++
    let s='';while(!is('}'))s+=statement()+'\n';take('}')
    scopes.pop();depth--;return `{${s}}`
  }
  const inner=()=>{scopes.push(new Map());depth++;const s=block();depth--;scopes.pop();return s}
  function statement(){
    if(maybe(';'))return ''
    if(is('{'))return block()
    const w=peek()
    if(w===SPLIT){take();take(';');if(depth!==1||!inMain)fail('split inside a block');parts.push('');return '\u0000'}
    if(w==='if'){
      take();take('(');const c=expression();take(')');const head=before.join('');if(after.length)fail('out argument in a condition');before=[]
      let s=`${head}if(${c.c})${inner()}`;if(maybe('else'))s+=is('if')?`else{${statement()}}`:`else${inner()}`
      return s
    }
    if(w==='for'){
      take();take('(');scopes.push(new Map());depth++
      const a=is(';')?'':simple();take(';');const c=is(';')?'':expression().c;take(';');const s=is(')')?'':text(expression());take(')')
      const body=block();depth--;scopes.pop()
      return `{${a}for(;${c};${s.replace(/;$/,'')})${body}}`
    }
    if(w==='while'){take();take('(');const c=expression();take(')');return `while(${c.c})${inner()}`}
    if(w==='return'){take();const e=is(';')?null:expression();take(';');if(after.length)fail('out argument in a return');return flush(e?`return ${e.c};`:'return;')}
    if(w==='break'||w==='continue'||w==='discard'){take();take(';');return w+';'}
    const s=simple();take(';');return s
  }
  function functionOf(t,n){
    take('(');const params=[];scopes.push(new Map())
    if(is('void'))take()
    let head=''
    const from=p;let q=p;while(tk[q].v!==')')q++
    let end=q,open=0;do{end++;if(tk[end].v==='{')open++;if(tk[end].v==='}')open--}while(open)
    const changed=name=>{for(let i=q;i<end;i++)if(tk[i].v===name&&tk[i-1].v!=='.'){let j=i+1;while(tk[j].v==='.'||tk[j].v==='['){if(tk[j].v==='.')j+=2;else{while(tk[j].v!==']')j++;j++}}if(/^([-+*/%&|^]|<<|>>)?=$|^\+\+$|^--$/.test(tk[j].v)||tk[i-1].v==='++'||tk[i-1].v==='--')return true}return false}
    const list=[]
    p=from
    while(!maybe(')')){
      let out=false;while(['in','out','inout','const'].includes(peek())){if(/out/.test(take()))out=true}
      const pt=take(),name=take();maybe(',')
      params.push({t:pt,out})
      if(pt==='sampler2D'){list.push(`${G}${name}:texture_2d<f32>`,`${G}${name}_s:sampler`);scopes.at(-1).set(name,{t:pt,sampler:{t:G+name,s:`${G}${name}_s`}})}
      else if(out){list.push(`${G}${name}:ptr<function,${wgslType(pt)}>`);scopes.at(-1).set(name,{c:`(*${G}${name})`,t:pt,kind:'local'})}
      else if(changed(name)||outArgument(name,q,end)){list.push(`i_${name}:${wgslType(pt)}`);head+=`var ${G}${name}=i_${name};`;scopes.at(-1).set(name,{c:G+name,t:pt,kind:'local'})}
      else{list.push(`${G}${name}:${wgslType(pt)}`);scopes.at(-1).set(name,{c:G+name,t:pt,kind:'local'})}
    }
    const c=module(n);if(!functions.has(n))functions.set(n,[]);functions.get(n).push({c,t,params})
    const body=block();scopes.pop()
    moduleOut.push(`fn ${c}(${list.join(',')})${t==='void'?'':'->'+wgslType(t)}{${head}${body.slice(1)}`)
  }
  // A parameter handed on as an out argument has to be a variable as well.
  const outArgument=(name,q,end)=>{for(let i=q;i<end;i++)if(functions.get(tk[i].v)?.some(f=>f.params.some(x=>x.out))&&tk.slice(i,Math.min(end,i+60)).some(t=>t.v===name))return true;return false}
  function* outside(){
    if(maybe(';'))return
    if(is('precision')){while(!maybe(';'))p++;return}
    while(['flat','smooth','centroid'].includes(peek()))take()
    const w=peek()
    if(w==='uniform'||w==='attribute'||w==='varying'||w==='in'||w==='out'){
      take();const t=take()
      do{
        const n=take();let type=t;if(maybe('[')){const e=expression();type=`${t}[${sum(e.c)}]`;take(']')}
        if(w==='uniform'){
          uniforms[n]=type
          top.set(n,t==='sampler2D'||t==='sampler2DShadow'?{t,kind:'uniform',sampler:{t:`@t{${n}}`,s:`@s{${n}}`,near:near.includes(n),picture:pictures[n],shadow:t==='sampler2DShadow'}}:{c:`@u{${n}}`,t:type,kind:'uniform'})
        }else{
          const kind=w==='varying'||w===(stage==='fragment'?'in':'out')?varyings:attributes;kind[n]=type
          if(top.get(n)?.kind!=='global')top.set(n,{c:G+n,t:type,kind:'global',n}),names.add(G+n)
        }
      }while(maybe(','))
      take(';');return
    }
    if(w==='const'){take();declare(true);take(';');return}
    if(types.has(w)&&tk[p+1]?.k==='w'&&tk[p+2]?.v==='('){
      const t=take(),n=take()
      if(n!=='main'){functionOf(t,n);return}
      take('(');maybe('void');take(')');inMain=true;parts.push('')
      let s='';take('{');scopes.push(new Map());depth++;while(!is('}')){s+=statement()+'\n';yield}take('}');scopes.pop();depth--;inMain=false // block()
      // The first part sits before the first mark, and so on.
      const cut=s.split('\u0000');cut.forEach((c,i)=>parts[i]=c.trim());return
    }
    if(types.has(w)){declare();take(';');return}
    fail('at the top')
  }
  yield;while(p<tk.length){yield* outside();yield}
  // The globals that are used, or that a varying or an attribute declares.
  const all={...globals,...attributes,...varyings},declared=[...used].filter(n=>all[n])
  const code=[...declared.map(n=>`var<private> ${G}${n}:${wgslType(all[n])};`),...needs.values(),...moduleOut].join('\n')
  const usedUniforms={},whole=code+parts.join('\n')
  for(const [n,t] of Object.entries(uniforms))if(whole.includes(`@u{${n}}`)||whole.includes(`@t{${n}}`))usedUniforms[n]=t
  return {code,parts,uniforms:usedUniforms,attributes,varyings,used,written}
}

// Where the varyings go: four floats to a vec4, so that a material with many patches stays under the 16 varyings a
// WebGPU device lets through. [{name,type,slot,at,size}], in the order given.
export function packVaryings(list){
  const free=[],out=[]
  for(const [name,type] of [...list].sort((a,b)=>size(b[1])-size(a[1]))){
    const n=size(type);if(base(type)!=='float'||mat.test(type))throw new Error('varying '+type)
    let slot=free.findIndex(f=>f>=n);if(slot<0)slot=free.push(4)-1
    out.push({name,type,slot,at:4-free[slot],size:n});free[slot]-=n
  }
  return {slots:free.length,list:out}
}
