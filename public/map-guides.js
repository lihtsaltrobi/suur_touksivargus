// B2024: what other modules put on both maps beside the player's own way (trip.js). Leaf module, no imports: whoever has
// something to show fills these in, map-view.js draws them.
//
// target: where the mission that is on leads now, or null: {x,z,name,color}. Always seen, on the small map's edge as an
// arrow. It is a mark only, never the player's own destination. leadTo(null) takes it off.
//
// shared: the points of others in the same party, one entry a member: {id,name,color,points:[{x,z,name}]}. share() puts a
// member's points in place of the old ones, an empty list takes them off. hidden: ids whose points this player does not
// want to see. What the player's own points are and when they change: w.trip.points and w.trip.changed (a list of
// functions, called with the points; public/trip.js).
export const guides={target:null,shared:new Map(),hidden:new Set()}
export const leadTo=target=>{guides.target=target&&Number.isFinite(target.x)&&Number.isFinite(target.z)?target:null}
export function share(id,{name='',color='#5cf5ff',points=[]}={}){
  const list=(Array.isArray(points)?points:[]).filter(q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.z)).slice(0,8)
  if(list.length)guides.shared.set(id,{id,name,color,points:list});else guides.shared.delete(id)
}
export const hide=(id,on=true)=>{on?guides.hidden.add(id):guides.hidden.delete(id)}
export const seen=()=>[...guides.shared.values()].filter(q=>!guides.hidden.has(q.id))
