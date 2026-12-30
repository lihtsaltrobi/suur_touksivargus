// tuum-orders.js (B2297, docs/tuum.md): the host's side of the core's draws (tuum/src/orders.rs, pages.rs). three.js draws a thing the first time; what
// that took goes to the core as a record, and from then on the core chooses what of a pass is in the picture, puts it in its order and writes the orders for it.
// JavaScript only tells what has changed. A pass, with s=orders(core) and p=pages(core,device):
//   n=s.choose(scene,planes,{mask:1}); for(i<n)if(!drawable(s.chosen[i]))s.skip[i]=1 (take both once, after choose, and again after an add, a
//   change or a take: they are windows on the core's memory, which WebAssembly may move then)
//   s.sort(null,{scene,eye}); s.place(null,scene,p); words=s.write(passNumber); play(pass,words,words.length,s.name.things); submitting sends p's places
//
// The orders are 32-bit words, the same ones as the Xbox app's page writes for its drawing thread (gpu.mjs there, whose O has these numbers):
//   1 pass pipeline · 2 pass index group · 3 pass index group k, k offsets · 4 pass slot buffer offset size · 5 pass buffer wide offset size
//   6 pass corners instances first firstInstance · 7 pass indices instances first base firstInstance      (size 0xffffffff: to its end)
// There they are put as they are among the page's own; in a browser play() below calls them on a pass.
export const PIPELINE=1,GROUP=2,GROUP_AT=3,VERTEX=4,INDEX=5,DRAW=6,INDEXED=7
export const WORDS=75,NONE=0xffffffff
// how: by pipeline and material first (else three.js's own order); only what is solid; only what is seen through.
export const KIND=1,SOLID=2,CLEAR=4
// The passes a record may belong to; the higher bits are free.
export const PICTURE=1,NEAR_SUN=2,FAR_SUN=4
const NOTHING=new Uint32Array(0),NOBYTES=new Uint8Array(0),REST=0xffffffff,GROUPS=4,OFFSETS=4,CORNERS=8

// n of the words, called on a pass (or a recording). things: the card's objects by their numbers (names() below).
export function play(pass,words,n,things){
  for(let p=0;p<n;)switch(words[p]){
    case PIPELINE:pass.setPipeline(things[words[p+2]]);p+=3;break
    case GROUP:pass.setBindGroup(words[p+2],things[words[p+3]]);p+=4;break
    case GROUP_AT:{const k=words[p+4];pass.setBindGroup(words[p+2],things[words[p+3]],words,p+5,k);p+=5+k;break}
    case VERTEX:{const size=words[p+5];if(size===REST)pass.setVertexBuffer(words[p+2],things[words[p+3]],words[p+4]);else pass.setVertexBuffer(words[p+2],things[words[p+3]],words[p+4],size);p+=6;break}
    case INDEX:{const size=words[p+5],kind=words[p+3]?'uint32':'uint16';if(size===REST)pass.setIndexBuffer(things[words[p+2]],kind,words[p+4]);else pass.setIndexBuffer(things[words[p+2]],kind,words[p+4],size);p+=6;break}
    case DRAW:pass.draw(words[p+2],words[p+3],words[p+4],words[p+5]);p+=6;break
    case INDEXED:pass.drawIndexed(words[p+2],words[p+3],words[p+4],words[p+5]|0,words[p+6]);p+=7;break
    default:throw Error('tuum: order '+words[p]+' at '+p)
  }
}
// Numbers for the card's objects (pipelines, groups and buffers together), for as long as a record holds them: given back when the last record that
// has one is changed or taken away, not when it is collected, so none of them is lost while the core may still draw with it. (0: none.)
export function names(){
  const things=[null],of=new Map(),free=[]
  return {
    things,
    hold(x){let q=of.get(x);if(!q){const n=free.pop()??things.length;things[n]=x;of.set(x,q={n,held:0})}q.held++;return q.n},
    drop(x){const q=of.get(x);if(q&&!--q.held){of.delete(x);things[q.n]=null;free.push(q.n)}},
    get size(){return of.size}
  }
}
// In the Xbox's app every object has its number already, and the drawing thread knows it by that.
export const given={things:null,hold:x=>x.$,drop(){}}

