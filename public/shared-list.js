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
// B1982: the keys with something under them, of one kind: the same array while they are the same ones, whatever has changed in
// what they hold.
export function sharedKeys(prefix){
  let state=null,keys=[]
  return now=>{
    if(now!==state){
      state=now;let n=0,same=true;const found=[]
      for(const key in now)if(now[key]&&key.startsWith(prefix)){found.push(key);if(keys[n++]!==key)same=false}
      if(!same||n!==keys.length)keys=found
    }
    return keys
  }
}
// B1982: of a list of things with a place and an id those within `range` metres of x, z and a little further (SLACK), the first of
// each id and none that `other` has too. The answer serves until a list is another one, x, z are SLACK metres off, the range is
// wider or a second is over; whoever needs the exact distance measures. One with a deck goes with its ferry and is always in it.
export const SLACK=10
export function around(){
  let from=null,without=null,size=-1,ax=NaN,az=NaN,wide=0,at=0,found=[]
  return (list,other,x,z,range,now)=>{
    if(list!==from||size!==list.length||other!==without||range>wide||!(Math.abs(x-ax)<=SLACK&&Math.abs(z-az)<=SLACK)||!(now>=at&&now-at<1)){
      from=list;size=list.length;without=other;ax=x;az=z;wide=range;at=now;found=[]
      const had=new Set();for(const v of other)had.add(v.id)
      const far=range+SLACK*1.5
      for(const v of list)if(!had.has(v.id)){had.add(v.id);if(v.deck||!(Math.abs(v.x-x)>far||Math.abs(v.z-z)>far))found.push(v)}
    }
    return found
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
// B1674: of a list of solids those that stand on the ground (no base) or begin below a height. The answer is kept while the
// list is the same and the height has passed none of their feet; it is not to be changed.
export function above(){
  let from=null,size=-1,low=0,high=0,kept=[]
  return (solids,height)=>{
    if(solids!==from||size!==solids.length||!(height>low&&height<=high)){
      from=solids;size=solids.length;low=-Infinity;high=Infinity
      kept=solids.filter(b=>{
        if(!b.base)return true
        if(height>b.base){if(b.base>low)low=b.base;return true}
        if(b.base<high)high=b.base
        return false
      })
    }
    return kept
  }
}
