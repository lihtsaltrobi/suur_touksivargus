// B1732: lists kept from one frame to the next and made anew only when what they are made from has changed.

// The things of one kind in the shared state (their keys start with prefix, e.g. 'ride:'). net.js puts a new object there
// with every change of the room, so the same object means the same things. Each caller has a list of its own.
export function sharedList(prefix){
  let state=null,list=[]
  return now=>{
    if(now!==state){
      state=now;list=[]
      for(const key in now)if(now[key]&&key.startsWith(prefix))list.push(now[key])
    }
    return list
  }
}
// One list of the tiles' lists of a name (their walls, their roofs), in the tiles' order. A tile only ever adds to such a
// list, or is made anew with lists of its own, so the lists themselves and their lengths tell whether anything is new.
// What was handed out before is never changed.
export function tileList(name){
  const from=[],sizes=[];let list=[]
  return tiles=>{
    let n=0,same=true
    for(const t of tiles){
      const part=t[name]
      if(!part)continue
      if(from[n]!==part||sizes[n]!==part.length){from[n]=part;sizes[n]=part.length;same=false}
      n++
    }
    if(n!==from.length){from.length=sizes.length=n;same=false}
    if(!same)list=[].concat(...from)
    return list
  }
}