// Room of the core's own for what is handed over.
function desk(core){
  let at=0,wide=0
  return n=>{if(n>wide||!at){if(at)core.calls.tuum_free(at,wide);wide=Math.max(n,wide*2,256);at=core.calls.tuum_room(wide)}return at}
}
// (The numbers of a record lie as in orders.rs.)
const form=new ArrayBuffer(WORDS*4+4),I=new Int32Array(form,0,WORDS),F=new Float32Array(form,0,WORDS),D=new Float64Array(form,256,3),U=new Uint32Array(form,0,WORDS)
const wide=new Float64Array(24),wideWords=new Uint32Array(wide.buffer)
// The next larger one that 32 bits can hold: nothing at the edge of the picture is lost by the rounding.
const one=new Float32Array(1),oneBits=new Uint32Array(one.buffer),up=r=>{one[0]=r;if(one[0]<r)oneBits[0]+=r>0?1:-1;return one[0]}
// A record: {pipeline, groups: by their index, each a group or {group,offsets}, or none; corners: by their slot, each a buffer or {buffer,offset,size}, or none;
//   index: {buffer,wide,offset,size} or null, count, instances=1, first=0, base=0, firstInstance=0, clear=false: seen through, keeps=false: it has to be drawn at its
//   place in three.js's order (depthTest off), material: its number, id: the thing's in three.js, groupOrder=0, renderOrder=0,
//   row=-1: in the core's scene (tuum-scene.js), middle: [x,y,z] of its ball; of what has no row: that point in the world,
//   radius=Infinity: always in the picture; with a row in the thing's own measures (the core multiplies it by the largest scale), else in the world's,
//   passes=1, part=0: which of the thing's draws in one pass it is, if it has several (its far side 0, its near one 1; its materials in turn),
//   slot: of pages() below, or null: the host sends its matrix itself; matrix, turn=-1: at which numbers of the slot its matrix and that of its normals begin}
function lay(r,name,held){
  const hold=x=>{held.push(x);return name.hold(x)}
  I.fill(0);I[0]=hold(r.pipeline)
  r.groups?.forEach((g,i)=>{
    if(!g)return
    const {offsets}=g;I[1+i]=hold(offsets?g.group:g)
    if(offsets){I[5+i]=offsets.length;for(let k=0;k<offsets.length;k++)U[9+i*OFFSETS+k]=offsets[k]}
  })
  r.corners?.forEach((c,i)=>{if(!c)return;const own=c.buffer!==undefined,k=25+i*3;I[k]=hold(own?c.buffer:c);I[k+1]=own?c.offset??0:0;I[k+2]=own?c.size??-1:-1})
  const x=r.index;if(x){I[49]=hold(x.buffer);I[50]=x.wide?1:0;I[51]=x.offset??0;I[52]=x.size??-1}
  I[53]=r.count;I[54]=r.instances??1;I[55]=r.first??0;I[56]=r.base??0;I[57]=r.firstInstance??0
  I[58]=(r.clear?1:0)|(r.keeps?2:0)|(r.part??0)<<8;I[59]=r.material??0;I[60]=r.id??0;F[61]=r.groupOrder??0;F[62]=r.renderOrder??0;I[63]=r.row??-1
  const m=r.middle;if(m){D[0]=m[0];D[1]=m[1];D[2]=m[2]}
  I[70]=r.slot?r.slot.number:-1;I[71]=r.matrix??0;I[72]=r.turn??-1;F[73]=up(r.radius??Infinity);I[74]=r.passes??1
}
const fitting=r=>!!r.pipeline&&!(r.groups?.length>GROUPS)&&!(r.corners?.length>CORNERS)&&!r.groups?.some(g=>g?.offsets?.length>OFFSETS)
// The records of what is drawn. name: names() in a browser, `given` in the Xbox's app.
export function orders(core,name=names()){
  const {calls}=core,at=calls.orders_new(),room=desk(core),held=[] // held: a record's objects of the card, which live as long as it does
  const letGo=list=>{for(let i=0;i<list.length;i++)name.drop(list[i])}
  const listed=(list,more)=>{const to=room(list.length+more);core.words(to,list.length).set(list);return to}
  const countOf=list=>list.length??list.n
  const lines=()=>{const to=room(WORDS);core.words(to,WORDS).set(U);return to}
  // Numbers in f64, which may begin at any address.
  const far=(to,numbers)=>{wide.set(numbers);core.words(to,numbers.length*2).set(wideWords.subarray(0,numbers.length*2));return to}
  let sorted=0,found=0
  return {
    at,name,
    // The number of its record; -1: it does not fit into one.
    add(r){
      if(!fitting(r))return -1
      const own=[];lay(r,name,own)
      const n=calls.orders_add(at,lines())>>>0;if(n===NONE){letGo(own);return -1}
      held[n]=own;return n
    },
    change(n,r){
      if(!held[n]||!fitting(r))return false
      const own=[],was=held[n];lay(r,name,own)
      const ok=calls.orders_change(at,n,lines())===1
      if(ok)held[n]=own
      letGo(ok?was:own);return ok
    },
    // Only how much of it is drawn.
    draws:(n,count,instances=1,first=0)=>calls.orders_draws(at,n,count,instances,first)===1,
    take(n){if(calls.orders_take(at,n)!==1)return false;letGo(held[n]);held[n]=undefined;return true},
    // What of the passes in mask is in the picture; answers how many. scene: the address of tuum-scene.js's rows, or 0. planes: six times a normal and a
    // constant. room is added to every radius; what is smaller than least in the world is left out. Things that draw nothing now (a crowd of 0) are there too.
    choose(scene,planes,{mask=1,room:more=0,least=0}={}){return found=calls.orders_choose(at,scene,far(room(48),planes),mask,more,least)},
    get chosen(){return found?core.words(calls.orders_at(at,2),found):NOTHING},
    // A byte for each chosen one: set, it is not drawn.
    get skip(){return found?core.row(Uint8Array,calls.orders_at(at,3),found):NOBYTES},
    // Puts the records of a pass in the order they are drawn in; answers how many draw. list: their numbers, {at,n} in the core's memory, or null for
    // those chosen and not struck out. eye: 16 numbers, the projection times the camera's matrixWorldInverse; without it all are equally far.
    sort(list=null,{scene=0,eye=null,how=0}={}){
      const own=!!list&&list.length!==undefined,n=list?countOf(list):0,to=own?listed(list,32):list?list.at:0
      return sorted=calls.orders_sort(at,scene,to,n,how,eye?far(own?to+n*4:room(32),eye):0)
    },
    get order(){return sorted?core.words(calls.orders_at(at,1),sorted):NOTHING},
    // The words for n of the sorted from the from-th on. pass: its number for the host. Good until the next call into the core.
    write(pass=0,from=0,n=sorted-from){const k=calls.orders_write(at,pass,from,n);return k?core.words(calls.orders_at(at,0),k):NOTHING},
    // The matrices of these records (null: of those sorted) into their slots; how many were others than before. Before the pages are sent.
    place(list,scene,pages){const to=!list?0:list.length!==undefined?listed(list,0):list.at;return calls.orders_place(at,scene,pages.at,to,list?countOf(list):0)},
    drop(){for(const l of held)if(l)letGo(l);held.length=0;calls.orders_drop(at)}
  }
}

