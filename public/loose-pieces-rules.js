// B1982: one draw for all the loose pieces of a picture. Whatever moves in the city is put together of the four simple shapes of
// prims-art.js (a box, a ball, a post, a cone), each in a plain colour, and unless its maker baked them into one each was a draw of its own: a
// tourist's trolley of crates was fifteen, the harbour's trolleys 110 of a picture's 250. Here they are gathered as the picture is
// made: for each shape one crowd, filled with the places and colours of its pieces that are in the picture. Nobody has to mark or
// bake anything, and a piece may move, change its colour or be hidden at any time: the next picture is gathered anew.
// Which pieces: those whose shape has a number (geometry.simple) and whose paint is plain (material.simple).
export const SHAPES=4
export const isPiece=(o,shaded)=>{
  const k=o.geometry.simple
  return k!==undefined&&o.material.simple===true&&(!shaded||o.receiveShadow)&&!o.isInstancedMesh&&!o.renderOrder
}
// The places and colours of one shape's pieces. The places are told from (x, y, z), the eye: far from the middle of the map the
// graphics card's numbers step by millimetres.
export class Pieces{
  constructor(room=128){this.n=0;this.x=this.y=this.z=0;this.near=Infinity;this.grown=0;this.make(room)}
  make(room){
    const m=new Float32Array(room*16),c=new Float32Array(room*3)
    if(this.places){m.set(this.places);c.set(this.colours)}
    this.places=m;this.colours=c;this.room=room;this.grown++
  }
  begin(x,y,z){this.n=0;this.x=x;this.y=y;this.z=z;this.near=Infinity}
  // e: the piece's matrix in the world, deep: how far it is from the eye along the view.
  add(e,colour,deep=0){
    if(this.n===this.room)this.make(this.room*2)
    const m=this.places,i=this.n*16,c=this.colours,k=this.n*3
    for(let j=0;j<12;j++)m[i+j]=e[j]
    m[i+12]=e[12]-this.x;m[i+13]=e[13]-this.y;m[i+14]=e[14]-this.z;m[i+15]=1
    c[k]=colour.r;c[k+1]=colour.g;c[k+2]=colour.b
    if(deep<this.near)this.near=deep
    this.n++
  }
}
