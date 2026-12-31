// B2108: a machine the server itself puts into the city or takes out of it (v: null), for everybody there: those of the bin lorries' rounds
// (msg/waste.mjs) and of the clearing firms (msg/plough.mjs).
export function put(w,id,v){
  const state=w.room('city'),values={...state.values},key='ride:'+id
  if(values[key])w.rides?.gone(id)
  if(v)values[key]=v;else if(values[key])delete values[key];else return
  state.values=values;state.rev++;w.inRoom('city',{key:'city',state})
}