// slots() of webgpu-lean.js with its bytes in the core, for the core to write matrices into: the same face, the same places, the same pieces sent.
export function pages(core,device,{gone=globalThis.FinalizationRegistry}={}){
  const {calls}=core,step=device.limits?.minUniformBufferOffsetAlignment??256,at=calls.pages_new(step),room=desk(core),gpus=[],bytes=[],all=[],stats={slots:0,writes:0,bytes:0}
  const back=gone?new gone(s=>calls.pages_give(at,s.number)):null
  const PAGE=1<<18
  // (WebAssembly's memory may have moved: its old windows are empty then.)
  const bytesOf=p=>bytes[p]?.length?bytes[p]:bytes[p]=core.floats(calls.pages_base(at,p),PAGE/4)
  function take(size,owner,kind=0){
    const number=calls.pages_take(at,size,kind)>>>0;if(number===NONE)return null
    let s=all[number]
    if(!s){
      const page=calls.pages_slot(at,number,0)
      const gpu=gpus[page]??=device.createBuffer({label:'places '+page,size:PAGE,usage:64|8}) // UNIFORM, COPY_DST
      s=all[number]={number,gpu,page,at:calls.pages_slot(at,number,1),size:calls.pages_slot(at,number,2),kind};stats.slots++
    }
    back?.register(owner,s)
    return s
  }
  function put(s,array,from=0){
    const n=Math.min(array.length,s.size/4-from);if(n<=0)return false
    const to=room(n);core.floats(to,n).set(array.length>n?array.subarray?.(0,n)??array.slice(0,n):array)
    return calls.pages_put(at,s.number,from,to,n)===1
  }
  function flush(){
    const n=calls.pages_flush(at);if(!n)return
    const l=core.words(calls.pages_ranges(at),n*3)
    for(let i=0;i<n*3;i+=3){
      const p=l[i],b=bytesOf(p)
      device.queue.writeBuffer(gpus[p],l[i+1],b.buffer,b.byteOffset+l[i+1],l[i+2]);stats.writes++;stats.bytes+=l[i+2]
    }
  }
  const {queue}=device,submit=queue.submit
  queue.submit=function(list){flush();return submit.call(this,list)}
  return {at,take,put,flush,stats,touch:s=>calls.pages_touch(at,s.number)}
}

