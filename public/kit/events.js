// What can be listened to (B2299), in place of three.js's EventDispatcher: the renderers hear from a geometry, a material or a texture that it is
// done with ('dispose'), and a thing tells its own when it is put somewhere and taken away.
export class EventDispatcher{
  // (Set here already, so that the first listener does not make another kind of thing of it.)
  constructor(){this._listeners=undefined}
  addEventListener(type,f){
    const all=this._listeners??={},list=all[type]??=[]
    if(!list.includes(f))list.push(f)
  }
  hasEventListener(type,f){return this._listeners?.[type]?.includes(f)??false}
  removeEventListener(type,f){
    const list=this._listeners?.[type],i=list?list.indexOf(f):-1
    if(i>=0)list.splice(i,1)
  }
  dispatchEvent(e){
    const list=this._listeners?.[e.type]
    if(list===undefined)return
    e.target=this
    for(const f of list.slice())f.call(this,e) // (a copy: many stop listening as they are called)
    e.target=null
  }
}
