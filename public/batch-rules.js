// B1704: how many meshes the small things of a tile become. Pure, for prims-art.js batch() and the tests.
// batch() used to make a mesh of each shape for every 100 m square (B1385), so that the squares out of sight are not
// drawn. Most squares hold a few dozen boxes and posts, though: a draw costs the processor about 12 µs whatever is in
// it, and it is the processor the game waits for, not the graphics card, to which a few thousand corners out of sight
// are little. So neighbouring squares share a mesh until it would have more than `most` corners; only a
// square full of things (a market, a car park with its fences) keeps one to itself.
export const most=24000
// cells: [{i,j,n}], a square and how many of the shape stand in it; corners: of one of them. Returns the squares that
// go together, as lists of indices into cells. They are walked row by row, there and back, so each stands by the last.
export function together(cells,corners,limit=most){
  const order=cells.map((c,k)=>k).sort((a,b)=>cells[a].i-cells[b].i||(cells[a].i%2?cells[b].j-cells[a].j:cells[a].j-cells[b].j))
  const out=[];let sum=0
  for(const k of order){
    const size=cells[k].n*corners
    if(!out.length||sum+size>limit){out.push([k]);sum=size}
    else{out.at(-1).push(k);sum+=size}
  }
  return out
}
