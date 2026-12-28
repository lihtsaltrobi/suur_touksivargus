// B1528: people a feature module draws itself on the street (tourists, buskers, stall keepers, talking pairs,
// canvassers, a gang) whom a player on foot bumps into and steps round (jostle.js). stand(actor) once when the
// figure is built; an entry whose figure has left the scene drops out by itself. quiet: never calls out.
export const bystanders=new Set()
// B1982: jostle.js looked for those who have left only while the player walks: in a car, a plane or a game the people of all the streets
// passed stayed here, 0.14 GB of them after some minutes. One who has not been in the scene yet is of a tile in the making.
export function sweep(there,all=bystanders){
  for(const b of all)if(there(b.actor))b.stood=true;else if(b.stood)all.delete(b)
}
export function stand(actor,quiet=false){
  bystanders.add({actor,quiet})
  return actor
}
