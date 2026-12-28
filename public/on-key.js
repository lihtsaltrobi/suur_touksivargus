// B1982: a table with the interface of a WeakMap that keeps each value on its key, in a hidden record that many such tables share.
// To the memory's whole collections a WeakMap is a dear thing. Most of what lives is gone through beside the game, but a value lives only
// if both its table and its key do: one whose key had not been met yet when its table was gone through has to wait until the game stands
// still, with all that hangs on it. That was half a million things, a tenth of all; and as values lead to keys of other tables (three.js's
// thing -> what is drawn -> its groups -> their numbers, and tables within tables), it took twelve rounds over all of them to find them.
// A value on its key is found on the way like any other field. It lives as long as its key, just as in a WeakMap, but it outlives its table:
// so only for tables that live as long as the page. Things that belong to the browser (a GPUBuffer) stay out.
const NONE=Symbol('none')
// Tables whose keys are mostly the same share a record. In it: 0 is whose it is (one made from another by Object.create sees the
// other's), then a place for each table.
const family=name=>({held:Symbol(name),slots:1})
const DRAWN=family('drawn'),OWN=family('own') // three.js's and what goes with them; the game's
const recordOf=(o,held)=>{const r=o[held];return r!==undefined&&r[0]===o?r:undefined}
function recordFor(o,{held,slots}){
  let r=recordOf(o,held)
  if(r===undefined){
    if(!Object.isExtensible(o))return null
    r=new Array(slots);r[0]=o
    Object.defineProperty(o,held,{value:r,configurable:true}) // not enumerable: nothing that copies a thing takes it along
  }
  return r
}
// rest: a WeakMap that was used until now, or null; what cannot take a field (a frozen one) goes there too.
export class OnKey{
  constructor(rest=null,family=OWN){this.family=family;this.held=family.held;this.slot=family.slots++;this.rest=rest}
  get(o){
    if(o===undefined||o===null)return undefined
    const r=recordOf(o,this.held),v=r===undefined?undefined:r[this.slot]
    if(v!==undefined)return v===NONE?undefined:v
    return this.rest===null?undefined:this.rest.get(o)
  }
  has(o){
    if(o===undefined||o===null)return false
    const r=recordOf(o,this.held)
    return r!==undefined&&r[this.slot]!==undefined||this.rest!==null&&this.rest.has(o)
  }
  set(o,v){
    const r=Object(o)===o?recordFor(o,this.family):null
    if(r===null)(this.rest??=new WeakMap()).set(o,v) // (which throws at what is no object, as it should)
    else r[this.slot]=v===undefined?NONE:v
    return this
  }
  delete(o){
    if(o===undefined||o===null)return false
    const r=recordOf(o,this.held),had=r!==undefined&&r[this.slot]!==undefined
    if(had)r[this.slot]=undefined
    return this.rest!==null&&this.rest.delete(o)||had
  }
}
// For many tables whose keys are each in one of them at a time (what a program saw of a thing it draws): they share a place, which says
// whose it is, and one that takes a key takes it from the other.
const whose=DRAWN.slots++,what=DRAWN.slots++
export class OneOf{
  get(o){const r=recordOf(o,DRAWN.held);return r!==undefined&&r[whose]===this?r[what]:undefined}
  has(o){const r=recordOf(o,DRAWN.held);return r!==undefined&&r[whose]===this}
  set(o,v){const r=recordFor(o,DRAWN);if(r!==null){r[whose]=this;r[what]=v}return this}
  delete(o){const had=this.has(o);if(had){const r=recordOf(o,DRAWN.held);r[whose]=r[what]=undefined}return had}
}
// three.js's ChainMap, a value for a list of keys, was a table in a table for each key. Here one of the keys (at) holds the lists it is in:
// a value lives as long as that key, so it has to be the one that goes first. A key that stays while the others change would gather them:
// once it holds MANY, those not asked for in the last OLD pictures go (tick: the number of the picture; without it all stay).
const MANY=16,OLD=3600,lists=new OnKey(null,DRAWN)
export class Chain{
  constructor(at=keys=>keys[0],tick=null){this.at=at;this.tick=tick}
  find(keys){
    const all=lists.get(this.at(keys)),n=keys.length
    if(all!==undefined)for(let i=0;i<all.length;i++){
      const e=all[i],k=e.keys;if(e.map!==this||k.length!==n)continue
      let q=0;while(q<n&&k[q]===keys[q])q++
      if(q===n)return e
    }
    return null
  }
  get(keys){const e=this.find(keys);if(e===null)return undefined;if(this.tick!==null)e.used=this.tick();return e.value}
  set(keys,value){
    const e=this.find(keys);if(e!==null){e.value=value;return this}
    const key=this.at(keys),used=this.tick===null?0:this.tick();let all=lists.get(key)
    if(all===undefined)lists.set(key,all=[])
    else if(this.tick!==null&&all.length>=MANY){let n=0;for(const e of all)if(e.map!==this||used-e.used<=OLD)all[n++]=e;all.length=n}
    all.push({map:this,keys:keys.slice(),value,used});return this
  }
  delete(keys){
    const e=this.find(keys);if(e===null)return false
    const all=lists.get(this.at(keys));all.splice(all.indexOf(e),1);return true
  }
}
// A table of the game's own by what three.js draws: a RenderObject, a group.
export const drawnTable=()=>new OnKey(null,DRAWN)
// Puts these in place of three.js's own in a WebGPU renderer that is ready and has not drawn yet.
export function onKeys(renderer){
  const {backend,_objects:objects,_nodes:nodes}=renderer,tick=()=>renderer.info.frame,stats={tables:0}
  const swap=(of,name)=>{if(of?.[name] instanceof WeakMap){of[name]=new OnKey(of[name],DRAWN);stats.tables++}}
  swap(backend,'data')
  for(const k of ['_attributes','_geometries','_textures','_pipelines','_bindings','_nodes'])swap(renderer[k],'data')
  swap(renderer._geometries,'wireframes');swap(renderer._geometries,'attributeCall')
  const frame=nodes?.nodeFrame;swap(frame,'updateMap');swap(frame,'updateBeforeMap');swap(frame,'updateAfterMap')
  // What is drawn hangs on the thing. The list of a picture, its lights and what it is drawn into hang on the camera, for a pass over the
  // whole picture on its own plane: all those share one camera, as all cameras do the scene.
  const one=k=>k[1]&&!k[0].isQuadMesh?k[1]:k[0]
  if(objects)objects.getChainMap=function(e='default'){return this.chainMaps[e]||(this.chainMaps[e]=new Chain(undefined,tick))}
  const contexts=renderer._renderContexts;if(contexts)contexts._getChainMap=function(e){return this.chainMaps[e]||(this.chainMaps[e]=new Chain(one))}
  if(renderer._renderLists)renderer._renderLists.lists=new Chain(one)
  if(renderer._bundles)renderer._bundles.bundles=new Chain()
  if(nodes){nodes.callHashCache=new Chain(one);nodes.groupsData=new Chain(k=>k[1])} // on the lights' node; on the group itself, not on its kind, which all have
  const {lighting}=renderer
  if(lighting?.weakMaps){const own=new Chain(one);for(const f of ['get','set','delete'])lighting[f]=(...of)=>own[f](...of)}
  // A program's groups go by the list of what is in them, and most of that is the program's own.
  const groups=new Chain(k=>k[k.length-1])
  // And each program notes of each thing that wears it what it was when last drawn: nearly two hundred tables.
  if(nodes){
    const make=nodes._createNodeBuilderState
    nodes._createNodeBuilderState=function(b){const state=make.call(this,b),{observer}=state;if(observer?.renderObjects instanceof WeakMap)observer.renderObjects=new OneOf();return state}
  }
  return {stats,builder(b){b.getBindGroupsCache=()=>groups;return b}}
}
