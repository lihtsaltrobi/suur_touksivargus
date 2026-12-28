// B1982: lists of one, two or three, of which a street graph has thousands. V8 gives an empty list seventeen places at its
// first push; made out of what is to be in it, it has no more than that.
export function into(map,key,v){
  const l=map.get(key)
  if(l===undefined)map.set(key,[v])
  else if(l.length===1)map.set(key,[l[0],v])
  else l.push(v)
}
