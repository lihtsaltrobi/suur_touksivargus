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
const OWN=family('own')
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
