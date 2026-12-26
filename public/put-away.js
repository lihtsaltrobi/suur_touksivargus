// B1837: the built tiles out of the picture have their children taken off while it is drawn (unseen.js), as the actors
// have; the walk that lists the shadow casters (nearcast.js) finds them here: tile group -> its children.
export const away=new Map()
// The children of an actor out of the picture while it is drawn (unseen.js); this very list, so an empty one can be told from it.
export const none=[]
