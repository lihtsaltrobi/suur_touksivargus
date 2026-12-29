// B1674: the numbers that every program of the city reads (the camera, the sun, the fog, the haze, the wet, the season…), once.
// three.js gives each program its own copy of them, one for the corners and one for the pixels: 42 programs in the centre
// kept some 32 numbers each up to date and sent them anew in every picture, 88 buffers, a third of the time the city's
// drawing took. Here they stand in one block of 512 × 4 numbers. Each has its place in it (placeOf), the programs read it
// there, and what has changed goes to the card in one piece, once for each picture drawn.
// So nothing of a program itself is left to look after ("calm"): three.js went over the first thing of each program in every
// picture for its sake, all its numbers, buffers and textures. Now only a thing that has changed itself is gone over.
export const ROOM=512
const SIZE={float:1,vec2:1,vec3:1,vec4:1,color:1,mat4:4}
const CAMERA={
  cameraViewMatrix:c=>c.matrixWorldInverse,cameraProjectionMatrix:c=>c.projectionMatrix,
  cameraPosition:(c,v)=>v.setFromMatrixPosition(c.matrixWorld),
}
const NAMES=Object.keys(CAMERA)

// Where a number stands goes by its name, not by who came first: the programs' texts are then the same on each visit, and the
// browser finds those it compiled the last time.
export function hash(name){let h=2166136261;for(let i=0;i<name.length;i++)h=Math.imul(h^name.charCodeAt(i),16777619);return h>>>0}
// B1982: but two names may want one place, some numbers have a second name in another program, others the same name or none. Who came
// first decided then after all, and some twenty programs were compiled anew on each visit, in the middle of a drive. So the places of
// the last visits are kept: a number asks for its own by any of its names (list), and nobody else is given it while others are free.
// A name's second number is 'name#2', and so on.
export function table(room=ROOM,fixed=12,kept={}){
  const held=new Array(room).fill(false);held.fill(true,0,fixed)
  let by=Object.entries(kept??{}).filter(([,at])=>Number.isInteger(at)&&at>=fixed&&at<room);if(by.length>room*.75)by=[]
  const known=new Map(by),own=new Set(known.values()),count=new Map()
  const nth=name=>{const n=(count.get(name)||0)+1;count.set(name,n);return n>1?name+'#'+n:name}
  const place=(...names)=>{
    const list=names.map(nth);let at=-1
    for(const n of list){const k=known.get(n);if(k!==undefined&&!held[k]){at=k;break}}
    for(let pass=0;at<0&&pass<2;pass++)for(let k=0,i=hash(list[0]);k<room;k++,i++)if(!held[i%room]&&(pass||!own.has(i%room))){at=i%room;break}
    if(at<0)return -1
    held[at]=true;own.add(at);for(const n of list)known.set(n,at)
    return at
  }
  // Another name of a number that has its place already.
  place.also=(name,at)=>{if(known.has(name)||at<0)return false;known.set(name,at);return true}
  place.kept=()=>Object.fromEntries(known)
  return place
}
const KEPT='gpuPlaces',before=()=>{try{return JSON.parse(localStorage.getItem(KEPT)||'{}')}catch{return {}}}
// How a program reads it. text: the block's name there.
export function read(text,at,type){
  if(type==='mat4')return `mat4x4<f32>(${[0,1,2,3].map(i=>`${text}[${at+i}]`).join()})`
  return `${text}[${at}]${{float:'.x',vec2:'.xy',vec3:'.xyz',color:'.xyz',vec4:''}[type]}`
}
// Writes a value to its place; false when nothing changed.
export function put(data,at,type,v){
  const i=at*4
  if(v===undefined||v===null)return false
  if(type==='float')return set(data,i,+v)
  let changed=false
  if(type==='mat4'){const e=v.elements;for(let k=0;k<16;k++)if(set(data,i+k,e[k]))changed=true}
  else if(v.isColor||v.r!==undefined){if(set(data,i,v.r))changed=true;if(set(data,i+1,v.g))changed=true;if(set(data,i+2,v.b))changed=true}
  else{if(set(data,i,v.x))changed=true;if(set(data,i+1,v.y))changed=true;if(type!=='vec2'&&set(data,i+2,v.z))changed=true;if(type==='vec4'&&set(data,i+3,v.w))changed=true}
  return changed
}
function set(data,i,n){n=Math.fround(n);if(data[i]===n||n!==n)return false;data[i]=n;return true}

// A thing drawn for the first time shares its program with others, and its pictures began as those of whoever the program was
// made for: three.js took them to the card, bound them, and only then looked which ones the thing itself has. The first
// owner may be long gone, with its square of the city: its picture was made on the card once more and never let go (or
// refused, where paper.js had emptied its canvas). So the thing's own are put in place before.
export function ownPictures(bindings,textures){
  const init=bindings._init
  bindings._init=function(group){
    const other=group.bindings.filter(b=>b.textureNode&&b.texture!==b.textureNode.value)
    for(const b of other)b.texture=b.textureNode.value
    init.call(this,group)
    for(const b of other){b.version=b.texture.version;b.generation=textures.get(b.texture).generation}
  }
}

