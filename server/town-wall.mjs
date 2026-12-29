// B2193: paths of the map that no walker in the street can take, now that the town wall stands there whole: the walk on top of
// the wall from Munkadetagune to Hellemann and on, with its landing, two paved yards by Bremen whose outline is drawn
// through the wall and into the tower, and the bend of a path that turns inside the wall by Plate: it goes right through first.
const near=(p,q)=>Math.abs(p[0]-q[0])<.4&&Math.abs(p[1]-q[1])<.4,ends=(w,a,b)=>near(w.line[0],a)&&near(w.line.at(-1),b)
const walk=[867.9,1.5],landing=[878.7,102.8],yard=[824.4,-139.5],court=[833.8,-105],path=[600.5,-315.2],bend=[621.1,-299.9],past=[620.7,-296.1]
export function wallStreets(ways){
  if(!ways.some(w=>[walk,landing,yard,court,path].some(p=>near(w.line[0],p))))return ways
  return ways.flatMap(w=>{
    if(ends(w,walk,[870.5,180.9])||ends(w,landing,[877,102.8]))return []
    if(ends(w,yard,yard))return [{...w,line:w.line.slice(0,-1).filter(p=>p[0]<=827.4)}]
    if(near(w.line[0],path))return [{...w,line:w.line.map(p=>near(p,bend)?past:p)}]
    return ends(w,court,court)?[{...w,line:w.line.slice(1,-1).filter(p=>p[0]<832)}]:[w]
  })
}