// --- out of what three.js and webgpu-lean.js know of a thing

// Whether what three.js draws so (a RenderObject) can be a record at all; what cannot goes the old way.
export function suits(o,plain){
  const {object,geometry,material,context,camera}=o,hook=object.onBeforeRender
  return !(object.isBatchedMesh||geometry.indirect||camera.isArrayCamera||context.stencil&&material.stencilWrite||hook!==plain.onBeforeRender&&hook.place!==true||object.onAfterRender!==plain.onAfterRender)
}
// The card's part of a record out of what webgpu-lean.js draws() notes (o.one); null: it does not fit.
export function drawn(one){
  const groups=[],{index}=one
  for(let i=0;i<one.groups.length;i++)groups[one.groups[i].index]=one.bound[i]
  if(groups.length>GROUPS||one.buffers.length>CORNERS||!one.made||one.bound.includes(undefined)||one.buffers.includes(undefined))return null
  return {pipeline:one.made,groups,corners:one.buffers.slice(),index:index?{buffer:one.numbers,wide:!(index.array instanceof Uint16Array)}:null,count:one.count,instances:one.instances,first:one.first}
}
// Where in its block a thing's matrices lie, out of what webgpu-bundles.js has learned of it (placeOf, learn); null: the host goes on writing them (a
// figure's, which has those it was bound by as well; one whose other numbers change; one with more matrices than its place).
export function matrixOf(q){
  if(!q?.place||q.o.object.isSkinnedMesh||q.seen<q.need||q.slots.length!==1)return null
  const turns=q.place.uniforms.filter(u=>u.isMatrix3Uniform).length
  if(turns>1||turns===1&&!q.turn?.follows)return null
  return {matrix:q.slots[0].at,turn:turns?q.turn.at:-1}
}