// Whether the programs that read this texture have to bind another one than the last time (was: what is kept of it). New content
// in the same texture (the walls' light, the sheet of the signs: some times a second in a drive) is only taken to the card:
// what is bound stays, and so do the recordings of the whole city (webgpu-bundles.js).
const way=t=>[t.magFilter,t.minFilter,t.wrapS,t.wrapT,t.anisotropy,t.compareFunction].join()
// What is known of a texture when the first program that reads it is built: that is no other texture yet. (It counted as one, so each new
// program with a picture of its own had the whole city drawn three.js's way and recorded anew, in every third picture of a drive
// through new places.) It may not be on the card yet: young.
export const begun=(t,textures)=>t?{t,version:t.version,generation:textures.get(t).generation,way:way(t),young:true}:{}
export function anew(t,was,textures){
  const target=t.isRenderTargetTexture||t.isDepthTexture||t.isFramebufferTexture||t.isStorageTexture
  let other=was.t!==t
  if(!other&&was.version===t.version&&was.generation===textures.get(t).generation)return false
  const now=way(t)
  if(was.version!==t.version){if(target||was.way!==now)other=true;else if(!other)textures.updateTexture(t)}
  const {generation}=textures.get(t);if(was.generation!==generation&&!(was.young&&was.generation===undefined))other=true
  was.t=t;was.version=t.version;was.generation=generation;was.way=now;was.young=false
  return other
}

// B1982: whether a thing's geometry has other corners than when it was drawn last. three.js asks for the versions only: a longer set
// put in the place of the old one (both of version 0) was taken for the same, so the old buffers stayed bound and the number of
// corners was the new set's: the card refused the whole picture. o: three.js's render object; its lists are made again.
export function otherCorners(o){
  const {geometry}=o,p=geometry.attributes.position,x=geometry.index
  if(o.drawnPoints===p&&o.drawnIndex===x)return false
  o.drawnPoints=p;o.drawnIndex=x;o.attributes=o.attributesId=o.vertexBuffers=null
  return true
}

