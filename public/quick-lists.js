// B1982: a message is copied while the game waits for it, and most of a tile's job for a worker is the points of
// its streets and houses, each a list of its own. The points of the job's rows (ways, blocks: what has a `line`) go in one buffer, which
// costs less than half of the time. The line itself goes along, empty, and is filled there: what else in the job knows that very list (the
// streets under a house are found by its outline) finds it still. put() gives the page its points back at once.
const pairs=l=>{for(let i=0;i<l.length;i++){const p=l[i];if(!Array.isArray(p)||p.length!==2||typeof p[0]!=='number'||typeof p[1]!=='number')return false}return l.length>0}
export function thin(job){
  const rows=[],had=[],ends=[],numbers=[]
  for(const k in job){
    const list=job[k]
    if(!Array.isArray(list))continue
    for(let i=0;i<list.length;i++){
      const l=list[i]?.line
      if(!Array.isArray(l)||!pairs(l)||Object.isFrozen(l))continue
      for(let j=0;j<l.length;j++)numbers.push(l[j][0],l[j][1])
      rows.push(l);had.push(l.slice());ends.push(numbers.length);l.length=0
    }
  }
  const lines={rows,ends:Uint32Array.from(ends),numbers:Float64Array.from(numbers)}
  return {lines,over:[lines.ends.buffer,lines.numbers.buffer],put(){for(let i=0;i<rows.length;i++)for(let j=0,l=had[i];j<l.length;j++)rows[i].push(l[j])}}
}
export function thick({rows,ends,numbers}){
  let from=0
  for(let i=0;i<rows.length;i++)for(;from<ends[i];from+=2)rows[i].push([numbers[from],numbers[from+1]])
}
