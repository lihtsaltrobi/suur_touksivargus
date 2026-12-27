// B1982: what a figure or a vehicle is made by, as a short list instead of one long text a picture (sync.js). Pure.
// Takes over the parts in now that differ from those in was and says whether any did. Nothing there (undefined, null, '') is
// one and the same.
export function newParts(was,now){
  let other=was.length!==now.length
  was.length=now.length
  for(let i=0;i<now.length;i++){const v=now[i]??'';if(!Object.is(was[i],v)){was[i]=v;other=true}}
  return other
}
// A thing's text, made again only when it is another thing: a profile comes whole, in a new object (net.js, join.js).
export function textOnce(){
  let of=NaN,text=''
  return o=>{if(o!==of){of=o;text=JSON.stringify(o)??''}return text}
}
