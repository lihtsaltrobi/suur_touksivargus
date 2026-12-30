// The standing city goes to the card in squares, each as one recording (B1674, B1982): which square a thing is in, what of it is played and what is drawn by
// itself, when it is recorded anew. Pure; for three.js's renderer (webgpu-bundles.js) and our own (own/standing.js).
export const SQUARE=80,SAME=3
// A thing's square, by the middle of what it draws.
export function squareOf(x,z,size=SQUARE){return Math.floor(x/size)*8192+Math.floor(z/size)}
// B1982: a square's things and its recording. Of a drive's pictures every other one had some square whose things were others than
// those recorded: one more had come into the picture at its edge, or one had left it. The recording was thrown away and all of the square
// drawn one by one until it had stood for some frames again. Now a recording is played on while those of its things that are not asked for
// are only outside the picture (gone), where the card draws nothing of them, and what has come is drawn beside it until it has been
// there for some frames.
export const cellOf=()=>({still:false,part:-1,bundle:null,depth:null,members:[],now:[],loose:[],listed:false,uses:0,seen:0,calls:0,triangles:0})
export const ALL=120 // pictures in which each square that holds anything is looked at once
export const IDLE=60 // pictures after which a square that is not drawn is looked at for things of a tile taken down
export const PATIENT=4,LEFT=60,KEPT=32 // how many times SAME the first comer waits for those after it; a thing not asked for so many times is not recorded again
// (KEPT: of a square of things that are chosen once in some pictures, keep-rules.js: what lies outside costs the card next to nothing)
export function arrange(cell,gone,same=SAME){
  const u=++cell.uses,{now,loose,members,bundle}=cell;loose.length=0
  for(const s of now){if(s.was!==u-1)s.came=u;s.was=u;if(!bundle||s.bundle!==bundle)loose.push(s)}
  if(bundle&&now.length-loose.length<members.length)for(const s of members)if(s.was!==u&&!(s.bundle===bundle&&gone(s))){
    cell.bundle=cell.depth=null;loose.length=0;for(const q of now)loose.push(q)
    break
  }
  if(!loose.length)return false
  let first=0,last=Infinity
  for(const s of loose){const n=u-s.came;if(n>first)first=n;if(n<last)last=n}
  return last>=same||first>=same*PATIENT
}
// What is recorded: what is there, and what the recording had that may come back.
export function union(cell,left=LEFT){
  const u=cell.uses,list=cell.now.slice()
  if(cell.bundle)for(const s of cell.members)if(s.was!==u&&u-s.was<left)list.push(s)
  return list
}