// known(node): the name of a number that all programs share, or null. shared(node): an array that they share.
// picture(node): a texture that they share. idle(node): an update that has nothing to do for a thing that has not changed.
export function commons(W,renderer,{known,shared,picture,idle,passes,keep=true}){
  const nodes=renderer._nodes,bindings=renderer._bindings,{backend}=renderer
  const data=new Float32Array(ROOM*4),block=new W.BufferNode(data,'vec4',ROOM).setGroup(W.TSL.renderGroup)
  const place=table(ROOM,12,keep?before():{});let writing=0
  const write_=()=>{if(keep&&!writing)writing=setTimeout(()=>{writing=0;try{localStorage.setItem(KEPT,JSON.stringify(place.kept()))}catch{}},4000)}
  const places=new Map(),read1=[],run=new Set(),users=new WeakSet(),seen=new WeakSet(),buffers=new WeakMap()
  const eye=new W.Vector3(),stats={numbers:0,sends:0,floats:0,pictures:0,calm:0}
  const calm=new WeakSet(),pictures=new WeakMap(),watched=[] // watched: the nodes of pictures, held weakly: the signs' pages of places long left stayed, 4 MB each
  const held=[],HOLD=60;let hold=0
  let epoch=0,last=-1,had=0,depth=0,fresh=false,first=null
  const cameraAt=node=>node.groupNode?.name===W.TSL.renderGroup.name?NAMES.indexOf(node.name):-1
  function placeOf(node,type){
    if(!SIZE[type])return -1
    const c=cameraAt(node)
    if(c>=0)return c*4
    let at=places.get(node)
    if(at!==undefined)return at
    if(node.groupNode?.name!==W.TSL.renderGroup.name)return -1
    let names=known(node)
    // One of three.js's own (a light's colour): shared when a second program asks for it.
    if(!names){if(!seen.has(node)){seen.add(node);return -1}names=['own '+type]}
    if(type==='mat4')return -1
    at=place(...names);places.set(node,at);write_()
    if(at>=0){read1.push({node,at,type});stats.numbers++}
    return at
  }
  // A builder of one of the city's programs reads the block instead of numbers of its own.
  function join(b){
    const uniform=b.getUniformFromNode,name=b.getPropertyName,ends=b.buildUpdateNodes,data1=b.getSharedDataFromNode
    let used=false,apart
    b.getSharedDataFromNode=function(node){
      if(node!==block&&!shared(node))return data1.call(this,node)
      let d=buffers.get(node);if(!d)buffers.set(node,d={});return d
    }
    b.getUniformFromNode=function(node,type,stage=this.shaderStage,own=null){
      // (three.js tells the builder its material and camera only after it is made.)
      apart??=passes(this)
      const at=!apart&&node.isUniformNode&&!node.isBufferNode&&!node.isTextureNode?placeOf(node,type):-1
      if(at<0)return uniform.call(this,node,type,stage,own)
      used=true
      return {isNodeUniform:true,common:read(name.call(this,uniform.call(this,block,'buffer',stage),stage),at,type)}
    }
    b.getPropertyName=function(node,...of){return node.common??name.call(this,node,...of)}
    b.buildUpdateNodes=function(){
      ends.call(this)
      if(!used)return
      this.updateNodes=this.updateNodes.filter(n=>{
        if(places.get(n)>=0||n.isUniformNode&&cameraAt(n)>=0){if(places.has(n))run.add(n);return false}
        if(shared(n)||n.isAnalyticLightNode||n.constructor.type==='ScreenNode'){run.add(n);return false}
        return true
      })
      users.add(this.updateNodes)
      for(const n of this.nodes)if(picture(n)&&!pictures.has(n)){pictures.set(n,begun(n.value,renderer._textures));watched.push(new WeakRef(n))}
      if(this.updateNodes.every(n=>n.getUpdateType()===W.NodeUpdateType.OBJECT||idle(n))&&!this.updateBeforeNodes.length&&!this.updateAfterNodes.length)calm.add(this.observer)
    }
    return b
  }
  function send(from,to){
    const {buffer:gpu,slot}=backend.get(buffers.get(block).buffer)
    // In the shared buffers (webgpu-lean.js), with all else that goes out: only the parts with something new.
    if(slot){if(renderer.lean.places.put(slot,data))stats.sends++;return}
    if(gpu!==first){first=gpu;from=0;to=ROOM*4}
    if(to<=from)return
    stats.sends++;stats.floats+=to-from
    backend.device.queue.writeBuffer(gpu,from*4,data,from,to-from)
  }
  function refresh(o){
    const frame=nodes.getNodeFrameForRender(o),{camera}=frame
    last=frame.renderId;had=stats.numbers;fresh=true;stats.pictures++
    for(const n of run)frame.updateNode(n)
    let from=ROOM*4,to=0
    const write=(at,type,v)=>{if(put(data,at,type,v)){from=Math.min(from,at*4);to=Math.max(to,(at+SIZE[type])*4)}}
    for(let i=0;i<NAMES.length;i++)write(i*4,NAMES[i]==='cameraPosition'?'vec3':'mat4',CAMERA[NAMES[i]](camera,eye))
    for(let i=0;i<read1.length;i++){const r=read1[i];write(r.at,r.type,r.node.value)}
    send(from,to)
    for(const n of run)if(shared(n)){const {buffer}=buffers.get(n)??{};if(buffer&&backend.get(buffer).buffer)backend.updateBinding(buffer)}
    // Another texture in a shared one's place, or the same made anew: every program has to be told.
    // B1982: found by their weak holds once in HOLD pictures, and when there is a new one: to ask each of those costs more than all the rest.
    if(--hold<0||held.length!==watched.length){
      hold=HOLD;held.length=0
      for(let i=watched.length;i--;){const n=watched[i].deref();if(n)held.push({n,was:pictures.get(n)});else{watched[i]=watched.at(-1);watched.pop()}}
    }
    for(let i=0;i<held.length;i++){const {n,was}=held[i];if(anew(n.value,was,renderer._textures))epoch++}
  }
  const update=bindings.updateForRender
  bindings.updateForRender=function(o){
    // Again too when a program made in this picture has brought new numbers. getForRender: the buffer is there.
    if((nodes.getNodeFrameForRender(o).renderId!==last||had!==stats.numbers)&&users.has(o.getNodeBuilderState().updateNodes)){this.getForRender(o);refresh(o)}
    return update.call(this,o)
  }
  ownPictures(bindings,renderer._textures)
  const needs=nodes.needsRefresh
  nodes.needsRefresh=function(o){
    const m=o.getMonitor(),other=otherCorners(o)
    if(calm.has(m)&&m.renderObjects.has(o)){
      const {renderId}=this.getNodeFrameForRender(o)
      if(renderId!==last||had!==stats.numbers)refresh(o)
      if(m.epoch===epoch){m.renderId=renderId;stats.calm++}else m.epoch=epoch
    }
    return needs.call(this,o)||other
  }
  // The block itself is sent above.
  const group=nodes.updateGroup
  nodes.updateGroup=function(u){return u.nodeUniform===block?false:group.call(this,u)}
  // A picture drawn in the middle of another one (a mirror) leaves the block as the outer one needs it.
  const render=renderer.render
  renderer.render=function(...of){
    const kept=depth&&fresh?data.slice():null,was=last
    depth++;if(!kept)fresh=false
    try{return render.apply(this,of)}finally{
      depth--
      if(kept){data.set(kept);last=was;fresh=true;send(0,ROOM*4)}else if(!depth)fresh=false
    }
  }
  // A number that another program knows by another name.
  const also=(node,name)=>{const at=places.get(node);if(at>=0&&place.also(name,at))write_()}
  return {join,stats,data,places,also,owns:n=>n===block||shared(n),calm:o=>calm.has(o.getMonitor()),get epoch(){return epoch}}
}
