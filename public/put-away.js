// B1837: the built tiles out of the picture have their children taken off while it is drawn (unseen.js), as the actors
// have; the walk that lists the shadow casters (nearcast.js) finds them here: tile group -> its children.
export const away=new Map()
// The children of an actor out of the picture while it is drawn (unseen.js); this very list, so an empty one can be told from it.
export const none=[]
// B1982: a holder of crowds of which few are in use in any one picture (a crowd for every style of car, every pose of a cow: some 80
// meshes, three or four with anything in them). Only those stand among its children, so nobody asks the others (the matrix walk, the
// maps, the picture); traverse() goes through all, for whoever makes programs or paints. At the origin, as its crowds are.
export function crowds(group){
  const all=[]
  group.crowds=true // nearcast.js: another may stand in the place of one, among as many
  group.traverse=f=>{f(group);for(const o of all)o.traverse(f)}
  return {
    add(mesh){group.add(mesh);all.push(mesh);if(!mesh.visible)group.children.splice(group.children.indexOf(mesh),1)},
    clear(){group.children.length=0},
    drop(mesh){for(const list of [all,group.children]){const i=list.indexOf(mesh);if(i>=0)list.splice(i,1)}mesh.parent=null}, // B2127: one that is thrown away
    use(mesh){if(!mesh.visible){mesh.visible=true;group.children.push(mesh)}},
  }
}
