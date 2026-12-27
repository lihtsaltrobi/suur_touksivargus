// The figures unseen.js looks at in every picture, out of `people` (person-art.js), which knows them weakly.
// They are held for as long as the list lasts (a weak reference took longer to ask than all the rest). Whether one is in the scene and
// shown is asked by turns while it is: meanwhile one just hidden is only looked at in vain, one just put in is drawn whole.
// B1982: one that is not in the scene is known weakly here too: else the list and `people` handed it to one another for ever, and with it
// the tile that it once stood in, which had been taken down.
export const OUT=0,IN=1,HIDDEN=2,FOLK=8
// left(o): it is looked at elsewhere (a street walker). again: after so many pictures the list is made anew, or when somebody has come.
export function folkList(people,{top,left=()=>false,again}){
  let list=[],of=-1,at=0
  function standing(o){
    let up=o,is=o.visible?IN:HIDDEN
    while(up.parent){up=up.parent;if(!up.visible)is=HIDDEN}
    return up===top()?is:OUT // out: not in the scene (yet): nothing to do. The first picture in it places the figure.
  }
  return {
    begin(){
      if(of!==people.size||--at<=0){
        list=[]
        for(const ref of people){const o=ref.deref();if(!o)people.delete(ref);else if(!left(o))list.push({ref,o,is:-1})}
        of=people.size;at=again
      }
      return list.length
    },
    // The i-th in this picture: {o,is}, or null when there is nothing to do for it.
    look(i,picture){
      const q=list[i]
      if(q.is<0||q.is===HIDDEN||(picture+i)%FOLK===0){
        const o=q.o??q.ref.deref();if(!o)return null
        q.is=standing(o);q.o=q.is===OUT?null:o
      }
      return q.is===OUT?null:q
    },
  }
}
