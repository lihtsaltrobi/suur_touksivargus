// B1708: one draw for the same shape on all the tiles (tile-join.js). Pure rules.
// A draw costs the processor some 10 µs however little is in it, and each of the nine tiles used to have its own of
// every standing car style and every far tree species. How far past the edge of the picture (m) a tile's things go
// along, so that turning the head does not fill the shared mesh anew each frame. The trees' is wide: some thirty
// triangles each, and what goes along is one draw in the sun's far shadow maps too.
export const margin={cars:40,trees:120}
// How many the shared mesh gets room for, for n now: a power of two from `least`, so it is seldom made anew.
export function room(n,least=128){let r=least;while(r<n)r*=2;return r}
// What to do with the shared mesh this frame. all: the parts there are, each [{in: it is in the mesh, count: its things
// were counted differently then, changed: some of them were moved or recoloured, seen: it is in the picture}]; held:
// how many parts the mesh has. 'fill' it anew when one of its parts is gone or counts differently, or one that is not
// in it comes into the picture; 'patch' the changed ones' own stretches; else leave it.
export function due(all,held){
  let left=0,patch=false
  for(const q of all){
    if(q.in){left++;if(q.count)return 'fill';patch||=q.changed}
    else if(q.seen)return 'fill'
  }
  return left!==held?'fill':patch?'patch':''
}
