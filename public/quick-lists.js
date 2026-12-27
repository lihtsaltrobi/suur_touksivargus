// B1982: a tile's data comes from a worker as a copy, and V8 makes the lists of such a copy of the general kind: every
// number in them that is not whole is an object of its own. Reading the 40 000 points of the streets took three to twenty
// times as long as with lists of the page's own, whose numbers lie side by side. So the worker sends the numbers of all
// lists in one buffer (pack) and the page makes its own lists of them (unpack), which also spares it copying them one by one.
// What two things share (a street and its joined self have the same points) they still share after it.

// Takes the lists of numbers out of data, in place: {data, holders, keys, which, ends, numbers}. The list number which[i]
// belongs at holders[i][keys[i]]. What is sent in one message stays one thing, so the holders are the data's own. The second
// answer puts the lists back, for right after the message is sent: some are the worker's own for good (a sign's corners, the
// size of a board), and the next tile would find nothing there.
export function pack(data){
  const taken=[],holders=[],keys=[],which=[],ends=[],numbers=[],known=new Map()
  const plain=o=>{for(let i=0;i<o.length;i++)if(typeof o[i]!=='number')return false;return o.length>0}
  const at=(o,k,v)=>{
    if(v===null||typeof v!=='object')return
    let n=known.get(v)
    if(n===undefined){
      if(!Array.isArray(v)||!plain(v)){known.set(v,-1);walk(v);return}
      n=ends.length;known.set(v,n);for(let i=0;i<v.length;i++)numbers.push(v[i])
      ends.push(numbers.length)
    }
    if(n>=0){holders.push(o);keys.push(k);which.push(n);taken.push(v);o[k]=null}
  }
  const walk=o=>{
    if(Array.isArray(o))for(let i=0;i<o.length;i++)at(o,i,o[i])
    else if(o instanceof Map)for(const v of o.values()){if(v!==null&&typeof v==='object'&&!known.has(v)&&!(Array.isArray(v)&&plain(v))){known.set(v,-1);walk(v)}} // what is in its values, not they themselves
    else if(!ArrayBuffer.isView(o)&&!(o instanceof ArrayBuffer))for(const k in o)at(o,k,o[k])
  }
  const all={data}
  known.set(all,-1);at(all,'data',data)
  return [{data:all.data,holders,keys,which:Uint32Array.from(which),ends:Uint32Array.from(ends),numbers:Float64Array.from(numbers),root:holders[0]===all},()=>{for(let i=0;i<taken.length;i++)holders[i][keys[i]]=taken[i]}]
}
export const buffers=p=>[p.which.buffer,p.ends.buffer,p.numbers.buffer]
export function unpack({data,holders,keys,which,ends,numbers,root}){
  const made=[];let from=0
  for(let n=0;n<ends.length;n++){
    const to=ends[n],size=to-from
    if(size===2)made.push([numbers[from],numbers[from+1]])
    else if(size===3)made.push([numbers[from],numbers[from+1],numbers[from+2]])
    else{const l=[];for(let i=from;i<to;i++)l.push(numbers[i]);made.push(l)}
    from=to
  }
  if(root)return made[0]
  for(let i=0;i<which.length;i++)holders[i][keys[i]]=made[which[i]]
  return data
}
