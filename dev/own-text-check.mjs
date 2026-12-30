// B2298: the programs of public/own/text.js in the game, on the real device. Goes to a few places with WebGPU as it is today, asks for
// a program for everything that is there (and for its shadow), has the device compile each and make its pipeline, and says every error
// and everything there is no program for. Then draws some of each kind into a small picture with three.js and with our program, and
// compares the numbers of the pixels.
//   node dev/own-text-check.mjs --url http://127.0.0.1:8653 [--spots a,b] [--room kasiino,hall] [--each 3] [--seed] [--texts folder]
// --control draws ours with the material's own numbers and the lights 3 % off: the comparisons must then fail, or they prove nothing.
// --seed writes public/own/seed.js from the names found: the places of the common block, the same in every run from the first visit on.
import {parseArgs} from 'node:util'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open,shoot,readSpots} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8653'},spots:{type:'string',default:'kesklinn-street,linnahall-shore,b1277-forest'},room:{type:'string',default:'kasiino'},each:{type:'string',default:'3'},seed:{type:'boolean',default:false},texts:{type:'string'},time:{type:'string',default:'13:00'},only:{type:'string'},control:{type:'boolean',default:false}}})
const {browser}=await launch({webgpu:true});let bad=0,shown=0
const say=(ok,t)=>{if(!ok)bad++;console.log((ok?'  ok   ':'  BAD  ')+t)}
try{
  // What the sun's maps read is only known inside webgpu-patch.js.
  const lent={newPage:async q=>{
    const page=await browser.newPage(q)
    await page.route(/\/webgpu-patch\.js/,async r=>{const a=await r.fetch(),t=await a.text(),b=t.replace('shade=sunShadows(W,renderer,parts);','renderer.shadeOfCheck=shade=sunShadows(W,renderer,parts);');if(b===t)throw Error('webgpu-patch.js: sunShadows is not where it was');await r.fulfill({response:a,body:b})})
    return page
  }}
  const opts={size:[960,600],time:o.time,season:'summer',weather:'clear',renderer:'webgpu',hud:false}
  const side=await open(lent,o.url,opts,'own-text'),{page}=side;side.name='own-text';page.setDefaultTimeout(600000)
  const dir='.debug/own-text';mkdirSync(dir,{recursive:true})
  await page.evaluate(inPage,{each:+o.each,only:o.only,control:o.control})
  const visit=async name=>{
    console.log(name);const {programs,wrong,missing,things,compared,errors}=await page.evaluate(()=>window.ownCheck())
    say(!missing.length,`${things} things, ${programs} new programs`+(missing.length?', none for:':''));for(const m of missing)console.log('         '+m)
    say(!wrong.length,'the device takes them'+(wrong.length?', but not:':''));for(const m of wrong)console.log('         '+m)
    for(const c of compared)if(c.seen||!c.ok){say(c.ok,c.text);if(c.picture){const f=join(dir,`apart${++shown}.png`);writeFileSync(f,Buffer.from(c.picture.split(',')[1],'base64'));console.log('         '+f)}}
    const blind=compared.filter(c=>!c.seen&&c.ok).map(c=>c.text.split(',')[0]);if(blind.length)console.log('  not seen from any side, so not compared: '+[...new Set(blind)].join('; '))
    for(const e of errors){bad++;console.log('  BAD  '+e)}
  }
  const all=readSpots().spots
  for(const n of o.spots.split(',').filter(Boolean)){const s=all.find(s=>s.name===n);if(!s)throw Error('no spot '+n);await shoot(side,[s],opts,'own',dir);await visit(n)}
  for(const id of o.room.split(',').filter(Boolean)){
    await page.evaluate(id=>{debug.flyMode(false);debug.freeze?.(false);if(id==='kasiino')test.casino?.make?.();const p=test.plugins.find(q=>q.id===id);if(!p)throw Error('no plugin '+id+': '+test.plugins.map(q=>q.id));test.enter(p)},id)
    await page.waitForTimeout(15000);await visit('room '+id)
  }
  const {kept,names,texts,stats}=await page.evaluate(()=>window.ownKept())
  console.log(`${stats.programs} programs of ${stats.texts} texts; common block: ${names.length} names, ${kept.many.length} that stand for several things: ${kept.many}`)
  if(o.texts){mkdirSync(o.texts,{recursive:true});for(const t of texts)writeFileSync(join(o.texts,t.name.replace(/[^\w-]+/g,'_').slice(0,60)+'.'+t.key+'.wgsl'),t.vertex+'\n// ---- pixels ----\n'+t.fragment)}
  if(o.seed){
    const file='public/own/seed.js',before=readFileSync(file,'utf8'),{SEED,MANY}=await import('../public/own/seed.js')
    const many=[...new Set([...MANY,...kept.many])].sort(),places=Object.fromEntries(Object.entries({...SEED,...kept.places}).filter(([n])=>!many.includes(n)).sort(([a],[b])=>a<b?-1:1))
    const rows=Object.entries(places).map(([n,q])=>`${n}:[${q}]`),lines=[];for(const r of rows){if(!lines.length||lines.at(-1).length+r.length>150)lines.push('  '+r);else lines.at(-1);if(lines.at(-1)!=='  '+r)lines[lines.length-1]+=','+r}
    writeFileSync(file,before.slice(0,before.indexOf('export const SEED'))+`export const SEED={\n${lines.join(',\n')}\n}\nexport const MANY=[${many.map(n=>`'${n}'`)}]\n`)
    console.log('written: '+file+', '+rows.length+' places')
  }
  if(side.errors.length)say(false,'page errors: '+side.errors.slice(0,5).join(' | '))
}finally{await browser.close()}
console.log(bad?bad+' wrong':'all good');process.exitCode=bad?1:0

