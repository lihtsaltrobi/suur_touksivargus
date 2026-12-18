// B1528: people a feature module draws itself on the street (tourists, buskers, stall keepers, talking pairs,
// canvassers, a gang) whom a player on foot bumps into and steps round (jostle.js). stand(actor) once when the
// figure is built; an entry whose figure has left the scene drops out by itself. quiet: never calls out.
export const bystanders=new Set()
export function stand(actor,quiet=false){
  bystanders.add({actor,quiet})
  return actor
}