async function inPage({each,only,control}){
  const T=await import('./vendor/three.module.min.js'),X=await import('./own/text.js'),{makeStore,layoutOf}=await import('./own/store.js')
  const renderer=test.renderer,device=renderer.backend.device,x=X.makeText(),store=makeStore(device),nameOf=(o,m)=>`${m.name||m.type}${o.name?' on '+o.name:''}${o.isInstancedMesh?' (many)':''}${o.isSkinnedMesh?' (bones)':''}`
  const seen=new Map(),failed=new Set(),done=new Map(),kinds=new Map()
  const lent=t=>{const q=renderer.backend.get(t);return q?.texture&&!q.texture.label?.includes('lost')?q:null}
  // Every scene drawn within a few pictures, and what it is drawn into.
  async function drawn(){
    const list=new Map(),render=renderer.render
    renderer.render=function(scene,camera){
      const target=this.getRenderTarget(),id=(scene.uuid)+(target?.texture?.uuid??'')
      if(!list.has(id))list.set(id,{scene,camera,target,tone:this.toneMapping,things:thingsOf(scene)})
      return render.call(this,scene,camera)
    }
    try{for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r))}finally{renderer.render=render}
    return [...list.values()]
  }
  function thingsOf(scene){const all=[];(function walk(o){if(!o.visible)return;if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.material&&o.geometry?.attributes?.position)all.push(o);for(const c of o.children)walk(c)})(scene);return all}
  const lightsOf=scene=>{const l={hemi:[],sun:[],point:[],spot:[],probe:[],ambient:[]};(function walk(o){if(!o.visible)return;if(o.isLight)(o.isHemisphereLight?l.hemi:o.isDirectionalLight?l.sun:o.isPointLight?l.point:o.isSpotLight?l.spot:o.isAmbientLight?l.ambient:l.probe).push(o);for(const c of o.children)walk(c)})(scene);return l}
  const passOf=(scene,target,tone)=>{const screen=!target||target.asScreen===true;return {kind:'colour',screen:!target,srgb:screen,tone,fog:scene.fog??null,lights:lightsOf(scene),shade:renderer.shadeOfCheck??null,shadows:renderer.shadowMap.enabled}}
  const squares=X.squares(()=>600,()=>1)

  // ---- a program's pipeline, by the lists it comes with ----
  const modules=new Map(),pipes=new Map()
  const visible=stage=>stage
  function layoutsOf(p){
    const block=visibility=>({visibility,buffer:{type:'uniform'}})
    const pictures=p.textures.flatMap(t=>[{binding:t.binding,visibility:visible(t.stage),texture:{sampleType:t.kind.startsWith('depth')?'depth':t.sampler===null?'unfilterable-float':'float',multisampled:t.kind==='depth-ms'}},...t.sampler?[{binding:t.binding+1,visibility:visible(t.stage),sampler:{type:t.sampler==='compare'?'comparison':'filtering'}}]:[]])
    return [[{binding:0,...block(3)},{binding:1,...block(3)}],pictures,[{binding:0,...block(3)}],...p.bones?[[{binding:0,...block(1)}]]:[]].map(entries=>device.createBindGroupLayout({entries}))
  }
  const topology=o=>o.isLineSegments?'line-list':o.isLine?'line-strip':'triangle-list'
  function moduleOf(code){let m=modules.get(code);if(!m)modules.set(code,m=device.createShaderModule({code}));return m}
  const blends={[T.NormalBlending]:['src-alpha','one-minus-src-alpha','one','one-minus-src-alpha'],[T.AdditiveBlending]:['src-alpha','one','one','one'],[T.MultiplyBlending]:['dst','one-minus-src-alpha','zero','one']}
  const factors={[T.ZeroFactor]:'zero',[T.OneFactor]:'one',[T.SrcColorFactor]:'src',[T.OneMinusSrcColorFactor]:'one-minus-src',[T.SrcAlphaFactor]:'src-alpha',[T.OneMinusSrcAlphaFactor]:'one-minus-src-alpha',[T.DstColorFactor]:'dst',[T.OneMinusDstColorFactor]:'one-minus-dst',[T.DstAlphaFactor]:'dst-alpha',[T.OneMinusDstAlphaFactor]:'one-minus-dst-alpha'}
  const ops={[T.AddEquation]:'add',[T.SubtractEquation]:'subtract',[T.ReverseSubtractEquation]:'reverse-subtract',[T.MinEquation]:'min',[T.MaxEquation]:'max'}
  const custom=m=>[m.blendSrc,m.blendDst,m.blendSrcAlpha??m.blendSrc,m.blendDstAlpha??m.blendDst].map(f=>factors[f]??(()=>{throw Error('blend factor '+f)})())
  function describe(p,o,m,{format=null,cull='none',shadow=false}={}){
    const bind=layoutsOf(p),buffers=p.attributes.map(a=>{const {stride}=layoutOf(X.sourceOf(a.name,o));return {arrayStride:stride,stepMode:a.each?'instance':'vertex',attributes:a.parts.map(q=>({format:q.format,offset:q.offset,shaderLocation:q.location}))}})
    const b=m.blending===T.CustomBlending?custom(m):m.transparent?m.premultipliedAlpha?['one','one-minus-src-alpha','one','one-minus-src-alpha']:blends[m.blending]:null
    return {bind,pipe:{layout:device.createPipelineLayout({bindGroupLayouts:bind}),vertex:{module:moduleOf(p.vertex),entryPoint:'main',buffers},
      ...p.fragment||!shadow?{fragment:{module:moduleOf(p.fragment),entryPoint:'main',targets:shadow?[]:[{format:format??'rgba16float',...b?{blend:{color:{srcFactor:b[0],dstFactor:b[1],operation:m.blending===T.CustomBlending?ops[m.blendEquation]:'add'},alpha:{srcFactor:b[2],dstFactor:b[3],operation:m.blending===T.CustomBlending?ops[m.blendEquationAlpha??m.blendEquation]:'add'}}}:{}}]}}:{},
      primitive:{topology:topology(o),cullMode:cull,...topology(o)==='line-strip'?{stripIndexFormat:'uint32'}:{}},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}}}
  }
  const why=async p=>{for(const code of [p.vertex,p.fragment])if(code){const i=await moduleOf(code).getCompilationInfo(),e=i.messages.filter(m=>m.type==='error');if(e.length)return e.slice(0,3).map(m=>`${m.lineNum}:${m.linePos} ${m.message} | ${code.split('\n')[m.lineNum-1]?.slice(Math.max(0,m.linePos-60),m.linePos+80)}`).join('\n             ')}return ''}
  window.ownCheck=async()=>{
    const out={programs:0,wrong:[],missing:[],things:0,compared:[],errors:[]},fresh=[]
    const ask=(o,m,scene,pass,extra)=>{
      const label=nameOf(o,m)+(pass.kind==='shadow'?' in the shadow':'')
      let p;try{p=x.programOf(m,o,scene,pass)}catch(e){const t=label+': '+e.message;if(!failed.has(t)){failed.add(t);out.missing.push(t+(/^own\/text/.test(e.message)?'':' '+(e.stack||'').split('\n').slice(1,4).map(s=>s.trim().replace(/https?:\/\/[^/]+/,'')).join(' < ')))}return null}
      if(!seen.has(p.key)){seen.set(p.key,{p,name:label});fresh.push({p,o,m,label,shadow:pass.kind==='shadow'})}
      return p
    }
    const scenes=await drawn(),city=scenes.reduce((a,b)=>b.things.length>(a?.things.length??-1)?b:a,null)
    for(const s of scenes){
      if(s.scene.isShadowStage)continue
      const pass=passOf(s.scene,s.target,s.tone);out.things+=s.things.length
      const over=s.scene.overrideMaterial
      for(let o of s.things){
        if(o.isPoints){if(!o.material.isPointsMaterial)continue;o=squares(o)}
        for(const m of over?[over]:Array.isArray(o.material)?o.material:[o.material]){
          if(!m||m.visible===false)continue
          const p=ask(o,m,s.scene,pass)
          if(p&&o.castShadow&&!m.isShaderMaterial)ask(o,m,s.scene,{kind:'shadow',lights:null})
          if(p&&s===city){const k=kindOf(o,m);if(!kinds.has(k))kinds.set(k,[]);const l=kinds.get(k);if(l.length<12&&!(o.isInstancedMesh&&!o.count)&&!l.some(q=>q.p===p))l.push({o,m,p,s})}
        }
      }
    }
    for(let i=0;i<fresh.length;i+=6)await Promise.all(fresh.slice(i,i+6).map(async({p,o,m,label,shadow})=>{
      device.pushErrorScope('validation');let made,e=null
      try{made=device.createRenderPipelineAsync(describe(p,o,m,{shadow}).pipe)}catch(x){e=x}
      const v=device.popErrorScope();try{await made}catch(x){e=x}
      const s=await v;if(e||s){const t=await why(p);out.wrong.push(label+': '+(t||(e??s).message.slice(0,700)))}else done.set(p.key,true)
    }))
    out.programs=fresh.length
    if(city)for(const [k,l] of kinds)for(const q of l)if(!q.told&&(l.shown??0)<each&&(!only||k.includes(only))){q.told=true;if(!done.has(q.p.key))continue;try{const c=await compare(k,q);if(c.some(r=>r.seen))l.shown=(l.shown??0)+1;out.compared.push(...c)}catch(e){out.compared.push({ok:false,text:k+' '+nameOf(q.o,q.m)+': '+(e.stack||e).toString().slice(0,500)})}}
    return out
  }
  const kindOf=(o,m)=>m.type.replace('Material','')+(m._patch?' patched':'')+(o.isInstancedMesh?' many':'')+(o.isSkinnedMesh?' bones':'')+(m.transparent?' see-through':'')+(m.alphaTest>0?' cut':'')

  // ---- the same thing with both ----
  const SIZE=64,targets={}
  // Of a few ways to look at it the one that shows the most; of many things one that has a size.
  const ways=[[1.3,.9,1.1],[-1.3,.9,-1.1],[1.3,.4,-1.1],[-1.3,.4,1.1],[.1,1.9,.1],[.05,.1,1.8],[.05,.1,-1.8],[1.8,.1,.05],[-1.8,.1,.05],[.1,-1.8,.1]]
  const eyeAt=(o,cam,way,close)=>{
    const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere,m=o.matrixWorld.clone();if(o.isInstancedMesh){const i=new T.Matrix4();for(let k=0;k<o.count;k++){o.getMatrixAt(k,i);if(i.determinant()!==0&&i.getMaxScaleOnAxis()>1e-4)break}m.multiply(i)}
    const c=s.center.clone().applyMatrix4(m);let r=Math.min(400,Math.max(.05,s.radius*m.getMaxScaleOnAxis()))
    r*=close;cam.position.set(c.x+r*way[0],c.y+r*way[1],c.z+r*way[2]);cam.near=Math.max(.02,r*.05);cam.far=r*6+50;cam.lookAt(c);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  // Where in the picture (-1..1) a figure's corners are, worked out here from its bones: tells which of two pictures is right.
  function cornersOf(o,cam){
    const v=new T.Vector3(),b=[1,1,-1,-1],n=o.geometry.attributes.position.count
    for(let i=0;i<n;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);if(-v.z<cam.near)continue;v.applyMatrix4(cam.projectionMatrix);if(Math.abs(v.x)>1||Math.abs(v.y)>1)continue;b[0]=Math.min(b[0],v.x);b[1]=Math.min(b[1],v.y);b[2]=Math.max(b[2],v.x);b[3]=Math.max(b[3],v.y)}
    return b.map(q=>+q.toFixed(2))
  }
  function spanOf(V){let q=[SIZE,SIZE,-1,-1];for(let i=0;i<SIZE*SIZE;i++)if(V[4*i+3]){const x=i%SIZE,y=i/SIZE|0;q=[Math.min(q[0],x),Math.min(q[1],y),Math.max(q[2],x),Math.max(q[3],y)]}return [2*q[0]/SIZE-1,1-2*(q[3]+1)/SIZE,2*(q[2]+1)/SIZE-1,1-2*q[1]/SIZE].map(v=>+v.toFixed(2))}
  async function compare(kind,{o,m,p,s}){
    const cam=new T.PerspectiveCamera(50,1);cam.coordinateSystem=renderer.coordinateSystem;const out=[];let best=0,way=ways[0],close=1
    look:for(const nearer of [1,.3])for(const w of ways){
      eyeAt(o,cam,w,nearer);const stage=new T.Scene();stage.fog=s.scene.fog;stage.userData=s.scene.userData;stage.children=Object.values(lightsOf(s.scene)).flat()
      const pass=passOf(stage,{},s.tone),a=await draw(x.programOf(m,o,stage,pass),o,m,stage,pass,cam,1);let n=0;for(let i=0;i<a.length;i+=4)if(a[i]||a[i+1]||a[i+2]||a[i+3])n++
      if(n>best){best=n;way=w;close=nearer}if(n>1200)break look
    }
    eyeAt(o,cam,way,close)
    for(const screen of [false,true]){
      const target=targets[screen]??=Object.assign(new T.RenderTarget(SIZE,SIZE,{type:T.HalfFloatType,samples:0,generateMipmaps:false}),{asScreen:screen})
      const stage=new T.Scene();stage.matrixWorldAutoUpdate=false;stage.fog=s.scene.fog;stage.userData=s.scene.userData
      const lamps=lightsOf(s.scene);stage.children=[...Object.values(lamps).flat(),o]
      const was={target:renderer.getRenderTarget(),tone:renderer.toneMapping,clear:renderer.autoClear,culled:o.frustumCulled}
      const pass=passOf(stage,target,s.tone)
      const colour=new T.Color();let alpha,theirs,ours,program,corners
      // The game goes on drawing in between, so all is set each time and put back.
      const with_=()=>{was.target=renderer.getRenderTarget();was.tone=renderer.toneMapping;was.clear=renderer.autoClear;renderer.getClearColor(colour);alpha=renderer.getClearAlpha();was.material=o.material;was.seen=o.visible
        o.visible=true;o.skeleton?.update() // (the game hides things and moves the bones in between; both are drawn from the bones as they are now)
        o.frustumCulled=false;o.material=m;renderer.toneMapping=s.tone;renderer.autoClear=true;renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.render(stage,cam)}
      const without=()=>{renderer.setRenderTarget(was.target);renderer.toneMapping=was.tone;renderer.autoClear=was.clear;renderer.setClearColor(colour,alpha);o.frustumCulled=was.culled;o.material=was.material;o.visible=was.seen}
      // Its program is made beside the picture: until it is there the thing is left out.
      for(let i=0;i<60;i++){const {held}=test.patient??{};try{with_()}finally{without()}if(i&&test.patient?.held===held)break;await new Promise(r=>setTimeout(r,250))}
      try{with_();program=x.programOf(m,o,stage,pass);ours=draw(program,o,m,stage,pass,cam,renderer.toneMappingExposure);corners=o.isSkinnedMesh?cornersOf(o,cam):null}finally{without()}
      theirs=renderer.readRenderTargetPixelsAsync(target,0,0,SIZE,SIZE);ours=await ours;theirs=await theirs
      const half=v=>{const s=v&0x8000?-1:1,e=v>>10&31,f=v&1023;return s*(e===0?f/2**24:e===31?NaN:2**(e-15)*(1+f/1024))}
      const val=a=>a instanceof Uint16Array?Float32Array.from(a,half):Float32Array.from(a),A=val(theirs),B=val(ours)
      const mean=[0,0,0,0];let any=0,cover=0,cover2=0,worst=0,sum=0,far=0,nan=0;const at=[]
      for(let i=0;i<A.length;i+=4){
        const a=A.slice(i,i+4),b=B.slice(i,i+4),ca=a.some(v=>v!==0),cb=b.some(v=>v!==0);if(ca)cover++;if(cb)cover2++
        if(b.some(v=>v!==v)&&!a.some(v=>v!==v)){nan++;continue}
        if(!ca&&!cb)continue
        const d=Math.max(...a.map((v,k)=>Math.abs(v-b[k])/Math.max(1,Math.abs(v))));sum+=d;if(d>worst){worst=d;at.splice(0,2,[...a].map(v=>+v.toFixed(3)),[...b].map(v=>+v.toFixed(3)))}
        if(d>.002)far++;if(d>0)any++;for(let k=0;k<4;k++)mean[k]+=a[k]
      }
      const n=Math.max(cover,cover2),ok=!nan&&(n===0||far/n<.005&&sum/n<.0002)
      let picture=null
      if(!ok){ // both beside each other, theirs first
        const c=document.createElement('canvas');c.width=2*SIZE;c.height=SIZE;const q=c.getContext('2d'),im=q.createImageData(2*SIZE,SIZE)
        for(const [k,v] of [[0,A],[1,B]])for(let i=0;i<SIZE*SIZE;i++)for(let j=0;j<4;j++)im.data[4*((i/SIZE|0)*2*SIZE+k*SIZE+i%SIZE)+j]=j===3?255:255*v[4*i+j]
        q.putImageData(im,0,0);picture=c.toDataURL()
      }
      out.push({ok,seen:n>0,picture,text:`${kind}: ${nameOf(o,m)}, ${screen?'as the screen':'linear'}: ${cover}/${cover2} pixels, colour ${mean.map(v=>+(v/Math.max(1,n)).toFixed(3))}, ${any} not the same: by ${(sum/Math.max(1,n)).toExponential(1)}, most ${worst.toFixed(4)}, ${far} apart${nan?', '+nan+' not a number':''}${ok?'':' theirs '+at[0]+' ours '+at[1]+' '+program.key+(corners?` corners by hand ${corners} theirs ${spanOf(A)} ours ${spanOf(B)}`:'')}${n?'':' (nothing seen)'}`})
    }
    return out
  }
  const buffer=(data,usage)=>{const b=device.createBuffer({size:Math.max(256,Math.ceil(data.byteLength/16)*16),usage:usage|8});device.queue.writeBuffer(b,0,data);return b}
  const arrays=new WeakMap()
  async function draw(p,o,m,scene,pass,camera,exposure){
    // three.js puts another array (32 bits for 16) in an attribute when it first sends it, and tells nobody: what our store has is old then.
    for(const {name} of p.attributes){const q=X.sourceOf(name,o),a=(q.data??q).array;if(arrays.has(q)&&arrays.get(q)!==a)store.lost();arrays.set(q,a)}
    const eye={camera,scene,renderer:{toneMappingExposure:exposure}},commons=new Float32Array(4*X.ROOM)
    x.enter(pass,eye);x.write(commons)
    if(control)for(let i=4*154;i<4*194;i++)commons[i]*=1.03
    const own=new Float32Array(p.own.size);X.fillHead(own,0,o.matrixWorld);X.fillOwn(p,own,0,o,m,eye);if(control)for(let i=X.HEAD;i<own.length;i++)own[i]*=1.03
    const cam=X.fillCamera(new Float32Array(X.CAMERA.size),camera,SIZE,SIZE)
    const blocks=[[buffer(cam,64),buffer(commons,64)],null,[buffer(own,64)]]
    if(p.bones){const b=new Float32Array(16*p.bones);b.set(o.skeleton.boneMatrices.subarray(0,b.length));blocks.push([buffer(b,64)])}
    const pictures=p.textures.flatMap(t=>{
      const image=t.read(m,o),of=image&&lent(image),{view}=of?{view:of.texture.createView(t.kind==='2d'&&of.texture.depthOrArrayLayers>1?{dimension:'2d',arrayLayerCount:1}:{})}:store.texture(image)
      return [{binding:t.binding,resource:view},...t.sampler?[{binding:t.binding+1,resource:store.sampler(image)}]:[]]
    })
    const make=()=>device.createTexture({size:[SIZE,SIZE],format:'rgba16float',usage:16|1}),colour=make(),depth=device.createTexture({size:[SIZE,SIZE],format:'depth24plus',usage:16})
    const g=o.geometry,sides=m.side===T.DoubleSide?m.transparent&&m.forceSinglePass===false?['front','back']:['none']:m.side===T.BackSide?['front']:['back']
    device.pushErrorScope('validation')
    const e=device.createCommandEncoder(),r=e.beginRenderPass({colorAttachments:[{view:colour.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    for(const cull of sides){
      const {bind,pipe}=describe(p,o,m,{cull:o.isLine?'none':o.isSprite?'none':cull});pipe.depthStencil.depthWriteEnabled=m.depthWrite;pipe.depthStencil.depthCompare=m.depthTest?'less-equal':'always'
      r.setPipeline(device.createRenderPipeline(pipe))
      bind.forEach((layout,i)=>r.setBindGroup(i,device.createBindGroup({layout,entries:i===1?pictures:blocks[i].map((b,binding)=>({binding,resource:{buffer:b}}))})))
      p.attributes.forEach((a,i)=>r.setVertexBuffer(i,store.buffer(X.sourceOf(a.name,o),a.name.startsWith('instance')?o:g)))
      const n=o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1,groups=Array.isArray(o.material)?[]:[],from=g.drawRange.start,most=(g.index??g.attributes.position).count,len=Math.min(g.drawRange.count,most-from)
      if(g.index){r.setIndexBuffer(buffer(Uint32Array.from(g.index.array),16),'uint32');r.drawIndexed(len,n,from)}else r.draw(len,n,from)
    }
    r.end();const row=SIZE*8+(256-SIZE*8%256)%256,back=device.createBuffer({size:row*SIZE,usage:1|8});e.copyTextureToBuffer({texture:colour},{buffer:back,bytesPerRow:row},[SIZE,SIZE]);store.flush?.();device.queue.submit([e.finish()]);store.end?.()
    const bad=await device.popErrorScope();if(bad)throw Error(bad.message.slice(0,600))
    await back.mapAsync(1);const raw=new Uint16Array(back.getMappedRange()),all=new Uint16Array(SIZE*SIZE*4);for(let y=0;y<SIZE;y++)all.set(raw.subarray(y*row/2,y*row/2+SIZE*4),y*SIZE*4);back.destroy();colour.destroy();depth.destroy();return all
  }
  window.ownKept=()=>({kept:x.kept(),names:x.commons.entries.map(e=>e.name),stats:x.stats,texts:[...seen.values()].map(({p,name})=>({name,key:p.key,vertex:p.vertex,fragment:p.fragment}))})
}
